import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as G from './src/career.js';
import { verifyCareer } from './src/verification.js';
import { familyRecords, validateFamily, eligibility } from './src/family.js';
import { familyView, profileOrigin } from './src/family-ui.js';
import { matrix } from './tools/economy/matrix.mjs';

const raw = name => readFileSync(new URL('./tools/fixtures/family/' + name + '.json', import.meta.url));
const fixture = name => JSON.parse(raw(name));

test('Frozen pre-archive exports keep exact hashes, normalized state and replay status', () => {
  for (const [name, ref] of Object.entries(fixture('manifest').cases)) {
    assert.equal(createHash('sha256').update(raw(name)).digest('hex'), ref.sha256);
    const s = fixture(name);
    const replay = verifyCareer(s);
    assert.equal(replay.status, ref.status, name + ' ' + replay.reason);
    const loaded = G.validated(structuredClone(s));
    if (ref.status === 'Verified') {
      assert.deepEqual(loaded, replay.career);
      if (s.journal.rules === 3) assert.deepEqual(s, loaded);
    } else assert.equal(loaded.journal, undefined);
    assert.equal(loaded.book.archive, undefined);
    const prior = JSON.stringify(loaded);
    validateFamily(loaded);
    const records = familyRecords(loaded);
    for (const h of loaded.horses) records.choices(h.id);
    assert.equal(JSON.stringify(loaded), prior);
    assert.equal(JSON.stringify(G.validated(JSON.parse(prior))), prior);
  }
});

test('Founders use provenance, never a name, generation or roster position', () => {
  for (const { mare, stallion } of matrix({ seeds: [1], policies: ['casual'], collecting: ['off'] })) {
    const s = G.newSave(mare, stallion, 1);
    s.horses.reverse();
    assert.deepEqual([...familyRecords(s).founders], [stallion, mare]);
    s.journal.origins[0].source = 'rescue';
    assert.equal(familyRecords(s).founders.has(mare), false);
  }
  const old = fixture('legacy4');
  assert.equal(familyRecords(old).founders.size, 3);
  old.horses[0].auction = 3500;
  old.horses[2].color = 0;
  assert.deepEqual([...familyRecords(old).founders], [2]);
  const s = G.newSave(1, 2, 1);
  s.funds = 50000;
  const lot = G.lot(s, 1);
  G.bid(s, lot.id, lot.top);
  s.week = 500;
  const rescued = G.rescue(s);
  const { facts, founders } = familyRecords(s);
  assert.equal(facts.get(31).source, 'auction');
  assert.equal(facts.get(rescued.id).source, 'rescue');
  assert.equal(founders.size, 2);
});

test('Profiles distinguish estate founders, purchases, rescues and uncertain Legacy stock', () => {
  const s = G.newSave(4, 12, 177);
  s.funds = 50000;
  const lot = G.lot(s, 1);
  assert.ok(G.bid(s, lot.id, lot.top).won);
  s.week = 300;
  const rescued = G.rescue(s);
  assert.ok(rescued);
  const before = structuredClone(s);
  assert.equal(profileOrigin(s, 4), 'Estate founder');
  assert.equal(profileOrigin(s, 31), 'Auction purchase');
  assert.equal(profileOrigin(s, rescued.id), 'Rescue');
  assert.deepEqual(s, before);

  const legacy = { ...structuredClone(s), version: 4 };
  delete legacy.journal;
  const old = G.validated(legacy);
  assert.equal(profileOrigin(old, 4), 'Origin unknown');
  assert.equal(profileOrigin(old, 31), 'Auction purchase');
  assert.equal(profileOrigin(old, rescued.id), 'Origin unknown');
  assert.equal(profileOrigin(fixture('legacy4'), 1), 'Estate founder');
});

test('Inherited lines require an uninterrupted chain, with one row per carrier and dam-first shortest paths', () => {
  const s = fixture('breeder'), f = familyRecords(s);
  assert.deepEqual(f.path(31, 1), [31, 1]);
  assert.deepEqual(f.path(36, 1), [36, 35, 1]);
  assert.deepEqual(f.path(43, 31, 0), [43, 37, 31]);
  assert.deepEqual(f.path(43, 35, 1), [43, 37, 36, 35]);
  assert.deepEqual(f.path(43, 1), [43, 42, 32, 1]);
  assert.equal(f.path(31, 32), null);
  assert.equal(f.path(34, 21), null);
  assert.equal(f.eligible('family', 34, 21).ok, false);
  assert.equal(f.eligible('family', 34, 35).ok, false);
  assert.equal(f.eligible('family', 37, 36).ok, false); // born before the line
  assert.equal(f.eligible('family', 38, 36).ok, true);
  assert.equal(f.eligible('family', 43, 42).ok, false);
  assert.deepEqual(f.lines[6].carriers, [44]);
  assert.equal(f.lines[6].deepest, 0);
  assert.equal(f.lines[1].deepest, f.horses.get(43).generation);
  assert.equal(f.lines[1].carriers.filter(id => id === 43).length, 1);
  assert.ok(!f.lines[1].winners.includes(35));
  assert.ok(f.lines[1].winners.includes(43));
  assert.equal(f.choices(43).filter(c => c.founderId === 35).length, 1);
  s.journal.origins.find(o => o.id === 38).lines = [];
  assert.equal(familyRecords(s).eligible('family', 38, 36).ok, false);
  assert.throws(() => validateFamily(s));
});

test('Cup evidence survives result rollover, retirement and two same-week changes to a reused name', () => {
  const s = fixture('graded');
  const old = familyRecords(s).facts.get(1);
  assert.equal(old.registered, 'Copper Sky');
  assert.ok(old.aliases.includes('Copper Wind'));
  assert.deepEqual(old.renames.map(r => r.week), [110, 110]);
  assert.ok(old.renames[0].ordinal < old.renames[1].ordinal);
  assert.ok(G.retired(s, s.horses[0]));
  assert.ok(G.rename(s, s.horses[1], 'Copper Sky'));
  const f = familyRecords(s);
  assert.deepEqual(f.facts.get(31).cups.map(c => c.week), [23, 47, 95]);
  assert.equal(f.facts.get(31).champion, false);
  assert.ok(!s.log.some(entry => entry.week === 23));
  assert.equal(f.facts.get(2).registered, 'Midnight');
  assert.equal(f.facts.get(1).cups.length, 0);
  // Isolated evidence test, not a simulated win.
  s.journal.actions.find(a => a[0] === 'race' && a[2] === 8)[4] = 1;
  s.horses[1].legend = true;
  s.horses[1].crowns = 1;
  s.best[8] = 1;
  const after = familyRecords(s);
  assert.ok(after.facts.get(31).champion);
  assert.equal(after.facts.get(2).champion, false);
  assert.equal(after.facts.get(1).champion, false);
});

test('Progress is local to a mature horse, independent of cash, fitness, card and current season', () => {
  const s = G.newSave(1, 2, 6), [a, b] = s.horses;
  const h = G.breed(s, a, b, 'April');
  Object.assign(h, { starts: 3, wins: 1, podiums: 3, graded: 1 });
  assert.equal(familyRecords(s).choices(h.id).length, 0);
  s.week = h.available;
  s.funds = 0;
  assert.equal(familyRecords(s).choices(h.id).length, 3);
  assert.ok(G.cannotRace(s, h, G.meeting(s, 8)));
  s.week = 23;
  assert.equal(G.cannotRace(s, h, G.meeting(s, 8)), '');
  h.energy = 5;
  assert.ok(G.cannotRace(s, h, G.meeting(s, 8)));
  assert.ok(eligibility(s, 'racing', h.id).ok);
  Object.assign(a, { starts: 3, podiums: 3, graded: 0 });
  Object.assign(b, { starts: 2, podiums: 2, graded: 1 });
  for (const id of [1, 2]) assert.equal(eligibility(s, 'racing', id).ok, false);
  s.week = 400;
  assert.equal(familyRecords(s).choices(h.id).length, 3);
});

test('Free history escapes labels, pages large rosters and never lists undiscovered talents', () => {
  const s = fixture('graded');
  s.horses[0].name = '<Copper & Sky>';
  const helpers = { svg: () => '', portrait: () => '', statrow: JSON.stringify,
    btn: (_, label) => label, labels: G.stats };
  const f = familyRecords(s);
  const view = (key, ...ids) => familyView(s, f, { key, ids, pages: {}, filter: 'all', query: '' }, helpers).html();
  const html = view('horse', 1);
  assert.ok(html.includes('&lt;Copper &amp; Sky&gt;'));
  assert.ok(!html.includes('<Copper'));
  assert.ok(!html.includes(G.talents[s.horses[0].ability][0]));
  assert.ok(!JSON.stringify([...f.facts]).includes('ability'));
  assert.match(view('index'), /Copper/);
});

test('A 5,000-horse pedigree is iterative. Broken links, collisions, unsafe cursors and cycles fail', () => {
  const s = fixture('legacy4');
  let dam = s.horses[0];
  while (s.horses.length < 5000) {
    dam = { ...dam, parents: [dam.id, 21], id: ++s.lastId, generation: dam.generation + 1 };
    s.horses.push(dam);
  }
  validateFamily(s);
  const f = familyRecords(s);
  assert.equal(f.path(dam.id, 1).length, 4998);
  const html = familyView(s, f, { key: 'index', ids: [], pages: {}, filter: 'all', query: '' },
    { svg: () => '', portrait: () => '' }).html();
  assert.equal(html.match(/data-go="family.horse/g).length, 20);
  assert.match(html, /1 \/ 250/);
  assert.throws(() => G.validated({ ...s, horses: [...s.horses, dam] }));
  for (const mutate of [
    x => x.horses[1].id = 1, x => x.horses[1].id = 21,
    x => x.horses[0].parents = [1, 2], x => x.horses[0].parents = [3, 22],
    x => x.horses[0].parents = [1000, 2], x => x.horses[0].lines = [0],
    x => x.lastId = Number.MAX_SAFE_INTEGER, x => x.lastId = 20,
  ]) {
    const copy = fixture('legacy4');
    copy.horses[2].parents = [1, 2];
    mutate(copy);
    assert.throws(() => validateFamily(copy));
  }
});

test('Breeding, purchases and rescues leave room for a reloadable roster and safe ID cursor', () => {
  const reload = (s) => G.validated(JSON.parse(JSON.stringify(s)));
  for (const limit of ['roster', 'cursor']) {
    const s = fixture('legacy4');
    G.post(s, 20000, 'Budget');
    if (limit === 'roster') {
      while (s.horses.length < 4999)
        s.horses.push({ ...s.horses[0], id: ++s.lastId, born: -300 });
    } else s.lastId = Number.MAX_SAFE_INTEGER - 2;
    const [dam, sire] = s.horses;
    assert.ok(G.breed(s, dam, sire, 'Last foal', () => 0.4));
    const full = reload(s);
    const [a, b] = full.horses;
    const lot = G.lot(full, 0);
    const before = JSON.stringify(full);
    assert.ok(G.breedingStop(full, a, b));
    assert.equal(G.breed(full, a, b, 'Extra', () => assert.fail('Unexpected roll')), null);
    assert.equal(G.bid(full, lot.id, lot.top), null);
    assert.equal(JSON.stringify(full), before);

    // A historical losing bid creates no horse and must still replay.
    assert.ok(lot.reserve <= lot.rival);
    assert.equal(G.bid(full, lot.id, lot.reserve).won, false);
    assert.equal(full.funds, s.funds);
    full.week = 300;
    assert.ok(G.resting(full));
    const retired = JSON.stringify(full);
    assert.equal(G.rescue(full), undefined);
    assert.equal(JSON.stringify(full), retired);
    assert.equal(JSON.stringify(reload(full)), retired);
  }
});

test('Ambiguous old origins stay unknown and journalled identities require consistent provenance', () => {
  const legacy = fixture('legacy4');
  legacy.horses[0].ancestors.push(2);
  legacy.horses[1].available = 3;
  assert.deepEqual([...familyRecords(G.validated(legacy)).founders], [3]);
  for (const edit of [
    (s) => s.journal.origins.pop(),
    (s) => s.journal.origins[0].source = 'rescue',
    (s) => s.journal.origins[2].source = 'founder',
    (s) => s.journal.origins[2].generation++,
    (s) => s.journal.origins[2].sex = 'Other',
    (s) => {
      const row = s.journal.origins.find((o) => o.lines.length);
      row.lines.push(row.lines[0]);
    },
  ]) {
    const s = fixture('breeder');
    edit(s);
    assert.throws(() => G.validated(s), edit.toString());
  }
});

test('A line name finds its founder and inherited carriers in horse filters', () => {
  const s = fixture('breeder'), model = familyRecords(s);
  const helpers = { svg: () => '', portrait: () => '', btn: (_, text) => text, labels: G.stats };
  const render = filter => familyView(s, model,
    { key: 'index', pages: {}, filter, query: ' LINE 31 ' }, helpers).results();
  for (const filter of ['all', 'founders', 'winners', 'lines']) {
    const actual = [...render(filter).matchAll(/data-go="family\.(?:horse|line)\.(\d+)"/g)].map(m => +m[1]);
    const expected = s.horses.filter(h => h.lines.includes(0) &&
      (filter !== 'founders' || s.lines.some(l => l.id === h.id)) &&
      (filter !== 'winners' || h.wins)).map(h => h.id);
    assert.deepEqual(actual, filter === 'lines' ? [0] : expected);
  }
});
