import assert from 'node:assert/strict';

const weeks = [24, 120, 240];
const controls = {
  selective: ['experienced', 'noStaff'],
  experienced: ['noStaff'],
  graded: ['farmer', 'purse'],
  purse: ['farmer'],
};

// Interpolate between adjacent order statistics (type 7). Missing dates and
// rates with no racing time have no rank. Keep the sample size for each metric.
function distribution(values) {
  const sample = values.filter((x) => x !== null).sort((a, b) => a - b);
  assert.ok(sample.every(Number.isFinite), 'Expected finite observations');
  function percentile(p) {
    if (!sample.length) return null;
    const index = (sample.length - 1) * p / 100;
    const lo = Math.floor(index), hi = Math.ceil(index);
    return sample[lo] + (sample[hi] - sample[lo]) * (index - lo);
  }
  return { n: sample.length, p10: percentile(10), median: percentile(50), p90: percentile(90) };
}

function dates(values) {
  const d = distribution(values);
  return { ...d, reached: d.n, missed: values.length - d.n, total: values.length };
}

function columns(records, summary, keys = Object.keys(records[0])) {
  return Object.fromEntries(keys.map((key) => [key, summary(records.map((r) => r[key]))]));
}

function snapshot(rows) {
  const fields = ['cash', 'earned', 'spent', 'purse', 'firstBonus', 'crownBonus', 'milestoneCoins',
    'starts', 'wins', 'raceSeconds', 'foals', 'stars', 'lines', 'deepestWinner', 'generation', 'roster', 'active'];
  return {
    week: rows[0].week,
    ...columns(rows, distribution, fields),
    expenses: columns(rows.map((r) => r.expenses), distribution),
    actions: columns(rows.map((r) => r.actions), distribution),
    orchardAffordable: dates(rows.map((r) => r.orchardAffordable)),
    firstHomeWin: dates(rows.map((r) => r.firstHomeWin)),
    buildings: columns(rows.map((r) => r.buildings), dates),
    milestones: columns(rows.map((r) => r.milestones), dates),
    thirdGenerationWinners: rows.filter((r) => r.deepestWinner >= 3).length,
  };
}

// Sum each finish across final snapshots only. Intermediate snapshots include
// the same races, and the in-game log no longer contains most early starts.
function events(rows) {
  const totals = new Map();
  for (const row of rows) {
    for (const event of row.events) {
      const key = event.id + '/' + event.place;
      if (!totals.has(key)) totals.set(key, { ...event });
      else {
        const total = totals.get(key);
        for (const k of ['starts', 'seconds', 'purse', 'firstBonus', 'crownBonus']) total[k] += event[k];
      }
    }
  }
  return [...totals.values()].sort((a, b) => a.id - b.id || a.place - b.place);
}

function rates(career) {
  const mid = career.get(120), end = career.get(240);
  const perMinute = (coins, seconds) => seconds > 0 ? 60 * coins / seconds : null;
  return {
    cash: end.cash,
    lateWeekly: (end.cash - mid.cash) / 120,
    pursePerMinute: perMinute(end.purse, end.raceSeconds),
    latePursePerMinute: perMinute(end.purse - mid.purse, end.raceSeconds - mid.raceSeconds),
  };
}

function compare(group, control) {
  const pairs = [];
  for (const [key, a] of group.metrics) {
    const b = control.metrics.get(key);
    if (b) pairs.push([a, b]);
  }
  function difference(key) {
    const deltas = pairs.map(([a, b]) => a[key] === null || b[key] === null ? null : a[key] - b[key]);
    return {
      ...distribution(deltas),
      higher: deltas.filter((x) => x > 0).length,
      lower: deltas.filter((x) => x < 0).length,
      tied: deltas.filter((x) => x === 0).length,
    };
  }
  return {
    riding: group.riding, policy: group.policy, collecting: group.collecting,
    against: control.policy, againstCollecting: control.collecting,
    n: pairs.length, unmatched: group.careers.size + control.careers.size - 2 * pairs.length,
    cash: difference('cash'), lateWeekly: difference('lateWeekly'),
    pursePerMinute: difference('pursePerMinute'), latePursePerMinute: difference('latePursePerMinute'),
  };
}

export function summarize(rows) {
  const index = new Map();
  for (const row of rows) {
    const { riding, policy, collecting, pair, mare, stallion, seed, week } = row;
    const group = [riding, policy, collecting].join('/');
    const key = [pair, mare, stallion, seed].join('/');
    if (!index.has(group)) index.set(group, { riding, policy, collecting, careers: new Map() });
    const { careers } = index.get(group);
    if (!careers.has(key)) careers.set(key, new Map());
    const career = careers.get(key);
    assert.equal(row.finalReplay, 'Verified', 'Unverified career ' + group + '/' + key);
    assert.ok(weeks.includes(week), 'Unexpected snapshot week ' + week);
    assert.ok(!career.has(week), 'Duplicate snapshot ' + group + '/' + key + '/' + week);
    career.set(week, row);
  }

  const groups = [], comparisons = [];
  let careers = 0, starts = 0;
  const ids = [...index.keys()].sort();
  for (const id of ids) {
    const group = index.get(id);
    const { riding, policy, collecting } = group;
    group.metrics = new Map();
    const runs = [...group.careers.keys()].sort().map((key) => {
      const career = group.careers.get(key);
      assert.equal(career.size, weeks.length, 'Incomplete career ' + id + '/' + key);
      group.metrics.set(key, rates(career));
      return career;
    });
    const final = runs.map((run) => run.get(240));
    const metrics = [...group.metrics.values()];
    careers += runs.length;
    starts += final.reduce((sum, r) => sum + r.starts, 0);
    groups.push({
      riding, policy, collecting, n: runs.length,
      weeks: weeks.map((week) => snapshot(runs.map((run) => run.get(week)))),
      lateWeekly: distribution(metrics.map((r) => r.lateWeekly)),
      pursePerMinute: distribution(metrics.map((r) => r.pursePerMinute)),
      latePursePerMinute: distribution(metrics.map((r) => r.latePursePerMinute)),
      events: events(final),
    });
  }

  // Pair within the same preset, founders and estate roll. The collecting
  // contrast changes just that switch. Strategy comparisons use it off.
  for (const id of ids) {
    const group = index.get(id);
    const { riding, policy, collecting } = group;
    const baselines = collecting === 'on' ? [policy] : controls[policy] || [];
    for (const against of baselines) {
      const control = index.get([riding, against, 'off'].join('/'));
      if (control) comparisons.push(compare(group, control));
    }
  }
  return { careers, snapshots: rows.length, starts, groups, comparisons };
}

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => String(row[i]).length)));
  return rows.map((row) => row.map((value, i) => i < 3
    ? String(value).padEnd(widths[i])
    : String(value).padStart(widths[i])).join('  ')).join('\n');
}

// Only controlled identifiers, numbers and nulls. Keep the human-readable
// regression fixture independent of property order or sub-centisecond noise.
export function metricsCsv(rows) {
  const fields = ['riding', 'pair', 'mare', 'stallion', 'seed', 'policy', 'collecting', 'week',
    'cash', 'earned', 'spent', 'purse', 'firstBonus', 'crownBonus', 'milestoneCoins',
    'starts', 'wins', 'raceSeconds', 'train', 'rest', 'breed', 'foals', 'lines', 'stars',
    'deepestWinner', 'firstHomeWin', 'orchardAffordable', 'gallop', 'barn', 'orchard',
    'staff', 'feed', 'breeding', 'facilities', 'auction', 'styles', 'hosting', 'sculptures'];
  const lines = rows.map(r => {
    const values = { ...r, ...r.actions, ...r.buildings, ...r.expenses, raceSeconds: r.raceSeconds.toFixed(2) };
    return fields.map(key => values[key]).join(',');
  });
  return [fields.join(','), ...lines].join('\n') + '\n';
}

export function formatSummary({ careers, snapshots, starts, groups, comparisons }) {
  const median = (d) => d.n ? d.median.toFixed(1) : '–';
  const stats = [['Ride', 'Strategy', 'Collect', 'N', 'Cash', 'P10', 'P90', 'Weekly', 'Purse/min', 'Gen 3+']];
  for (const g of groups) {
    const { cash, thirdGenerationWinners } = g.weeks.at(-1);
    stats.push([g.riding, g.policy, g.collecting, g.n, median(cash), cash.p10.toFixed(1),
      cash.p90.toFixed(1), median(g.lateWeekly), median(g.pursePerMinute),
      thirdGenerationWinners + '/' + g.n]);
  }
  const lines = [
    `${careers} verified careers, ${snapshots} snapshots, ${starts} starts`,
    'Medians by strategy (cash at year 10, weekly cash change in years 6–10, lifetime base purse/min)',
    table(stats),
  ];
  const diffs = [['Ride', 'First', 'Second', 'N', 'Cash', 'Weekly', 'Purse/min']];
  for (const c of comparisons) {
    diffs.push([c.riding, c.policy + '/' + c.collecting, c.against + '/' + c.againstCollecting,
      c.n, median(c.cash), median(c.lateWeekly), median(c.pursePerMinute)]);
  }
  if (comparisons.length) lines.push('Matched differences (median of first minus second)', table(diffs));
  return lines.join('\n');
}
