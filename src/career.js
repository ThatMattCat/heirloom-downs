import { T, talents, ordinary, hasTalent, talentIds, known } from './talents.js';
import { validateFamily } from './family.js';
import { ARCHIVE_RULES, archiveQuote, validateArchive } from './archive.js';
export { talents, ARCHIVE_RULES, archiveQuote };
export { archivePrice } from './archive.js';
export const maxSaveBytes = 16 * 1024 * 1024;
const maxHorses = 5000;

export const stats = ['speed', 'stamina', 'power', 'handling'];
export const coats = [
  ['Chestnut', '#ad4b24', '#55200f'],
  ['Black', '#292533', '#130f17'],
  ['Grey', '#d1cfc5', '#777273'],
  ['Bay', '#76341d', '#201615'],
  ['Palomino', '#d89643', '#fff2cf'],
  ['Dark bay', '#4c251e', '#171319'],
  ['Silver', '#888c92', '#29282b'],
  ['Flaxen', '#bd5725', '#f8d191'],
];
export const silks = [
  ['#007465', '#ffdf83'],
  ['#1b355e', '#f9faff'],
  ['#b52045', '#fff9de'],
  ['#7648b8', '#ffd267'],
  ['#ffb224', '#223348'],
  ['#167dd2', '#ffffff'],
  ['#18211d', '#ffc64a'],
  ['#e65d32', '#fff9de'],
];
export const courses = [
  ['Clover Sprint', 'Willow Park', 800, 'Turf', 'golden', 58, 850],
  ['Amber Mile', 'Redbank', 1600, 'Dirt', 'noon', 63, 1200],
  ['Meadow Cup', 'Willow Park', 1200, 'Turf', 'sunset', 68, 1600],
  ['Linden Dash', 'Hartsfield', 1000, 'Turf', 'noon', 72, 2000],
  ['Ironwood Stakes', 'Redbank', 1400, 'Dirt', 'golden', 75, 2400],
  ['Orchard Classic', 'Hartsfield', 1800, 'Turf', 'golden', 79, 3200],
  ['Copper Crown', 'Redbank', 2000, 'Dirt', 'sunset', 83, 4000],
  ['Royal Invitational', 'Willow Park', 1600, 'Turf', 'noon', 86, 5200],
  ['Heirloom Gold Cup', 'Hartsfield', 2400, 'Turf', 'sunset', 90, 8000],
  ['First Colours', 'Willow Park', 1000, 'Turf', 'noon', 59, 1100],
  ['Veterans’ Vase', 'Redbank', 1400, 'Dirt', 'golden', 74, 2400],
  ['Winter Plate', 'Hartsfield', 1600, 'Turf', 'golden', 78, 3500],
  ['Pioneer Dash', 'Redbank', 1000, 'Dirt', 'noon', 60, 900],
].map(([title, venue, distance, surface, light, level, purse], i) => ({
  i,
  title,
  venue,
  distance,
  surface,
  light,
  level,
  purse,
  seed: [342, 82, 342, 789, 82, 789, 82, 342, 789, 342, 82, 789, 82][i],
  grade: [
    'Open',
    'Grade III',
    'Grade III',
    'Grade III',
    'Grade II',
    'Grade II',
    'Grade I',
    'Grade I',
    'Final',
    'Ages 2–3',
    'Ages 6+',
    'Grade II',
    'Open',
  ][i],
}));
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
export const money = (n) => n.toLocaleString('en-US');
export const clockTime = (t) =>
  Math.floor(Math.round(t * 100) / 6000) +
  ':' +
  ((Math.round(t * 100) % 6000) / 100).toFixed(2).padStart(5, '0');
export const rank = (n) => n + (['', 'st', 'nd', 'rd'][n] || 'th');
export const mean = (h) => Math.round(stats.reduce((s, k) => s + h[k], 0) / 4);
export const styleNames = ['Leader', 'Stalker', 'Closer'];
export function horse(id, name, sex, color, style, preferred, skill, blaze, socks, bond = 40) {
  return {
    id,
    name,
    sex,
    color,
    style,
    preferred,
    blaze,
    socks,
    speed: skill[0],
    stamina: skill[1],
    power: skill[2],
    handling: skill[3],
    energy: 100,
    bond,
    wins: 0,
    starts: 0,
    podiums: 0,
    prizes: 0,
    generation: 1,
    parents: [],
    ancestors: [],
    born: -72,
    fed: -1,
    brushed: -1,
    available: 0,
    training: 0,
  };
}
export const studs = [
  horse(21, 'Kingfisher', 'Stallion', 4, 'Leader', 'Dirt', [81, 70, 84, 70], 2, 15),
  horse(22, 'Earl Grey', 'Stallion', 6, 'Closer', 'Turf', [80, 91, 78, 82], 1, 9),
  horse(23, 'Vesper', 'Stallion', 5, 'Stalker', 'Dirt', [90, 85, 92, 86], 3, 12),
  horse(24, 'Bellwether', 'Stallion', 3, 'Closer', 'Turf', [75, 79, 79, 73], 1, 3),
  horse(25, 'Starling', 'Stallion', 7, 'Leader', 'Turf', [86, 75, 80, 82], 2, 15),
  horse(26, 'Grit', 'Stallion', 0, 'Stalker', 'Dirt', [78, 73, 82, 82], 2, 11),
  horse(27, 'High Tide', 'Stallion', 2, 'Closer', 'Turf', [83, 86, 80, 85], 1, 5),
];
export const fees = [0, 750, 1500, 2400, 850, 1800, 1250, 1650];

const presets = {
  1: [[94, 86, 88, 93], 340, 'Balanced', T.slipstream, 'Rr'],
  2: [[99, 76, 96, 84], 336, 'Early', T.lightningBreak, 'Rr'],
  3: [[82, 98, 83, 95], 340, 'Late', T.secondWind, 'RR'],
  4: [[97, 79, 95, 86], 337, 'Early', T.sprint, 'RR'],
  5: [[88, 89, 85, 98], 339, 'Balanced', T.rail, 'Rr'],
  6: [[87, 93, 94, 83], 336, 'Enduring', T.loneWolf, 'RR'],
  7: [[91, 92, 87, 88], 338, 'Late', T.comeback, 'Rr'],
  8: [[89, 94, 85, 92], 338, 'Balanced', T.ironLungs, 'RR'],
  9: [[93, 84, 83, 99], 338, 'Early', T.sureFooted, 'Rr'],
  10: [[84, 96, 88, 91], 336, 'Enduring', T.giantKiller, 'Rr'],
  11: [[95, 82, 93, 87], 337, 'Balanced', T.mudRunner, 'RR'],
  12: [[90, 88, 96, 85], 340, 'Late', T.versatile, 'Rr'],
  21: [[98, 81, 99, 82], 345, 'Early', T.mudRunner, 'Rr'],
  22: [[84, 99, 88, 98], 348, 'Enduring', T.ironLungs, 'rr'],
  23: [[98, 91, 96, 90], 352, 'Late', T.legacy, 'Rr'],
  24: [[86, 94, 92, 88], 337, 'Late', T.lateBloomer, 'RR'],
  25: [[98, 83, 90, 90], 342, 'Balanced', T.athlete, 'Rr'],
  26: [[89, 85, 98, 92], 337, 'Early', T.fightingSpirit, 'Rr'],
  27: [[91, 98, 85, 96], 344, 'Enduring', T.heart, 'RR'],
};
const round = (n) => Math.round(n * 10) / 10;
export const sum = (h) => round(stats.reduce((a, k) => a + h[k], 0));
export const spare = (h) => Math.max(0, round(h.limit - sum(h)));
export const retirement = (h) =>
  (h.curve === 'Enduring' ? 8 : 7) + Number(hasTalent(h, T.developer));
export const age = (s, h, w = s.week) => (w < h.available ? 0 : Math.floor((w - h.born) / 24));
const normalRetirement = (h) => h.born + retirement(h) * 24;
const retirementWeek = (h) => h.graceUntil ?? normalRetirement(h);
export const left = (s, h) => Math.max(0, retirementWeek(h) - s.week);
export const retired = (s, h, w = s.week) => w >= retirementWeek(h);
export const phase = (s, h) =>
  retired(s, h)
    ? 'Retired'
    : [
        'Growing',
        'Growing',
        'Developing',
        'Emerging',
        'Prime',
        'Prime',
        'Veteran',
        'Declining',
        'Declining',
      ][age(s, h)];
export const resting = (s) => s.horses.every((x) => retired(s, x));
const needsRest = (h) => h.recovering || h.fatigue >= 90;
export const form = (h) =>
  needsRest(h)
    ? 'Recovery required'
    : h.fatigue >= 75
      ? 'Exhausted'
      : h.fatigue >= 50
        ? 'Tired'
        : h.fatigue >= 25
          ? 'Worked'
          : 'Fresh';
export function pacePenalty(h) {
  return h.fatigue >= 75 ? 1.18 : h.fatigue >= 50 ? 0.55 : 0;
}
export function maturity(s, h) {
  let a = age(s, h);
  if (retired(s, h) || a < 2) return 0;
  const rates = {
    Balanced: [1.25, 1.1, 1, 0.9, 0.65, 0.4],
    Early: [1.48, 1.32, 0.95, 0.69, 0.45, 0.26],
    Late: [0.85, 0.9, 1.15, 1.2, 1, 0.75],
    Enduring: [1.12, 1, 0.94, 0.93, 0.85, 0.74, 0.48],
  };
  return (rates[h.curve][a - 2] || 0) * (hasTalent(h, T.lateBloomer) && a >= 5 ? 1.24 : 1);
}
function initialize(h, genome) {
  const [caps, budget, curve, ability, pair] = presets[h.id] || [
    [92, 90, 88, 88],
    337,
    'Balanced',
    T.heart,
    'Rr',
  ];
  const genes = genome || { caps: [...caps], budget, curve, ability, pair };
  Object.assign(h, genes, {
    fatigue: 0,
    recovering: false,
    sessions: 2,
    drillWeeks: [],
    lastSkill: -1,
    streak: 0,
    known: !talents[genes.ability][2],
    graded: 0,
    crowns: 0,
    series: {},
    legend: false,
    mutation: '',
    lines: h.lines || [],
  });
  if (h.secondary != null) h.secondaryKnown = !talents[h.secondary][2];
  h.limit = Math.min(
    genes.caps.reduce((a, b) => a + b, 0) - 10,
    genes.budget + (hasTalent(h, T.athlete) ? 8 : 0),
  );
  return h;
}
studs.forEach((x) => initialize(x));
export function foundingStock() {
  const horses = [
    horse(1, 'Copper Sky', 'Mare', 0, 'Stalker', 'Turf', [70, 66, 64, 73], 2, 9, 45),
    horse(2, 'Midnight', 'Stallion', 1, 'Leader', 'Dirt', [73, 60, 74, 65], 1, 4, 36),
    horse(3, 'Pearl Mist', 'Mare', 2, 'Closer', 'Turf', [64, 77, 65, 69], 0, 11, 50),
    horse(4, 'Ember Rose', 'Mare', 3, 'Leader', 'Dirt', [72, 61, 73, 64], 3, 3),
    horse(5, 'Willow Wisp', 'Mare', 7, 'Stalker', 'Dirt', [67, 67, 62, 77], 1, 5),
    horse(6, 'Golden Hour', 'Mare', 4, 'Leader', 'Turf', [65, 70, 72, 63], 0, 12),
    horse(7, 'Night Song', 'Mare', 5, 'Closer', 'Dirt', [69, 71, 66, 67], 2, 15),
    horse(8, 'Longshore', 'Stallion', 2, 'Closer', 'Turf', [64, 74, 65, 68], 2, 3),
    horse(9, 'Bracken', 'Stallion', 3, 'Stalker', 'Turf', [70, 65, 62, 76], 0, 5),
    horse(10, 'Atlas', 'Stallion', 5, 'Closer', 'Dirt', [63, 74, 67, 66], 1, 11),
    horse(11, 'Red River', 'Stallion', 0, 'Leader', 'Dirt', [71, 62, 72, 67], 3, 9),
    horse(12, 'Solstice', 'Stallion', 4, 'Stalker', 'Turf', [68, 66, 75, 64], 2, 4),
  ];
  horses[1].born = -96;
  return horses.map((x) => initialize(x));
}
const founderStats = new Map(foundingStock().map((h) => [h.id, stats.map((k) => h[k])]));
export const isFounder = (h) => founderStats.has(h.id);

// Each entry describes a successful choice. The verifier repeats the choices
// against a fresh career, including the original state of every new horse.
function record(s, ...action) {
  s.journal?.actions.push(action);
}

function register(s, h, source) {
  if (!s.journal) {
    h.startStats = stats.map((k) => h[k]);
    return;
  }
  s.journal.origins.push({
    source, week: s.week, id: h.id, name: h.name, sex: h.sex,
    generation: h.generation, parents: [...h.parents], lines: [...h.lines],
    born: h.born, available: h.available, stats: stats.map((k) => h[k]),
    caps: [...h.caps], budget: h.budget, limit: h.limit, curve: h.curve,
    ability: h.ability, secondary: h.secondary ?? null, legend: h.legend,
    mutation: h.mutation, pair: h.pair, color: h.color, blaze: h.blaze,
    socks: h.socks, style: h.style, preferred: h.preferred,
  });
}

export const RULES = 3;
export function newSave(mareId = 1, stallionId = 2, seed) {
  const stock = foundingStock();
  const mare = stock.find((x) => x.id === mareId && x.sex === 'Mare');
  const stallion = stock.find((x) => x.id === stallionId && x.sex === 'Stallion');
  if (!mare || !stallion) throw Error('Choose one founding mare and one founding stallion.');
  const horses = [mare, stallion];
  const book = newBook(2500, seed);
  const s = {
    version: 5,
    book,
    journal: { rules: RULES, founders: [mareId, stallionId], seed: book.seed, origins: [], actions: [] },
    horses,
    active: mare.id,
    week: 0,
    funds: 2500,
    silk: 0,
    stable: 'Rosehill',
    best: {},
    times: {},
    log: [],
    lines: [],
    achieved: [],
    lastId: 30,
    selected: 0,
    upgrades: [0, 0, 0],
    totals: { starts: 0, wins: 0, runs: 0, foals: 0, prizes: 0 },
    options: { muted: false, quality: 'Auto', camera: 0, tips: true },
  };
  for (const h of horses) register(s, h, 'founder');
  return s;
}

export const KEY = 'heirloom.downs.career.5';
const oldKey = 'heirloom.downs.career.1';
function migrate(s) {
  const roster = [...s.horses].sort((a, b) => a.id - b.id);
  const founders = foundingStock().slice(0, 3);
  for (const x of roster) {
    const p = x.parents.map((id) => [...roster, ...studs].find((z) => z.id === id));
    const old = x.training || 0;
    if (p.length === 2 && p.every((z) => z?.caps)) {
      const caps = stats.map((k, i) => Math.round((p[0].caps[i] + p[1].caps[i]) / 2));
      initialize(x, {
        caps,
        budget: Math.round((p[0].budget + p[1].budget) / 2),
        curve: p[x.id % 2].curve,
        ability: p[x.id % 2].ability,
        pair: 'Rr',
      });
      x.born = x.available - 48;
    } else initialize(x);
    delete x.cap;
    if (x.color === 6) x.pair = 'rr';
    x.born = Math.max(x.born, s.week - (retirement(x) * 24 - 12));
    x.sessions = Math.min(3, Math.max(0, 2 + 2 * x.starts - old));
    x.legacyDrills = old;
    x.training = Math.min(old, 2 + 2 * x.starts);
    const original = stats.map(
      (k, i) => founders.find((z) => z.id === x.id)?.[k] ?? Math.round(0.76 * x.caps[i]),
    );
    const trained = stats.map((k, i) => Math.max(0, Math.min(x[k], x.caps[i]) - original[i]));
    const allowance = Math.min(
      x.limit - original.reduce((a, b) => a + b),
      Math.min(old, 2 + 2 * x.starts) * 3 + x.starts,
    );
    const scale = Math.min(
      1,
      allowance /
        Math.max(
          1,
          trained.reduce((a, b) => a + b),
        ),
    );
    stats.forEach((k, i) => (x[k] = Math.min(x[k], original[i] + Math.floor(trained[i] * scale))));
    x.graded = s.log.filter((l) => l.who === x.name && l.place <= 3 && l.race >= 2).length;
  }
  s.version = 2;
  s.migrated = true;
  s.selected = 0;
  return s;
}
export function validated(x) {
  if (
    !x ||
    ![1, 2, 3, 4, 5].includes(x.version) ||
    !Array.isArray(x.horses) ||
    x.horses.length > maxHorses ||
    !x.horses.some((h) => h.id === x.active) ||
    !courses[x.selected]
  )
    throw Error('Wrong format');
  function safe(obj, depth = 0) {
    if (depth > 16) throw Error('Save nested too deeply');
    if (typeof obj === 'string' && (/[<>"&]/.test(obj) || obj.length > 100))
      throw Error('Illegal characters');
    if (Array.isArray(obj)) {
      for (const item of obj) safe(item, depth + 1);
    } else if (obj && typeof obj === 'object') {
      for (const key of Object.keys(obj)) safe(obj[key], depth + 1);
    }
  }
  safe(x);
  // The older formats lack a complete history. Never infer one on migration.
  if (x.version < 5) delete x.journal;
  else if (
    !Array.isArray(x.journal?.actions) ||
    !Array.isArray(x.journal.origins) ||
    !Array.isArray(x.journal.founders) ||
    x.journal.founders.length !== 2 ||
    !Number.isSafeInteger(x.journal.seed) ||
    x.journal.seed < 1 ||
    x.journal.seed > 2147483646
  )
    throw Error('Incomplete career journal');
  for (let h of x.horses) {
    if (
      !coats[h.color] ||
      !Number.isInteger(h.id) ||
      !Array.isArray(h.parents) ||
      !Array.isArray(h.ancestors) ||
      typeof h.name !== 'string' ||
      ![...stats, 'energy', 'bond'].every((k) => Number.isFinite(h[k]) && h[k] >= 0 && h[k] <= 100)
    )
      throw Error('Invalid horse');
  }
  if (
    !silks[x.silk] ||
    !x.options ||
    !Array.isArray(x.log) ||
    !x.best ||
    !x.times ||
    !x.totals ||
    !Array.isArray(x.upgrades) ||
    !Array.isArray(x.achieved) ||
    !Number.isFinite(x.funds) ||
    !Number.isSafeInteger(x.week) || x.week < 0
  )
    throw Error('Invalid data');
  if (x.version < 5) x.lines ??= [];
  if (
    !Array.isArray(x.lines) ||
    x.lines.some((l) => !stats.includes(l.stat) || typeof l.name !== 'string')
  )
    throw Error('Invalid bloodlines');
  if (x.version === 1) migrate(x);
  if (x.version === 2) {
    x.version = 3;
    x.book = newBook(x.funds);
  }
  if (x.version === 3) {
    for (const h of x.horses) {
      // Preserve up to 12 remaining weeks without extending the old racing career.
      const due = normalRetirement(h);
      if (due < x.week + 12 && due + 24 > x.week) h.graceUntil = Math.min(x.week + 12, due + 24);
      h.drillWeeks = [];
    }
    x.version = 4;
    x.fromEstate = true;
  }
  const b = x.book;
  if (
    !b ||
    !Array.isArray(b.art) ||
    b.art.some((a) => !metals[a.metal] || !x.horses.some((h) => h.id === a.horse)) ||
    !Number.isSafeInteger(x.funds) ||
    x.funds < 0 ||
    ![b.opening, b.earned, b.spent, b.stars, b.champions, b.shows, b.seed].every(
      (v) => Number.isSafeInteger(v) && v >= 0,
    ) ||
    !Array.isArray(b.staff) ||
    b.staff.length !== 3 ||
    !b.staff.every(Number.isInteger) ||
    ![b.ledger, b.styles, b.inspected, b.honours].every(Array.isArray) ||
    !b.styles.includes(b.style) ||
    !b.styles.every((i) => designs[i]) ||
    (b.saleTalents != null && ![10, ordinary.length].includes(b.saleTalents)) ||
    !b.lots ||
    !b.yearlies ||
    (b.booking && !shows[b.booking.tier]) ||
    b.honours.some((item) => !shows[item.tier])
  )
    throw Error('Incomplete estate records');
  const ids = new Set([...x.horses, ...studs].map((h) => h.id));
  for (const h of x.horses) {
    // In legacy saves only founders have known starting stats. Keep the first
    // snapshot for everyone else so future training survives a reload.
    if (!x.journal && !isFounder(h)) h.startStats ??= stats.map((k) => h[k]);
    if (
      (h.startStats != null &&
        (!Array.isArray(h.startStats) ||
          h.startStats.length !== stats.length ||
          !stats.every((k, i) =>
            Number.isFinite(h.startStats[i]) && h.startStats[i] >= 0 && h.startStats[i] <= h[k],
          ))) ||
      (h.parentBonus != null &&
        (!Number.isInteger(h.parentBonus) || h.parentBonus < 1 || h.parentBonus > 8)) ||
      (h.graceUntil != null &&
        (!Number.isInteger(h.graceUntil) ||
          h.graceUntil <= normalRetirement(h) ||
          h.graceUntil > normalRetirement(h) + 24)) ||
      !Array.isArray(h.drillWeeks) ||
      h.drillWeeks.length > 2 ||
      h.drillWeeks.some(
        (w, i) => !Number.isInteger(w) || w < 0 || w >= x.week || (i && w <= h.drillWeeks[i - 1]),
      ) ||
      !Array.isArray(h.caps) ||
      h.caps.length !== 4 ||
      !stats.every((k, i) => Number.isInteger(h.caps[i]) && h.caps[i] >= h[k] && h.caps[i] <= 100) ||
      !Number.isFinite(h.limit) ||
      h.limit > h.caps.reduce((a, b) => a + b, 0) - 10 ||
      sum(h) > h.limit ||
      !Number.isInteger(h.sessions) ||
      h.sessions < 0 ||
      h.sessions > 3 ||
      !(h.fatigue >= 0 && h.fatigue <= 100) ||
      !['Early', 'Balanced', 'Late', 'Enduring'].includes(h.curve) ||
      !ordinary.includes(h.ability) ||
      typeof h.known !== 'boolean' ||
      (h.secondary != null &&
        (!ordinary.includes(h.secondary) ||
          h.secondary === h.ability ||
          typeof h.secondaryKnown !== 'boolean')) ||
      !h.series ||
      !h.lines.every((i) => x.lines[i]) ||
      h.parents.some((id) => !ids.has(id)) ||
      !Number.isInteger(h.born) ||
      !Number.isInteger(h.available)
    )
      throw Error('Incomplete horse data');
  }
  if (
    x.horses.some(
      (h) =>
        typeof h.pair !== 'string' ||
        !/^[Rr]{2}$/.test(h.pair) ||
        !(h.budget >= 300 && h.budget <= 370) ||
        !Number.isInteger(h.starts) ||
        h.starts < 0 ||
        !Number.isInteger(h.training) ||
        h.training < 0 ||
        h.sessions > 2 + h.starts * 2 - h.training,
    )
  )
    throw Error('Invalid inheritance or training history');
  if (
    !x.horses.some((h) => h.sex === 'Mare') ||
    x.log.some((l) => !courses[l.race] && !(l.title && shows[l.race - 13]))
  )
    throw Error('Incomplete career');
  const family = validateFamily(x);
  validateArchive(x, family);
  if (!x.journal) for (const h of x.horses) flagLegacyGrade(x, h);
  // Keep the old rates and birth bonuses only for actions before each upgrade.
  if (x.journal?.rules === 1 || x.journal?.rules === 2) {
    const journal = { ...x.journal, rules: RULES };
    if (x.journal.rules === 1 && x.totals.foals) journal.legacyFoals = x.totals.foals;
    if (x.week) journal.legacyTrainingWeeks = x.week;
    return { ...x, journal };
  }
  return x;
}
export const titleCase = (x) => x[0].toUpperCase() + x.slice(1);

// Remember the actual storage bytes, including pre-normalization saves.
// A staged replacement must compare against its predecessor, not its own JSON.
const stored = new WeakMap();
export function load() {
  try {
    const current = localStorage.getItem(KEY);
    const saved =
      current ||
      localStorage.getItem('heirloom.downs.career.4') ||
      localStorage.getItem('heirloom.downs.career.3') ||
      localStorage.getItem('heirloom.downs.career.2') ||
      localStorage.getItem(oldKey);
    if (saved) {
      const career = validated(JSON.parse(saved));
      stored.set(career, current);
      return career;
    }
  } catch {
    // Leave the previous save untouched until a new career is confirmed.
  }
  return null;
}
function writeSave(career, previous) {
  try {
    const json = JSON.stringify(career);
    // Before the first successful load or write, the only safe target is an
    // empty slot. Another tab may have saved while this one chose founders.
    const expected = stored.get(previous) ?? null;
    if (expected !== localStorage.getItem(KEY))
      return 'The saved career changed in another tab. Reload before saving.';
    localStorage.setItem(KEY, json);
    stored.set(career, json);
    return '';
  } catch {
    return 'Local storage unavailable.';
  }
}
export function store(career, previous = career) {
  return !writeSave(career, previous);
}
export const validName = (name) => typeof name === 'string' && /^[a-zA-Z0-9 '-]{1,18}$/.test(name);
export function rename(s, h, name) {
  if (!validName(name) || s.horses.some((x) => x !== h && x.name === name)) return false;
  h.name = name;
  record(s, 'rename', h.id, name);
  return true;
}
export function customize(s, name, silk) {
  if ((!validName(name) && name !== s.stable) || !Number.isInteger(silk) || !silks[silk]) return false;
  s.book.style = 0;
  s.stable = name;
  s.silk = silk;
  record(s, 'estate', name, silk);
  return true;
}
export function foundLine(s, h, stat, name) {
  if (
    h.wins < 3 || !stats.includes(stat) || !validName(name) ||
    s.lines.some((l) => l.id === h.id || l.name.toLowerCase() === name.toLowerCase())
  )
    return false;
  h.lines.push(s.lines.length);
  s.lines.push({ id: h.id, stat, name });
  if (!s.journal) legacyRecord(s, h).lineWeek = s.week;
  record(s, 'line', h.id, stat, name);
  return true;
}
export function appearance(h, silk = 0, number = 1, rider = false) {
  const kit = designs[h.design]?.kit || silks[silk];
  return {
    luxury: !!h.design,
    coat: coats[h.color][1],
    mane: coats[h.color][2],
    silk: kit[0],
    accent: kit[1],
    blaze: h.blaze,
    socks: h.socks,
    number,
    rider,
  };
}
export const facilities = [
  ['Training gallop', 'Boost training by 12% before diminishing returns and ceilings.', 'Activity', 8000],
  ['Orchard', 'Feeds restore twice the energy. Fatigue is unaffected.', 'Apple', 4000],
  [
    'Recovery barn',
    'Resting and idle horses regain 12 extra energy and shed 6 extra fatigue weekly.',
    'HousePlus',
    6500,
  ],
];
export function build(s, i) {
  if (!facilities[i] || s.upgrades[i]) return false;
  const [name, , , cost] = facilities[i];
  if (!post(s, -cost, name)) return false;
  s.upgrades[i] = 1;
  record(s, 'build', i);
  return true;
}
const extraRecovery = (h) => (hasTalent(h, T.recovery) ? 6 : 0);
export function advance(s, active = null) {
  const rehab = hired(s, 1);
  s.week++;
  if (s.week % 6 === 0) {
    s.book.inspected = [];
    s.book.saleTalents = ordinary.length;
    s.book.lots = {};
    s.book.booking = null;
  }
  let matured = [];
  for (let h of s.horses) {
    if (h !== active) {
      h.energy = clamp(h.energy + 18 + 12 * s.upgrades[2]);
      h.fatigue = clamp(h.fatigue - 12 - extraRecovery(h) - 6 * s.upgrades[2] - (rehab ? 5 : 0));
      h.recovering = false;
    }
    if (h.available === s.week) matured.push(h);
  }
  return matured;
}
export function rest(s, h) {
  h.energy = clamp(h.energy + 50 + 12 * s.upgrades[2]);
  h.fatigue = clamp(h.fatigue - 35 - extraRecovery(h) - 6 * s.upgrades[2] - (hired(s, 1) ? 15 : 0));
  h.recovering = false;
  record(s, 'rest', h.id);
  return advance(s, h);
}
// Every acquisition must leave a reloadable roster and another safe cursor.
// Retired horses still count toward the save limit, separate from racing stalls.
export function allocationStop(s) {
  if (s.horses.length >= maxHorses) return 'This career has reached the 5,000 horse limit.';
  if (!Number.isSafeInteger(s.lastId) || s.lastId < 27 || !Number.isSafeInteger(s.lastId + 2) ||
    s.horses.some((h) => h.id > s.lastId)) return 'No safe horse ID is available.';
  return '';
}
export function rescue(s) {
  if (!resting(s) || allocationStop(s)) return;
  const id = ++s.lastId;
  const x = initialize(horse(id, 'Haven ' + id, 'Mare', 3, 'Stalker', 'Turf', [69, 69, 66, 69], 1, 10));
  x.born = s.week - 48;
  s.horses.push(x);
  s.active = id;
  register(s, x, 'rescue');
  record(s, 'rescue');
  return x;
}
export const feeds = [
  ['Carrot', 'Carrots', 12, 3, 45],
  ['Wheat', 'Rolled oats', 25, 2, 95],
  ['Apple', 'Orchard mix', 36, 6, 175],
];
export function feed(s, h, i) {
  const [, , e, b, price] = feeds[i];
  if (s.funds < price || h.fed === s.week || retired(s, h) || h.available > s.week) return false;
  if (!post(s, -price, feeds[i][1] + ' · ' + h.name)) return false;
  h.energy = clamp(h.energy + e * (1 + s.upgrades[1]));
  h.bond = clamp(h.bond + b);
  h.fed = s.week;
  record(s, 'feed', h.id, i);
  return true;
}
export function groom(s, h, amount) {
  if (h.brushed === s.week || retired(s, h) || h.available > s.week) return false;
  if (needsRest(h)) h.recovering = true;
  h.brushed = s.week;
  h.bond = clamp(h.bond + amount);
  h.fatigue = clamp(h.fatigue - 3);
  record(s, 'groom', h.id, amount);
  return true;
}
export function stop(s, h) {
  return retired(s, h)
    ? 'Retired · Available for breeding only'
    : h.available > s.week
      ? 'Still growing'
      : needsRest(h)
        ? 'Recovery required. Rest this horse before racing or training.'
        : '';
}
export const developmentTarget = 0.7;
export const finalPoints = 32;
function finishingPoints(h) {
  const start = founderStats.get(h.id);
  if (!start) return finalPoints;
  const budget = h.limit - start.reduce((total, value) => total + value, 0);
  return round(budget * (1 - developmentTarget));
}
export const lineRate = (count) => Math.min(100, 15 + 8 * count) / 100;
export function finishingRate(s, h) {
  if (isFounder(h)) return s.week < (s.journal?.legacyTrainingWeeks ?? 0) ? 1 : 0.75;
  const inherited = h.lines.filter((n) => s.lines[n].id !== h.id);
  return lineRate(inherited.length);
}

export function workout(s, h, i, heavy, hits = 3) {
  const energy = heavy ? 30 : 15,
    load = heavy ? 20 : 8,
    k = stats[i],
    v = h[k];
  const reason =
    stop(s, h) ||
    (!h.sessions
      ? 'Finish a race with this horse to earn two drills.'
      : !spare(h)
        ? 'Development budget spent.'
        : v >= h.caps[i]
          ? 'At genetic ceiling'
          : h.energy < energy
            ? 'Needs ' + energy + ' energy'
            : '');
  const base = v < 60 ? 4 : v < 75 ? 3 : v < 85 ? 2 : v < 95 ? 1 : 0.5;
  const repeat = h.lastSkill === i ? Math.max(0.35, 1 - h.streak * 0.25) : 1;
  const recovery = h.fatigue >= 75 ? 0.38 : h.fatigue >= 50 ? 0.68 : h.fatigue >= 25 ? 0.88 : 1;
  const rate =
    base *
    maturity(s, h) *
    repeat *
    recovery *
    (heavy ? 1.32 : 1) *
    (0.37 + 0.21 * clamp(hits, 0, 3)) *
    (1 + 0.12 * s.upgrades[0]) *
    (hasTalent(h, T.learner) ? 1.12 : 1) *
    (hired(s, 0) ? 1.1 : 1);
  // The current week and the previous five form a rolling window per horse.
  const wait = h.drillWeeks.length === 2 ? Math.max(0, h.drillWeeks[0] + 6 - s.week) : 0;
  const adjusted = wait && rate > 2 ? 2 + (rate - 2) / 2 : rate;
  // Split drills crossing the threshold so timing cannot skip the slowdown.
  const ordinary = Math.max(0, spare(h) - finishingPoints(h));
  const gain = adjusted <= ordinary ? adjusted : ordinary + (adjusted - ordinary) * finishingRate(s, h);
  return {
    reason,
    energy,
    load,
    repeat,
    recovery,
    wait,
    gain: reason ? 0 : round(Math.min(spare(h), h.caps[i] - v, Math.max(0.1, gain))),
  };
}
export function train(s, h, i, heavy, hits = 3) {
  const d = workout(s, h, i, heavy, hits);
  if (d.reason || !d.gain) return null;
  h[stats[i]] = round(h[stats[i]] + d.gain);
  h.sessions--;
  h.training++;
  h.drillWeeks = [...h.drillWeeks.slice(-1), s.week];
  h.bond = clamp(h.bond + 2);
  h.energy -= d.energy;
  h.fatigue = clamp(h.fatigue + d.load);
  h.recovering = h.fatigue >= 90;
  h.streak = h.lastSkill === i ? h.streak + 1 : 1;
  h.lastSkill = i;
  record(s, 'train', h.id, i, heavy, hits);
  advance(s, h);
  return d;
}

export const kin = (a, b) =>
  [a.id, ...a.ancestors].some((id) => id === b.id || b.ancestors.includes(id));
export function pairing(a, b) {
  const close =
    a.id === b.id ||
    a.ancestors.includes(b.id) ||
    b.ancestors.includes(a.id) ||
    a.parents.some((i) => b.parents.includes(i));
  const related = kin(a, b);
  const gap = stats.reduce((v, k, i) => v + Math.abs(a.caps[i] - b.caps[i]), 0);
  const score = clamp(
    Math.round(
      57 +
        gap * 0.64 +
        (a.style !== b.style ? 9 : 1) +
        (a.curve !== b.curve ? 6 : 0) -
        (related ? 36 : 0),
    ),
    15,
    99,
  );
  const bonus = score >= 84 ? 2 : score >= 68 ? 1 : 0;
  const penalty = related ? 4 : 0;
  const forecast = stats.map((k, i) =>
    clamp(Math.round((a.caps[i] + b.caps[i]) / 2 + bonus - penalty), 70, 100),
  );
  const silver = [a, b].reduce((p, h) => p * ([...h.pair].filter((x) => x === 'r').length / 2), 1);
  const lines = [...new Set([...a.lines, ...b.lines])];
  const mutationRate = [a, b].some((h) => hasTalent(h, T.wildCard)) ? 0.12 : 0.06;
  const strongDam = hasTalent(a, T.strongBlood);
  const strongSire = hasTalent(b, T.strongBlood);
  const damChance = strongDam === strongSire ? 0.5 : strongDam ? 0.7 : 0.3;
  return { close, related, score, bonus, penalty, forecast, silver, lines, mutationRate, damChance };
}
export const secondaryChance = 0.25;
export function development(s, h) {
  const start = s.journal?.origins.find((o) => o.id === h.id)?.stats ?? founderStats.get(h.id) ?? h.startStats;
  const gains = stats.map((k, i) => (start ? Math.max(0, round(h[k] - start[i])) : 0));
  const earned = round(gains.reduce((sum, n) => sum + n, 0));
  return {
    progress: earned ? earned / round(earned + spare(h)) : 0,
    shares: gains.map((n) => (earned ? n / earned : 0)),
  };
}

export function parentalBonus(s, dam, sire) {
  const a = development(s, dam),
    b = development(s, sire);
  const mare = Math.min(1, a.progress / developmentTarget);
  const stallion = Math.min(1, b.progress / developmentTarget);
  const shared = Math.min(mare, stallion);
  // Each parent directs half of the shared points toward the skills it trained.
  const weights = stats.map((_, i) =>
    2 * ((mare + shared) * a.shares[i] + (stallion + shared) * b.shares[i]),
  );
  const total = shared === 1 ? 8 : Math.min(7, Math.round(2 * (mare + stallion) + 4 * shared));
  const skills = stats.map(() => 0);
  // Allocate whole points by largest remaining share without consuming any foal rolls.
  for (let n = 0; n < total; n++) {
    const index = weights.indexOf(Math.max(...weights));
    skills[index]++;
    weights[index]--;
  }
  return { dam: a.progress, sire: b.progress, total, skills };
}

export function feeFor(b, plan = 0) {
  return 650 + fees[studs.indexOf(b) + 1] + plans[plan][1];
}
export function breedingStop(s, a, b, plan = 0) {
  if (
    !a ||
    !b ||
    !s.horses.includes(a) ||
    ![...s.horses, ...studs].includes(b) ||
    a.sex !== 'Mare' ||
    b.sex !== 'Stallion' ||
    a.available > s.week ||
    b.available > s.week
  )
    return 'Choose mature parents.';
  const blocked = allocationStop(s);
  if (blocked) return blocked;
  if (pairing(a, b).close) return 'Parent, descendant and sibling pairings are blocked.';
  if (a.energy < 25) return 'The mare needs 25 energy. Rest her before breeding.';
  if (needsRest(a) || needsRest(b)) return 'One parent needs rest before breeding.';
  if (planStop(a, b, plan)) return planStop(a, b, plan);
  if (s.funds < feeFor(b, plan)) return 'Not enough coins. Select a different sire or earn a purse.';
  if (s.horses.filter((h) => !retired(s, h)).length >= 200) return 'All 200 racing stalls are full.';
  return '';
}
export function breed(s, a, b, name, random, plan = 0) {
  if (breedingStop(s, a, b, plan)) return null;
  // Negative stream IDs keep foal rolls separate from the auction lots.
  random ??= s.journal ? estateRandom(s, -1 - s.totals.foals) : Math.random;
  const choice = (x, y) => (random() < 0.5 ? x : y);
  const roll = (n) => Math.floor(random() * n);
  const m = pairing(a, b),
    gen = Math.max(a.generation, b.generation) + 1;
  const lines = m.lines;
  const caps = m.forecast.map((v, i) => {
    const donor = a.caps[i] > b.caps[i] ? a : b;
    return clamp(v + roll(7) - 3 + (hasTalent(donor, T.legacy) ? 2 : 0), 70, 100);
  });
  let pair = choice(...a.pair) + choice(...b.pair);
  const [, , , source, slot] = plans[plan];
  const fromDam = source ? source === 'dam' : random() < m.damChance;
  const parent = fromDam ? a : b;
  const pool = talentIds(parent);
  let ability = slot ? parent[slot] : pool.length === 1 ? pool[0] : pool[roll(pool.length)];
  let mutation = '';
  let coat = pair === 'rr' ? 6 : choice(a.color === 6 ? 2 : a.color, b.color === 6 ? 2 : b.color);
  if (random() < m.mutationRate) {
    const i = roll(4);
    caps[i] = Math.min(100, caps[i] + 4);
    if (!slot) ability = ordinary[roll(ordinary.length)];
    coat = choice(4, 7);
    mutation = 'Rare variation · ' + ['Speed', 'Stamina', 'Power', 'Agility'][i] + ' potential';
  }
  if (plan === 3) {
    pair = 'rr';
    coat = 6;
  }
  const budget = clamp(
    Math.round((a.budget + b.budget) / 2) + m.bonus * 2 + roll(7) - 2 - m.penalty * 2,
    314,
    370,
  );
  const base = caps.map((v, i) =>
    Math.min(
      v - 4,
      Math.round(v * 0.75) +
        roll(5) -
        2 +
        Math.min(6, lines.filter((n) => s.lines[n].stat === stats[i]).length * 3),
    ),
  );
  const x = horse(
    ++s.lastId,
    name,
    choice('Mare', 'Stallion'),
    coat,
    choice(a.style, b.style),
    choice(a.preferred, b.preferred),
    base,
    choice(a.blaze, b.blaze),
    choice(a.socks, b.socks),
    42,
  );
  const curve = choice(a.curve, b.curve);
  const other = talentIds(fromDam ? b : a).filter((id) => id !== ability);
  const secondary = other.length && random() < secondaryChance ? other[roll(other.length)] : null;
  initialize(x, { caps, budget, curve, ability, secondary, pair });
  while (sum(x) > x.limit) {
    const key = stats.reduce((a, b) => (x[a] > x[b] ? a : b));
    x[key]--;
  }
  if (s.totals.foals >= (s.journal?.legacyFoals ?? 0)) {
    const { skills } = parentalBonus(s, a, b);
    stats.forEach((k, i) => {
      const gain = Math.min(skills[i], caps[i] - 4 - x[k], spare(x));
      x[k] += gain;
      if (gain) x.parentBonus = (x.parentBonus ?? 0) + gain;
    });
  }
  if (slot) x.known = true;
  Object.assign(x, {
    mutation,
    lines,
    parents: [a.id, b.id],
    ancestors: [...new Set([a.id, b.id, ...a.ancestors, ...b.ancestors])],
    generation: gen,
    born: s.week + 3 - 48,
    available: s.week + 3,
    legend: a.legend || b.legend,
  });
  a.energy -= 25;
  post(s, -feeFor(b, plan), 'Breeding · ' + name);
  s.horses.push(x);
  s.totals.foals++;
  register(s, x, 'foal');
  record(s, 'breed', a.id, b.id, name, plan);
  advance(s, a);
  return x;
}
export const week = (w) => (w % 24) + 1;
export const year = (w) => Math.floor(w / 24) + 1;
export const legs = [2, 5, 6];
export function onCard(c, w) {
  const n = week(w);
  if ([0, 12].includes(c.i)) return true;
  if ([1, 3, 4, 7].includes(c.i)) return n % 2 === 0 && [1, 3, 4, 7][(n / 2 - 1) % 4] === c.i;
  if (c.i === 9) return n % 4 === 1;
  if (c.i === 10) return n % 4 === 3;
  return n === { 2: 6, 5: 12, 6: 18, 8: 24, 11: 24 }[c.i];
}
export function fixture(c, w) {
  const wet = c.surface === 'Dirt' && ((w + c.i) % 3 === 0 || c.i === 6);
  return { ...c, wet, going: wet ? 'Wet dirt' : c.surface, week: w };
}
export function requirement(s, h, c, w = s.week) {
  if (retired(s, h, w)) return 'Retired · Breeding only';
  if (w < h.available) return 'Still growing';
  if (c.i === 9 && age(s, h, w) > 3) return 'For ages 2–3 only';
  if (c.i === 10 && age(s, h, w) < 6) return 'For ages 6 and up';
  const need = { 1: 1, 2: 1, 3: 1, 4: 2, 5: 2, 6: 3, 7: 3, 8: 3, 11: 2 }[c.i] || 0;
  if (h.podiums < need)
    return (
      'Requires ' +
      need +
      ' podium' +
      (need === 1 ? '' : 's') +
      ' with ' +
      h.name +
      ' (' +
      h.podiums +
      '/' +
      need +
      ').'
    );
  if (c.i === 8 && h.graded < 1) return 'Earn a graded podium with ' + h.name + '.';
  return '';
}
export function cannotRace(s, h, c) {
  if (!c) return 'Unavailable';
  if (c.hosted) {
    const b = hosted(s);
    if (!b || b.done || b.tier + 13 !== c.i || b.title !== c.title || c.week !== s.week)
      return 'Booking closed';
    return stop(s, h) || (h.energy < 45 ? 'Feed or rest to reach 45 energy.' : '');
  }
  return !onCard(c, s.week) || (c.week != null && s.week !== c.week)
    ? 'This fixture is not running this week.'
    : requirement(s, h, c) || stop(s, h) || (h.energy < 45 ? 'Feed or rest to reach 45 energy.' : '');
}
export function card(w) {
  return courses
    .filter((c) => onCard(c, w))
    .map((c) => fixture(c, w))
    .sort((a, b) => Number(legs.includes(b.i)) - Number(legs.includes(a.i)) || b.purse - a.purse);
}
export function featured(s, h, w = s.week) {
  const list = card(w);
  return (
    list.find((c) => c.i !== 12 && c.i !== 0 && !requirement(s, h, c, w)) ||
    list.find((c) => c.i === (h.preferred === 'Dirt' ? 12 : 0))
  );
}
export function series(h, w) {
  return h.series[year(w)] || {};
}
export const milestones = [
  ['On the board', 'Place in the top three.', (s) => Object.values(s.best).some((p) => p <= 3), 'Medal'],
  ['First ribbon', 'Win a race.', (s) => s.totals.wins > 0, 'Award'],
  ['In step', 'Reach a bond of 90.', (s) => s.horses.some((h) => h.bond >= 90), 'Heart'],
  ['Homebred', 'Raise your first foal.', (s) => s.totals.foals > 0, 'Sprout'],
  [
    'Handicap hero',
    'Win on both surfaces.',
    (s) => ['Turf', 'Dirt'].every((v) => courses.some((c) => c.surface === v && s.best[c.i] === 1)),
    'Flag',
  ],
  [
    'The dynasty',
    'Win with a homebred horse.',
    (s) => s.horses.some((h) => h.generation > 1 && h.wins),
    'GitFork',
  ],
  ['Grand estate', 'Upgrade all three facilities.', (s) => s.upgrades.every((n) => n === 1), 'Castle'],
  ['Gold standard', 'Win the Heirloom Gold Cup.', (s) => s.best[8] === 1, 'Crown'],
  [
    'Clean sweep',
    'Win all nine original titles.',
    (s) => courses.slice(0, 9).every((c) => s.best[c.i] === 1),
    'Trophy',
  ],
  [
    'Triple Crown',
    'Win all three legs with one horse in one year.',
    (s) => s.horses.some((h) => h.crowns > 0),
    'Crown',
  ],
  ['Rare find', 'Breed a foal with a mutation.', (s) => s.horses.some((h) => h.mutation), 'Sparkles'],
];
export function awardMilestones(s) {
  const earned = [];
  milestones.forEach(([name, , check], i) => {
    if (!s.achieved.includes(i) && check(s)) {
      s.achieved.push(i);
      post(s, 250, 'Trophy · ' + name);
      earned.push(name);
    }
  });
  return earned;
}
const names = [
  'Jubilee',
  'Ink and Ice',
  'Hawthorn',
  'Lemon Drop',
  'Nightfall',
  'Peregrine',
  'Monarch',
  'Old Oak',
  'Windswept',
  'Lake Veil',
  'North Star',
  'Harlequin',
  'Lucky Penny',
  'Velvet Rain',
  'Red Briar',
  'River Run',
  'Marigold',
  'Stargazer',
  'Brass Key',
  'Thunder Road',
  'Pinstripe',
];
export function lineup(s, h, c) {
  const index = (s.week * 3 + s.totals.starts + 3) % 8;
  let seed = 5423 + s.week * 314 + c.i * 1161;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let others = silks.map((_, i) => i).filter((i) => i !== s.silk);
  return Array.from({ length: 8 }, (_, i) => {
    if (i === index)
      return {
        ...h,
        design: s.book.style,
        pacePenalty: pacePenalty(h),
        player: true,
        silk: s.silk,
        number: i + 1,
      };
    const id = (i + 3 * c.i + Math.floor(s.week / 3)) % names.length,
      level = c.level + roll() * 7 - 3;
    const rival = horse(
      100 + id,
      names[id],
      id % 2 ? 'Mare' : 'Stallion',
      (id * 3 + 1) % 8,
      styleNames[(id + 1) % 3],
      id % 3 === 0 ? 'Dirt' : 'Turf',
      stats.map(() => clamp(Math.round(level + roll() * 10 - 5))),
      id % 4,
      id % 14,
      54 + Math.min(8, c.i) * 4,
    );
    return { ...rival, player: false, silk: others.shift(), number: i + 1 };
  });
}
// Old careers have no authoritative action stream. Record personal facts
// only at the time of the event and never overwrite a known first date.
function legacyRecord(s, h) {
  const records = (s.book.legacyRecords ??= []);
  let row = records.find((item) => item.id === h.id);
  if (!row) {
    row = { id: h.id };
    records.push(row);
  }
  return row;
}

function flagLegacyGrade(s, h) {
  if (h.graded == null || h.graded > h.podiums) legacyRecord(s, h).gradeUnknown = true;
}

export function settle(s, h, c, place, time, activated = [], inputs = null) {
  if (cannotRace(s, h, c) || !Number.isInteger(place) || place < 1 || place > 8 || !(time > 0))
    throw Error('Invalid finish');
  const graded = place <= 3 && (c.grade.startsWith('Grade') || c.i === 8);
  if (!s.journal) {
    flagLegacyGrade(s, h);
    if (place === 1 && !h.wins) legacyRecord(s, h).firstWinWeek ??= s.week;
    if (place === 1 && c.i === 8) legacyRecord(s, h).firstCupWinWeek ??= s.week;
    if (graded) legacyRecord(s, h).gradedWeek ??= s.week;
  }
  let prize = Math.round(c.purse * [1, 0.65, 0.45, 0.33, 0.26, 0.22, 0.18, 0.15][place - 1]),
    first = !c.hosted && s.best[c.i] !== 1 && place === 1;
  if (first) prize += 250;
  let crown = false;
  if (legs.includes(c.i)) {
    const ledger = (h.series[year(s.week)] ??= {});
    ledger[c.i] = place;
    if (legs.every((id) => ledger[id] === 1)) {
      prize += 6000;
      h.crowns++;
      crown = true;
      h.legend = true;
    }
  }
  const stars = c.hosted ? honour(s, h, c, place) : 0;
  if (prize) post(s, prize, c.title + ' · ' + rank(place));
  s.totals.prizes += prize;
  h.prizes += prize;
  h.starts++;
  s.totals.starts++;
  if (place === 1) {
    h.wins++;
    s.totals.wins++;
  }
  if (place <= 3) {
    h.podiums++;
    if (graded) h.graded = (h.graded ?? 0) + 1;
  }
  const podiumBond = hasTalent(h, T.champion) ? 9 : 5;
  h.bond = clamp(h.bond + (place <= 3 ? podiumBond : 3));
  h.energy = clamp(h.energy - (hired(s, 2) ? 27 : 35));
  h.fatigue = clamp(h.fatigue + (hired(s, 2) ? 20 : 25));
  h.recovering = h.fatigue >= 90;
  const earned = Math.min(2, 3 - h.sessions);
  h.sessions += earned;
  const discoveries = talentIds(h).filter((id) => activated.includes(id) && !known(h, id));
  for (const id of discoveries) {
    if (id === h.ability) h.known = true;
    else h.secondaryKnown = true;
  }
  let pb = !c.hosted && (!s.times[c.i] || s.times[c.i] > time);
  if (pb) s.times[c.i] = time;
  if (!c.hosted) s.best[c.i] = Math.min(s.best[c.i] || 9, place);
  s.log.unshift({ title: c.title, who: h.name, place, race: c.i, time, week: s.week, prize });
  s.log = s.log.slice(0, 50);
  record(s, 'race', h.id, c.i, inputs, place, time, [...activated]);
  const grown = advance(s, h);
  s.selected = featured(s, h).i;
  return { prize, first, pb, place, time, grown, earned, discoveries, crown, stars };
}

// The estate book records all in-game spending and income, including old facilities.
export function newBook(balance = 2500, seed = Math.floor(Math.random() * 2147483646) + 1) {
  return {
    art: [],
    opening: balance,
    earned: 0,
    spent: 0,
    ledger: [],
    yearlies: {},
    staff: [0, 0, 0],
    styles: [0],
    style: 0,
    inspected: [],
    saleTalents: ordinary.length,
    lots: {},
    booking: null,
    honours: [],
    stars: 0,
    shows: 0,
    champions: 0,
    seed,
  };
}
export function post(s, amount, label) {
  if (!Number.isSafeInteger(amount) || amount === 0 || amount + s.funds < 0) return false;
  const book = s.book,
    field = amount > 0 ? 'earned' : 'spent',
    y = year(s.week);
  s.funds += amount;
  book[field] += Math.abs(amount);
  const annual = (book.yearlies[y] ??= { earned: 0, spent: 0 });
  annual[field] += Math.abs(amount);
  book.ledger.unshift({ week: s.week, label, amount, balance: s.funds });
  book.ledger.length = Math.min(80, book.ledger.length);
  return true;
}
export const crew = [
  ['Exercise rider', 'Dumbbell', 1650, 'Boost training by 10% before diminishing returns and ceilings.'],
  [
    'Physiotherapist',
    'Activity',
    1450,
    'Weekly rest removes 15 extra fatigue. Idle horses shed 5 extra each week.',
  ],
  [
    'Travelling groom',
    'HeartHandshake',
    2100,
    'After each race, spend 8 less energy and accumulate 5 less fatigue.',
  ],
];
export const hired = (s, i) => s.book.staff[i] > s.week;
export const availableJobs = (s) => 2 - crew.filter((_, i) => hired(s, i)).length;
export function hire(s, i) {
  if (
    !crew[i] ||
    hired(s, i) ||
    availableJobs(s) <= 0 ||
    !post(s, -crew[i][2], crew[i][0] + ' · 6 weeks')
  )
    return false;
  s.book.staff[i] = s.week + 6;
  record(s, 'hire', i);
  return true;
}
export const plans = [
  ['Standard pairing', 0, 'Inherited traits and rare mutations as usual.'],
  ['Dam’s primary', 2800, 'Guarantee the mare’s primary talent.', 'dam', 'ability'],
  ['Sire’s primary', 2800, 'Guarantee the stallion’s primary talent.', 'sire', 'ability'],
  ['Silver selection', 4250, 'Select two recessive coat alleles from eligible parents.'],
  ['Dam’s secondary', 2800, 'Make the mare’s secondary talent the foal’s primary.', 'dam', 'secondary'],
  ['Sire’s secondary', 2800, 'Make the stallion’s secondary talent the foal’s primary.', 'sire', 'secondary'],
];
export function planStop(a, b, p) {
  if (!plans[p]) return 'Invalid plan';
  const [, , , source, slot] = plans[p];
  if (source) {
    const parent = source === 'dam' ? a : b;
    if (parent[slot] == null) return 'This parent has no secondary talent.';
    if (!known(parent, parent[slot]) && !studs.includes(parent))
      return 'Discover this parent’s talent first.';
  }
  if (p === 3 && (!a.pair.includes('r') || !b.pair.includes('r')))
    return 'Both parents must carry silver.';
  return '';
}
export const designs = [
  {
    name: 'Rosehill',
    cost: 0,
    sky: 'golden',
    colors: ['#f6edd9', '#aa503f', '#20473d', '#c89843', '#e7ddbf'],
    text: 'Cream clapboard, brick red roof and pine doors.',
  },
  {
    name: 'Bluewater',
    cost: 4800,
    sky: 'noon',
    colors: ['#eee9cf', '#245598', '#193868', '#e4c780', '#e8efff'],
    text: 'Coastal white, glazed blue roof and brass fittings.',
    kit: ['#124aac', '#f8ddb1'],
  },
  {
    name: 'Maple Lodge',
    cost: 9500,
    sky: 'golden',
    colors: ['#8f352a', '#393138', '#423123', '#efba65', '#ecc681'],
    text: 'Rust red timber, charcoal slate and honey oak rails.',
    kit: ['#941f21', '#ffb641'],
  },
  {
    name: 'Orchid House',
    cost: 16500,
    sky: 'sunset',
    colors: ['#ede0e9', '#613975', '#522446', '#fbd18b', '#ffede7'],
    text: 'Lavender siding, plum doors and rose gardens at dusk.',
    kit: ['#562179', '#f9acdb'],
  },
  {
    name: 'Imperial Night',
    cost: 36000,
    sky: 'golden',
    colors: ['#253438', '#0b191c', '#473520', '#ffce6f', '#ad874d'],
    text: 'Dark cedar, gilded railings and gold-trimmed racing tack.',
    kit: ['#0a1619', '#ffcb52'],
    stars: 12,
  },
];
export function designStop(s, i) {
  const d = designs[i];
  return !d
    ? 'Unavailable'
    : s.book.styles.includes(i)
      ? ''
      : s.book.stars < (d.stars || 0)
        ? 'Earn ' + d.stars + ' Invitational stars'
        : s.funds < d.cost
          ? 'Need ' + money(d.cost - s.funds) + ' more coins'
          : '';
}
export function equip(s, i) {
  if (designStop(s, i)) return false;
  if (!s.book.styles.includes(i)) {
    if (!post(s, -designs[i].cost, designs[i].name + ' estate')) return false;
    s.book.styles.push(i);
  }
  s.book.style = i;
  record(s, 'equip', i);
  return true;
}
export const salePeriod = (s) => Math.floor(s.week / 6);
function estateRandom(s, id) {
  let n = (Math.imul(s.book.seed, 31) + Math.imul(id + 1, 0x9e3779b9)) >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let z = Math.imul(n ^ (n >>> 15), 1 | n);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
const firstNames = [
  'Sable',
  'High',
  'Amber',
  'West',
  'Silent',
  'Velvet',
  'Lucky',
  'Sienna',
  'Golden',
  'Sea',
  'Summer',
  'Forest',
  'Harbor',
  'Fair',
  'Briar',
  'White',
  'Royal',
  'Blazing',
  'Silver',
  'Hollow',
  'Crimson',
  'Iron',
  'Opal',
  'Lunar',
  'Misty',
];
const lastNames = [
  'Echo',
  'Canyon',
  'Promise',
  'Song',
  'Light',
  'Dawn',
  'Moon',
  'Dash',
  'Pine',
  'Comet',
  'Ridge',
  'Lane',
  'Star',
  'Story',
  'Mist',
  'River',
  'Belle',
  'Cloud',
  'Quest',
  'Lake',
  'Pearl',
  'Lily',
  'Wave',
  'Crest',
  'Charm',
  'Fable',
  'Vale',
  'Ghost',
  'King',
  'Sky',
  'Reign',
];
export const tiers = ['Prospect', 'Select', 'Premier'];
export function lot(s, i) {
  if (!Number.isInteger(i) || i < 0 || i > 2) return null;
  const id = salePeriod(s) * 3 + i,
    random = estateRandom(s, id),
    roll = (m) => Math.floor(random() * m);
  const head = ((s.book.seed % 25) + id * 7) % 25,
    tail = ((s.book.seed % 31) + id * 13) % 31;
  const name = firstNames[head] + ' ' + lastNames[tail];
  const specialty = (s.book.seed + id) % 4;
  const caps = stats.map((_, k) => (k === specialty ? 95 + i + roll(4) : 80 + 4 * i + roll(9)));
  const skill = caps.map((v, k) => Math.min(v - 7, Math.floor(v * 0.72) + 2 * i + roll(5)));
  const color = i === 2 ? [4, 6, 7][roll(3)] : roll(6),
    sex = id % 2 ? 'Stallion' : 'Mare';
  const x = horse(
    -1 - id,
    name,
    sex,
    color,
    styleNames[roll(3)],
    roll(2) ? 'Turf' : 'Dirt',
    skill,
    1 + roll(3),
    roll(16),
    30,
  );
  // Keep the original ten-talent draw for a sale already in progress on upgrade.
  const ability = ordinary[roll(s.book.saleTalents ?? 10)];
  initialize(x, {
    caps,
    budget: [329, 344, 357][i] + roll(8),
    curve: ['Early', 'Late', 'Balanced', 'Enduring'][roll(4)],
    ability,
    pair: color === 6 ? 'rr' : roll(3) ? 'Rr' : 'RR',
  });
  const reserve = [3200, 7800, 16800][i] + 100 * roll([9, 23, 45][i]),
    step = [100, 250, 500][i];
  const top = reserve + step * 11,
    rival = reserve + step * (roll(12) - 1);
  return {
    id,
    i,
    x,
    reserve,
    step,
    top,
    rival,
    specialty,
    scouted: s.book.inspected.includes(id),
    sold: s.book.lots[id],
  };
}
export function inspect(s, id) {
  const l = lot(s, id % 3);
  if (!l || l.id !== id || l.sold || l.scouted || !post(s, -350, 'Inspection · ' + l.x.name))
    return false;
  s.book.inspected.push(id);
  record(s, 'inspect', id);
  return true;
}
export function bid(s, id, maximum) {
  const l = lot(s, id % 3);
  if (
    !l ||
    l.id !== id ||
    l.sold ||
    !Number.isSafeInteger(maximum) ||
    maximum > s.funds ||
    maximum < l.reserve ||
    maximum > l.top ||
    (maximum - l.reserve) % l.step !== 0 ||
    s.horses.filter((x) => !retired(s, x)).length >= 200
  )
    return null;
  const won = maximum > l.rival,
    price = won ? Math.max(l.reserve, l.rival + l.step) : Math.min(l.rival, maximum + l.step);
  if (won) {
    if (allocationStop(s) || !post(s, -price, 'Purchase · ' + l.x.name)) return null;
    const x = l.x;
    x.id = ++s.lastId;
    x.born = s.week - 48;
    x.available = s.week;
    x.known = x.known || l.scouted;
    x.auction = price;
    if (s.horses.some((h) => h.name === x.name)) x.name = x.name.split(' ')[0] + ' ' + x.id;
    s.horses.push(x);
    s.active = x.id;
    register(s, x, 'auction');
  }
  record(s, 'bid', id, maximum);
  return (s.book.lots[id] = { won, price, horse: won ? l.x.id : null });
}
export const shows = [
  ['District', 3500, 72, 1, 'Bronze'],
  ['National', 8500, 83, 2, 'Silver'],
  ['World', 18000, 93, 4, 'Gold'],
];
export function showCourse(s, tier, title) {
  const j = (salePeriod(s) + tier) % 3,
    template = courses[[0, 4, 5][j]];
  const c = {
    ...template,
    i: 13 + tier,
    title,
    level: shows[tier][2],
    grade: shows[tier][0],
    purse: 0,
    hosted: true,
    light: ['noon', 'golden', 'sunset'][tier],
    distance: [
      [800, 1000, 1200],
      [1200, 1400, 1600],
      [1600, 1800, 2000],
    ][tier][j],
  };
  return fixture(c, s.week);
}
export const hosted = (s) => (s.book.booking?.period === salePeriod(s) ? s.book.booking : null);
export function commission(s, h, tier, title) {
  if (
    !shows[tier] ||
    hosted(s) ||
    !s.horses.includes(h) ||
    stop(s, h) ||
    h.energy < 45 ||
    !title ||
    title.length > 22 ||
    !/^[a-z0-9 '-]+$/i.test(title)
  )
    return false;
  if (!post(s, -shows[tier][1], 'Hosting · ' + title)) return false;
  s.book.booking = { period: salePeriod(s), title, tier, done: false };
  record(s, 'commission', h.id, tier, title);
  return true;
}
export function meeting(s, i) {
  if (i < 13) return fixture(courses[i], s.week);
  const b = hosted(s);
  return b && !b.done && b.tier + 13 === i ? showCourse(s, b.tier, b.title) : null;
}
function honour(s, h, c, place) {
  const tier = c.i - 13,
    stars = shows[tier][3] * (place === 1 ? 3 : place <= 3 ? 2 : 1);
  s.book.stars += stars;
  s.book.shows++;
  if (place === 1) s.book.champions++;
  s.book.booking.done = true;
  s.book.honours.unshift({
    title: c.title,
    tier,
    week: s.week,
    stars,
    place,
    name: h.name,
    venue: c.venue,
  });
  s.book.honours.length = Math.min(s.book.honours.length, 36);
  return stars;
}

export const metals = [
  ['Foundry bronze', 15000, 0, 0xc78343],
  ['Sterling silver', 35000, 12, 0xd6e1ef],
  ['Burnished gold', 75000, 30, 0xf2ac3d],
];
export function artStop(s, h, metal) {
  const m = metals[metal];
  if (!m || !s.horses.includes(h) || h.available > s.week) return 'Horse unavailable';
  if (s.book.art.some((a) => a.horse === h.id && a.metal === metal)) return 'Owned';
  if (!retired(s, h) && h.wins < 3) return 'Requires retirement or 3 victories';
  if (s.book.stars < m[2]) return 'Requires ' + m[2] + ' Invitational stars';
  if (s.funds < m[1]) return 'Need ' + money(m[1] - s.funds) + ' more coins';
  return '';
}
export function cast(s, h, metal) {
  if (artStop(s, h, metal) || !post(s, -metals[metal][1], metals[metal][0] + ' · ' + h.name))
    return false;
  s.book.art.push({ horse: h.id, metal, name: h.name, wins: h.wins, starts: h.starts, week: s.week });
  record(s, 'cast', h.id, metal);
  return true;
}

// A display is a one-time debit with no weekly action or random draw.
// A journal remains on its original rules until the first successful order.
export function archive(s, slot, kind, subjectId, founderId) {
  if (arguments.length !== 5) return false;
  const quote = archiveQuote(s, slot, kind, subjectId, founderId);
  if (!quote.ok || !post(s, -quote.price, slot ? 'Archive bay' : 'Archive wing')) return false;
  (s.book.archive ??= []).push(quote.entry);
  if (!slot && s.journal) s.journal.rules = ARCHIVE_RULES;
  record(s, 'archive', slot, kind, subjectId, founderId);
  return true;
}

// Do not call the ordinary browser save path for a permanent purchase.
// The UI replaces the live career only after a successful single storage write.
const superseded = new WeakSet();
export function persistArchive(s, quote) {
  const failed = (reason) => ({ ok: false, reason });
  const stale = failed('This review has changed. Review the display again.');
  if (!quote?.ok || quote.career !== s || superseded.has(s)) return stale;
  try {
    const { entry, slot } = quote;
    const order = [slot, entry.kind, entry.subject.id, entry.founder?.id ?? null];
    const current = archiveQuote(s, ...order);
    if (!current.ok || current.price !== quote.price || current.balance !== quote.balance ||
        JSON.stringify(current.entry) !== JSON.stringify(entry)) return stale;
    const staged = JSON.parse(JSON.stringify(s));
    if (!archive(staged, ...order)) return stale;
    const earned = awardMilestones(staged);
    const json = JSON.stringify(staged);
    if (new TextEncoder().encode(json).length > maxSaveBytes)
      return failed('The new save would exceed 16 MiB. No coins were spent.');
    const career = validated(JSON.parse(json));
    const problem = writeSave(career, s);
    if (problem) return failed(problem + ' No coins were spent.');
    superseded.add(s);
    return { ok: true, career, earned };
  } catch {
    return failed('Could not validate the new save. No coins were spent.');
  }
}
