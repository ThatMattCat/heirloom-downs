import * as G from './career.js';
import { date, escapeText, pages, suffix } from './family-ui.js';

const identity = ({ kind, subjectId, founderId }) => kind + '.' + subjectId +
  (founderId == null ? '' : '.' + founderId);
const orderOf = ({ kind, subject, founder }) => ({ kind, subjectId: subject.id, founderId: founder?.id ?? null });
const pick = (choice) => 'archive.pick.' + identity(choice);
const amount = (n) => G.money(n) + ' coins';
const rules = {
  family: 'Win with a descendant of an estate founder or with a horse that inherited a named line.',
  racing: 'Earn three podiums with one horse, including one graded podium.',
};

export function recordLinks(s, model, choices, id, list, btn) {
  const owned = new Map((s.book.archive || []).map((e, i) => [identity(orderOf(e)), i]));
  const links = [...choices];
  if (!choices.some((c) => c.kind === 'racing')) {
    links.push({ kind: 'racing', subjectId: id, founderId: null, sample: true });
  }
  return list('displays', 'Estate archive', links, (choice) => {
    if (choice.sample) return btn(pick(choice), 'Sample racing display', 'Eye');
    const bay = owned.get(identity(choice));
    const subject = choice.kind === 'family'
      ? 'Family · ' + escapeText(model.horses.get(choice.founderId).name)
      : 'Racing';
    return btn(pick(choice), subject + (bay == null ? ' · Preview' : ' · Owned bay ' + (bay + 1)), 'BookOpen');
  }) + '<p>Optional decoration · Records and previews are always free.</p>';
}

export function archiveIndex(s, model) {
  const { horses, facts } = model;
  const bays = s.book.archive || [];
  const owned = new Map(bays.map((e, i) => [identity(orderOf(e)), i]));
  const candidates = { family: [], racing: [] };
  // Keep IDs only. A long ancestry path need not be retained once per pair.
  for (const h of horses.values()) {
    for (const { kind, subjectId, founderId } of model.choices(h.id)) {
      candidates[kind].push({ kind, subjectId, founderId });
    }
  }
  function select(kind, subjectId, founderId = null) {
    let choice = { kind, subjectId, founderId };
    if (!subjectId) {
      const options = candidates[kind];
      const earned = options.find((c) => !owned.has(identity(c))) || options[0];
      if (earned) choice = earned;
      else if (kind === 'racing') choice.subjectId = s.active;
      else {
        const heir = s.horses.find((h) => h.parents.length) || s.horses[1] || s.horses[0];
        choice.subjectId = heir.id;
        choice.founderId = heir.parents[0] ?? s.horses.find((h) => h.id !== heir.id)?.id ?? null;
      }
    }
    return choice;
  }
  function sample(h) {
    if (!h) return null;
    return { ...h, graded: facts.has(h.id) ? facts.get(h.id).graded : null };
  }
  function display(choice) {
    const { kind, subjectId, founderId } = choice;
    const slot = owned.get(identity(choice));
    if (slot != null) return { entry: bays[slot], slot };
    const offer = G.archiveQuote(s, bays.length, kind, subjectId, founderId);
    if (offer.entry) return { entry: offer.entry, offer };
    const founder = kind === 'family' ? horses.get(founderId) ||
      G.foundingStock().find((h) => !horses.has(h.id)) : null;
    return {
      offer,
      entry: { sample: true, kind, week: s.week, subject: sample(horses.get(subjectId)), founder: sample(founder) },
    };
  }
  function caption(entry, link = false, frame = null) {
    const { subject, founder } = entry;
    const evidence = founder && !entry.sample && model.eligible('family', subject.id, founder.id);
    const kin = !evidence?.ok ? '' : (evidence.path.length === 2 ? 'Parent &amp; offspring' :
      (evidence.path.length - 1) + ' generations apart') +
      (evidence.line == null ? '' : ' · ' + escapeText(model.lines[evidence.line].name) + ' line');
    function label(h, role) {
      const now = horses.get(h.id);
      const f = facts.get(h.id);
      const changed = now && now.name !== h.name;
      const grade = h.graded == null ? 'Unknown' : f?.gradeUnknown ? '1+' : h.graded;
      const result = founder ? suffix(h.wins, 'win') + ' / ' + suffix(h.starts, 'start') :
        suffix(h.podiums, 'podium') + ' · ' + grade + ' graded';
      const current = (changed ? 'Now ' + escapeText(now.name) : 'Record #' + h.id) +
        (now && G.retired(s, now) ? ' · Retired' : '');
      const title = `<strong>${escapeText(h.name)}</strong>`;
      const champion = f?.champion ? '<b class="gold">Gold Cup winner</b>' : '';
      const record = `class="archive-link" data-go="archive.horse.${h.id}"`;
      if (link && !frame && now) {
        const status = changed ? current : G.retired(s, now) ? 'Retired' : '';
        return `<div><small>${role}</small><button ${record} aria-label="View record for ${escapeText(now.name)}">
          ${title}<small>${result}${status ? ' · ' + status : ''}</small></button>${champion}</div>`;
      }
      return `<div>${frame ? frame(h) : ''}<small>${role}</small>${title}
        ${entry.sample ? '' : `<small>${result}</small>`}${champion}
        ${now && link ? `<button ${record}>${current}</button>` :
          changed ? `<small>${current}</small>` : ''}</div>`;
    }
    return `<div class="archive-label">${founder ? label(founder, 'Founder') : ''}
      ${label(subject, founder ? 'Heir' : 'Runner')}</div>${kin ? `<small>${kin}</small>` : ''}`;
  }
  return { model, bays, owned, candidates, select, display, caption };
}

export function pricing(s, entry, owned) {
  if (owned != null) return 'Owned · Bay ' + (owned + 1) + ' · ' + date(entry.week);
  const first = !s.book.archive;
  const cost = G.archivePrice(s.book.archive?.length || 0);
  const left = s.funds - cost;
  return (first ? 'Wing with first display' : 'Additional bay') + ' · ' + amount(cost) +
    ' · Balance ' + G.money(s.funds) + (left < 0 ? ' · Short by ' + G.money(-left) : ' · Leaves ' + G.money(left));
}

export function archiveView(s, archive, { btn, portrait, svg }) {
  const { model, selected, candidates, owned, bays, display, caption } = archive;
  const { offer, entry, slot } = display(selected);
  const { kind } = entry;
  const name = (id) => escapeText(model.horses.get(id).name);
  const frame = (h) => portrait(model.horses.get(h.id) || h);
  const displayName = (c) => (c.founderId ? name(c.founderId) + ' &amp; ' : '') + name(c.subjectId);
  const tabs = ['family', 'racing'].map((value) => `<button class="${kind === value ? 'on' : ''}"
    data-go="archive.kind.${value}" aria-pressed="${kind === value}">${G.titleCase(value)}</button>`).join('');
  const options = pages(candidates[kind], archive.availablePage, (c) => {
    const index = owned.get(identity(c));
    return `<button class="tile" data-go="${pick(c)}" aria-pressed="${identity(selected) === identity(c)}">
      <span class="grow">${displayName(c)}<small>${index == null ? 'Earned' : 'Owned · Bay ' + (index + 1)}</small></span>
      ${svg('ChevronRight', 18)}</button>`;
  }, 'archive.page.available', 'Eligible displays');
  const collection = pages(bays, archive.ownedPage, (e, i) =>
    `<button class="tile" data-go="archive.visit.${i}">${svg('Camera', 19)}
      <span class="grow">Bay ${i + 1} · ${escapeText(e.founder ? e.founder.name + ' & ' : '')}${escapeText(e.subject.name)}
      <small>${date(e.week)} · Visit in 3D</small></span></button>`, 'archive.page.owned', 'Owned bays');
  return `<div class="archive">
    <div class="shopintro"><div><h3>Estate archive</h3>
      <p>Permanent decoration. No race benefits or weekly costs.</p></div>
      ${btn('archive.records', 'Back to records', 'BookOpen')}</div>
    <div class="split">
      <div class="stack">
        <div class="choice" role="group" aria-label="Display layout">${tabs}</div>
        <div class="archive-mount stack">
          <div class="cap gold">${entry.sample ? 'Sample only' : slot == null ? 'Earned display' : 'Owned · Bay ' + (slot + 1)}</div>
          ${caption(entry, true, frame)}
          ${entry.sample ? `<p>${rules[kind]}</p>` : ''}
          <strong>${pricing(s, entry, slot)}</strong>
          ${archive.receipt === slot && slot != null ? `<p role="status">Recorded in the ledger · ${slot ? 'Archive bay' : 'Archive wing'} · −${amount(G.archivePrice(slot))}</p>` : ''}
          ${slot == null
            ? btn('archive.preview', 'Preview in 3D', 'Eye') + btn('archive.review', 'Review order', 'BookOpen', 'primary', !offer.ok)
            : btn('archive.visit.' + slot, 'Visit bay', 'Camera', 'primary')}
        </div>
      </div>
      <div class="stack">
        <p>The furnished wing includes your first display for ${amount(G.archivePrice(0))}. Each additional bay costs ${amount(G.archivePrice(1))}. All records and previews stay free.</p>
        <section class="book-list" data-list="available"><h4 class="cap gold">Earned · ${candidates[kind].length}</h4>
          ${options || '<p>No earned ' + kind + ' displays yet.</p>'}</section>
        <section class="book-list" data-list="owned"><h4 class="cap gold">Your bays · ${bays.length}</h4>
          ${collection || '<p>No commissions yet.</p>'}</section>
      </div>
    </div></div>`;
}
