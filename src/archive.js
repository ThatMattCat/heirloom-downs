// The tariff belongs to the archive action version. Replays must never use
// a later experiment's prices for a rules 4 order.
import { eligibility, gradeEvidence } from './family.js';

export const ARCHIVE_RULES = 4;
export const archivePrice = (slot) => slot === 0 ? 15000 : 5000;
const count = (x) => Number.isSafeInteger(x) && x >= 0;
const horseId = (id) => count(id) && id > 0;
const record = (x) => x && typeof x === 'object' && !Array.isArray(x);
const exact = (x, keys) => record(x) && Object.keys(x).length === keys.length &&
  keys.every((k) => Object.hasOwn(x, k));
const safeName = (name) => typeof name === 'string' && name.length > 0 && name.length <= 100 &&
  !/[<>"&\u0000-\u001f\u007f]/.test(name);
const totals = ({ starts, podiums, wins }) => [starts, podiums, wins].every(count) &&
  wins <= podiums && podiums <= starts;
const validGrade = (x) => count(x.graded) && x.graded <= x.podiums;
const pair = (kind, subject, founder) => horseId(subject) &&
  (kind === 'racing' ? founder === null : kind === 'family' && horseId(founder) && subject !== founder);
const key = ({ kind, subject, founder }) => [kind, subject.id, founder?.id].join('/');
const inscription = (s, h) => {
  const { id, name, starts, wins, podiums } = h;
  return Object.freeze({ id, name, starts, wins, podiums, graded: gradeEvidence(s, h).graded });
};

// The quote is transient. The caller passes numeric IDs to the action
// and the engine builds the inscriptions again.
export function archiveQuote(s, slot, kind, subjectId, founderId) {
  const price = archivePrice(slot);
  const result = (reason, entry = null) => Object.freeze({
    ok: !reason, reason, price, balance: s.funds, entry, slot, career: s,
  });
  if (arguments.length !== 5 || !count(slot) || !pair(kind, subjectId, founderId))
    return result('Invalid archive order.');
  const { book, journal } = s;
  if ((Object.hasOwn(book, 'archive') && (!Array.isArray(book.archive) || !book.archive.length)) ||
    slot !== (book.archive?.length ?? 0))
    return result('The next bay has changed. Please review it again.');
  if (!count(s.week) || (s.version === 5
    ? journal?.rules !== (slot ? ARCHIVE_RULES : 3) || !Array.isArray(journal.actions) ||
      (journal.legacyFoals ?? 0) > s.totals.foals || (journal.legacyTrainingWeeks ?? 0) > s.week
    : s.version !== 4 || journal))
    return result('Invalid career history.');
  const qualified = eligibility(s, kind, subjectId, founderId);
  if (!qualified.ok) return result(qualified.reason || 'This display has not been earned.');
  const subjects = s.horses.filter((h) => h.id === subjectId || h.id === founderId);
  if (subjects.length !== (founderId === null ? 1 : 2) ||
    !subjects.every((h) => safeName(h.name) && totals(h) &&
      (journal ? validGrade(h) : h.graded == null || count(h.graded))))
    return result('Invalid horse records.');
  const subject = subjects.find((h) => h.id === subjectId);
  const founder = subjects.find((h) => h.id === founderId);
  if (!subject || (founderId !== null && !founder)) return result('Ambiguous horse records.');
  const entry = Object.freeze({
    kind, week: s.week, subject: inscription(s, subject), founder: founder ? inscription(s, founder) : null,
  });
  if (book.archive?.some((bay) => key(bay) === key(entry)))
    return result('This display already has a bay.', entry);
  if (!count(book.spent + price) || !count((book.yearlies[1 + Math.floor(s.week / 24)]?.spent ?? 0) + price))
    return result('Invalid estate accounts.');
  return result(count(s.funds) && s.funds >= price ? '' : 'Not enough coins.', entry);
}

// The journal remains authoritative for v5. For older stables, record only
// new evidence. Never silently trust an old estimate once podiums catch up.
const facts = ['firstWinWeek', 'firstCupWinWeek', 'lineWeek', 'gradedWeek', 'gradeUnknown'];
function checkFacts(s, horses) {
  const { legacyRecords } = s.book;
  if (!Object.hasOwn(s.book, 'legacyRecords')) return;
  if (s.journal || !Array.isArray(legacyRecords) || !legacyRecords.length || legacyRecords.length > horses.size)
    throw Error('Invalid Legacy records');
  const seen = new Set();
  for (const item of legacyRecords) {
    const h = horses.get(item?.id);
    if (!h || seen.has(h.id) || !record(item) || Object.keys(item).length <= 1)
      throw Error('Invalid Legacy subject');
    seen.add(h.id);
    for (const [field, value] of Object.entries(item)) {
      if (field === 'id') continue;
      if (!facts.includes(field) || (field === 'gradeUnknown'
        ? value !== true
        : !count(value) || value < h.available || value > s.week || (value === s.week && field !== 'lineWeek')))
        throw Error('Invalid Legacy evidence');
    }
    const { firstWinWeek, firstCupWinWeek, lineWeek, gradedWeek } = item;
    if ((firstWinWeek != null && !h.wins) ||
      (lineWeek != null && (!s.lines.some((l) => l.id === h.id) || h.wins < 3 || firstWinWeek >= lineWeek)) ||
      (gradedWeek != null && (!h.podiums || !h.graded || gradedWeek % 2 !== 1)) ||
      (firstCupWinWeek != null && (!h.wins || firstCupWinWeek % 24 !== 23 ||
        firstWinWeek > firstCupWinWeek || gradedWeek == null || gradedWeek > firstCupWinWeek)))
      throw Error('Inconsistent Legacy facts');
  }
}

const fields = ['id', 'name', 'starts', 'wins', 'podiums', 'graded'];
function checkPlaque(s, horses, data, week, family, previous) {
  const h = horses.get(data?.id);
  if (!exact(data, fields) || !h || h.available > week || !safeName(data.name) || !totals(data) ||
    data.starts > h.starts || data.wins > h.wins || data.podiums > h.podiums ||
    h.starts - data.starts > s.week - week ||
    h.podiums - data.podiums > h.starts - data.starts || h.wins - data.wins > h.podiums - data.podiums)
    throw Error('Invalid inscription');
  const last = previous.get(h.id);
  if (last && (data.starts - last.starts > week - last.week ||
      ['starts', 'wins', 'podiums', 'graded'].some(k => data[k] < last[k])))
    throw Error('Inconsistent inscriptions');
  previous.set(h.id, { ...data, week });
  const { gradeUnknown } = gradeEvidence(s, h);
  if (!s.journal && gradeUnknown) {
    const when = s.book.legacyRecords?.find((r) => r.id === h.id)?.gradedWeek;
    if (when != null && when < week ? data.graded !== 1 || !data.podiums : !family || data.graded !== null)
      throw Error('Unsupported Legacy grade');
  } else if (!validGrade(data) || data.graded > h.graded || h.graded - data.graded > h.podiums - data.podiums)
    throw Error('Invalid graded total');
}

// Check slot and migration boundaries even for local load. Verification also
// plays every action, proving names, results, funds and eligibility at the time.
function checkCommands(s, bays) {
  const j = s.journal;
  if (!j) return;
  if (![1, 2, 3, ARCHIVE_RULES].includes(j.rules) || (j.rules === ARCHIVE_RULES) !== !!bays.length)
    throw Error('Unsupported career rules');
  let slot = 0, week = 0, foals = 0;
  for (const action of j.actions) {
    if (!Array.isArray(action)) throw Error('Invalid action');
    const [kind, index, type, id, founderId] = action;
    if (kind === 'archive') {
      const bay = bays[slot];
      if (!bay || action.length !== 5 || index !== slot || type !== bay.kind || id !== bay.subject.id ||
        founderId !== (bay.founder?.id ?? null) || (slot === 0 &&
          ((j.legacyFoals ?? 0) > foals || (j.legacyTrainingWeeks ?? 0) > week)))
        throw Error('Invalid archive history');
      slot++;
    }
    if (kind === 'breed') foals++;
    if (kind === 'breed' || kind === 'race' || kind === 'train' || kind === 'rest') week++;
  }
  if (slot !== bays.length) throw Error('Missing archive orders');
}

export function validateArchive(s, index) {
  const { horses } = index;
  if (s.horses.some((h) => !totals(h) || (s.journal ? !validGrade(h) : h.graded != null && !count(h.graded))))
    throw Error('Invalid horse totals');
  checkFacts(s, horses);
  const owned = Object.hasOwn(s.book, 'archive');
  const bays = owned ? s.book.archive : [];
  if (owned && (!Array.isArray(bays) || !bays.length))
    throw Error('Invalid archive');
  checkCommands(s, bays);
  if (!owned) return;
  const seen = new Set(), previous = new Map();
  let week = 0;
  for (const bay of bays) {
    if (!exact(bay, ['kind', 'week', 'subject', 'founder']) ||
      !count(bay.week) || bay.week < week || bay.week > s.week ||
      !pair(bay.kind, bay.subject?.id, bay.founder === null ? null : bay.founder?.id) ||
      seen.has(key(bay))) throw Error('Invalid archive bay');
    week = bay.week;
    seen.add(key(bay));
    const family = bay.kind === 'family';
    checkPlaque(s, horses, bay.subject, week, family, previous);
    if (family) checkPlaque(s, horses, bay.founder, week, family, previous);
    if (!(family ? bay.subject.wins > 0 : bay.subject.podiums >= 3 && bay.subject.graded >= 1) ||
      !index.eligible(bay.kind, bay.subject.id, bay.founder?.id ?? null).ok)
      throw Error('Unearned display');
  }
}
