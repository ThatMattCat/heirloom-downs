import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { matrix } from './tools/economy/matrix.mjs';
import { eventType, raceIncome, runCareer } from './tools/economy/career.mjs';
import { summarize } from './tools/economy/report.mjs';
import { RaceSim } from './src/sim.js';
import { makeRace, ride, finishRace } from './src/race-record.js';
import { verifyCareer } from './src/verification.js';
import { stickInput } from './src/stick.js';
import { estateTour } from './src/estate.js';
import { T, ordinary } from './src/talents.js';
import * as G from './src/career.js';

test('The estate tour includes exactly the facilities the stable has built', () => {
  const s = G.newSave();
  for (let mask = 0; mask < 8; mask++) {
    s.upgrades = G.facilities.map((_, i) => (mask >> i) & 1);
    const { stops } = estateTour(s);
    assert.equal(stops.length, 4 + s.upgrades.filter(Boolean).length);
    for (const [i, [name]] of G.facilities.entries())
      assert.equal(stops.some((stop) => stop.name === name), !!s.upgrades[i]);
    assert.ok(stops.some((stop) => stop.name === 'Fountain'));
  }
});

test('Every horse and casting can be visited without reordering the saved estate', () => {
  const s = G.newSave();
  s.horses = G.foundingStock();
  s.active = s.horses.at(-1).id;
  s.horses[2].available = s.week + 1;
  s.funds = 200000;
  for (const h of s.horses.slice(3, 8)) {
    h.wins = 3;
    assert.ok(G.cast(s, h, 0));
  }
  G.rename(s, s.horses[7], 'New name');
  const before = structuredClone(s);
  const { paddocks, court } = estateTour(s);
  assert.equal(paddocks.items[0].id, s.active);
  assert.deepEqual(new Set(paddocks.items), new Set(s.horses));
  assert.equal(court.name, 'Legends');
  assert.deepEqual(court.items, before.book.art.slice().reverse());
  assert.notEqual(court.items[0].name, s.horses[7].name);
  assert.deepEqual(s, before);
});

function run(i) {
  const s = G.newSave(),
    c = G.courses[i],
    r = G.lineup(s, s.horses[0], c);
  const sim = new RaceSim({ ...c, seed: 103 + i, runners: r });
  for (let step = 0; step < 60 * 230; step++) {
    sim.step(1 / 60, {
      up: c.distance - sim.player.d < 820,
      burst: step === 310 || step === 1110 || step === 2190,
    });
    const a = sim.horses;
    for (let j = 0; j < a.length; j++) {
      const h = a[j];
      assert.ok(Math.abs(h.lane) <= 8.21);
      assert.ok(h.energy >= 0 && h.energy <= 100);
      if (step % 15 === 0)
        for (const o of a.slice(j + 1))
          assert.ok(Math.abs(o.lane - h.lane) >= 1.2499 || Math.abs(o.d - h.d) >= 3.5999);
    }
    if (sim.order.at(-1).finish !== null) break;
  }
  for (let j = 0; j < 8; j++) {
    assert.ok(sim.order[j].finish > 0);
    if (j) assert.ok(sim.order[j - 1].finish <= sim.order[j].finish);
  }
  return sim.order.map((q) => q.finish);
}
test('Every event finishes, and a fixed seed repeats exactly', () => {
  for (const c of G.courses) assert.deepEqual(run(c.i), run(c.i));
});

function addPearlMist(s) {
  // The three-horse founding roster predates the two-founder journal.
  s.version = 4;
  delete s.journal;
  const pearl = G.foundingStock().find((h) => h.id === 3);
  s.horses.push(pearl);
  return pearl;
}
function season() {
  const s = G.newSave();
  return [s, ...s.horses];
}
function finish(s, h, i = 0, place = 8, activated = []) {
  return G.settle(s, h, G.fixture(G.courses[i], s.week), place, 55, activated);
}
function validate(s) {
  assert.deepEqual(G.validated(JSON.parse(JSON.stringify(s))), s);
}
function advanceTo(s, h, n) {
  while (s.week < n - 1) G.rest(s, h);
}
test('Eating, grooming, time and switching never mint sessions. Losing earns two and the bank caps at three', () => {
  const [s, h, b] = season();
  s.funds = 1e6;
  s.upgrades = [1, 1, 1];
  const initial = G.sum(h);
  for (let i = 0; i < 2; i++) {
    assert.ok(G.train(s, h, i, true, 3));
    const fatigue = h.fatigue;
    assert.ok(G.feed(s, h, 2));
    assert.ok(!G.feed(s, h, 2));
    assert.equal(h.fatigue, fatigue);
  }
  const t = G.sum(h);
  assert.ok(t > initial);
  assert.equal(h.sessions, 0);
  for (let i = 0; i < 40; i++) {
    G.rest(s, h);
    G.feed(s, h, 2);
    G.groom(s, h, 6);
    assert.ok(!G.train(s, h, i % 4, true, 3));
  }
  assert.equal(t, G.sum(h));
  finish(s, b);
  assert.equal(h.sessions, 0);
  assert.equal(b.sessions, 3);
  finish(s, h);
  assert.equal(h.sessions, 2);
  finish(s, h);
  assert.equal(h.sessions, 3);
  validate(s);
});
test('Skill ceilings, individual budget, high-level rounding and repetitive drills', () => {
  const [s, h, b] = season();
  assert.deepEqual(h.caps, [94, 86, 88, 93]);
  assert.equal(h.limit, 340);
  const a = G.workout(s, h, 0, false).gain;
  G.train(s, h, 0, false, 3);
  assert.ok(G.workout(s, h, 0, false).gain < a);
  G.train(s, h, 1, false, 3);
  assert.equal(G.workout(s, h, 0, false).repeat, 1);
  b.speed = 96;
  b.born = -96;
  assert.equal(G.workout(s, b, 0, false).gain, 0.5);
  b.speed = 98.8;
  G.train(s, b, 0, false, 3);
  assert.equal(b.speed, 99);
  b.stamina = 76;
  b.power = 95.9;
  b.handling = 65;
  G.train(s, b, 3, true, 3);
  assert.equal(G.sum(b), 336);
  assert.equal(G.spare(b), 0);
  validate(s);
});
test('Founders earn 75% only on the portion of a drill beyond 70% development', () => {
  const [s, h, sire] = season();
  advanceTo(s, h, 25);
  Object.assign(h, { speed: 80, stamina: 80, power: 80, handling: 75 });
  assert.equal(G.spare(h), 25);
  assert.equal(G.workout(s, h, 0, false).gain, 2);

  // Copper Sky can earn 67 points. With 45.9 earned, one point still pays in full.
  h.handling = 78.9;
  assert.equal(G.workout(s, h, 0, false).gain, 1.8);
  h.handling = 79.9;
  assert.equal(G.development(s, h).progress, G.developmentTarget);
  assert.equal(G.parentalBonus(s, h, sire).total, 2);
  assert.equal(G.workout(s, h, 0, false).gain, 1.5);
  assert.equal(G.train(s, h, 0, false).gain, 1.5);
  assert.equal(h.speed, 81.5);
});
test('Two recent drills slow only the gain above two points, per horse across season boundaries', () => {
  const [s, h, b] = season();
  advanceTo(s, h, 23);
  finish(s, h);
  G.train(s, h, 0, false, 3);
  G.train(s, h, 1, false, 3);
  assert.deepEqual(h.drillWeeks, [23, 24]);
  validate(s);
  G.rest(s, h);
  const d = G.workout(s, h, 2, false);
  assert.equal(d.repeat, 1);
  assert.equal(d.wait, 3);
  assert.equal(d.gain, 2.5); // A fresh four-year-old would earn 3.
  assert.equal(G.workout(s, h, 2, false, 0).gain, 1.1);
  assert.equal(G.workout(s, b, 2, false).wait, 0);
  G.train(s, b, 2, false, 3);
  G.rest(s, b);
  assert.equal(G.workout(s, h, 2, false).wait, 1);
  G.rest(s, b);
  assert.equal(G.workout(s, h, 2, false).wait, 0);
  assert.equal(G.train(s, h, 2, false, 3).gain, 3);
  assert.deepEqual(h.drillWeeks, [24, 29]);
  validate(s);
});
test('Mandatory recovery persists through feeding and grooming. Idle and rest weeks recover', () => {
  const [s, h, b] = season();
  h.fatigue = 66;
  finish(s, h);
  assert.equal(h.fatigue, 91);
  assert.equal(h.energy, 65);
  G.feed(s, h, 2);
  G.groom(s, h, 6);
  assert.equal(h.fatigue, 88);
  assert.ok(G.stop(s, h));
  assert.throws(() => finish(s, h));
  assert.equal(G.train(s, h, 1, false, 3), null);
  G.rest(s, b);
  assert.equal(h.fatigue, 76);
  assert.equal(G.stop(s, h), '');
  assert.ok(G.pacePenalty(h) > 1);
  G.rest(s, h);
  assert.equal(h.fatigue, 41);
  assert.equal(G.pacePenalty(h), 0);
  validate(s);
});
test('Age, maturity, retirement and emergency runner. Retired horses can still breed', () => {
  const [s, h, b] = season();
  assert.equal(G.age(s, h), 3);
  assert.deepEqual(s.horses.map((x) => G.left(s, x)), [96, 72]);
  for (let i = 2; i <= 7; i++) {
    h.born = -i * 24;
    assert.equal(G.maturity(s, h), [1.25, 1.1, 1, 0.9, 0.65, 0][i - 2]);
  }
  assert.ok(G.retired(s, h));
  assert.throws(() => finish(s, h));
  assert.ok(!G.train(s, h, 2, true, 3));
  h.curve = 'Enduring';
  assert.ok(!G.retired(s, h));
  assert.equal(G.left(s, h), 24);
  assert.ok(G.retired(s, h, 24));
  h.curve = 'Balanced';
  for (let x of s.horses) x.born = -216;
  s.funds = 0;
  assert.ok(G.rescue(s));
  assert.ok(!G.rescue(s));
  s.funds = 3000;
  const f = G.breed(s, h, b, 'Tilly');
  assert.equal(f.available, s.week + 2);
  assert.ok(G.stop(s, f));
  G.rest(s, h);
  G.rest(s, h);
  assert.equal(G.age(s, f), 2);
  validate(s);
});
test('Training improves starting skills without changing genetics, silver or mutation rolls', () => {
  const [s, h, b] = season(),
    copy = structuredClone(s);
  const f = G.breed(s, h, b, 'Aura', () => 0.8);
  const [x, y] = copy.horses;
  G.train(copy, x, 1, true, 3);
  G.train(copy, y, 0, true, 3);
  const g = G.breed(copy, x, y, 'Aurora', () => 0.8);
  assert.deepEqual(G.pairing(h, b), G.pairing(x, y));
  assert.deepEqual(f.caps, g.caps);
  for (const k of ['ability', 'secondary', 'curve', 'budget', 'limit', 'color', 'pair', 'mutation', 'sex'])
    assert.equal(f[k], g[k]);
  assert.equal(g.parentBonus, 1);
  assert.deepEqual(G.stats.map((k) => g[k] - f[k]), [0, 1, 0, 0]);
  assert.equal(G.development(copy, g).progress, 0);
  assert.equal(f.pair, 'rr');
  assert.equal(f.color, 6);
  assert.equal(G.pairing(h, b).silver, 0.25);
  assert.ok(G.pairing(f, h).close);
  const v = G.breed(s, h, b, 'Kai', () => 0.01);
  assert.ok(v.mutation);
  assert.ok(G.pairing(f, v).close);
  const a = { ...f, parents: [33, 34], ancestors: [33, 34, 2] },
    z = { ...v, parents: [35, 36], ancestors: [35, 36, 2] };
  assert.equal(G.pairing(a, z).close, false);
  assert.equal(G.pairing(a, z).penalty, 4);
  validate(s);
});
test('Developing both parents beats concentrating training on either one', () => {
  const [s, dam, sire] = season();
  // Give each parent 20 spendable points, all trainable in a single skill.
  dam.limit = G.sum(dam) + 20;
  sire.limit = G.sum(sire) + 20;
  for (const [mareGain, sireGain, total] of [
    [0, 0, 0], [20, 0, 2], [0, 20, 2], [5, 5, 3], [10, 10, 6],
    [20, 10, 6], [13.9, 14, 7], [14, 14, 8], [20, 20, 8],
  ]) {
    dam.speed = 70 + mareGain;
    sire.power = 74 + sireGain;
    const bonus = G.parentalBonus(s, dam, sire);
    assert.equal(bonus.total, total);
    assert.equal(bonus.skills[0] + bonus.skills[2], total);
    assert.equal(bonus.skills[1] + bonus.skills[3], 0);
  }
  assert.deepEqual(G.parentalBonus(s, dam, sire).skills, [4, 0, 4, 0]);
  for (const stud of G.studs) {
    const bonus = G.parentalBonus(s, dam, stud);
    assert.equal(bonus.sire, 0);
    assert.deepEqual(bonus.skills, [2, 0, 0, 0]);
  }
  const plain = G.newSave();
  const before = G.breed(plain, ...plain.horses, 'Plain', () => 0.5);
  const after = G.breed(s, dam, sire, 'Gift', () => 0.5);
  assert.deepEqual(G.stats.map((k) => after[k] - before[k]), [4, 0, 4, 0]);
  assert.equal(after.limit, before.limit);
  assert.deepEqual(after.caps, before.caps);
  assert.equal(G.development(s, after).progress, 0);
});
test('The training bonus respects starting skill headroom and the shared budget', () => {
  const [s, dam, sire] = season();
  for (const h of [dam, sire]) {
    h.limit = G.sum(h) + 2;
    h.speed += 2;
    h.caps[0] = h.speed;
    h.wins = 3;
    assert.ok(G.foundLine(s, h, 'speed', h.name));
  }
  assert.equal(G.parentalBonus(s, dam, sire).total, 8);
  const foal = G.breed(s, dam, sire, 'Near Limit', () => 0.81);
  assert.equal(foal.speed, foal.caps[0] - 4);
  assert.equal(foal.parentBonus, 7);
  // With high ceilings and a low budget there is only room for six extra points.
  for (const h of [dam, sire]) {
    h.caps.fill(100);
    h.budget = 314;
  }
  const tight = G.breed(s, dam, sire, 'Tight', () => 0.99);
  assert.equal(G.sum(tight), tight.limit);
  assert.equal(tight.parentBonus, 6);
});
test('Rolling calendar, age gates, qualification and one-time finishes', () => {
  const [s, h, b] = season();
  for (let i = 0; i < 48; i++) {
    const ids = G.card(i).map((c) => c.i);
    assert.ok(ids.includes(0) && ids.includes(12));
    assert.equal(ids.includes(8), G.week(i) === 24);
    if (G.week(i) % 2 === 0) assert.ok(ids.some((id) => [1, 3, 4, 7].includes(id)));
  }
  assert.ok(G.requirement(s, b, G.courses[9]));
  assert.equal(G.requirement(s, h, G.courses[9]), '');
  assert.throws(() => finish(s, h, 2, 1));
  const c = G.fixture(G.courses[0], 0);
  finish(s, h, 0, 1);
  assert.throws(() => G.settle(s, h, c, 1, 44));
  assert.ok(!G.cannotRace(s, h, G.courses[1]));
  assert.ok(G.requirement(s, b, G.courses[1]));
  assert.ok(G.requirement(s, h, G.courses[8]));
  assert.equal(s.funds, 3600);
  validate(s);
});
test('Triple Crown is scoped to one horse and year. Gold Cup and hereditary bonus', () => {
  const [s, h, b] = season();
  finish(s, h, 0, 1);
  for (const [w, i] of [
    [6, 2],
    [12, 5],
    [18, 6],
  ]) {
    advanceTo(s, h, w);
    let r = finish(s, h, i, 1);
    assert.equal(r.crown, i === 6);
    if (i === 6) assert.equal(r.prize, 10250);
  }
  assert.ok(h.legend);
  assert.equal(h.crowns, 1);
  assert.deepEqual(G.series(h, 24), {});
  advanceTo(s, h, 24);
  finish(s, h, 8, 1);
  assert.equal(s.best[8], 1);
  assert.ok(G.breed(s, h, b, 'Spark').legend);
  validate(s);
});
test('A season without a sweep cannot earn Crown Fire', () => {
  const [s, h] = season();
  finish(s, h, 0, 1);
  for (const [w, i] of [
    [6, 2],
    [12, 5],
    [18, 6],
    [30, 2],
  ]) {
    advanceTo(s, h, w);
    finish(s, h, i, w === 6 ? 2 : 1);
  }
  assert.equal(h.crowns, 0);
  assert.equal(h.legend, false);
});
test('Hidden abilities activate under race conditions, not at entry', () => {
  for (const ability of [0, 1, 2, 3, 4, 7, 8]) {
    const [s, h] = season();
    h.ability = ability;
    const c = G.courses[12],
      sim = new RaceSim({ runners: G.lineup(s, h, c), ...c, wet: true });
    const p = sim.player;
    assert.deepEqual(p.activated, []);
    p.speed = 15;
    p.d = 850;
    p.energy = 33;
    p.lastRank = 1;
    sim.horses[0].lane = p.lane;
    sim.horses[0].d = 854.8;
    sim.order.sort((a, b) => b.d - a.d);
    sim.step(1 / 60);
    assert.deepEqual(p.activated, [ability]);
    if (ability === 0) assert.ok(p.energy > 45);
    if (ability === 8) assert.equal(p.boostUntil, 3);
    assert.deepEqual(finish(s, h, 12, 2, p.activated).discoveries, [ability]);
    assert.equal(h.known, true);
  }
});
test('High-stat version one careers migrate into a separate, valid save', () => {
  const [s, h] = season();
  s.version = 1;
  s.week = 300;
  h.training = 110;
  for (let k of G.stats) h[k] = 94;
  for (let x of s.horses) {
    for (let k of ['curve', 'pair', 'sessions', 'caps', 'budget', 'limit', 'lines', 'lastSkill'])
      delete x[k];
  }
  const career = G.validated(s);
  assert.equal(career.version, 4);
  assert.equal(h.sessions, 0);
  assert.equal(G.left(s, h), 12);
  assert.ok(G.sum(h) <= 279);
  validate(career);
});
test('Bad save data is rejected', () => {
  assert.throws(() => G.validated({}));
  const [s, h] = season();
  h.drillWeeks = [s.week];
  assert.throws(() => G.validated(s));
  h.drillWeeks = [];
  h.graceUntil = 500;
  assert.throws(() => G.validated(s));
  delete h.graceUntil;
  h.sessions = 4;
  assert.throws(() => G.validated(s));
  h.sessions = 0;
  h.power = 99;
  assert.throws(() => G.validated(s));
});

function funded(balance = 200000) {
  const pair = season();
  pair[0].book.opening = pair[0].funds = balance;
  return pair;
}
function audit(s) {
  assert.equal(s.funds, s.book.opening + s.book.earned - s.book.spent);
  const reports = Object.values(s.book.yearlies);
  for (const k of ['spent', 'earned'])
    assert.equal(
      reports.reduce((total, a) => total + a[k], 0),
      s.book[k],
    );
  let running = s.funds;
  for (const e of s.book.ledger) {
    assert.equal(e.balance, running);
    running -= e.amount;
  }
  if (s.book.ledger.length < 80) assert.equal(running, s.book.opening);
  validate(s);
}
test('A Season Edition save preserves existing development and balances', () => {
  const [s, h] = season();
  G.train(s, h, 0, false, 3);
  finish(s, h);
  s.version = 2;
  delete s.book;
  const old = structuredClone(s);
  for (const x of old.horses) x.drillWeeks = [];
  for (const x of s.horses) delete x.drillWeeks;
  const converted = G.validated(s);
  assert.equal(converted.version, 4);
  assert.deepEqual(converted.horses, old.horses);
  assert.equal(converted.book.opening, old.funds);
  assert.equal(converted.book.earned, 0);
  audit(converted);
});
test('Older active horses keep up to 12 weeks of grace once, without reviving retirees', () => {
  const [s, h, b] = season();
  const m = addPearlMist(s);
  s.version = 3;
  s.week = 100;
  s.upgrades = [1, 0, 1];
  for (const x of s.horses) delete x.drillWeeks;
  // Copper Sky is four weeks past seven. Midnight is already eight.
  m.curve = 'Enduring';
  m.born = s.week - 9 * 24 + 5;
  G.validated(s);
  assert.equal(s.version, 4);
  assert.deepEqual(s.upgrades, [1, 0, 1]);
  assert.deepEqual(s.horses.map((x) => G.left(s, x)), [12, 0, 5]);
  assert.ok(G.retired(s, b));
  assert.ok(G.requirement(s, h, G.courses[0], 112));
  assert.equal(G.requirement(s, h, G.courses[0], 111), '');
  assert.ok(G.train(s, h, 0, false, 3));
  const loaded = G.validated(structuredClone(s));
  assert.equal(G.left(loaded, loaded.horses[0]), 11);
  assert.deepEqual(loaded.horses[0].drillWeeks, [100]);
  advanceTo(s, h, 106);
  assert.ok(G.retired(s, m));
  advanceTo(s, h, 113);
  assert.ok(G.resting(s));
  validate(s);
});
test('A first Clover win covers the orchard alone and buildings are charged only once', () => {
  const [s, h] = season();
  assert.deepEqual(G.facilities.map((f) => f[3]), [8000, 4000, 6500]);
  for (const i of [0, 1, 2]) assert.ok(!G.build(s, i));
  finish(s, h, 0, 1);
  assert.equal(G.awardMilestones(s).length, 2);
  assert.equal(s.funds, 4100);
  assert.ok(!G.build(s, 0));
  assert.ok(!G.build(s, 2));
  assert.ok(G.build(s, 1));
  assert.equal(s.funds, 100);
  G.post(s, 14500, 'Test funds');
  assert.ok(!G.build(s, 1));
  assert.ok(G.build(s, 0));
  assert.ok(G.build(s, 2));
  assert.deepEqual(G.awardMilestones(s), ['Grand estate']);
  assert.deepEqual(G.awardMilestones(s), []);
  assert.equal(s.book.spent, 18500);
  assert.equal(s.funds, 350);
  audit(s);
});
// Repeatable training strategy used in BALANCE.md.
function develop(s, h, hits, weeks = G.left(s, h)) {
  const start = s.week;
  while (s.week - start < weeks && G.spare(h) && !G.retired(s, h)) {
    if (!s.upgrades[0]) G.build(s, 0);
    G.groom(s, h, 6);
    G.awardMilestones(s);
    if (h.sessions && h.fatigue < 38 && h.energy >= 30) {
      const options = [0, 1, 2, 3].filter((i) => h[G.stats[i]] < h.caps[i]);
      const skill = options.sort(
        (a, b) => Number(a === h.lastSkill) - Number(b === h.lastSkill) || h[G.stats[a]] - h[G.stats[b]],
      )[0];
      assert.ok(G.train(s, h, skill, true, hits));
    } else if (!h.sessions && h.fatigue < 38 && h.energy >= 88) recordedRace(s, h);
    else G.rest(s, h);
    G.awardMilestones(s);
  }
  return s.week - start;
}
function breedNova(s) {
  let seed = 6;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return G.breed(s, s.horses[0], s.horses[1], 'Nova', roll);
}
test('Focused training takes Copper Sky into year three and leaves time to race at full potential', () => {
  const [s, h] = season();
  assert.equal(develop(s, h, 3), 65);
  assert.equal(G.spare(h), 0);
  assert.ok(G.left(s, h) >= 24);
  audit(s);
});
test('One inherited line leaves a second-generation foal short even with perfect timing', () => {
  const [s, dam, sire] = season();
  assert.equal(develop(s, sire, 3), 72);
  assert.ok(G.retired(s, sire));
  assert.equal(G.spare(sire), 5.7);
  assert.ok(sire.wins >= 3 && s.upgrades[0]);
  s.lines.push({ id: sire.id, name: 'Midnight', stat: 'speed' });
  sire.lines.push(0);
  const foal = breedNova(s);
  G.awardMilestones(s);
  advanceTo(s, dam, foal.available + 1);
  assert.equal(foal.curve, sire.curve);
  assert.equal(G.left(s, foal), 120);
  assert.equal(G.finishingRate(s, foal), 0.23);
  assert.equal(develop(s, foal, 3), 120);
  assert.ok(G.spare(foal) > 5 && G.spare(foal) < 15);
  audit(s);
});
test('Only the portion of a drill inside the final 32 points slows down', () => {
  const [s, dam] = season();
  const h = breedNova(s);
  advanceTo(s, dam, h.available + 1);
  const full = G.workout(s, h, 1, true).gain;
  assert.ok(full > 2);
  h.limit = G.sum(h) + 33;
  const preview = G.workout(s, h, 1, true).gain;
  assert.equal(preview, Math.round((1 + (full - 1) * 0.15) * 10) / 10);
  assert.equal(G.train(s, h, 1, true, 3).gain, preview);
  assert.equal(G.lineRate(12), 1);
});
test('Combining unrelated families lets a third-generation runner finish development', () => {
  const [s, copper, midnight] = funded(30000);
  const pearl = addPearlMist(s);
  function found(h, stat) {
    h.lines.push(s.lines.length);
    s.lines.push({ id: h.id, name: h.name, stat });
  }
  found(copper, 'speed');
  found(midnight, 'power');
  found(pearl, 'stamina');
  const dam = G.breed(s, copper, G.studs[0], 'May', () => 0.4);
  const sire = G.breed(s, pearl, midnight, 'June', () => 0.6);
  advanceTo(s, copper, sire.available + 1);
  found(dam, 'handling');
  found(sire, 'speed');
  assert.equal(G.finishingRate(s, dam), 0.23);
  const heir = G.breed(s, dam, sire, 'July', () => 0.5);
  assert.equal(heir.generation, 3);
  assert.equal(G.finishingRate(s, heir), 0.55);
  advanceTo(s, copper, heir.available + 1);
  develop(s, heir, 3);
  assert.equal(G.spare(heir), 0);
  assert.ok(G.left(s, heir) >= 12);
  audit(s);
});
test('Sharing the calendar can earn two bloodlines without either parent reaching its limit', () => {
  const [s, dam, sire] = season();
  for (let week = 0; week < 72; week++) {
    assert.equal(develop(s, week % 2 ? sire : dam, 2, 1), 1);
    if (week === 23) assert.ok(dam.wins >= 3 && sire.wins >= 3);
  }
  develop(s, dam, 2);
  assert.ok(G.retired(s, dam) && G.retired(s, sire));
  assert.ok(G.spare(dam) > 0 && G.spare(sire) > 0);
  G.rest(s, dam);
  const plain = breedNova(structuredClone(s));
  for (const h of [dam, sire]) {
    h.lines.push(s.lines.length);
    s.lines.push({ id: h.id, name: h.name, stat: 'speed' });
  }
  const heir = breedNova(s);
  assert.equal(heir.parentBonus, 7);
  assert.equal(heir.parentBonus, plain.parentBonus);
  assert.equal(heir.speed, plain.speed + 6);
  assert.equal(heir.limit, plain.limit);
  assert.deepEqual(heir.caps, plain.caps);
  audit(s);
});
test('No coins needed to recover and race. Purchases cannot put a player into debt', () => {
  const [s, h, b] = funded(0);
  const l = G.lot(s, 0);
  assert.ok(!G.hire(s, 0));
  assert.ok(!G.inspect(s, 0));
  assert.ok(!G.bid(s, l.id, l.reserve));
  assert.ok(!G.equip(s, 1));
  assert.ok(!G.feed(s, h, 0));
  assert.ok(!G.breed(s, h, b, 'Ash'));
  assert.ok(!G.commission(s, h, 0, 'Spirit Cup'));
  assert.equal(s.book.spent, 0);
  h.energy = 0;
  G.rest(s, h);
  assert.equal(s.funds, 0);
  const r = finish(s, h);
  assert.equal(r.prize, 128);
  assert.equal(s.funds, 128);
  audit(s);
});
test('Sale stays consistent through reload, one inspection and one sealed bid per lot', () => {
  const [s, h] = funded();
  const l = G.lot(s, 2);
  assert.deepEqual(G.lot(G.validated(structuredClone(s)), 2), l);
  assert.ok(G.inspect(s, l.id));
  assert.ok(!G.inspect(s, l.id));
  assert.equal(s.book.spent, 350);
  assert.equal(G.bid(s, l.id, l.top + 1), null);
  const record = G.bid(s, l.id, l.top),
    p = s.horses.at(-1);
  assert.ok(record.won);
  assert.equal(record.price, l.rival + l.step);
  assert.equal(p.id, s.active);
  assert.equal(p.name, l.x.name);
  assert.ok(p.known);
  assert.equal(p.sessions, 2);
  assert.equal(s.book.spent, 350 + record.price);
  assert.equal(G.age(s, p), 2);
  assert.equal(G.bid(s, l.id, l.top), null);
  audit(s);
  advanceTo(s, h, 7);
  assert.equal(G.lot(s, 2).id, 5);
  assert.ok(!G.lot(s, 2).scouted);
  assert.equal(G.bid(s, l.id, l.top), null);
  audit(s);
});
test('Tied bids go to the rival with no debit, losing bids cannot be retried', () => {
  const [s] = funded();
  s.book.seed = 1;
  while (G.lot(s, 0).rival < G.lot(s, 0).reserve) s.book.seed++;
  const l = G.lot(s, 0);
  assert.equal(G.bid(s, 0, l.rival).won, false);
  assert.equal(s.funds, s.book.opening);
  assert.equal(s.horses.length, 2);
  assert.equal(G.bid(s, 0, l.top), null);
  audit(s);
});
test('Staff slots, expiry, recovery effects and optional renewal', () => {
  const [s, h, b] = funded();
  assert.ok(G.hire(s, 1));
  assert.ok(!G.hire(s, 1));
  assert.ok(G.hire(s, 2));
  assert.ok(!G.hire(s, 0));
  h.fatigue = 70;
  b.fatigue = 30;
  G.rest(s, h);
  assert.equal(h.fatigue, 20);
  assert.equal(b.fatigue, 13);
  finish(s, h);
  assert.equal(h.energy, 73);
  assert.equal(h.fatigue, 40);
  advanceTo(s, h, 6);
  assert.ok(G.hired(s, 2));
  G.rest(s, h);
  assert.equal(G.availableJobs(s), 2);
  assert.equal(s.book.spent, 3550);
  const base = G.workout(s, h, 1, false).gain;
  assert.ok(G.hire(s, 0));
  assert.ok(G.workout(s, h, 1, false).gain > base);
  for (let j = 0; j < 3; j++) assert.ok(G.train(s, h, j, false, 3));
  assert.equal(G.train(s, h, 3, false, 3), null);
  audit(s);
});
test('Breeding services require talent discovery or compatible genes, and bill the full fee once', () => {
  const [s, h, b] = funded();
  const m = addPearlMist(s);
  assert.ok(G.planStop(h, b, 1));
  assert.ok(G.planStop(h, b, 2));
  assert.ok(G.planStop(m, b, 3));
  assert.equal(
    G.breed(s, m, b, 'Test', () => 0.5, 3),
    null,
  );
  assert.equal(s.book.spent, 0);
  const sire = G.studs[0],
    foal = G.breed(s, h, sire, 'Bird', () => 0.88, 2);
  assert.equal(foal.ability, sire.ability);
  assert.ok(foal.known);
  assert.equal(s.book.spent, 650 + 750 + 2800);
  const silver = G.breed(s, h, b, 'Luna', () => 0.1, 3);
  assert.equal(silver.pair, 'rr');
  assert.equal(silver.color, 6);
  assert.equal(s.book.spent, 4200 + 4900);
  h.known = true;
  assert.equal(G.breed(s, h, b, 'Sky', () => 0.9, 1).ability, h.ability);
  audit(s);
});
test('Invitationals expire, award stars once and unlock permanent designs', () => {
  const [s, h] = funded();
  assert.ok(!G.equip(s, 4));
  assert.ok(G.commission(s, h, 1, 'Sunrise'));
  assert.ok(!G.commission(s, h, 1, 'Twice'));
  const expired = G.meeting(s, 14);
  advanceTo(s, h, 7);
  assert.equal(G.meeting(s, 14), null);
  assert.throws(() => G.settle(s, h, expired, 1, 55));
  assert.ok(G.commission(s, h, 2, 'Cedar Downs'));
  const c = G.meeting(s, 15);
  audit(s);
  const result = G.settle(s, h, c, 1, 97);
  assert.equal(result.stars, 12);
  assert.equal(result.prize, 0);
  assert.equal(s.book.shows, 1);
  assert.equal(s.book.honours[0].title, 'Cedar Downs');
  assert.equal(G.meeting(s, 15), null);
  assert.throws(() => G.settle(s, h, c, 1, 97));
  assert.ok(!G.commission(s, h, 0, 'Again'));
  assert.ok(G.equip(s, 4));
  assert.ok(G.equip(s, 0));
  assert.ok(G.equip(s, 4));
  assert.equal(s.book.stars, 12);
  assert.equal(s.book.spent, 8500 + 18000 + 36000);
  audit(s);
});
test('Legend castings preserve records, require victories or retirement and charge once per metal', () => {
  const [s, h, b] = funded();
  assert.ok(!G.cast(s, h, 0));
  for (let i = 0; i < 3; i++) {
    finish(s, h, 0, 1);
    G.rest(s, h);
  }
  assert.ok(G.cast(s, h, 0));
  assert.ok(!G.cast(s, h, 0));
  assert.ok(!G.cast(s, h, 1));
  assert.ok(!G.cast(s, h, 2));
  const original = h.name;
  h.name = 'New name';
  finish(s, h, 0, 1);
  assert.equal(s.book.art[0].name, original);
  assert.equal(s.book.art[0].wins, 3);
  s.book.stars = 30;
  assert.ok(G.cast(s, h, 2));
  b.born = -240;
  assert.ok(G.cast(s, b, 1));
  assert.equal(s.book.spent, 125000);
  audit(s);
});
test('Multi-year open racing keeps year totals and an 80-transaction rolling ledger', () => {
  const [s, h] = funded(0);
  addPearlMist(s);
  for (const x of s.horses) x.born = -48;
  for (let i = 0; i < 88; i++) {
    finish(s, s.horses[i % 3], 0, (i % 8) + 1);
  }
  assert.equal(s.book.ledger.length, 80);
  assert.equal(Object.keys(s.book.yearlies).length, 4);
  assert.equal(s.book.earned, s.totals.prizes);
  audit(s);
});

test('Stick dead zones ignore drift on each axis and long drags saturate', () => {
  assert.deepEqual(stickInput(-6, 7, 50), { left: 0, right: 0, up: 0, down: 0 });
  assert.deepEqual(stickInput(6, -120, 50), { left: 0, right: 0, up: 1, down: 0 });
  assert.deepEqual(stickInput(-80, 65, 50), { left: 1, right: 0, up: 0, down: 1 });
});

test('Partial steering works during a burst and releasing the stick restores cruise', () => {
  const sim = new RaceSim({ ...G.courses[0], seed: 17, runners: [{ player: true }] });
  const p = sim.player;
  for (let i = 0; i < 120; i++) sim.step(1 / 60);
  const diagonal = stickInput(29, -50, 50);
  for (let i = 0; i < 20; i++) sim.step(1 / 60, { ...diagonal, burst: true });
  assert.ok(Math.abs(p.vx - p.lateral / 2) < 1e-8);
  assert.equal(p.throttle, 1);
  assert.equal(p.bursts, 2);
  for (let i = 0; i < 30; i++) sim.step(1 / 60, stickInput(0, 29, 50));
  assert.ok(Math.abs(p.throttle + 0.5) < 1e-8);
  for (let i = 0; i < 20; i++) sim.step(1 / 60);
  assert.equal(p.vx, 0);
  assert.equal(p.throttle, 0);
});

test('All 36 founding pairs can race, breed and reload with their own genes', () => {
  const stock = G.foundingStock();
  const mares = stock.filter((x) => x.sex === 'Mare');
  const stallions = stock.filter((x) => x.sex === 'Stallion');
  assert.equal(mares.length, 6);
  assert.equal(stallions.length, 6);
  assert.equal(new Set(stock.map((x) => x.ability)).size, 12);
  assert.throws(() => G.newSave(1, 3));
  assert.throws(() => G.newSave(2, 1));
  assert.throws(() => G.newSave(1, 21));
  for (const mare of mares) {
    for (const stallion of stallions) {
      const s = G.newSave(mare.id, stallion.id);
      assert.deepEqual(s.horses, [mare, stallion]);
      assert.equal(s.active, mare.id);
      for (const h of s.horses) {
        assert.equal(G.finishingRate(s, h), 0.75);
        assert.equal(h.known, false);
        assert.ok(G.talents[h.ability][2]);
        assert.equal(G.cannotRace(s, h, G.courses[0]), '');
      }
      const child = G.breed(s, ...s.horses, 'Scout', () => 0.2);
      assert.deepEqual(child.parents, [mare.id, stallion.id]);
      assert.equal(child.ability, mare.ability);
      assert.equal(child.secondary, stallion.ability);
      assert.equal(child.secondaryKnown, false);
      assert.equal(G.finishingRate(s, child), 0.15);
      audit(s);
    }
  }
});
test('Version four careers with the original three horses retain their roster and discoveries', () => {
  const [s, h] = season();
  s.version = 4;
  delete s.journal;
  addPearlMist(s);
  finish(s, h, 0, 1, [3]);
  s.book.seed = 177;
  delete s.book.saleTalents;
  assert.ok(G.inspect(s, 0));
  const old = structuredClone(s);
  const loaded = G.validated(old);
  assert.deepEqual(loaded, s);
  assert.equal(loaded.horses[0].known, true);
  assert.equal(loaded.horses.length, 3);
  assert.equal(G.lot(loaded, 0).x.ability, T.legacy);
  advanceTo(loaded, loaded.horses[0], 7);
  assert.equal(loaded.book.saleTalents, 25);
  for (const secondary of [h.ability, -1, T.crown, 26, '4']) {
    assert.throws(() => G.validated({
      ...s,
      horses: [{ ...h, secondary, secondaryKnown: true }],
    }));
  }
});
test('Legacy saves credit trained founders and keep a stable baseline for older foals', () => {
  const [s, dam, sire] = season();
  G.train(s, dam, 0, true);
  const foal = G.breed(s, dam, sire, 'Poppy', () => 0.45);
  advanceTo(s, sire, foal.available + 1);
  G.train(s, foal, 2, true);
  s.version = 4;
  delete s.journal;
  const legacy = G.validated(structuredClone(s));
  const [mare, stallion, child] = legacy.horses;
  assert.equal(G.development(legacy, mare).progress, 4.4 / 67);
  assert.equal(G.development(legacy, child).progress, 0);
  const room = G.spare(child);
  const { gain } = G.train(legacy, child, 1, true);
  const reload = G.validated(structuredClone(legacy));
  assert.equal(G.development(reload, reload.horses[2]).progress, gain / room);
  const next = G.breed(legacy, mare, stallion, 'Spring', () => 0.45);
  assert.equal(G.development(legacy, next).progress, 0);
  assert.deepEqual(next.startStats, G.stats.map((k) => next[k]));
  child.startStats[2] = child.power + 1;
  assert.throws(() => G.validated(legacy));
});
test('Secondary talents pass across generations and paid services can guarantee a discovered one', () => {
  const [s, a, b] = funded();
  a.legend = true;
  const child = G.breed(s, a, b, 'Blue', () => 0.24);
  assert.equal(child.secondary, b.ability);
  assert.equal(child.legend, true);
  advanceTo(s, a, child.available + 1);
  const stud = G.studs[0];
  assert.ok(G.planStop(child, stud, 4));
  assert.deepEqual(finish(s, child, 0, 3, [b.ability]).discoveries, [b.ability]);
  assert.equal(child.known, false);
  assert.equal(child.secondaryKnown, true);
  const heir = G.breed(s, child, stud, 'Gold', () => 0.01, 4);
  assert.ok(heir.mutation);
  assert.equal(heir.ability, b.ability);
  assert.equal(heir.known, true);
  assert.equal(heir.secondary, stud.ability);
  assert.equal(heir.legend, true);
  assert.equal(G.breed(s, a, b, 'Solo', () => 0.25).secondary, null);
  b.ability = a.ability;
  assert.equal(G.breed(s, a, b, 'Twin', () => 0.2).secondary, null);
  audit(s);
});
test('Strong Blood and Wild Card change inheritance odds in either slot', () => {
  const [s, a, b] = funded();
  assert.equal(G.pairing(a, b).damChance, 0.5);
  a.secondary = T.strongBlood;
  a.secondaryKnown = true;
  b.ability = T.wildCard;
  b.known = true;
  assert.equal(G.pairing(a, b).damChance, 0.7);
  assert.equal(G.pairing(a, b).mutationRate, 0.12);
  assert.equal(G.breed(s, a, b, 'Sky', () => 0.6).ability, T.strongBlood);
  assert.ok(G.breed(s, a, b, 'Sun', () => 0.1).mutation);
  b.secondary = T.strongBlood;
  b.secondaryKnown = true;
  assert.equal(G.pairing(a, b).damChance, 0.5);
  a.secondary = null;
  assert.equal(G.pairing(a, b).damChance, 0.3);
  assert.equal(G.breed(s, a, b, 'Fire', () => 0.4).ability, T.wildCard);
  audit(s);
});
test('Sales and mutations draw from all 25 ordinary talents and never award Crown Fire', () => {
  const [s] = season();
  assert.equal(ordinary.length, 25);
  const sales = new Set();
  for (let i = 0; i < 500; i++) {
    s.book.seed = i;
    sales.add(G.lot(s, 0).x.ability);
  }
  assert.deepEqual(sales, new Set(ordinary));
  for (let i = 0; i < ordinary.length; i++) {
    const copy = structuredClone(s);
    const rolls = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, (i + 0.5) / ordinary.length];
    const foal = G.breed(copy, ...copy.horses, 'Spark', () => rolls.shift() ?? 0.5);
    assert.equal(foal.ability, ordinary[i]);
    assert.equal(foal.legend, false);
    assert.equal(foal.known, !G.talents[foal.ability][2]);
    audit(copy);
  }
});
test('Stable talents affect workouts, recovery, longevity and podium bonding in either slot', () => {
  const [s, h, b] = season();
  const base = G.workout(s, h, 0, false).gain;
  h.secondary = T.learner;
  assert.ok(G.workout(s, h, 0, false).gain > base);
  h.secondary = T.recovery;
  h.fatigue = 75;
  G.rest(s, h);
  assert.equal(h.fatigue, 34);
  G.rest(s, b);
  assert.equal(h.fatigue, 16);
  h.secondary = T.champion;
  const bond = h.bond;
  finish(s, h, 0, 3);
  assert.equal(h.bond, bond + 9);
  h.secondary = T.developer;
  for (const curve of ['Early', 'Balanced', 'Late', 'Enduring']) {
    h.curve = curve;
    h.born = s.week - (curve === 'Enduring' ? 8 : 7) * 24;
    assert.equal(G.left(s, h), 24);
    assert.ok(G.maturity(s, h) > 0);
  }
});

function talentRace(ability, secondary = null, distance = 800, surface = 'Turf') {
  const [s, h] = season();
  Object.assign(h, { ability, secondary });
  const runners = G.lineup(s, h, G.courses[0]);
  const sim = new RaceSim({ runners, surface, distance, seed: 15 });
  const p = sim.player;
  const rival = sim.horses[0];
  p.d = 100;
  p.energy = 70;
  p.speed = 17;
  const step = () => {
    sim.order.sort((a, b) => b.d - a.d);
    sim.step(1 / 60);
  };
  return { s, h, sim, p, rival, step };
}
test('Both race talents can activate in the same step and are recorded only once at settlement', () => {
  const { s, h, p, step } = talentRace(T.secondWind, T.ironLungs);
  h.secondaryKnown = false;
  p.d = 500;
  step();
  assert.equal(h.known, false);
  assert.equal(h.secondaryKnown, false);
  assert.ok(p.energy > 82);
  step();
  assert.ok(p.energy < 83);
  assert.deepEqual(p.activated, [0, 1]);
  assert.deepEqual(finish(s, h, 0, 1, p.activated).discoveries, [0, 1]);
  assert.deepEqual(finish(s, h, 0, 1, p.activated).discoveries, []);
  validate(s);
});
test('Race talents save energy only under their own conditions and can stack while drafting', () => {
  function spent(id, second, distance, lane) {
    const { p, rival, step } = talentRace(id, second, distance);
    if (lane != null) {
      rival.d = lane === 0 ? p.d + 6 : p.d;
      rival.lane = p.lane + lane;
    }
    step();
    return 70 - p.energy;
  }
  const base = spent(T.learner);
  const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-10);
  close(spent(T.loneWolf), base * 0.9);
  close(spent(T.marathon, null, 2000), base);
  close(spent(T.marathon, null, 2400), base * 0.86);
  close(spent(T.unshakeable), base);
  close(spent(T.unshakeable, null, 800, 2), base * 0.92);
  close(spent(T.slipstream), base);
  close(spent(T.slipstream, T.ironLungs, 800, 0), base * 0.61 * 0.88 * 0.88);
});
test('Speed talents respect surface, field, distance, rail, turns and position entering the stretch', () => {
  const rail = talentRace(T.rail, T.sureFooted);
  rail.step();
  assert.deepEqual(rail.p.activated, []);
  rail.p.lane = -7;
  rail.p.d = 400;
  rail.step();
  assert.deepEqual(rail.p.activated, [T.rail, T.sureFooted]);
  const sprint = talentRace(T.sprint, T.versatile, 1000, 'Dirt');
  const mile = talentRace(T.sprint, T.versatile, 1600);
  for (const race of [sprint, mile]) {
    race.p.speed = 0;
    for (let i = 0; i < 6; i++) race.step();
  }
  assert.ok(sprint.p.speed > mile.p.speed);
  assert.deepEqual(sprint.p.activated, [T.sprint, T.versatile]);
  assert.deepEqual(mile.p.activated, []);
  const strong = talentRace(T.giantKiller);
  strong.step();
  assert.deepEqual(strong.p.activated, []);
  const elite = G.courses[8];
  const sim = new RaceSim({ ...elite, runners: G.lineup(strong.s, strong.h, elite), seed: 88 });
  sim.step(1 / 60);
  assert.deepEqual(sim.player.activated, [T.giantKiller]);
  for (const behind of [true, false]) {
    const race = talentRace(T.comeback);
    race.p.d = 500;
    if (behind) for (const other of race.sim.horses) if (!other.player) other.d = 520;
    race.step();
    for (const other of race.sim.horses) if (!other.player) other.d = behind ? 470 : 520;
    race.step();
    assert.equal(race.p.activated.includes(T.comeback), behind);
  }
});

function verified(s) {
  const saved = JSON.parse(JSON.stringify(s));
  const result = verifyCareer(saved);
  assert.equal(result.status, 'Verified', result.reason);
  assert.deepEqual(result.career, saved);
  assert.notEqual(result.career.horses[0], saved.horses[0]);
  return result.career;
}
function rejected(s, ...edits) {
  for (const edit of edits) {
    const copy = structuredClone(s);
    edit(copy);
    const result = verifyCareer(copy);
    assert.equal(result.status, 'Unverified', edit.toString());
    assert.equal(result.career, undefined);
  }
}
function recordedRace(s, h, i = 0, analog = false) {
  const race = makeRace(s, h, G.meeting(s, i));
  while (race.sim.player.finish === null) {
    const tick = race.steps;
    assert.ok(tick < 60 * 230);
    const stick = analog && tick >= 50 && tick < 90 ? stickInput(-12, -29, 40) : { up: true };
    ride(race, { ...stick, burst: [310, 1110, 2190].includes(tick) });
  }
  const result = finishRace(s, h, race);
  G.awardMilestones(s);
  return result;
}

test('Verification rebuilds two generations of foals, their genetics and exact training history', () => {
  const s = G.newSave(1, 2, 2);
  verified(s);
  const [dam, sire] = s.horses;
  const foal = G.breed(s, dam, sire, 'River');
  G.awardMilestones(s);
  assert.equal(foal.sex, 'Mare');
  assert.equal(foal.secondary, dam.ability);
  assert.equal(G.groom(s, foal, 6), false);
  assert.equal(s.journal.actions.length, 1);
  G.rest(s, dam);
  G.rest(s, sire);
  assert.ok(G.groom(s, foal, 3));
  assert.ok(G.train(s, foal, 0, true, 2.5));
  assert.ok(G.feed(s, foal, 1));
  assert.ok(G.train(s, foal, 1, false, 3));
  assert.ok(G.rename(s, foal, 'Meadow'));
  assert.ok(G.customize(s, 'Valley', 4));
  const origin = s.journal.origins[2];
  assert.equal(origin.name, 'River');
  assert.ok(origin.stats[0] < foal.speed);
  const loaded = verified(s);
  const next = G.breed(loaded, loaded.horses[2], G.studs[0], 'Forest');
  assert.equal(next.generation, 3);
  G.awardMilestones(loaded);
  loaded.active = sire.id;
  loaded.selected = 3;
  loaded.options.camera = 6;
  loaded.options.quality = 'Low';
  verified(loaded);
  rejected(loaded,
    (x) => x.horses[2].speed++,
    (x) => x.horses[2].caps[1]++,
    (x) => x.horses[2].limit++,
    (x) => x.horses[2].generation++,
    (x) => x.horses[2].parents.reverse(),
    (x) => x.horses[2].ancestors.pop(),
    (x) => x.horses[3].legend = true,
    (x) => x.journal.origins[2].stats[0]++,
    (x) => x.journal.actions[0][4] = 2,
    (x) => x.journal.seed = x.book.seed = 3,
    (x) => x.horses[0].ability = x.journal.origins[0].ability = T.ironLungs,
    (x) => x.horses[3].secondary = T.athlete,
    (x) => x.active = next.id,
  );
});

test('Earlier founder workouts still verify and only future training slows after upgrade', () => {
  const s = G.newSave(1, 2, 123);
  const [h] = s.horses;
  develop(s, h, 3, 37);
  // The first drill crossing 70% took speed from 78.7 to 81.2 under rules 2.
  assert.equal(h.speed, 80.7);
  s.journal.rules = 2;
  h.speed = 81.2;
  const loaded = G.validated(s);
  assert.equal(loaded.journal.legacyTrainingWeeks, 37);
  assert.equal(loaded.horses[0].speed, 81.2);
  verified(loaded);

  const [mare] = loaded.horses;
  develop(loaded, mare, 3, 3);
  assert.equal(mare.stamina, 81.2); // +1.9 instead of +2.5
  assert.equal(G.validated(loaded).journal.legacyTrainingWeeks, 37);
  verified(loaded);
  rejected(loaded,
    (x) => delete x.journal.legacyTrainingWeeks,
    (x) => x.journal.legacyTrainingWeeks = x.week,
    (x) => x.journal.legacyTrainingWeeks = x.week + 1,
  );
});

test('Old births still verify and the next foal uses all recorded parent training', () => {
  const s = G.newSave(1, 2, 2468);
  for (const i of [0, 1]) for (const h of s.horses) G.train(s, h, i, true);
  const child = G.breed(s, ...s.horses, 'Breeze');
  G.awardMilestones(s);
  assert.equal(child.parentBonus, 1);
  verified(s);
  // Recorded with the same seed and drills before parental development was introduced.
  const original = [75, 63, 74, 73];
  s.journal.rules = 1;
  s.journal.origins[2].stats = original;
  G.stats.forEach((k, i) => (child[k] = original[i]));
  delete child.parentBonus;
  const imported = verifyCareer(s);
  assert.equal(imported.status, 'Verified');
  const loaded = G.validated(s);
  assert.deepEqual(loaded, imported.career);
  assert.equal(loaded.journal.legacyFoals, 1);
  assert.equal(G.development(loaded, child).progress, 0);
  const next = G.breed(loaded, ...loaded.horses.slice(0, 2), 'Brook');
  assert.equal(next.parentBonus, 1);
  G.awardMilestones(loaded);
  verified(loaded);
  rejected(loaded,
    (x) => delete x.journal.legacyFoals,
    (x) => x.journal.legacyFoals++,
    (x) => x.journal.legacyFoals = 3,
    (x) => x.horses[3].parentBonus++,
    (x) => x.horses[3].speed = ++x.journal.origins[3].stats[0],
  );
});
test('The same seed and breeding choices repeat a rare variation after reload', () => {
  const s = G.newSave(7, 10, 25);
  const reloaded = G.validated(JSON.parse(JSON.stringify(s)));
  const foal = G.breed(s, ...s.horses, 'Nova');
  assert.ok(foal.mutation);
  assert.deepEqual(G.breed(reloaded, ...reloaded.horses, 'Nova'), foal);
  G.awardMilestones(s);
  verified(s);
  rejected(s, (x) => x.journal.origins[2].mutation = x.horses[2].mutation = '');
});

test('Verification replays analog controls, taps, discoveries and finishes instead of trusting prizes', () => {
  const s = G.newSave(3, 8, 123);
  const h = s.horses[0];
  recordedRace(s, h, 0, true);
  const race = s.journal.actions[0];
  assert.equal(race[0], 'race');
  assert.equal(race[3].length, 9 * 6);
  assert.ok(race[3][7] > 0 && race[3][7] < 1);
  assert.ok(h.known);
  verified(s);
  rejected(s,
    (x) => x.journal.actions[0][3] = null,
    (x) => x.journal.actions[0][3][0] = 1,
    (x) => x.journal.actions[0][3][1] = -1,
    (x) => x.journal.actions[0][3][3] = 0,
    (x) => x.journal.actions[0][3][6] = 0,
    (x) => x.journal.actions[0][3][5] = 2,
    (x) => x.journal.actions[0][3].push(20000, 0, 0, 0, 0, 0),
    (x) => x.journal.actions[0][4] = race[4] === 1 ? 2 : 1,
    (x) => x.journal.actions[0][5] = x.log[0].time = x.times[0] = 20,
    (x) => x.journal.actions[0][6].pop(),
    (x) => x.log[0].prize++,
    (x) => x.horses[0].known = false,
    (x) => x.totals.wins++,
    (x) => x.achieved.push(9),
  );
});

test('A replay can reproduce race income, a bloodline, an auction, staff and an invitational', () => {
  const s = G.newSave(1, 2, 177);
  const [dam, sire] = s.horses;
  for (let i = 0; i < 8; i++) {
    recordedRace(s, dam);
    G.rest(s, dam);
  }
  assert.ok(G.foundLine(s, dam, 'speed', 'Skies'));
  assert.ok(!G.foundLine(s, dam, 'stamina', 'Another'));
  const child = G.breed(s, dam, sire, 'Sky Blue');
  assert.deepEqual(child.lines, [0]);
  G.awardMilestones(s);
  const sale = verified(s);
  const l = G.lot(sale, 0);
  assert.ok(G.inspect(sale, l.id));
  assert.ok(G.bid(sale, l.id, l.top).won);
  assert.equal(sale.journal.origins.at(-1).source, 'auction');
  verified(sale);
  rejected(sale,
    (x) => x.horses.at(-1).auction++,
    (x) => x.horses.at(-1).budget++,
    (x) => x.lines[0].stat = 'stamina',
    (x) => x.journal.actions.at(-1)[1]++,
  );
  assert.ok(G.build(s, 1));
  assert.ok(G.hire(s, 1));
  G.rest(s, dam);
  assert.ok(G.commission(s, dam, 0, 'Valley Cup'));
  recordedRace(s, dam, 13);
  verified(s);
  rejected(s, (x) => x.book.stars++, (x) => x.book.booking.done = false);
});

test('Rolling result and ledger limits leave the complete replay and estate purchases intact', () => {
  const s = G.newSave(1, 2, 57);
  const [dam, sire] = s.horses;
  for (let i = 0; i < 52; i++) {
    const h = i < 10 && i % 2 ? sire : dam;
    recordedRace(s, h);
    assert.ok(G.feed(s, h, 0));
    G.awardMilestones(s);
    if (i >= 10) G.rest(s, h);
  }
  assert.equal(s.log.length, 50);
  assert.equal(s.book.ledger.length, 80);
  assert.equal(s.journal.actions.filter(([kind]) => kind === 'race').length, 52);
  assert.ok(G.cast(s, dam, 0));
  assert.ok(G.equip(s, 1));
  verified(s);
  rejected(s, (x) => x.journal.actions[0][5]++);
});

test('Retirement, rescue and further training survive a complete replay', () => {
  const s = G.newSave(5, 9, 13);
  const [dam] = s.horses;
  for (let i = 0; i < 96; i++) {
    G.groom(s, dam, 6);
    G.awardMilestones(s);
    G.rest(s, dam);
  }
  const rescue = G.rescue(s);
  assert.ok(rescue);
  G.train(s, rescue, 0, false, 1.5);
  assert.equal(s.journal.origins.at(-1).source, 'rescue');
  assert.equal(s.journal.actions.length, 194);
  verified(s);
});

test('Invalid commands, extra data, missing histories and unearned progress never verify', () => {
  const s = G.newSave(1, 2, 91);
  G.groom(s, s.horses[0], 6);
  G.train(s, s.horses[0], 1, true, 3);
  verified(s);
  rejected(s,
    (x) => delete x.journal,
    (x) => x.journal.rules++,
    (x) => x.journal.founders.reverse(),
    (x) => x.journal.actions.shift(),
    (x) => x.journal.actions.reverse(),
    (x) => x.journal.actions[0].push('extra'),
    (x) => x.journal.actions[0][2] = 100,
    (x) => x.journal.actions[1][4] = 3.01,
    (x) => x.journal.actions[1][4] = 2.9,
    (x) => x.journal.actions[1][3] = 'false',
    (x) => x.journal.actions.push(['line', 1, 'speed', 'Sky']),
    (x) => x.journal.actions.push(['post', 10000]),
    (x) => x.journal.actions.push(['groom', 21, 3]),
    (x) => x.horses[0].pacePenalty = -1,
    (x) => x.horses[0].sessions++,
    (x) => x.book.opening = x.funds = 999999,
    (x) => x.verified = true,
  );
});

test('Versions one through four stay playable as Legacy and cannot gain verification by upgrading', () => {
  for (let version = 1; version <= 4; version++) {
    const s = G.newSave();
    s.version = version;
    assert.equal(verifyCareer(s).status, 'Legacy');
    const old = G.validated(s);
    assert.equal(old.version, 4);
    assert.equal(old.journal, undefined);
    G.rest(old, old.horses[0]);
    assert.equal(verifyCareer(old).status, 'Legacy');
    old.version = 5;
    assert.equal(verifyCareer(old).status, 'Unverified');
  }
});

test('The benchmark crosses every founding pair with each strategy, estate, and collecting option', () => {
  const jobs = matrix();
  assert.equal(jobs.length, 2880);
  assert.equal(new Set(jobs.map(j =>
    [j.mare, j.stallion, j.policy, j.seed, j.collecting].join('/'))).size, jobs.length);
  assert.equal(new Set(jobs.map(j => j.mare + '/' + j.stallion)).size, 36);
  assert.deepEqual([...new Set(jobs.map(j => j.seed))], [1, 6, 25, 57, 177]);
  assert.equal(matrix({ quick: true }).length, 16);
  assert.deepEqual(matrix({ pairs: [36, 1], seeds: [6, 1], riding: 'casual' }),
    jobs.filter(j => [1, 36].includes(j.pair) && [1, 6].includes(j.seed))
      .map(j => ({ ...j, riding: 'casual' })));
  for (const invalid of [{ policies: ['typo'] }, { seeds: [] }, { pairs: [1, 1] },
    { riding: 'auto' }, { collecting: ['no'] }]) assert.throws(() => matrix(invalid));
});

test('The six original scripts reproduce every column of the 18 default pilot snapshots', () => {
  const file = new URL('./tools/fixtures/economy-default.csv', import.meta.url);
  const [header, ...expected] = readFileSync(file, 'utf8').trimEnd().split(/\r?\n/);
  const keys = header.split(','), actual = [];
  for (const policy of ['casual', 'experienced', 'farmer', 'breeder', 'purse', 'noStaff']) {
    const [job] = matrix({
      quick: true, policies: [policy], riding: policy === 'casual' ? 'casual' : 'paced',
      collecting: [policy === 'farmer' || policy === 'purse' ? 'off' : 'on'],
    });
    for (const row of runCareer(job)) {
      const open = row.events.filter(e => e.type === 'open');
      const other = row.events.filter(e => e.type === 'age' || e.type === 'graded');
      const starts = events => events.reduce((n, e) => n + e.starts, 0);
      const coins = events => events.reduce((n, e) => n + e.purse + e.firstBonus + e.crownBonus, 0);
      const pilot = {
        ...row, ...row.actions, ...row.expenses, raceSeconds: +row.raceSeconds.toFixed(2),
        buildings: Object.values(row.buildings).filter(Boolean).length,
        openStarts: starts(open), openCoins: coins(open), otherStarts: starts(other),
        otherCoins: coins(other), hosted: starts(row.events.filter(e => e.type === 'hosted')),
      };
      actual.push(keys.map(key => pilot[key]).join(','));
    }
  }
  assert.equal(expected.length, 18);
  assert.deepEqual(actual, expected);
});

test('Economy reports distinguish age races, graded fixtures, the Final, opens and hosted races', () => {
  assert.deepEqual(G.courses.map(eventType), [
    'open', 'graded', 'graded', 'graded', 'graded', 'graded', 'graded', 'graded',
    'graded', 'age', 'age', 'graded', 'open',
  ]);
  const s = G.newSave(1, 2, 1);
  for (const tier of G.shows.keys()) {
    const event = G.showCourse(s, tier, 'Estate Cup');
    assert.equal(eventType(event), 'hosted');
    assert.deepEqual(raceIncome(event, { place: 1, prize: 0 }),
      { purse: 0, firstBonus: 0, crownBonus: 0 });
  }
});

test('Base purses exclude first-event and Triple Crown awards, even when earned together', () => {
  assert.deepEqual(raceIncome(G.courses[6], { first: true, crown: true, prize: 10250, place: 1 }),
    { purse: 4000, firstBonus: 250, crownBonus: 6000 });
  assert.throws(() => raceIncome(G.courses[6], { prize: 10250, place: 1 }));
});

test('Verified careers reconcile beyond capped histories and resume in canonical order', t => {
  const out = mkdtempSync(join(tmpdir(), 'heirloom-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const invoke = (policies, ...args) => spawnSync(process.execPath, ['tools/economy.mjs', 'full',
    '--out', out, '--pairs', '1', '--seeds', '1', '--collecting', 'off', '--policies', policies,
    '--workers', '1', ...args], { encoding: 'utf8' });
  const run = (policies, resumed, ...args) => {
    const child = invoke(policies, ...args);
    assert.equal(child.status, 0, child.stderr);
    assert.ok(child.stderr.includes(resumed + ' resumed'), child.stderr);
    return readFileSync(join(out, 'snapshots.jsonl'), 'utf8');
  };
  const first = run('graded', '0/1');
  const cache = join(out, 'careers');
  const graded = join(cache, readdirSync(cache)[0]);
  const original = readFileSync(graded, 'utf8');
  const both = run('graded,selective', '1/2');
  const expected = join(out, 'reference.csv');
  const csv = readFileSync(join(out, 'metrics.csv'), 'utf8');
  writeFileSync(expected, csv);
  assert.equal(both, run('selective,graded', '2/2', '--check', expected));
  writeFileSync(expected, csv.replace('paced', 'casual'));
  const changed = invoke('graded,selective', '--check', expected);
  assert.equal(changed.status, 1);
  assert.match(changed.stderr, /regression on CSV line 2/);
  // Comparing a subset against the previous report must keep failing on retry.
  const reports = () => ['snapshots.jsonl', 'metrics.csv', 'summary.json']
    .map(name => readFileSync(join(out, name), 'utf8'));
  const baseline = reports();
  for (let i = 0; i < 2; i++) {
    const mismatch = invoke('graded', '--check', join(out, 'metrics.csv'));
    assert.equal(mismatch.status, 1);
    assert.match(mismatch.stderr, /regression on CSV line 2/);
    assert.deepEqual(reports(), baseline);
  }
  assert.ok(both.endsWith(first));
  const rows = both.trimEnd().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(rows.map(r => r.week), [24, 120, 240, 24, 120, 240]);
  for (const r of rows) {
    assert.equal(r.finalReplay, 'Verified');
    assert.equal(r.cash, r.opening + r.earned - r.spent);
    assert.equal(Object.values(r.expenses).reduce((a, b) => a + b), r.spent);
    assert.equal(Object.values(r.actions).reduce((a, b) => a + b), r.week);
    assert.equal(r.expenses.sculptures + r.expenses.styles + r.expenses.hosting, 0);
    assert.equal(r.events.reduce((n, e) => n + e.starts, 0), r.starts);
    assert.equal(r.events.reduce((n, e) => n + e.purse + e.firstBonus + e.crownBonus, 0)
      + r.milestoneCoins, r.earned);
    assert.ok(Math.abs(r.events.reduce((n, e) => n + e.seconds, 0) - r.raceSeconds) < 1e-7);
  }
  const selective = rows[2], specialist = rows[5];
  assert.ok(selective.expenses.staff > 0 && selective.buildings.gallop);
  assert.ok(selective.expenses.staff <= G.crew[0][2] * selective.roster);
  assert.equal(rows[0].expenses.staff, 0);
  assert.equal(rows[0].orchardAffordable, 1);
  assert.equal(selective.milestones['Grand estate'], Math.max(...Object.values(selective.buildings)));
  assert.equal(selective.firstHomeWin, selective.milestones['The dynasty']);
  assert.ok(specialist.starts > 80 && specialist.events.some(e => e.type === 'graded'));
  assert.ok(specialist.events.every(e => e.type !== 'age'));
  assert.equal(specialist.buildings.gallop, null);
  // A plausible-looking edit with the original checksum must trigger a fresh run.
  const broken = JSON.parse(original);
  broken.rows[0].cash++;
  writeFileSync(graded, JSON.stringify(broken));
  assert.equal(run('graded', '0/1'), first);
  assert.equal(readFileSync(graded, 'utf8'), original);
});

test('Reports use paired career deltas, count misses and reject partial or duplicate snapshots', () => {
  // Synthetic arithmetic check. The median of differences differs from the
  // difference of medians. One control has a different estate and cannot match.
  const rows = [];
  function example(policy, seed, mid, end) {
    for (const week of [24, 120, 240]) rows.push({
      policy, pair: 1, mare: 1, stallion: 2, seed, week, collecting: 'off', riding: 'paced',
      cash: week === 240 ? end : mid, raceSeconds: week, purse: week * 2, starts: week,
      earned: 0, spent: 0, firstBonus: 0, crownBonus: 0, milestoneCoins: 0, foals: 0,
      generation: 1, roster: 2, active: 2, wins: 0, stars: 0, lines: 0, deepestWinner: 0,
      orchardAffordable: seed === 1 ? 2 : null,
      firstHomeWin: null, buildings: {}, milestones: {}, actions: {}, expenses: {}, events: [],
      finalReplay: 'Verified',
    });
  }
  example('graded', 1, 1000, 1120);
  example('graded', 6, 2000, 3200);
  example('graded', 25, 3000, 3000);
  example('farmer', 1, 1000, 1120);
  example('farmer', 6, 2000, 2120);
  example('farmer', 57, 3000, 6000);
  const result = summarize(rows);
  const group = result.groups.find(g => g.policy === 'graded');
  const [match] = result.comparisons;
  assert.equal(result.starts, 6 * 240);
  assert.equal(group.lateWeekly.median, 1);
  assert.equal(group.pursePerMinute.median, 120);
  assert.equal(group.weeks[2].cash.p10, 1496);
  assert.equal(group.weeks[2].cash.p90, 3160);
  assert.equal(group.weeks[2].orchardAffordable.missed, 2);
  assert.equal(group.weeks[2].firstHomeWin.median, null);
  assert.equal(match.n, 2);
  assert.equal(match.unmatched, 2);
  assert.equal(match.lateWeekly.median, 4.5);
  // An estate that stops racing still contributes its cash change. Its late
  // purse rate is undefined and must not become zero or a matched tie.
  const idle = rows.find(r => r.policy === 'farmer' && r.seed === 6 && r.week === 240);
  Object.assign(idle, { starts: 120, raceSeconds: 120, purse: 240 });
  const [withIdle] = summarize(rows).comparisons;
  assert.equal(withIdle.lateWeekly.n, 2);
  assert.equal(withIdle.pursePerMinute.n, 2);
  assert.equal(withIdle.latePursePerMinute.n, 1);
  assert.equal(withIdle.latePursePerMinute.tied, 1);
  assert.throws(() => summarize(rows.slice(1)), /Incomplete/);
  assert.throws(() => summarize([...rows, rows[0]]), /Duplicate/);
  assert.throws(() => summarize([{ ...rows[0], finalReplay: 'Unverified' }]), /Unverified/);
});
import './tests-family.mjs';
import './tests-archive.mjs';
import './tests-gallery.mjs';
import './tests-observer.mjs';
import './tests-report.mjs';
import './tests-grid.mjs';
import './tests-archive-ui.mjs';
