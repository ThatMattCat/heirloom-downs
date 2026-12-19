import assert from 'node:assert/strict';
import * as Game from '../../src/career.js';
import { makeRace, ride, finishRace } from '../../src/race-record.js';
import { verifyCareer } from '../../src/verification.js';
import { createPolicy } from './policies.mjs';

const categories = {
  hire: 'staff', breed: 'breeding', build: 'facilities', bid: 'auction', inspect: 'auction',
  cast: 'sculptures', equip: 'styles', commission: 'hosting', feed: 'feed',
};
const buildingKeys = ['gallop', 'orchard', 'barn'];
const total = values => values.reduce((a, b) => a + b, 0);

export function eventType(c) {
  if (c.hosted) return 'hosted';
  if (c.grade === 'Open') return 'open';
  return c.grade.startsWith('Grade') || c.grade === 'Final' ? 'graded' : 'age';
}

export function raceIncome(c, result) {
  // Rules 3 includes both extras in prize. Fail visibly if the decomposition changes.
  const firstBonus = result.first ? 250 : 0;
  const crownBonus = result.crown ? 6000 : 0;
  const purse = result.prize - firstBonus - crownBonus;
  assert.equal(purse, Math.round(c.purse * [1, .65, .45, .33, .26, .22, .18, .15][result.place - 1]));
  return { purse, firstBonus, crownBonus };
}

export function runCareer(job) {
  const s = Game.newSave(job.mare, job.stallion, job.seed);
  const rows = [], events = new Map();
  const actions = { race: 0, train: 0, rest: 0, breed: 0 };
  const expenses = Object.fromEntries(Object.values(categories).map(key => [key, 0]));
  const buildings = Object.fromEntries(buildingKeys.map(key => [key, null]));
  const milestones = Object.fromEntries(Game.milestones.map(([title]) => [title, null]));
  let firstHomeWin = null, orchardAffordable = null, deepestWinner = 0;
  let raceSeconds = 0, milestoneCoins = 0;

  // Label every action with the 1-based week in which it began. The game
  // advances the calendar inside weekly actions, before awarding trophies.
  function afterAction(name, week, spent) {
    const cost = s.book.spent - spent;
    if (cost) {
      assert.ok(categories[name], 'Unclassified expense: ' + name);
      expenses[categories[name]] += cost;
    }
    if (Object.hasOwn(actions, name)) actions[name]++;
    const before = s.book.earned;
    for (const title of Game.awardMilestones(s)) milestones[title] = week;
    milestoneCoins += s.book.earned - before;
    if (s.funds >= Game.facilities[1][3]) orchardAffordable ??= week;
    assert.equal(s.funds, s.book.opening + s.book.earned - s.book.spent);
  }

  const G = { ...Game };
  for (const name of [...Object.keys(categories), 'rescue', 'groom', 'foundLine', 'train', 'rest']) {
    G[name] = (state, ...args) => {
      const { week, book: { spent }, journal: { actions: { length } } } = state;
      const value = Game[name](state, ...args);
      if (state.journal.actions.length !== length) {
        if (name === 'build') buildings[buildingKeys[args[0]]] = week + 1;
        afterAction(name, week + 1, spent);
      }
      return value;
    };
  }

  function race(h, c) {
    const week = s.week + 1, spent = s.book.spent;
    const a = makeRace(s, h, c);
    while (a.sim.player.finish === null) {
      const t = a.steps;
      if (t >= 60 * 360) throw Error('Race timeout');
      ride(a, {
        up: job.riding === 'casual' ? t % 180 < 140 : c.distance < 1300 || c.distance - a.sim.player.d < 820,
        burst: t === 310 || t === 1110 || t === 2190,
      });
    }
    const result = finishRace(s, h, a);
    afterAction('race', week, spent);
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
    if (place === 1) {
      if (h.generation > 1) firstHomeWin ??= week;
      deepestWinner = Math.max(h.generation, deepestWinner);
    }
  }

  function snapshot() {
    const { opening, earned, spent, stars } = s.book;
    const { starts, wins, foals, prizes } = s.totals;
    const results = [...events.values()];
    const sum = key => total(results.map(event => event[key]));
    const purse = sum('purse'), firstBonus = sum('firstBonus'), crownBonus = sum('crownBonus');
    assert.equal(sum('starts'), starts);
    assert.equal(actions.race, starts);
    assert.equal(total(Object.values(actions)), s.week);
    assert.equal(purse + firstBonus + crownBonus, prizes);
    assert.equal(prizes + milestoneCoins, earned);
    assert.equal(total(Object.values(expenses)), spent);
    return structuredClone({
      ...job, week: s.week, year: s.week / 24, opening, cash: s.funds, earned, spent,
      starts, wins, foals, stars, lines: s.lines.length, roster: s.horses.length,
      active: s.horses.filter(h => !Game.retired(s, h)).length,
      generation: Math.max(...s.horses.map(h => h.generation)),
      deepestWinner, firstHomeWin, orchardAffordable, buildings, milestones,
      actions, expenses, raceSeconds, purse, firstBonus, crownBonus, milestoneCoins, events: results,
    });
  }

  const decide = createPolicy(job, G, s, race);
  while (s.week < 240) {
    const before = s.week;
    decide();
    assert.equal(s.week, before + 1, 'Each decision must advance one week');
    if ([24, 120, 240].includes(s.week)) rows.push(snapshot());
  }
  const replay = verifyCareer(JSON.parse(JSON.stringify(s)));
  assert.equal(replay.status, 'Verified', JSON.stringify(job) + ': ' + replay.reason);
  for (const row of rows) row.finalReplay = replay.status;
  return rows;
}
