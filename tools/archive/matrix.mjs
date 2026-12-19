import { createHash } from 'node:crypto';
import { matrix as historical, policies, seeds as reference } from '../economy/matrix.mjs';

export const protocol = 'archive-v1';
export const tariff = 'rules4-15000-5000';
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const seeds = [];
for (let i = 0; seeds.length < 32; i++) {
  const seed = createHash('sha256').update('heirloom-downs/phase2/archive/v1/' + i)
    .digest().readUInt32BE(0) & 0x7fffffff;
  if (seed && seed !== 2147483647 && !reference.includes(seed) && !seeds.includes(seed)) seeds.push(seed);
}
export const seedDigest = sha256(seeds.join(','));
if (seedDigest !== '93eedcd0a93aa485efd72debd0206b217b466af4100eb6670ab881b8e4025af9')
  throw Error('Unexpected estate seed list');

const pairs = historical({ seeds: [1], policies: ['casual'], collecting: ['off'] });
const study = ['casual', 'breeder', 'nonbreeder'];
const both = ['paced', 'casual'];
const matched = ['never', 'guarded'];
const grids = {
  quick: [[1], study.slice(1), both, ['off'], [...matched, 'eager']],
  bridge: [reference, [...policies, 'nonbreeder'], ['paced'], ['off', 'on'], matched],
  primary: [seeds, study, both, ['off'], matched],
  stress: [seeds.slice(0, 8), study, ['paced'], ['off'], ['eager']],
};

export function key(job) {
  const { batch, seed, pair, mare, stallion, policy, riding, collecting, arm } = job;
  return [batch, seed, pair, mare, stallion, policy, riding, collecting, arm].join('-');
}

// Group by estate seed for resumable block runs. Subsets retain the same order.
export function matrix(batch, options = {}) {
  if (!Object.hasOwn(grids, batch)) throw Error('Choose quick, bridge, primary or stress');
  const [estates, profiles, rides, modes, orders] = grids[batch];
  function select(name, domain) {
    const chosen = options[name] ?? domain;
    if (!Array.isArray(chosen) || !chosen.length || new Set(chosen).size !== chosen.length ||
        chosen.some(v => !domain.includes(v))) throw Error('Invalid ' + name + ' for ' + batch);
    return domain.filter(v => chosen.includes(v));
  }
  const numbers = select('pairs', batch === 'quick' ? [1] : pairs.map(x => x.pair));
  const scripts = select('policies', profiles), presets = select('riding', rides);
  const collectingModes = select('collecting', modes), arms = select('arms', orders);
  const jobs = [];
  for (const seed of select('seeds', estates))
    for (const pair of numbers) {
      const { mare, stallion } = pairs[pair - 1];
      for (const policy of scripts)
        for (const riding of presets)
          for (const collecting of collectingModes)
            for (const arm of arms)
              jobs.push({ batch, seed, pair, mare, stallion, policy, riding, collecting, arm });
    }
  return jobs;
}
