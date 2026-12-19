import assert from 'node:assert/strict';
import { matrix, seeds } from './matrix.mjs';
import { dates, decision, distribution, effect, estimate, incidence, interval, range } from './statistics.mjs';

const deadlines = [24, 120, 240];
const sum = values => values.reduce((a, b) => a + b, 0);
const columns = (keys, fn) => Object.fromEntries(keys.map(k => [k, fn(k)]));
const identity = r => [r.pair, r.mare, r.stallion, r.seed].join('/');
const key = r => [r.batch, r.riding, r.policy, r.collecting, r.arm, identity(r)].join('/');
const secondDates = ['second', 'ever5', 'ever9', 'cash5', 'cash9', 'joint5', 'joint9', 'offer5', 'offer9', 'bay'];

function audit(r) {
  assert.equal(r.finalReplay, 'Verified', 'Unverified ' + key(r));
  const a = r.archive, d = a.dates;
  for (const date of Object.values(d))
    assert.ok(date === null || (Number.isInteger(date) && date >= 1 && date <= r.week), 'Invalid date');
  assert.ok(r.cash >= 0);
  assert.equal(r.cash, r.opening + r.earned - r.spent, 'Closing cash');
  assert.equal(r.earned, r.purse + r.firstBonus + r.crownBonus + r.milestoneCoins, 'Income');
  assert.equal(r.spent, sum(Object.values(r.expenses)) + a.wingSpend + a.baySpend, 'Expenses');
  assert.equal(a.wingSpend, a.orders.length ? 15000 : 0);
  assert.equal(a.baySpend, a.orders.length > 1 ? 5000 : 0);
  assert.ok(a.orders.length <= (r.arm === 'never' ? 0 : 2));
  assert.equal(new Set(a.orders.map(o => o.subject)).size, a.orders.length);
  assert.equal(d.wing, a.orders[0]?.week ?? null);
  assert.equal(d.bay, a.orders[1]?.week ?? null);
  if (r.arm !== 'never') {
    assert.equal(d.wing, r.arm === 'guarded' ? d.offer19 : d.offer15, 'Missed first wing offer');
    assert.equal(d.bay, r.arm === 'guarded' ? d.offer9 : d.offer5, 'Missed first bay offer');
  }
  for (const [i, order] of a.orders.entries()) {
    assert.equal(order.cost, i ? 5000 : 15000);
    assert.equal(order.after, order.before - order.cost);
    assert.ok(order.after >= (r.arm === 'guarded' ? 4000 : 0));
    if (i) assert.ok(order.week > d.wing);
    if (!i && ['breeder', 'casual'].includes(r.policy)) assert.equal(order.kind, 'family');
    if (r.policy === 'nonbreeder') assert.equal(order.kind, 'racing');
  }
  assert.equal(d.homeWin, r.firstHomeWin);
  assert.equal(d.gen3 !== null, r.deepestWinner >= 3);
  const finishes = Array(8).fill(0);
  for (const event of r.events) if (event.id === 8) finishes[event.place - 1] += event.starts;
  assert.deepEqual(a.finishes, finishes);
  assert.equal(a.cupStarts, sum(finishes));
  assert.equal(a.cupPodiums, sum(finishes.slice(0, 3)));
  assert.equal(a.cupWins, finishes[0]);
  assert.equal(d.cupWin, r.milestones['Gold standard']);
  assert.ok(a.cupStarts <= a.cupLegal);
  if (a.cupStarts) assert.ok(d.cupLegal !== null && d.cupLegal <= d.cupStart);
  if (r.policy === 'nonbreeder') {
    assert.equal(r.foals + r.actions.breed + r.expenses.breeding + r.lines, 0);
    assert.equal(r.firstHomeWin, null);
  }
}

// Each outcome is defined on one continuous career at one deadline. A null
// week stays null for descriptive statistics, becoming H + 1 only for waits.
function outcome(r, mid) {
  const a = r.archive, d = a.dates;
  const first = a.orders[0], wing = first?.week ?? null;
  const days = {
    ...d, orchardAffordable: r.orchardAffordable, ...r.buildings,
    policyEarned: ['breeder', 'casual'].includes(r.policy) ? d.family
      : r.policy === 'nonbreeder' ? d.standard : d.earned,
    familyWing: first?.kind === 'family' ? wing : null,
    racingWing: first?.kind === 'racing' ? wing : null,
  };
  const rates = {
    ...columns(Object.keys(days), k => Number(days[k] !== null)),
    everBelow650: Number(a.below650 > 0), everZero: Number(a.zero > 0),
    auction: Number(a.bids > 0), recruited: Number(a.bidWins > 0), rescued: Number(a.rescues > 0),
    firstMare: Number(a.firstFoal?.sex === 'Mare'), firstMutation: Number(!!a.firstFoal?.mutation),
  };
  const perMinute = (coins, seconds) => seconds > 0 ? 60 * coins / seconds : null;
  const counts = ['heirs', 'pairs', 'lines', 'founderWinners', 'runners', 'cupStandard', 'cupLegal',
    'cupDeclines', 'cupStarts', 'cupPodiums', 'cupWins', 'below650', 'zero', 'hires', 'bids', 'bidWins',
    'bidLosses', 'recruitMisses', 'rescues', 'noLegalRace', 'wingSpend', 'baySpend'];
  const metrics = ['cash', 'earned', 'spent', 'starts', 'wins', 'raceSeconds', 'purse', 'foals', 'deepestWinner'];
  const archiveSpend = a.wingSpend + a.baySpend;
  const values = {
    ...columns(metrics, k => r[k]), ...columns(counts, k => a[k]), ...r.expenses,
    train: r.actions.train, rest: r.actions.rest, foundedLines: r.lines,
    archiveSpend, otherSpend: r.spent - archiveSpend,
    collectingSpend: r.expenses.styles + r.expenses.sculptures + r.expenses.hosting,
    pursePerMinute: perMinute(r.purse, r.raceSeconds),
    lateWeekly: r.week === 240 ? (r.cash - mid.cash) / 120 : null,
    latePursePerMinute: r.week === 240 ? perMinute(r.purse - mid.purse, r.raceSeconds - mid.raceSeconds) : null,
  };
  return {
    r, seed: r.seed, days, rates, values,
    waits: columns(Object.keys(days), k => days[k] ?? r.week + 1),
  };
}

// Keep all seed-specific estimates in the same order as seedIds. Range gives
// both extreme seeds since the preferred direction depends on the outcome.
function seedSummary(samples, paired) {
  const bySeed = Map.groupBy(samples, x => x.seed);
  const seedIds = [...bySeed.keys()];
  const blocks = [...bySeed.values()];
  const summarize = (field, fn) => columns(Object.keys(samples[0][field]), k =>
    range(seedIds, blocks.map(block => fn(block.map(x => x[field][k])))));
  const median = v => distribution(v).median;
  return {
    seedIds, n: blocks.map(b => b.length),
    [paired ? 'changesPP' : 'percent']: summarize('rates', v => 100 * sum(v) / v.length),
    medians: summarize('values', median),
    ...(paired ? { cappedWaitMedians: summarize('waits', median) } : {
      distinctPaths: blocks.map(b => new Set(b.map(x => x.r.archive.decisionPath)).size),
    }),
  };
}

function cup(samples, days) {
  const count = k => sum(samples.map(s => s.values[k]));
  const starts = count('cupStarts'), wins = count('cupWins'), podiums = count('cupPodiums');
  return {
    standardHorseWeeks: count('cupStandard'), legalHorseWeeks: count('cupLegal'),
    starts, podiums, wins, finishes: Array.from({ length: 8 }, (_, i) =>
      sum(samples.map(x => x.r.archive.finishes[i]))),
    startedAmongLegalCareers: incidence(days.cupStart.reached, days.cupLegal.reached),
    wonAmongStarters: incidence(days.cupWin.reached, days.cupStart.reached),
    podiumsPerStart: incidence(podiums, starts), winsPerStart: incidence(wins, starts),
    startsPerLegalHorseWeek: incidence(starts, count('cupLegal')),
  };
}

// Fixed actions only. Count exclusions in both directions, since e.g. three
// wins and the racing standard are not nested eligibility rules.
function alternatives(samples, base, alternatives) {
  return columns(alternatives, k => ({
    lost: samples.filter(x => x.rates[base] && !x.rates[k]).length,
    gained: samples.filter(x => !x.rates[base] && x.rates[k]).length,
  }));
}

function offers(samples) {
  const d = s => s.days;
  const owners = samples.filter(s => s.rates.wing);
  const gaps = (group, limits) => columns(limits, limit =>
    distribution(group.map(s => Math.max(0, limit - s.r.cash))));
  const elapsed = (group, from, to) => distribution(group.map(s =>
    d(s)[to] === null || d(s)[from] === null ? null : d(s)[to] - d(s)[from]));
  const missingWing = samples.filter(s => !s.rates.wing);
  const missingBay = owners.filter(s => !s.rates.bay);
  const reasons = {};
  for (const s of missingWing) {
    const { earned, choice, offer15, offer19, policyEarned } = d(s);
    const reason = earned === null ? 'notEarned' : policyEarned === null ? 'policyPreference'
      : choice === null ? 'noDecisionLeft' : offer15 === null ? 'price'
      : s.r.arm === 'guarded' && offer19 === null ? 'reserve' : 'declined';
    reasons[reason] = (reasons[reason] ?? 0) + 1;
  }
  return {
    unboughtWing: { n: missingWing.length, reasons, closingShortfall: gaps(missingWing, [15000, 19000]) },
    unboughtBayAfterWing: { n: missingBay.length, closingShortfall: gaps(missingBay, [5000, 9000]) },
    earnedToOffer15: elapsed(samples, 'earned', 'offer15'), earnedToOffer19: elapsed(samples, 'earned', 'offer19'),
    policyEarnedToOffer15: elapsed(samples, 'policyEarned', 'offer15'),
    policyEarnedToOffer19: elapsed(samples, 'policyEarned', 'offer19'),
    secondToOffer5: elapsed(owners, 'second', 'offer5'), secondToOffer9: elapsed(owners, 'second', 'offer9'),
    amongWingOwners: columns(secondDates, k => dates(owners.map(s => d(s)[k]))),
  };
}

function stratum(samples) {
  const first = samples[0];
  const days = columns(Object.keys(first.days), k => dates(samples.map(x => x.days[k])));
  const other = Object.keys(first.rates).filter(k => !(k in days));
  const paths = group => new Set(group.map(x => x.r.archive.decisionPath)).size;
  const never = first.r.arm === 'never';
  return {
    week: first.r.week,
    dates: days, rates: columns(other, k => incidence(sum(samples.map(x => x.rates[k])), samples.length)),
    values: columns(Object.keys(first.values), k => distribution(samples.map(x => x.values[k]))),
    distinctPaths: paths(samples),
    distinctPathsByPair: Object.fromEntries([...Map.groupBy(samples, s => s.r.pair)]
      .map(([pair, group]) => [pair, paths(group)])),
    cup: cup(samples, days), offers: offers(samples),
    ...(never ? { alternatives: {
      vsFamily: alternatives(samples, 'family', ['original', 'line', 'gen3']),
      vsStandard: alternatives(samples, 'standard', ['threeWins', 'graded', 'cupLegal', 'cupStart', 'cupPodium', 'cupWin']),
    } } : {}),
    bySeed: seedSummary(samples, false),
  };
}

// Compare each treatment and control before aggregating. The last two
// operands, when present, are the matched collecting-off contrast.
function difference(operands) {
  const subtract = field => columns(Object.keys(operands[0][field]), k => {
    const values = operands.map(s => s[field][k]);
    if (values.includes(null)) return null;
    const [a, b, c = 0, d = 0] = values;
    return (a - b) - (c - d);
  });
  const values = subtract('values');
  assert.equal(values.cash, values.earned - values.otherSpend - values.archiveSpend, 'Paired attribution');
  return { seed: operands[0].seed, rates: subtract('rates'), waits: subtract('waits'), values };
}

function divergence(a, b) {
  // A weekly signature omits orders so an otherwise identical career can
  // remain identical after a debit. Include the order itself separately.
  const ordinary = [a, b].map(r => Buffer.from(r.archive.weekly, 'base64'));
  assert.ok(ordinary.every(bytes => bytes.length === 240 * 12), 'Missing weekly signatures');
  let changed = null;
  for (let i = 0; i < ordinary[0].length; i++) {
    if (ordinary[0][i] === ordinary[1][i]) continue;
    changed = Math.floor(i / 12) + 1;
    break;
  }
  let first = changed;
  for (let i = 0; i < 2; i++) {
    const orders = [a, b].map(r => r.archive.orders[i]);
    if (JSON.stringify(orders[0]) === JSON.stringify(orders[1])) continue;
    first = Math.min(first ?? 241, orders[0]?.week ?? 241, orders[1]?.week ?? 241);
  }
  return { first, changed };
}

function paired(week, samples, divergences) {
  const differences = field => columns(Object.keys(samples[0][field]), k =>
    effect(samples.map(x => x[field][k])));
  const timing = k => dates(divergences.map(d => d[k] <= week ? d[k] : null));
  const values = differences('values');
  return {
    week,
    changesPP: columns(Object.keys(samples[0].rates), k => 100 * sum(samples.map(x => x.rates[k])) / samples.length),
    cappedWait: differences('waits'), values,
    attribution: columns(['cash', 'earned', 'otherSpend', 'archiveSpend'], k => values[k].sum),
    ...(divergences ? { divergence: { any: timing('first'), excludingArchive: timing('changed') } } : {}),
    bySeed: seedSummary(samples, true),
  };
}

// By default the horizon is week 240. The early purchase-incidence limit is
// specified at week 120. All percentage tests include nonbuyers.
function gateMetrics(policy, arm, week) {
  const floor = (name, limit) => [name, '>=', limit];
  if (week === 24) return [];
  if (week === 120)
    return arm === 'paired' && policy === 'casual' ? [floor('orchard', -5)] : [];
  if (arm === 'never')
    return policy === 'breeder' ? [floor('family', 80)] : policy === 'nonbreeder' ? [floor('standard', 70)] : [];
  if (arm === 'guarded')
    return policy === 'breeder' ? [floor('familyWing', 30), floor('bay', 10)]
      : policy === 'nonbreeder' ? [floor('racingWing', 50), floor('bay', 10)] : [];
  const safety = ['everBelow650', '<=', 5];
  if (policy === 'casual') return [
    ['orchardAffordable', '<=', 2, true], ['orchard', '<=', 2, true], safety,
  ];
  if (policy === 'breeder') return [floor('gen3', -5), floor('homeWin', -5), safety];
  return [safety];
}

function assess(batch, factors, arm, week, samples) {
  const primary = batch === 'primary';
  const grouped = Map.groupBy(samples, x => x.seed);
  const order = primary ? seeds : [...grouped.keys()];
  const paired = arm === 'paired';
  return gateMetrics(factors.policy, arm, week).map(([metric, direction, limit, wait = false]) => {
    const blocks = order.map(seed => grouped.get(seed).map(x => (wait ? x.waits : x.rates)[metric]));
    const point = estimate(blocks, wait);
    const variation = range(order, blocks.map(block => estimate([block], wait)));
    const worstSeed = direction === '>=' ? variation.minSeed : variation.maxSeed;
    const bounds = primary ? interval(blocks, wait) : null;
    return {
      ...factors, arm, week, metric, unit: wait ? 'median paired capped weeks' : paired ? 'pp' : '%',
      n: samples.length, point, direction, limit, worstSeed, seedIds: order, variation,
      interval: bounds, result: primary ? decision(point, bounds, direction, limit) : 'descriptive',
    };
  });
}

function summarizeGroup(batch, runs, report) {
  const { policy, riding } = runs[0].get(240);
  const groups = Map.groupBy(runs, run => {
    const r = run.get(240);
    return r.collecting + '/' + r.arm;
  });
  const byCell = new Map();
  const decisions = report.complete && ['bridge', 'primary'].includes(batch);
  for (const [name, careers] of groups) {
    const { batch: source, arm, collecting } = careers[0].get(240);
    const factors = { policy, riding, collecting };
    const data = new Map(careers.map(run => [identity(run.get(240)),
      deadlines.map(week => outcome(run.get(week), run.get(120)))]));
    byCell.set(name, data);
    const weeks = deadlines.map((week, i) => {
      const samples = Array.from(data.values(), rows => rows[i]);
      if (decisions) report.gates.push(...assess(batch, factors, arm, week, samples));
      return stratum(samples);
    });
    report.strata.push({ ...factors, source, arm, n: careers.length, weeks });
  }

  function compare(collecting, treatment, control, interaction = false) {
    const names = (interaction ? ['on', 'off'] : [collecting]).flatMap(mode =>
      [treatment, control].map(arm => mode + '/' + arm));
    const cells = names.map(name => byCell.get(name));
    if (cells.some(c => !c)) return; // A requested subset may omit a whole arm.
    const factors = { policy, riding, collecting };
    const matches = Array.from(cells[0].keys(), id => cells.map(c => c.get(id)));
    assert.ok(cells.every(c => c.size === matches.length)
      && matches.every(m => m.every(Boolean)), 'Unmatched cells ' + names.join(', '));
    const divergences = interaction ? null : matches.map(([a, b]) => divergence(a[2].r, b[2].r));
    const weeks = deadlines.map((week, i) => {
      const deltas = matches.map(m => difference(m.map(rows => rows[i])));
      if (decisions && !interaction && treatment === 'guarded')
        report.gates.push(...assess(batch, factors, 'paired', week, deltas));
      return paired(week, deltas, divergences);
    });
    report.comparisons.push({ ...factors, treatment, control, n: matches.length, weeks });
  }
  for (const mode of ['off', 'on']) {
    compare(mode, 'guarded', 'never');
    compare(mode, 'eager', 'guarded');
    compare(mode, 'eager', 'never');
  }
  if (batch === 'bridge') compare('on-minus-off', 'guarded', 'never', true);
}

export function summarize(batch, rows, controls = [], complete = true) {
  // The CLI validates the requested subset as well. For a complete batch,
  // independently require exactly the protocol keys before reporting gates.
  const expected = new Set(matrix(batch).map(key));
  const all = new Map();
  const requiredControls = new Set();
  function include(r, pending) {
    const id = key(r);
    assert.ok(pending.has(id), 'Unexpected career ' + id);
    if (!all.has(id)) all.set(id, new Map());
    const run = all.get(id);
    assert.ok(deadlines.includes(r.week), 'Unexpected deadline ' + r.week);
    assert.ok(!run.has(r.week), 'Duplicate snapshot ' + id);
    audit(r);
    run.set(r.week, r);
  }
  assert.ok(rows.length, 'Empty sample');
  for (const r of rows) {
    include(r, expected);
    if (batch === 'stress' && r.week === 240)
      for (const arm of ['never', 'guarded']) requiredControls.add(key({ ...r, batch: 'primary', arm }));
  }
  if (complete) assert.equal(all.size, expected.size, 'Missing protocol careers');
  for (const r of controls) include(r, requiredControls);
  assert.ok([...requiredControls].every(id => all.has(id)), 'Missing primary controls');
  for (const [id, run] of all) assert.equal(run.size, 3, 'Incomplete career ' + id);
  const final = rows.filter(r => r.week === 240);
  const report = {
    batch, complete, careers: final.length, snapshots: rows.length, starts: sum(final.map(r => r.starts)),
    controlCareers: requiredControls.size, strata: [], comparisons: [], gates: [],
  };
  const groups = Map.groupBy(all.values(), run => {
    const r = run.get(240);
    return r.riding + '/' + r.policy;
  });
  for (const runs of groups.values()) summarizeGroup(batch, runs, report);
  return report;
}

export function formatSummary(report) {
  const suffix = report.complete ? '' : ' (exploratory subset)';
  const lines = [
    report.batch + suffix + ' · ' + report.careers + ' verified careers, ' + report.snapshots
      + ' snapshots, ' + report.starts + ' starts. Reused controls: ' + report.controlCareers,
    'Week 240 · counts include nonbuyers. Earnings and orders follow scripted decisions.',
    'Riding  Policy      Collect  Arm       N     Family  Racing  Wing  Bay  Median cash',
  ];
  for (const s of report.strata) {
    const { dates: d, values } = s.weeks.at(-1);
    const row = [s.riding, s.policy, s.collecting, s.arm, s.n, d.family.reached, d.standard.reached,
      d.wing.reached, d.bay.reached, values.cash.median];
    lines.push(row.map((x, i) => String(x).padEnd([8, 12, 9, 10, 6, 8, 8, 6, 5, 1][i])).join(''));
  }
  if (report.batch === 'primary' && report.gates.length) {
    lines.push('Whole-seed 95% sensitivity intervals · paired effects are guarded minus never.');
    for (const g of report.gates) lines.push([
      g.result, g.riding, g.policy, g.arm, g.metric, 'at', g.week, g.point.toFixed(2),
      '[' + g.interval.map(x => x.toFixed(2)).join(', ') + ']', g.unit, g.direction, g.limit,
    ].join(' '));
  }
  return lines.join('\n');
}
