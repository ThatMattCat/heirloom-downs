import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from './src/career.js';
import { familyRecords, gradeEvidence } from './src/family.js';
import { makeRace, ride, finishRace } from './src/race-record.js';
import { verifyCareer } from './src/verification.js';

const fixture = (key) => JSON.parse(readFileSync(new URL('./tools/fixtures/family/' + key + '.json', import.meta.url)));
const reload = (s) => G.validated(JSON.parse(JSON.stringify(s)));
function replay(s) {
  const result = verifyCareer(JSON.parse(JSON.stringify(s)));
  assert.equal(result.status, 'Verified', result.reason);
  assert.deepEqual(result.career, s);
  return result.career;
}

function unchanged(s, ...orders) {
  const before = structuredClone(s);
  for (const order of orders) {
    assert.equal(G.archiveQuote(s, ...order).ok, false, JSON.stringify(order));
    assert.equal(G.archive(s, ...order), false, JSON.stringify(order));
    assert.deepEqual(s, before);
  }
}

// Arithmetic tests deliberately isolate counters and exact prices. Only
// careers with engine-recorded controls are used for successful verification.
function ready(balance) {
  const s = G.newSave(1, 2, 7);
  const child = G.breed(s, ...s.horses, 'New Star');
  G.awardMilestones(s);
  while (s.week < child.available) G.rest(s, s.horses[0]);
  G.settle(s, child, G.meeting(s, 0), 1, 53);
  Object.assign(s.horses[1], { starts: 4, podiums: 3, graded: 1 });
  G.awardMilestones(s);
  for (let i = 0; i < 80; i++) G.post(s, 1, 'Rollover');
  G.post(s, balance - s.funds, 'Test balance');
  return s;
}

test('Archive charges only the quoted slot, includes the first display and preserves every racing input', () => {
  const s = ready(14999), family = [0, 'family', 31, 1], next = [1, 'family', 31, 2];
  const quote = G.archiveQuote(s, ...family);
  assert.equal(quote.price, 15000);
  assert.equal(quote.entry.subject.name, 'New Star');
  unchanged(s, family, [0, 'racing', 1, null]);
  assert.equal(s.journal.rules, 3);
  assert.ok(!Object.hasOwn(s.book, 'archive'));
  G.post(s, 1, 'Exact price');
  const before = structuredClone(s);
  assert.ok(G.archive(s, ...family));
  assert.deepEqual(G.awardMilestones(s), []);
  assert.equal(s.journal.rules, 4);
  assert.deepEqual(s.journal.actions.at(-1), ['archive', ...family]);
  assert.equal(s.funds, 0);
  assert.equal(s.book.spent - before.book.spent, 15000);
  assert.equal(s.book.yearlies[1].spent - before.book.yearlies[1].spent, 15000);
  assert.equal(s.book.ledger.length, 80);
  assert.deepEqual(s.book.ledger[0], { week: s.week, label: 'Archive wing', amount: -15000, balance: 0 });
  assert.deepEqual(s.book.archive, [quote.entry]);
  for (const field of ['art', 'seed', 'stars', 'staff', 'lots']) assert.deepEqual(s.book[field], before.book[field]);
  for (const field of ['horses', 'achieved', 'upgrades', 'week', 'selected', 'active', 'best', 'log', 'totals'])
    assert.deepEqual(s[field], before[field]);
  assert.deepEqual(G.lot(s, 2), G.lot(before, 2));
  G.post(s, 4999, 'Below second price');
  unchanged(s, family, next);
  G.post(s, 1, 'Exact second price');
  assert.equal(G.archiveQuote(s, ...next).price, 5000);
  assert.ok(G.archive(s, ...next));
  assert.equal(s.funds, 0);
  assert.equal(s.book.spent - before.book.spent, 20000);
  assert.equal(s.book.yearlies[1].spent - before.book.yearlies[1].spent, 20000);
  assert.deepEqual(s.book.ledger[0], { week: s.week, label: 'Archive bay', amount: -5000, balance: 0 });
  assert.deepEqual(reload(s), s);
});

test('Malformed orders, duplicates, missing evidence and stale confirmations have no effects', () => {
  const s = ready(40000);
  const first = [0, 'racing', 2, null];
  unchanged(s,
    [0, 'racing', 2], [...first, 5], [0, 'racing', 2, 0], [0, 'racing', 2, undefined],
    [1, 'racing', 2, null], ['0', 'racing', 2, null], [-1, 'racing', 2, null], [0, 'race', 2, null],
    [0, 'racing', 1, null], [0, 'racing', 31, null], [0, 'family', 31, 31], [0, 'family', 31, 21],
    [0, 'family', 31, null], [0, 'family', 2, 1], [0, 'family', 2, 31],
    ...[0, -2, 1.1, Number.MAX_SAFE_INTEGER + 1, '2', {}, 22, 38].map(id => [0, 'racing', id, null]));
  const runner = s.horses[1];
  const before = structuredClone(runner);
  for (const changes of [
    { available: s.week + 1 }, { name: '<bad>' }, { name: 'x'.repeat(101) }, { name: '' },
    { starts: 2 }, { wins: 4 }, { graded: 4 }, { podiums: 2 }, { graded: 0 },
  ]) {
    Object.assign(runner, changes);
    unchanged(s, first);
    Object.assign(runner, before);
  }
  runner.name = 'A Very Long Generated Horse Name';
  assert.ok(G.archive(s, ...first));
  assert.deepEqual(reload(s), s);
  unchanged(s, first, [1, 'racing', 2, null], [0, 'family', 31, 1]);
  assert.ok(G.archive(s, 1, 'family', 31, 1));
  unchanged(s, [2, 'family', 31, 1]);
  assert.ok(G.archive(s, 2, 'family', 31, 2));
  assert.equal(s.funds, 15000);
});

test('Storage failure, oversized UTF-8, validation errors and retries stage one permanent order', (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  const original = JSON.stringify(ready(22000));
  let writes = 0, fail = true, saved = original;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => key === G.KEY ? saved : null,
    setItem(key, data) {
      writes++;
      if (fail) throw Error('quota');
      assert.equal(key, G.KEY);
      saved = data;
    },
  } });
  const s = G.load(), order = [0, 'family', 31, 1];
  const quote = G.archiveQuote(s, ...order);
  assert.ok(quote.ok);
  assert.equal(G.persistArchive(structuredClone(s), quote).ok, false);
  assert.equal(G.persistArchive(s, { ...quote, price: 1 }).ok, false);
  s.funds--;
  assert.equal(G.persistArchive(s, quote).ok, false);
  s.funds++;
  G.rename(s, s.horses[0], 'New Name');
  assert.equal(G.persistArchive(s, quote).ok, false);
  const review = G.archiveQuote(s, ...order);
  s.horses[0].energy = -1;
  assert.equal(G.persistArchive(s, review).ok, false);
  s.horses[0].energy = 100;
  s.padding = Array(56000).fill('馬'.repeat(100));
  assert.match(G.persistArchive(s, review).reason, /16 MiB/);
  delete s.padding;
  assert.equal(writes, 0);
  const before = structuredClone(s);
  assert.equal(G.persistArchive(s, review).ok, false);
  assert.equal(writes, 1);
  assert.equal(saved, original);
  assert.deepEqual(s, before);
  fail = false;
  const done = G.persistArchive(s, review);
  assert.ok(done.ok, done.reason);
  assert.deepEqual(done.career, JSON.parse(saved));
  assert.equal(done.career.funds, 7000);
  assert.equal(done.career.book.archive[0].founder.name, 'New Name');
  assert.deepEqual(s, before);
  assert.equal(G.persistArchive(done.career, review).ok, false);
  assert.equal(G.persistArchive(s, review).ok, false);
  assert.equal(writes, 2);
});

test('Rules 4 replays same-week renames, multiple displays and retired horses, never copying a claim', () => {
  const s = reload(fixture('graded'));
  const [dam, sire, heir] = s.horses;
  assert.ok(G.retired(s, sire));
  const old = s.journal.actions.length;
  for (const action of [
    () => G.rename(s, heir, 'Heir at Purchase'),
    () => G.archive(s, 0, 'family', heir.id, dam.id),
    () => G.rename(s, heir, 'Heir Renamed'),
    () => G.archive(s, 1, 'racing', heir.id, null),
    () => G.archive(s, 2, 'family', heir.id, sire.id),
    () => G.archive(s, 3, 'racing', sire.id, null),
    () => G.rename(s, sire, 'Retired'),
  ]) {
    assert.ok(action());
    G.awardMilestones(s);
  }
  while (!G.retired(s, heir)) G.rest(s, heir);
  const restored = replay(reload(s));
  assert.deepEqual(restored.book.archive.map(e => e.subject.name),
    ['Heir at Purchase', 'Heir Renamed', 'Heir Renamed', 'Midnight']);
  assert.equal(restored.book.archive[0].founder.id, dam.id);
  assert.equal(restored.journal.actions[old + 1][1], 0);
  for (const edit of [
    x => x.journal.rules = 3,
    x => x.journal.rules = 5,
    x => x.journal.legacyFoals = 1,
    x => x.journal.actions.splice(old + 1, 1),
    x => x.journal.actions[old + 1][1] = 1,
    x => x.journal.actions[old + 1][3] = 2,
    x => x.journal.actions[old + 1].push(15000),
    x => x.journal.actions.unshift(...x.journal.actions.splice(old + 1, 1)),
    x => x.journal.actions.splice(old, 2, x.journal.actions[old + 1], x.journal.actions[old]),
    x => x.journal.origins[2].name = 'Different',
    x => x.book.archive[0].subject.name = 'Different',
    x => x.book.archive[0].week--,
    x => x.book.ledger[0].amount++,
    x => x.funds++,
    x => x.book.spent--,
  ]) {
    const copy = structuredClone(s);
    edit(copy);
    assert.equal(verifyCareer(copy).status, 'Unverified', edit.toString());
  }
});

function recordedWinBudget(s) {
  const [dam, sire] = s.horses;
  const heir = s.horses[2] || G.breed(s, dam, sire, 'Hero');
  G.awardMilestones(s);
  while (s.funds < 22000 || !heir.wins) {
    assert.ok(s.week < 95);
    const c = G.meeting(s, 0);
    const runner = [heir, dam, sire].find(h => !G.cannotRace(s, h, c) && h.energy >= 80 && h.fatigue < 38);
    if (!runner) G.rest(s, dam);
    else {
      const race = makeRace(s, runner, c);
      while (race.sim.player.finish === null) {
        assert.ok(race.steps < 60 * 230);
        ride(race, { up: true, burst: [310, 1110, 2190].includes(race.steps) });
      }
      finishRace(s, runner, race);
    }
    G.awardMilestones(s);
  }
  return heir;
}

test('A pre-bonus birth cannot occur after the change to rules 3 training', () => {
  const s = G.newSave(1, 2, 1);
  G.rest(s, s.horses[0]);
  const foal = G.breed(s, ...s.horses, 'Bright');
  assert.equal(foal.parentBonus, undefined);
  G.awardMilestones(s);
  replay(s);
  s.journal.legacyFoals = 1;
  assert.equal(verifyCareer(s).status, 'Unverified');
  const old = structuredClone(s);
  old.journal.rules = 2;
  const upgraded = verifyCareer(old);
  assert.equal(upgraded.status, 'Verified');
  assert.equal(upgraded.career.journal.legacyFoals, 1);
  assert.equal(upgraded.career.journal.legacyTrainingWeeks, 2);
  s.journal.legacyTrainingWeeks = 1;
  assert.equal(verifyCareer(s).status, 'Unverified');
  s.journal.legacyTrainingWeeks = 2;
  replay(s);
});

test('The rules 1 and 2 cutoffs survive commission, another workout and the next birth', () => {
  for (const rules of [1, 2]) {
    const s = reload(fixture('rules' + rules));
    assert.deepEqual(reload(s), s);
    const [dam, sire] = s.horses;
    const heir = recordedWinBudget(s);
    const week = s.week, foals = s.totals.foals;
    assert.ok(G.archive(s, 0, 'family', heir.id, dam.id));
    G.awardMilestones(s);
    G.rest(s, dam);
    assert.equal(G.train(s, dam, 1, false).gain, rules === 1 ? 2.3 : 1.5);
    G.awardMilestones(s);
    G.rest(s, dam);
    assert.equal(G.breed(s, dam, sire, 'After').parentBonus, rules);
    G.awardMilestones(s);
    const { journal } = replay(s);
    assert.equal(journal.rules, 4);
    assert.equal(journal.legacyTrainingWeeks, rules === 1 ? 5 : 37);
    assert.equal(journal.legacyFoals, rules === 1 ? 1 : undefined);
    for (const [key, invalid] of [['legacyTrainingWeeks', week + 1], ['legacyFoals', foals + 1]]) {
      const copy = structuredClone(s);
      copy.journal[key] = invalid;
      assert.equal(verifyCareer(copy).status, 'Unverified');
    }
  }
});

test('Persisted bays have exact fields, supported counters and unique, chronological identities', () => {
  const s = ready(40000);
  assert.ok(G.archive(s, 0, 'family', 31, 1));
  G.rest(s, s.horses[0]);
  assert.ok(G.archive(s, 1, 'family', 31, 2));
  assert.ok(G.archive(s, 2, 'racing', 2, null));
  assert.deepEqual(reload(s), s);
  for (const edit of [
    x => x.book.archive = null,
    x => x.book.archive = [],
    x => x.book.archive[0].price = 0,
    x => x.book.archive[1].subject.ability = 2,
    x => delete x.book.archive[0].subject.graded,
    x => x.book.archive[0].subject.graded = null,
    x => x.book.archive[0].subject.starts = 0,
    x => x.book.archive[0].subject.podiums = -1,
    x => x.book.archive[0].subject.wins = 2,
    x => x.book.archive[0].subject.graded = 2,
    x => x.book.archive[0].subject.name = 'unsafe<>',
    x => x.book.archive[0].subject.name = 'a'.repeat(101),
    x => x.book.archive[0].subject.id = 21,
    x => x.book.archive[2].subject.podiums = 2,
    x => x.book.archive[2].subject.graded = 0,
    x => x.book.archive[1].week = x.week + 1,
    x => x.book.archive[1].week = -1,
    x => x.book.archive[1].week = x.book.archive[0].week - 1,
    x => x.book.archive[2].founder = x.book.archive[0].founder,
    x => x.book.archive[1].kind = 'other',
    x => x.book.legacyRecords = [{ id: 1, gradeUnknown: true }],
    x => {
      x.book.archive[1].founder = x.book.archive[0].founder;
      x.journal.actions.filter(a => a[0] === 'archive')[1][4] = 1;
    },
  ]) {
    const broken = structuredClone(s);
    edit(broken);
    assert.throws(() => G.validated(broken), edit.toString());
  }
  const unowned = ready(20000);
  unowned.journal.rules = 4;
  assert.throws(() => G.validated(unowned));
  unowned.journal.rules = 3;
  unowned.journal.actions.push(['archive', 0, 'family', 31, 1]);
  assert.throws(() => G.validated(unowned));
});

test('Orders reject malformed annual accounts and preserve spending evidence across year and ledger rollovers', () => {
  const order = [0, 'family', 31, 1];
  for (const row of [null, 1, {}, { earned: 0 }, { spent: -1, earned: 0 },
    { spent: Number.MAX_SAFE_INTEGER, earned: 0 }, { spent: 0, earned: null }]) {
    const s = reload(fixture('graded'));
    s.book.yearlies[G.year(s.week)] = row;
    unchanged(s, order);
    if (row?.spent !== Number.MAX_SAFE_INTEGER) assert.throws(() => reload(s), /annual accounts/);
  }
  const s = reload(fixture('graded'));
  assert.ok(G.archive(s, ...order));
  while (s.week < 120) G.rest(s, s.horses[0]);
  assert.ok(G.archive(s, 1, 'family', 31, 2));
  assert.ok(G.archive(s, 2, 'racing', 31, null));
  for (let i = 0; i < 80; i++) G.post(s, 1, 'Rollover');
  assert.deepEqual(reload(s), s);
  for (const change of [
    x => x.book.yearlies[5].spent = 14999,
    x => x.book.yearlies[6].spent = 9999,
    x => x.book.spent = 24999,
    x => delete x.book.yearlies[6].spent,
    x => x.book.archive[0].week--,
  ]) {
    const copy = structuredClone(s);
    change(copy);
    assert.throws(() => G.validated(copy), change.toString());
  }
});

test('Two same-week plaques cannot gain a podium without another start', () => {
  const s = reload(fixture('graded'));
  assert.ok(G.archive(s, 0, 'family', 31, 1));
  assert.ok(G.archive(s, 1, 'racing', 31, null));
  G.settle(s, s.horses[2], G.meeting(s, 0), 8, 55);
  const copy = reload(s);
  copy.book.archive[0].subject.podiums--;
  assert.throws(() => G.validated(copy), /Inconsistent inscriptions/);
});

test('New Legacy evidence agrees with the shared calendar, lifetime record and earlier plaques', () => {
  const s = reload(fixture('legacy4')), [dam, sire] = s.horses;
  G.post(s, 20000, 'Legacy budget');
  G.settle(s, dam, G.meeting(s, 0), 1, 55);
  G.settle(s, dam, G.meeting(s, 1), 2, 95);
  G.rest(s, dam);
  G.settle(s, dam, G.meeting(s, 0), 2, 55);
  assert.ok(G.archive(s, 0, 'racing', dam.id, null));
  G.settle(s, sire, G.meeting(s, 0), 1, 55);
  while (s.week < 23) G.rest(s, dam);
  G.settle(s, dam, G.meeting(s, 8), 1, 140);
  assert.deepEqual(reload(s), s);
  for (const change of [
    (x, records) => records[1].firstWinWeek = 1,
    (x, records) => records[0].firstWinWeek = 6,
    x => x.horses[0].wins = 1,
    x => x.horses[0].graded = 1,
    x => x.horses[0].podiums = 3,
  ]) {
    const copy = structuredClone(s);
    change(copy, copy.book.legacyRecords);
    assert.throws(() => G.validated(copy), /Legacy/, change.toString());
  }
});

test('Legacy grades stay uncertain until new personal evidence and never become a journal', () => {
  for (let version = 1; version <= 4; version++) {
    const raw = fixture('legacy' + version);
    if (version === 1) raw.log.push({ who: 'Copper Sky', race: 2, place: 1 });
    else if (version === 2) delete raw.horses[0].graded;
    else raw.horses[0].graded = 1;
    const s = reload(raw), [dam, sire] = s.horses;
    assert.deepEqual(reload(s), s);
    assert.equal(s.version, 4);
    assert.deepEqual(gradeEvidence(s, dam), { gradeUnknown: true, graded: null });
    assert.equal(familyRecords(s).facts.get(dam.id).firstWin, null);
    G.post(s, 26000, 'Legacy budget');
    const child = G.breed(s, dam, sire, 'Legacy Foal', () => 0.33);
    while (s.week < child.available) G.rest(s, dam);
    G.settle(s, child, G.meeting(s, 0), 1, 55);
    assert.ok(G.archive(s, 0, 'family', child.id, dam.id));
    assert.equal(s.book.archive[0].founder.graded, null);
    for (let i = 0; i < 3; i++) {
      G.settle(s, dam, G.meeting(s, 0), 1, 55);
      G.rest(s, dam);
    }
    assert.equal(dam.podiums, 3);
    assert.ok(G.foundLine(s, dam, 'speed', 'Sky Line'));
    assert.deepEqual(gradeEvidence(reload(s), dam), { gradeUnknown: true, graded: null });
    unchanged(s, [1, 'racing', dam.id, null]);
    while (s.week < 13) G.rest(s, dam);
    G.settle(s, dam, G.meeting(s, 4), 3, 100);
    assert.deepEqual(gradeEvidence(s, dam), { gradeUnknown: true, graded: 1 });
    assert.ok(G.archive(s, 1, 'racing', dam.id, null));
    assert.equal(s.book.archive[1].subject.graded, 1);
    assert.equal(familyRecords(s).facts.get(dam.id).champion, false);
    while (s.week < 23) G.rest(s, dam);
    G.settle(s, dam, G.meeting(s, 8), 1, 110);
    assert.ok(G.rename(s, dam, 'Late Rename'));
    const again = reload(s);
    const facts = familyRecords(again).facts;
    assert.equal(facts.get(child.id).firstWin.week, 3);
    assert.equal(facts.get(dam.id).firstWin.week, 4);
    assert.equal(facts.get(dam.id).lineWeek, 10);
    assert.equal(facts.get(dam.id).cups[0].week, 23);
    assert.equal(facts.get(dam.id).champion, true);
    assert.equal(facts.get(sire.id).champion, false);
    assert.equal(again.book.archive[0].founder.name, 'Copper Sky');
    assert.equal(again.book.archive[0].founder.graded, null);
    assert.equal(again.book.archive[1].subject.graded, 1);
    assert.deepEqual(again, s);
    assert.ok(!Object.hasOwn(again, 'journal'));
    assert.equal(verifyCareer(again).status, 'Legacy');
    for (const edit of [
      r => r.push(r[0]), r => r[0].id = 21, r => r[0].gradeUnknown = false,
      r => r[0].firstCupWinWeek = 22, r => r[0].firstWinWeek = -1, r => r[0].lineWeek = 25,
      r => r[0].gradedWeek = 0, r => r[0].name = 'Different', r => delete r[0].gradedWeek,
      r => r.push({ id: sire.id, firstWinWeek: 1 }), r => r.push({ id: sire.id, lineWeek: 0 }),
    ]) {
      const broken = structuredClone(again);
      edit(broken.book.legacyRecords);
      assert.throws(() => G.validated(broken), edit.toString());
    }
  }
});

test('A stale tab cannot erase a newer order through a second confirmation, ordinary save or replacement', (t) => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else delete globalThis.localStorage;
  });
  let bytes = JSON.stringify(fixture('graded'), null, 2), writes = 0;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => key === G.KEY ? bytes : null,
    setItem(key, json) {
      assert.equal(key, G.KEY);
      bytes = json;
      writes++;
    },
  } });
  const left = G.load(), right = G.load();
  const stale = G.archiveQuote(left, 0, 'family', 31, 1);
  const placed = G.persistArchive(right, G.archiveQuote(right, 0, 'family', 31, 2));
  assert.ok(placed.ok, placed.reason);
  const committed = bytes;
  assert.match(G.persistArchive(left, stale).reason, /another tab/);
  assert.equal(G.store(left), false);
  assert.equal(G.store(G.newSave(), left), false);
  assert.equal(bytes, committed);
  assert.equal(writes, 1);
  assert.equal(left.book.archive, undefined);
  const current = placed.career;
  assert.ok(G.store(current));
  assert.ok(G.persistArchive(current, G.archiveQuote(current, 1, 'racing', 31, null)).ok);
  assert.equal(G.load().book.archive.length, 2);
  assert.equal(writes, 3);
});

test('An empty or unsaved tab cannot replace a career saved later in another tab', (t) => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else delete globalThis.localStorage;
  });
  let bytes = null, writes = 0, full = true;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => key === G.KEY ? bytes : null,
    setItem(key, json) {
      assert.equal(key, G.KEY);
      if (full) throw Error('quota');
      bytes = json;
      writes++;
    },
  } });
  assert.equal(G.load(), null);
  const unsaved = reload(fixture('graded'));
  const quote = G.archiveQuote(unsaved, 0, 'family', 31, 1);
  assert.ok(quote.ok);
  assert.equal(G.store(unsaved), false);
  full = false;
  const other = reload(fixture('graded'));
  assert.ok(G.store(other));
  const placed = G.persistArchive(other, G.archiveQuote(other, 0, 'family', 31, 2));
  assert.ok(placed.ok);
  const committed = bytes;
  assert.equal(G.store(G.newSave()), false);
  assert.equal(G.store(unsaved), false);
  assert.equal(G.store(G.newSave(), unsaved), false);
  assert.match(G.persistArchive(unsaved, quote).reason, /another tab/);
  assert.equal(bytes, committed);
  assert.equal(writes, 2);
  assert.ok(G.store(G.newSave(), G.load()));
  assert.equal(writes, 3);
});
