import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from './src/career.js';
import { runArchiveCareer } from './tools/archive/career.mjs';
import { createNonbreeder, recruit } from './tools/archive/nonbreeder.mjs';
import { createObserver, nextChoice } from './tools/archive/observer.mjs';
import { metricsCsv } from './tools/economy/report.mjs';

const base = {
  batch: 'quick', mare: 1, stallion: 2, pair: 1, seed: 1, collecting: 'off', riding: 'paced',
  policy: 'nonbreeder', arm: 'guarded',
};

test('Nonbreeders bid the first affordable maximum, and an actual lower losing bid costs nothing', () => {
  for (const seed of [1, 6, 25, 57, 177]) {
    const s = G.newSave(1, 2, seed);
    const select = G.lot(s, 1), cheap = G.lot(s, 0);
    assert.equal(recruit(G, s), 'no affordable lot');
    s.funds = select.top + 4000;
    assert.equal(recruit(G, s), 'won');
    assert.deepEqual(s.journal.actions, [['bid', select.id, select.top]]);
    assert.ok(s.funds >= 4000);
    assert.equal(recruit(G, s), null);

    const other = G.newSave(1, 2, seed);
    other.funds = select.top + 3999;
    assert.equal(recruit(G, other), 'won');
    assert.deepEqual(other.journal.actions, [['bid', cheap.id, cheap.top]]);
  }
  const s = G.newSave(1, 2, 1);
  const lot = [0, 1, 2].map(i => G.lot(s, i)).find(l => l.rival >= l.reserve);
  s.funds = lot.top + 4000;
  const before = s.funds;
  assert.equal(G.bid(s, lot.id, lot.reserve).won, false);
  assert.equal(s.funds, before);
  assert.equal(s.book.spent, 0);
  assert.equal(s.horses.length, 2);
  assert.equal(s.totals.foals, 0);
});

test('A broke nonbreeder can rescue, groom and take a free start with all original runners retired', () => {
  const s = G.newSave(1, 2, 1);
  s.week = 240;
  s.funds = 0;
  assert.ok(G.resting(s));
  let selected = null;
  createNonbreeder(base, G, s, (h, c) => {
    selected = h;
    assert.ok(!G.cannotRace(s, h, c));
  }, reason => assert.equal(reason, 'no affordable lot'))();
  assert.equal(selected, s.horses.at(-1));
  assert.deepEqual(s.journal.actions, [['rescue'], ['groom', selected.id, 6]]);
  assert.equal(s.funds, 0);
});

test('The Final precedes workouts, with a legal unassisted start or one selected feed', () => {
  for (const [funds, energy, finalEnergy] of [[0, 45, 45], [4175, 44, 80], [4095, 65, 90]]) {
    const s = G.newSave(1, 2, 1);
    s.week = 23;
    s.funds = funds;
    const [runner, other] = s.horses;
    Object.assign(runner, { energy, podiums: 3, graded: 1, sessions: 2 });
    other.energy = 54;
    let start = null;
    createNonbreeder(base, G, s, (h, c) => { start = [h.id, c.i]; }, () => {})();
    assert.deepEqual(start, [runner.id, 8]);
    assert.equal(runner.energy, finalEnergy);
    assert.equal(other.energy, 54);
    assert.equal(s.funds, funds ? 4000 : 0);
    assert.equal(s.journal.actions.filter(a => a[0] === 'feed').length, Number(funds > 0));
  }
});

test('Family-first orders wait, then skip all choices for the first displayed subject', () => {
  const choices = { family: [], racing: [{ subjectId: 3 }, { subjectId: 5 }] };
  for (const p of ['casual', 'breeder']) assert.equal(nextChoice(p, choices, []), undefined);
  assert.equal(nextChoice('graded', choices, []), choices.racing[0]);
  choices.family.push({ subjectId: 3, founderId: 1 }, { subjectId: 3, founderId: 2 });
  assert.equal(nextChoice('graded', choices, []), choices.family[0]);
  assert.equal(nextChoice('nonbreeder', choices, []), choices.racing[0]);
  assert.equal(nextChoice('breeder', choices, [{ subject: 3 }]), choices.racing[1]);
});

test('A final-week podium can qualify a retiring runner but cannot create a week 241 decision', () => {
  const s = G.newSave(1, 2, 1), h = s.horses[0];
  s.week = 239;
  s.funds = 20000;
  Object.assign(h, { graceUntil: 240, podiums: 2, graded: 1, starts: 2 });
  const observer = createObserver(base, s);
  observer.open(G);
  const result = G.settle(s, h, G.meeting(s, 0), 2, 55);
  const trophies = G.awardMilestones(s);
  observer.action(0, result.prize + 250 * trophies.length, trophies, result);
  observer.close();
  assert.ok(G.retired(s, h));
  const { dates, orders } = observer.snapshot();
  assert.equal(dates.standard, 240);
  assert.equal(dates.joint19, 240);
  assert.equal(dates.offer19, null);
  assert.equal(observer.trace.decisions.length, 1);
  assert.deepEqual(orders, []);
});

test('An eager order closes its offer window before later balances reach the guarded threshold', () => {
  // Isolate observer timing. This synthetic threshold crossing is never a measurement.
  const s = G.newSave(1, 2, 1), h = s.horses[0];
  Object.assign(h, { starts: 2, podiums: 2, graded: 1 });
  const observer = createObserver({ ...base, arm: 'eager' }, s);
  const game = {
    archive(...args) {
      const ok = G.archive(...args);
      assert.ok(ok);
      observer.action(15000, 0, G.awardMilestones(s), ok);
      return ok;
    },
  };
  s.funds = 14999;
  observer.open(game);
  const finish = G.settle(s, h, G.meeting(s, 0), 2, 55);
  const trophies = G.awardMilestones(s);
  observer.action(0, finish.prize + trophies.length * 250, trophies, finish);
  observer.close();
  observer.open(game);
  s.funds = 19000;
  G.groom(s, h, 6);
  observer.action(0, 0, G.awardMilestones(s), true);
  const { dates } = observer.snapshot();
  assert.equal(dates.joint15, 1);
  assert.equal(dates.offer15, 2);
  assert.equal(dates.wing, 2);
  assert.equal(dates.cash19, null);
  assert.equal(dates.offer19, null);
  assert.equal(dates.ever19, 2);
  assert.equal(dates.cash9, 2);
  assert.equal(dates.joint9, null);
});

// Reconstruct debits from the verified commands, including actual auction
// prices, rather than assuming the reported bid maximum was the payment.
function checkAccounts({ rows, trace }, save) {
  let week = 1, cash = 2500, spent = 0, earned = 0;
  assert.equal(trace.decisions.length, 240);
  assert.equal(trace.actions.length, save.journal.actions.length);
  for (const [i, decision] of trace.decisions.entries()) {
    const [when, start, slot, , , , price, before, reserve, reason, debit, after] = decision;
    assert.equal(when, i + 1);
    assert.equal(trace.actions[start][0], when);
    assert.ok(start === 0 || trace.actions[start - 1][0] === i);
    assert.equal(price, slot ? 5000 : 15000);
    assert.equal(debit, reason === 'order' ? price : 0);
    assert.equal(after, before - debit);
    if (debit) assert.ok(after >= reserve);
  }
  const pickups = save.horses.filter(h => h.auction);
  const horses = [...save.horses, ...G.studs];
  const books = new Map(), wins = new Set(), legs = new Map();
  const trophies = new Map(trace.milestones.map(([, ordinal, titles]) => [ordinal, titles.length * 250]));
  const yearlies = {};
  const annual = w => yearlies[G.year(w - 1)] ??= { spent: 0, earned: 0 };
  let seconds = 0;
  for (const [i, [kind, id, a, , plan]] of save.journal.actions.entries()) {
    const [when, name, who, cost, income] = trace.actions[i];
    assert.deepEqual([when, name, who], [week, kind, id ?? null]);
    if (trace.decisions[week - 1][1] === i) assert.equal(trace.decisions[week - 1][7], cash);
    let expected = 0;
    if (kind === 'hire') expected = G.crew[id][2];
    if (kind === 'feed') expected = G.feeds[a][4];
    if (kind === 'build') expected = G.facilities[id][3];
    if (kind === 'breed') expected = G.feeFor(horses.find(h => h.id === a), plan);
    if (kind === 'bid') expected = pickups.shift().auction;
    if (kind === 'archive') expected = id === 0 ? 15000 : 5000;
    assert.equal(cost, expected);
    if (expected) annual(week).spent += expected;
    const advances = ['race', 'train', 'breed', 'rest'].includes(kind);
    let prize = 0;
    if (kind === 'race') {
      // Neither sampled policy is collecting, so every race is on the regular card.
      const [, , , , place, time] = save.journal.actions[i];
      assert.equal(G.onCard(G.courses[a], week - 1), true);
      assert.deepEqual(trace.actions[i].slice(5), [a, place]);
      seconds += time;
      prize = Math.round(G.courses[a].purse * [1, .65, .45, .33, .26, .22, .18, .15][place - 1]);
      if (place === 1) {
        if (!wins.has(a)) prize += 250;
        wins.add(a);
        if (G.legs.includes(a)) {
          const key = id + '/' + G.year(week - 1);
          if (!legs.has(key)) legs.set(key, new Set());
          legs.get(key).add(a);
          if (legs.get(key).size === 3) prize += 6000;
        }
      }
      annual(week).earned += prize;
    }
    const bonus = trophies.get(i + 1) || 0;
    // The engine pays the purse before advance and awards trophies afterward.
    if (bonus) annual(week + Number(advances)).earned += bonus;
    assert.equal(income, prize + bonus);
    spent += cost;
    earned += income;
    cash += income - cost;
    if (advances) {
      books.set(week, [cash, spent, earned, seconds]);
      week++;
    }
  }
  assert.equal(week, 241);
  assert.equal(pickups.length, 0);
  assert.deepEqual(yearlies, save.book.yearlies);
  for (const row of rows) {
    assert.equal(row.finalReplay, 'Verified');
    assert.deepEqual(books.get(row.week), [row.cash, row.spent, row.earned, row.raceSeconds]);
    assert.equal(row.milestoneCoins,
      trace.milestones.filter(([w]) => w <= row.week).flatMap(([, , names]) => names).length * 250);
  }
  assert.equal(cash, save.funds);
}

test('A verified nonbreeder has no foals and takes every observed legal Cup week exactly once', () => {
  let save;
  const result = runArchiveCareer(base, s => { save = s; });
  checkAccounts(result, save);
  const { rows, trace } = result;
  const legal = new Set(), starts = new Set();
  for (const [week, , changes] of trace.cupWindows)
    for (const [id, status] of changes) if (status === 0) legal.add(week + '/' + id);
  for (const [week, kind, id, , , course] of trace.actions) {
    if (kind !== 'race' || course !== 8) continue;
    assert.ok(legal.has(week + '/' + id));
    starts.add(week);
  }
  assert.deepEqual(starts, new Set([...legal].map(k => Number(k.split('/')[0]))));
  assert.equal(legal.size, rows.at(-1).archive.cupLegal);
  assert.equal(starts.size, rows.at(-1).archive.cupStarts);
  for (const row of rows) {
    assert.equal(row.foals + row.actions.breed + row.expenses.breeding, 0);
    assert.equal(row.firstHomeWin, null);
    assert.equal(row.archive.bidLosses, 0);
    assert.equal(row.archive.dates.family, null);
  }
  assert.ok(rows.at(-1).archive.bids > 0);
  assert.equal(rows.at(-1).archive.orders[0]?.kind, 'racing');
});

test('The observer reproduces the historical breeder while distinguishing both family routes', () => {
  let save;
  const result = runArchiveCareer({ ...base, policy: 'breeder', arm: 'never' }, s => { save = s; });
  const { rows, trace } = result;
  checkAccounts(result, save);
  const reference = readFileSync(new URL('./tools/fixtures/economy-quick.csv', import.meta.url), 'utf8');
  const csv = metricsCsv(rows).trimEnd().split('\n').slice(1);
  assert.deepEqual(csv, reference.split('\n').filter(line => line.includes(',breeder,off,')));
  const archive = rows.at(-1).archive;
  const relevant = trace.actions.filter(([, kind, , , , , place]) => kind === 'race' && place === 1);
  const winners = relevant.map(([week, , id]) => [week, save.journal.origins.find(o => o.id === id)]);
  const original = winners.find(([, o]) =>
    save.horses.find(h => h.id === o.id).ancestors.some(id => save.journal.founders.includes(id)));
  assert.equal(archive.dates.original, original?.[0] ?? null);
  assert.equal(archive.dates.line, winners.find(([, o]) => o.lines.length)?.[0] ?? null);
  assert.equal(archive.dates.gen3, winners.find(([, o]) => o.generation >= 3)?.[0] ?? null);
  assert.equal(archive.orders.length, 0);
});
