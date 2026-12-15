// Save files store the index of each entry. Append new talents at the end.
// Race talents have a discovery clue. Stable talents are visible from birth.
const catalog = {
  secondWind: ['Second Wind', 'Recovers 13 energy entering the last 300 m.', 'Reach the final 300 m.'],
  ironLungs: ['Iron Lungs', 'Uses 12% less energy while racing.', 'Settle into a gallop.'],
  lightningBreak: [
    'Lightning Break',
    'Accelerates 24% faster out of the gate.',
    'Break from the starting gate.',
  ],
  slipstream: [
    'Slipstream Artist',
    'Gains extra speed and saves another 12% energy when drafting.',
    'Draft behind a rival.',
  ],
  heart: [
    'Heart of a Champion',
    'Finds extra speed within two lengths of a rival in the last 200 m.',
    'Stay within two lengths of a rival in the last 200 m.',
  ],
  lateBloomer: ['Late Bloomer', 'Trains 24% faster from age five.'],
  athlete: ['Natural Athlete', 'Has eight extra development points, within the genetic limits.'],
  mudRunner: ['Mud Runner', 'Runs faster on wet dirt.', 'Try a wet dirt fixture.'],
  fightingSpirit: [
    'Fighting Spirit',
    'Surges for three seconds on being overtaken after the first 60 m, once per race.',
    'Get overtaken after the opening 60 m.',
  ],
  legacy: ['Enduring Legacy', 'More reliably passes on the stronger genes in each pair.'],
  crown: [
    'Crown Fire',
    'Legendary · A stronger kick in the final 250 m, inherited from a Triple Crown winner.',
  ],
  rail: ['Rail Runner', 'Runs faster within 1.5 m of the inside rail.', 'Hug the inside rail at speed.'],
  loneWolf: ['Lone Wolf', 'Uses 10% less energy in the lead.', 'Take the lead at a gallop.'],
  giantKiller: [
    'Giant Killer',
    'Gains speed against a field with a higher average rating.',
    'Race against a stronger field.',
  ],
  marathon: [
    'Marathon Heart',
    'Uses 14% less energy in races longer than 2,000 m.',
    'Run a race longer than 2,000 m.',
  ],
  sprint: [
    'Sprint Specialist',
    'Accelerates 15% faster in races up to 1,000 m.',
    'Enter a sprint of 1,000 m or less.',
  ],
  sureFooted: ['Sure Footed', 'Halves the speed lost on bends.', 'Gallop through a bend.'],
  unshakeable: [
    'Unshakeable',
    'Uses 8% less energy under pressure from a rival alongside.',
    'Run neck and neck with a rival.',
  ],
  comeback: [
    'Comeback Kid',
    'Gains speed over the final 300 m if in the back half at that point.',
    'Enter the last 300 m in the back half.',
  ],
  recovery: ['Quick Recovery', 'Sheds 6 extra fatigue on rest and idle weeks.'],
  learner: ['Fast Learner', 'Gains 12% more from workouts before training limits.'],
  developer: ['Late Developer', 'Races and trains for an extra year before retirement.'],
  strongBlood: ['Strong Blood', 'Has a 70% chance to supply the primary talent against a normal parent.'],
  wildCard: ['Wild Card', 'Doubles the chance of a rare variation from 6% to 12%.'],
  versatile: [
    'Versatile',
    'Gets the preferred surface speed bonus on both turf and dirt.',
    'Try the other racing surface.',
  ],
  champion: ['Born Champion', 'Earns 4 extra bond for every podium finish.'],
};

export const talents = Object.values(catalog);
export const T = Object.fromEntries(Object.keys(catalog).map((key, i) => [key, i]));
export const ordinary = talents.map((_, i) => i).filter((i) => i !== T.crown);
export const hasTalent = (h, id) => h.ability === id || h.secondary === id;
export const talentIds = (h) => (h.secondary == null ? [h.ability] : [h.ability, h.secondary]);
export const known = (h, id) => (id === h.ability ? h.known : h.secondaryKnown);
