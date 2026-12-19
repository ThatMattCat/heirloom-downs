import assert from 'node:assert/strict';
import * as Game from '../../src/career.js';
import { makeRace, ride, finishRace } from '../../src/race-record.js';
import { verifyCareer } from '../../src/verification.js';
import { eventType, raceIncome } from '../economy/career.mjs';
import { createPolicy } from '../economy/policies.mjs';
import { createNonbreeder } from './nonbreeder.mjs';
import { createObserver } from './observer.mjs';

const categories = {
  hire: 'staff', breed: 'breeding', build: 'facilities', bid: 'auction', inspect: 'auction',
  cast: 'sculptures', equip: 'styles', commission: 'hosting', feed: 'feed',
};
const buildingsById = ['gallop', 'orchard', 'barn'];
const total = values => values.reduce((a, b) => a + b, 0);

function audit(s, row) {
  const { archive: a } = row;
  const cups = s.journal.actions.filter(cmd => cmd[0] === 'race' && cmd[2] === 8);
  assert.equal(cups.length, a.cupStarts);
  assert.equal(cups.filter(cmd => cmd[4] <= 3).length, a.cupPodiums);
  assert.equal(cups.filter(cmd => cmd[4] === 1).length, a.cupWins);
  const gold = Game.milestones.findIndex(([name]) => name === 'Gold standard');
  assert.equal(s.achieved.includes(gold), a.cupWins > 0);
  assert.equal(a.orders.length, s.book.archive?.length ?? 0);
  for (const [i, o] of a.orders.entries()) {
    const entry = s.book.archive[i];
    assert.deepEqual([entry.kind, entry.subject.id, entry.founder?.id ?? null, entry.week + 1],
      [o.kind, o.subject, o.founder, o.week]);
    assert.equal(o.cost, i ? 5000 : 15000);
  }
  if (row.policy !== 'nonbreeder') return;
  assert.ok(s.journal.origins.every(o => ['founder', 'auction', 'rescue'].includes(o.source)));
  assert.ok(s.journal.actions.every(([name]) =>
    !['breed', 'line', 'hire', 'inspect'].includes(name)));
  assert.equal(s.totals.foals, 0);
  assert.equal(row.actions.breed, 0);
  assert.equal(row.expenses.breeding, 0);
  assert.equal(row.firstHomeWin, null);
  assert.equal(a.dates.homeWin, null);
  assert.equal(a.cupDeclines, 0);
  assert.equal(a.bidWins, s.journal.origins.filter(o => o.source === 'auction').length);
  assert.equal(a.rescues, s.journal.origins.filter(o => o.source === 'rescue').length);
}

export function runArchiveCareer(job, inspect = null) {
  const { batch, arm, policy, pair, mare, stallion, seed, collecting, riding } = job;
  const s = Game.newSave(mare, stallion, seed);
  const observer = createObserver(job, s);
  const rows = [], events = new Map();
  const actions = { race: 0, train: 0, rest: 0, breed: 0 };
  const expenses = Object.fromEntries(Object.values(categories).map(key => [key, 0]));
  const buildings = Object.fromEntries(buildingsById.map(key => [key, null]));
  const milestones = Object.fromEntries(Game.milestones.map(([title]) => [title, null]));
  let orchardAffordable = null, deepestWinner = 0;
  let raceSeconds = 0, milestoneCoins = 0;

  // Book one action, then all resulting milestones, before the next choice.
  function afterAction(name, week, spent, earned, result) {
    const cost = s.book.spent - spent;
    if (cost && name !== 'archive') {
      assert.ok(categories[name], 'Unclassified expense: ' + name);
      expenses[categories[name]] += cost;
    }
    if (Object.hasOwn(actions, name)) actions[name]++;
    const before = s.book.earned;
    const trophies = Game.awardMilestones(s);
    for (const title of trophies) milestones[title] = week;
    milestoneCoins += s.book.earned - before;
    if (s.funds >= Game.facilities[1][3]) orchardAffordable ??= week;
    assert.ok(s.funds >= 0);
    assert.equal(s.funds, s.book.opening + s.book.earned - s.book.spent);
    observer.action(cost, s.book.earned - earned, trophies, result);
  }

  const G = { ...Game };
  for (const name of [...Object.keys(categories), 'rescue', 'groom', 'foundLine', 'train', 'rest', 'archive']) {
    G[name] = (state, ...args) => {
      const { week, book: { spent, earned }, journal: { actions: { length } } } = state;
      const value = Game[name](state, ...args);
      if (state.journal.actions.length !== length) {
        assert.equal(state.journal.actions.length, length + 1);
        if (name === 'build') buildings[buildingsById[args[0]]] = week + 1;
        afterAction(name, week + 1, spent, earned, value);
      }
      return value;
    };
  }

  function race(h, c) {
    const { week, book: { spent, earned } } = s;
    const a = makeRace(s, h, c);
    while (a.sim.player.finish === null) {
      const t = a.steps;
      if (t >= 60 * 360) throw Error('Race timeout');
      ride(a, {
        up: riding === 'casual' ? t % 180 < 140 : c.distance < 1300 || c.distance - a.sim.player.d < 820,
        burst: t === 310 || t === 1110 || t === 2190,
      });
    }
    const result = finishRace(s, h, a);
    afterAction('race', week + 1, spent, earned, result);
    raceSeconds += result.time;
    const { place } = result;
    const key = c.i * 10 + place;
    if (!events.has(key)) events.set(key, {
      id: c.i, title: c.title, type: eventType(c), place,
      starts: 0, seconds: 0, purse: 0, firstBonus: 0, crownBonus: 0,
    });
    const event = events.get(key);
    event.starts++;
    event.seconds += result.time;
    for (const [field, amount] of Object.entries(raceIncome(c, result))) event[field] += amount;
    if (place === 1) deepestWinner = Math.max(h.generation, deepestWinner);
  }

  function snapshot() {
    const { opening, earned, spent, stars } = s.book;
    const { starts, wins, foals, prizes } = s.totals;
    const results = [...events.values()];
    const sum = key => total(results.map(event => event[key]));
    const purse = sum('purse'), firstBonus = sum('firstBonus'), crownBonus = sum('crownBonus');
    const archive = observer.snapshot();
    assert.equal(sum('starts'), starts);
    assert.equal(actions.race, starts);
    assert.equal(total(Object.values(actions)), s.week);
    assert.equal(purse + firstBonus + crownBonus, prizes);
    assert.equal(prizes + milestoneCoins, earned);
    assert.equal(total(Object.values(expenses)) + archive.wingSpend + archive.baySpend, spent);
    // Keep the historical projection in precisely the original key order.
    const row = structuredClone({
      policy, pair, mare, stallion, seed, collecting, riding,
      week: s.week, year: s.week / 24, opening, cash: s.funds, earned, spent,
      starts, wins, foals, stars, lines: s.lines.length, roster: s.horses.length,
      active: s.horses.filter(h => !Game.retired(s, h)).length,
      generation: Math.max(...s.horses.map(h => h.generation)),
      deepestWinner, firstHomeWin: archive.dates.homeWin, orchardAffordable, buildings, milestones,
      actions, expenses, raceSeconds, purse, firstBonus, crownBonus, milestoneCoins, events: results,
      finalReplay: null, batch, arm, archive,
    });
    audit(s, row);
    return row;
  }

  const decide = policy === 'nonbreeder' ? createNonbreeder(job, G, s, race, observer.recruitment)
    : createPolicy(job, G, s, race);
  while (s.week < 240) {
    const before = s.week;
    observer.open(G);
    assert.equal(s.week, before);
    decide();
    assert.equal(s.week, before + 1, 'Each decision must advance one week');
    observer.close();
    if ([24, 120, 240].includes(s.week)) rows.push(snapshot());
  }
  const replay = verifyCareer(JSON.parse(JSON.stringify(s)));
  assert.equal(replay.status, 'Verified', JSON.stringify(job) + ': ' + replay.reason);
  audit(replay.career, rows.at(-1));
  for (const row of rows) row.finalReplay = replay.status;
  if (inspect) inspect(replay.career);
  return { rows, trace: observer.trace };
}
