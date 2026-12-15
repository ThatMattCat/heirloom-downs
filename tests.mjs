import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RaceSim } from './src/sim.js';
import { stickInput } from './src/stick.js';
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

function season() {
  const s = G.newSave();
  return [s, ...s.horses];
}
function finish(s, h, i = 0, place = 8, triggered = false) {
  return G.settle(s, h, G.fixture(G.courses[i], s.week), place, 55, triggered);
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
  for (let i = 2; i <= 7; i++) {
    h.born = -i * 24;
    assert.equal(G.maturity(s, h), [1.25, 1.1, 1, 0.9, 0.65, 0.4][i - 2]);
  }
  h.born = -192;
  assert.ok(G.retired(s, h));
  assert.throws(() => finish(s, h));
  assert.ok(!G.train(s, h, 2, true, 3));
  h.curve = 'Enduring';
  assert.ok(!G.retired(s, h));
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
    assert.equal(p.triggered, false);
    p.speed = 15;
    p.d = 850;
    p.energy = 33;
    p.lastRank = 1;
    sim.horses[0].lane = p.lane;
    sim.horses[0].d = 854.8;
    sim.order.sort((a, b) => b.d - a.d);
    sim.step(1 / 60);
    assert.ok(p.triggered, 'talent ' + ability);
    if (ability === 0) assert.ok(p.energy > 45);
    if (ability === 8) assert.equal(p.boostUntil, 3);
    assert.equal(finish(s, h, 12, 2, p.triggered).discovery, true);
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
  assert.equal(career.version, 3);
  assert.equal(h.sessions, 0);
  assert.equal(G.left(s, h), 12);
  assert.ok(G.sum(h) <= 279);
  validate(career);
});
test('Bad save data is rejected', () => {
  assert.throws(() => G.validated({}));
  const [s, h] = season();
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
  const old = structuredClone(s),
    converted = G.validated(s);
  assert.equal(converted.version, 3);
  assert.deepEqual(converted.horses, old.horses);
  assert.equal(converted.book.opening, old.funds);
  assert.equal(converted.book.earned, 0);
  audit(converted);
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
  assert.equal(s.horses.length, 3);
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
  const [s, h, b, m] = funded();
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
