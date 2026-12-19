import { foundingStock } from '../../src/career.js';

export const policies = [
  'casual', 'experienced', 'farmer', 'breeder', 'purse', 'noStaff', 'selective', 'graded',
];
export const seeds = [1, 6, 25, 57, 177];
const stock = foundingStock();
const mares = stock.filter(h => h.sex === 'Mare');
const pairs = stock.filter(h => h.sex === 'Stallion').flatMap(sire =>
  mares.map(dam => ({ mare: dam.id, stallion: sire.id })));

function select(name, domain, values = domain) {
  if (!values.length || values.some(v => !domain.includes(v)) || new Set(values).size !== values.length)
    throw Error('Invalid ' + name + '. Choose distinct values from ' + domain.join(', '));
  return domain.filter(v => values.includes(v));
}

export function matrix(options = {}) {
  const { quick = false, riding = 'paced' } = options;
  select('riding', ['paced', 'casual'], [riding]);
  const chosen = select('policies', policies, options.policies);
  const numbers = select('pairs', pairs.map((_, i) => i + 1), options.pairs ?? (quick ? [1] : undefined));
  const estates = select('seeds', seeds, options.seeds ?? (quick ? [1] : undefined));
  const modes = select('collecting', ['off', 'on'], options.collecting);
  const jobs = [];
  for (const pair of numbers)
    for (const seed of estates)
      for (const policy of chosen)
        for (const collecting of modes)
          jobs.push({ policy, pair, ...pairs[pair - 1], seed, collecting, riding });
  return jobs;
}
