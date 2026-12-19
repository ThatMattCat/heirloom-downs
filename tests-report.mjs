import assert from 'node:assert/strict';
import test from 'node:test';
import { matrix } from './tools/archive/matrix.mjs';
import { summarize } from './tools/archive/report.mjs';
import { decision, interval } from './tools/archive/statistics.mjs';

// Synthetic accounting cells for arithmetic only. The experiment requires
// real game actions and JSON replay before the CLI accepts any career.
function example(job) {
  const { arm, collecting, pair } = job;
  const buys = arm !== 'never';
  const weekly = Buffer.alloc(240 * 12);
  if (buys) weekly[12 * 59 + 2] = 1;
  return [24, 120, 240].map(week => {
    const wing = buys && week >= 32 ? 32 : null;
    const bay = wing && week >= 160 ? 160 : null;
    const orders = [];
    if (wing) orders.push({ week: wing, cost: 15000, before: 32500, after: 17500, kind: 'family', subject: 102 });
    if (bay) orders.push({ week: bay, cost: 5000, before: 17500, after: 12500, kind: 'family', subject: 103 });
    const wingSpend = wing ? 15000 : 0, baySpend = bay ? 5000 : 0;
    const styles = collecting === 'on' && !buys && week >= 120 ? 1000 : 0;
    const spent = wingSpend + baySpend + styles;
    const earned = wing ? 30000 + pair : 30000;
    const orchard = !buys && week >= 120 ? 50 : null;
    return {
      ...job, week, finalReplay: 'Verified', opening: 2500, cash: 2500 + earned - spent, earned, spent,
      actions: { train: 0, rest: 0 }, expenses: { styles, sculptures: 0, hosting: 0 }, purse: earned,
      starts: 2, wins: 1, raceSeconds: 50, foals: 1, lines: 0, deepestWinner: 2,
      firstBonus: 0, crownBonus: 0, milestoneCoins: 0, events: [], milestones: { 'Gold standard': null },
      buildings: { orchard }, firstHomeWin: 10, orchardAffordable: 2,
      archive: {
        orders, wingSpend, baySpend, weekly: weekly.toString('base64'),
        dates: {
          homeWin: 10, gen3: null, family: 10, original: 10, line: null, earned: 10,
          standard: null, cupLegal: null, cupStart: null, cupPodium: null, cupWin: null,
          wing, bay, choice: 11, offer15: wing, offer19: wing,
          second: null, ever5: null, ever9: null, cash5: null, cash9: null,
          joint5: null, joint9: null, offer5: bay, offer9: bay,
        },
        finishes: Array(8).fill(0), heirs: 1, pairs: 2, lines: 0, founderWinners: 0, runners: 0,
        cupStandard: 0, cupLegal: 0, cupDeclines: 0, cupStarts: 0, cupPodiums: 0, cupWins: 0,
        below650: 0, zero: 0, hires: 0, bids: 0, bidWins: 0, bidLosses: 0, recruitMisses: 0,
        rescues: 0, noLegalRace: 0, firstFoal: null, decisionPath: 'example',
      },
    };
  });
}

test('Archive changes are matched before aggregation, capped at H + 1 and reconciled in coins', () => {
  const rows = matrix('bridge').filter(r => r.policy === 'breeder' && r.seed === 1 && r.pair <= 2)
    .flatMap(example);
  const analyze = sample => summarize('bridge', sample, [], false);
  const report = analyze(rows);
  assert.equal(report.careers, 8);
  assert.equal(report.gates.length, 0);
  for (const arm of ['never', 'guarded']) {
    const subset = analyze(rows.filter(r => r.arm === arm));
    assert.equal(subset.strata.length, 2);
    assert.equal(subset.comparisons.length, 0);
    assert.equal(subset.gates.length, 0);
  }
  const singleMode = analyze(rows.filter(r => r.collecting === 'on'));
  assert.equal(singleMode.comparisons.length, 1);
  assert.equal(singleMode.comparisons[0].collecting, 'on');
  const [off, on, interaction] = report.comparisons;
  assert.equal(off.n, 2);
  const [first, mid, end] = off.weeks;
  assert.equal(first.divergence.any.reached, 0);
  assert.equal(mid.divergence.any.median, 32);
  assert.equal(mid.divergence.excludingArchive.median, 60);
  assert.equal(mid.changesPP.orchard, -100);
  assert.equal(mid.cappedWait.orchard.median, 121 - 50);
  assert.equal(end.cappedWait.orchard.median, 241 - 50);
  assert.equal(end.values.latePursePerMinute.n, 0);
  assert.equal(end.values.pursePerMinute.n, 2);
  assert.equal(end.values.cash.p10, 1.1 - 20000);
  assert.deepEqual(end.attribution, { cash: -39997, earned: 3, otherSpend: 0, archiveSpend: 40000 });
  assert.equal(on.weeks[2].values.cash.median, -18998.5);
  assert.equal(interaction.weeks[2].values.cash.median, 1000);
  const guarded = report.strata.find(s => s.arm === 'guarded').weeks[2];
  assert.equal(guarded.dates.bay.total, 2);
  assert.equal(guarded.offers.amongWingOwners.bay.percent, 100);
  assert.equal(guarded.cup.winsPerStart.percent, null);
  assert.equal(guarded.dates.line.median, null);
  assert.equal(guarded.dates.line.missed, 2);
  assert.throws(() => analyze(rows.slice(1)), /Incomplete/);
  assert.throws(() => analyze([...rows, rows[0]]), /Duplicate/);
  assert.throws(() => analyze(rows.slice(3)), /Unmatched/);
  assert.throws(() => summarize('bridge', rows), /Missing protocol/);
  assert.throws(() => analyze([{ ...rows[0], finalReplay: 'Legacy' }]), /Unverified/);
  assert.throws(() => analyze([{ ...rows[0], mare: 0 }]), /Unexpected/);
  assert.throws(() => analyze([{ ...rows[0], cash: rows[0].cash - 1 }]), /Closing cash/);
});

test('Stress requires matching primary controls without adding them to experimental counts', () => {
  const stress = matrix('stress').find(j => j.policy === 'breeder');
  const controls = ['never', 'guarded'].flatMap(arm => example({ ...stress, batch: 'primary', arm }));
  const analyze = rows => summarize('stress', example(stress), rows, false);
  const report = analyze(controls);
  assert.equal(report.careers, 1);
  assert.equal(report.controlCareers, 2);
  assert.equal(report.comparisons.find(c => c.treatment === 'eager' && c.control === 'guarded').n, 1);
  assert.throws(() => analyze(controls.slice(3)), /Missing primary/);
  assert.throws(() => analyze(controls.map(r => ({ ...r, pair: 2 }))), /Unexpected/);
});

test('Bootstrap resamples 32 complete seed blocks with the registered SHA stream', () => {
  // Expected percentiles computed independently with Python hashlib and
  // statistics.median, sorting all 1,152 waits in each of 5,000 replicates.
  const blocks = fn => Array.from({ length: 32 }, (_, i) => Array.from({ length: 36 }, (_, j) => fn(i, j)));
  const rates = blocks((i, j) => Number(j < i));
  assert.deepEqual(interval(rates), [33.59375, 51.736111111111114]);
  const [lo, hi] = interval(blocks((i, j) => i * 4 + j % 3 - 16), true);
  assert.equal(lo, 25);
  assert.ok(Math.abs(hi - 67.025) < 1e-10);
  assert.throws(() => interval(rates.slice(1)));
  assert.equal(decision(80, [80, 85], '>=', 80), 'pass');
  assert.equal(decision(79, [72, 84], '>=', 80), 'fail');
  assert.equal(decision(4, [1, 6], '<=', 5), 'inconclusive');
  assert.equal(decision(-4, [-6, 0], '>=', -5), 'inconclusive');
});
