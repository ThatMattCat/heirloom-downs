import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const sum = values => values.reduce((a, b) => a + b, 0);
const ascending = (a, b) => a - b;

// Interpolate at (n - 1) p. Dates and zero-time purse rates can be absent.
function quantile(sorted, p) {
  if (!sorted.length) return null;
  const index = (sorted.length - 1) * p;
  const lo = Math.floor(index), hi = Math.ceil(index);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (index - lo);
}

export function distribution(values) {
  const sorted = values.filter(x => x !== null).sort(ascending);
  assert.ok(sorted.every(Number.isFinite), 'Missing or invalid measurement');
  const n = sorted.length, total = sum(sorted);
  return {
    n, p10: quantile(sorted, .1), median: quantile(sorted, .5), p90: quantile(sorted, .9),
    mean: n ? total / n : null, sum: total,
  };
}

export function incidence(reached, total) {
  assert.ok(reached >= 0 && reached <= total);
  return { reached, missed: total - reached, total, percent: total ? 100 * reached / total : null };
}

export function dates(values) {
  const { n, p10, median, p90 } = distribution(values);
  return { ...incidence(n, values.length), p10, median, p90 };
}

export function effect(values) {
  const d = distribution(values);
  const higher = values.filter(x => x > 0).length, lower = values.filter(x => x < 0).length;
  return { ...d, higher, lower, tied: d.n - higher - lower };
}

export function range(seeds, values) {
  const sorted = values.filter(x => x !== null).sort(ascending);
  const min = sorted.at(0) ?? null, max = sorted.at(-1) ?? null;
  return {
    values, min, median: quantile(sorted, .5), max,
    minSeed: min === null ? null : seeds[values.indexOf(min)],
    maxSeed: max === null ? null : seeds[values.indexOf(max)],
  };
}

// The same ordered draws apply to every policy, preset and decision. Positions
// refer to the registered seed list, not to the input or sorted numeric order.
let draws;
function bootstrapDraws() {
  draws ??= Array.from({ length: 5000 }, (_, i) =>
    Uint8Array.from({ length: 32 }, (_, j) => createHash('sha256')
      .update('heirloom-downs/phase2/bootstrap/v1/' + (32 * i + j)).digest()[0] % 32));
  return draws;
}

export function estimate(blocks, median = false) {
  // Every block contains all matched founders. Rates can use sums, while
  // medians must pool the 1,152 paired changes in each resampled grid.
  if (median) return quantile(blocks.flat().sort(ascending), .5);
  return 100 * sum(blocks.map(sum)) / sum(blocks.map(b => b.length));
}

export function interval(blocks, median = false) {
  assert.equal(blocks.length, 32);
  assert.ok(blocks.every(b => b.length === 36 && b.every(Number.isFinite)));
  const totals = blocks.map(sum);
  const pooled = new Float64Array(32 * 36);
  const reps = bootstrapDraws().map(indices => {
    if (!median) return 100 * indices.reduce((n, i) => n + totals[i], 0) / pooled.length;
    for (const [j, i] of indices.entries()) pooled.set(blocks[i], j * 36);
    return quantile(pooled.sort(), .5);
  }).sort(ascending);
  return [quantile(reps, .025), quantile(reps, .975)];
}

export function decision(point, [lo, hi], direction, limit) {
  const misses = x => direction === '>=' ? x < limit : x > limit;
  if (misses(point)) return 'fail';
  return misses(direction === '>=' ? lo : hi) ? 'inconclusive' : 'pass';
}
