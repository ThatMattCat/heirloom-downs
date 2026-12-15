import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RaceSim } from './src/sim.js';
import { stickInput } from './src/stick.js';
import { T, ordinary } from './src/talents.js';
import * as G from './src/career.js';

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
test('Genetic forecast and offspring are independent of training. Silver and mutation inheritance', () => {
  const [s, h, b] = season(),
    copy = structuredClone(s);
  const f = G.breed(s, h, b, 'Aura', () => 0.8);
  const [x, y] = copy.horses;
  G.train(copy, x, 1, true, 3);
  G.train(copy, y, 0, true, 3);
  const g = G.breed(copy, x, y, 'Aurora', () => 0.8);
  for (const k of [...G.stats, 'ability', 'curve', 'limit', 'color']) assert.equal(f[k], g[k]);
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
    } else if (!h.sessions && h.fatigue < 38 && h.energy >= 88) {
      const c = G.fixture(G.courses[0], s.week);
      const sim = new RaceSim({ ...c, runners: G.lineup(s, h, c), seed: s.week * 378 + 103 });
      for (let step = 0; step < 60 * 230 && sim.player.finish === null; step++) {
        sim.step(1 / 60, { up: true, burst: step === 310 || step === 1110 || step === 2190 });
      }
      G.settle(s, h, c, sim.order.indexOf(sim.player) + 1, sim.player.finish, sim.player.activated);
    } else G.rest(s, h);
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
  assert.ok(develop(s, h, 3) > 48);
  assert.equal(G.spare(h), 0);
  assert.ok(G.left(s, h) >= 24);
  audit(s);
});
test('One inherited line leaves a second-generation foal short even with perfect timing', () => {
  const [s, dam, sire] = season();
  assert.equal(develop(s, sire, 3), 72);
  assert.ok(G.retired(s, sire) && G.spare(sire) > 0 && G.spare(sire) < 5);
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
        assert.equal(G.finishingRate(s, h), 1);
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
