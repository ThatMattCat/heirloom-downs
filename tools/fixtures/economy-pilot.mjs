// Historical reference for the six scripted policies at f824a24.
// From the repository root, run node tools/fixtures/economy-pilot.mjs 1 1
// Omit both arguments for all 36 historical founder and seed combinations.
// See HANDOFF.md for the limits of this sample and the planned independent seed matrix.
import { verifyCareer } from '../../src/verification.js';
import * as Game from '../../src/career.js';
import { makeRace, ride, finishRace } from '../../src/race-record.js';
import assert from 'node:assert/strict';

const first = Number(process.argv[2] ?? 1), last = Number(process.argv[3] ?? 36);
assert(Number.isInteger(first) && Number.isInteger(last) && first >= 1 && last >= first && last <= 36);

const categories = {
  hire: 'staff',
  breed: 'breeding',
  build: 'facilities',
  bid: 'auction',
  inspect: 'auction',
  cast: 'sculptures',
  equip: 'styles',
  commission: 'hosting',
  feed: 'feed'
};
const sum = a => a.reduce((n, x) => n + x, 0);
const policies = ['casual', 'experienced', 'farmer', 'breeder', 'purse', 'noStaff'];

function run(profile, seed) {
  const paid = Object.fromEntries(Object.values(categories).map(k => [k, 0]));
  const G = { ...Game };

  // The UI and the verifier award milestones after actions, including zero-week actions.
  for (const name of [...Object.keys(categories), 'rescue', 'groom', 'foundLine', 'train', 'rest']) {
    G[name] = (s, ...args) => {
      const prev = s.book.spent, n = s.journal.actions.length;
      const result = Game[name](s, ...args);
      if (s.book.spent > prev) paid[categories[name]] += s.book.spent - prev;
      if (s.journal.actions.length > n) Game.awardMilestones(s);
      return result;
    };
  }

  let seconds = 0, openStarts = 0, openCoins = 0, firstHomeWin = '',
    deepestWinner = 0, otherStarts = 0, otherCoins = 0;

  // The two controls change hiring or race choice within an existing policy.
  const policy = profile === 'noStaff' ? 'experienced' : profile === 'purse' ? 'farmer' : profile;
  const stock = G.foundingStock(),
    mares = stock.filter(h => h.sex === 'Mare'),
    sires = stock.filter(h => h.sex === 'Stallion');
  const s = G.newSave(mares[(seed - 1) % 6].id, sires[Math.floor((seed - 1) / 6) % 6].id, seed);
  const rng = () => {
    r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
    return r / 4294967296
  };
  let r = seed;
  const rows = [], actions = { race: 0, train: 0, rest: 0, breed: 0 };
  const ready = () => s.horses.filter(h => !G.retired(s, h) && h.available <= s.week);
  const living = () => s.horses.filter(h => !G.retired(s, h));
  const quality = h => G.sum(h) + h.energy * .15 - h.fatigue * .65;
  const reserve = policy === 'casual' ? 2500 : policy === 'farmer' ? 1000 : 4000;

  function spend(cost, fn) {
    return s.funds >= cost + reserve && fn()
  }

  function race(h, c) {
    {
      const a = makeRace(s, h, c);
      while (a.sim.player.finish === null) {
        const t = a.steps;
        assert(t < 13800, 'Race timeout');
        ride(a, {
          up: policy === 'casual' ? t % 180 < 140 : c.distance < 1300 || c.distance - a.sim.player.d < 820,
          burst: [310, 1110, 2190].includes(t)
        });
      }
      const result = finishRace(s, h, a);
      seconds += result.time;
      if ([0, 12].includes(c.i)) {
        openStarts++;
        openCoins += result.prize;
      } else if (!c.hosted) {
        otherStarts++;
        otherCoins += result.prize;
      }
      if (result.place === 1) {
        if (h.generation > 1 && !firstHomeWin) firstHomeWin = s.week;
        deepestWinner = Math.max(h.generation, deepestWinner);
      }
    }
    actions.race++;
  }

  function breed() {
    const pairs = [];
    for (const a of s.horses.filter(h => h.sex === 'Mare'))
      for (const b of [...s.horses.filter(h => h.sex === 'Stallion'), ...G.studs]) {
        if (G.breedingStop(s, a, b)) continue;
        const lines = new Set([...a.lines, ...b.lines]).size;
        const score = policy === 'breeder'
          ? lines * 10 + G.parentalBonus(s, a, b).total * 3 + (a.budget + b.budget) / 10
            - G.pairing(a, b).penalty * 3 + Math.max(a.generation, b.generation) * 3
            - G.feeFor(b) / 1000
          : -G.feeFor(b);
        pairs.push({ a, b, score });
      }
    pairs.sort((a, b) => b.score - a.score);
    const p = pairs[0];
    if (!p || s.funds < G.feeFor(p.b) + reserve) return false;
    if (G.breed(s, p.a, p.b, 'Heir ' + (s.lastId + 1))) {
      actions.breed++;
      return true;
    }
    return false;
  }

  function buy() {
    for (const i of policy === 'experienced' ? [2, 1, 0] : [0, 1, 2]) {
      const l = G.lot(s, i);
      if (!l.sold && s.funds >= l.top + reserve) {
        if (policy === 'experienced') spend(350, () => G.inspect(s, l.id));
        if (G.bid(s, l.id, l.top)?.won) return true;
      }
    }
    return false;
  }

  function week() {
    if (G.resting(s)) G.rescue(s);
    const hs = ready();
    for (const h of hs)
      if (policy !== 'casual' || rng() < .5) G.groom(s, h, 6);

    if (policy !== 'casual')
      for (const i of policy === 'farmer' ? [2, 1] : [0, 2, 1])
        if (!s.upgrades[i]) {
          spend(G.facilities[i][3], () => G.build(s, i));
          break;
        }
    if (policy === 'casual' && s.week % 24 === 0)
      for (const i of [1, 2, 0])
        if (!s.upgrades[i]) {
          spend(G.facilities[i][3], () => G.build(s, i));
          break;
        }

    if (policy === 'breeder')
      for (const h of hs)
        if (h.wins >= 3 && !s.lines.some(l => l.id === h.id)) {
          const k = G.stats.slice().sort((a, b) => h[b] - h[a])[0];
          G.foundLine(s, h, k, 'Line ' + h.id);
        }

    if (policy !== 'farmer' && s.week % 6 === 0) {
      if (profile !== 'noStaff' && (policy === 'experienced' || policy === 'breeder'))
        spend(G.crew[0][2], () => G.hire(s, 0));
      if (profile === 'experienced') spend(G.crew[1][2], () => G.hire(s, 1));
      if (s.funds > 20000) {
        for (let i = 1; i < G.designs.length; i++)
          if (!s.book.styles.includes(i) && !G.designStop(s, i)) {
            spend(G.designs[i].cost, () => G.equip(s, i));
            break;
          }
      }
    }
    if (policy !== 'farmer' && s.week % 24 === 0 && s.week > 0) {
      const h = s.horses.find(h => !G.artStop(s, h, 0));
      if (h && s.funds > 35000) G.cast(s, h, 0);
    }

    const target = policy === 'casual' ? 2 : policy === 'farmer' ? 3 : policy === 'experienced' ? 3 : 5;
    if (living().length < target && (policy !== 'casual' || s.week % 6 === 0)) {
      if (policy === 'experienced' && s.funds > 20000 && buy()) {
        // Buying leaves the weekly action available.
      } else if (breed()) return;
    }
    if (policy === 'breeder' && s.week % 12 === 5 && living().length < 7 && breed()) return;

    const candidates = ready().sort((a, b) => quality(b) - quality(a));
    if (policy !== 'farmer' && s.week % 6 === 3 && s.funds > 25000) {
      const h = candidates.find(h => !G.stop(s, h) && h.energy >= 75);
      const tier = s.funds > 65000 ? 2 : s.funds > 35000 ? 1 : 0;
      if (h && G.commission(s, h, tier, 'Estate Cup')) {
        race(h, G.meeting(s, 13 + tier));
        return;
      }
    }

    if (policy !== 'farmer' && (policy === 'casual' ? s.week % 4 === 1 : s.week % 3 !== 0)) {
      const train = candidates
        .filter(h => !G.stop(s, h) && h.sessions && G.spare(h) > 0 && h.fatigue < 38 && h.energy >= 30)
        .sort((a, b) => policy === 'breeder'
          ? G.development(s, a).progress - G.development(s, b).progress
          : quality(b) - quality(a))[0];
      if (train) {
        const k = [0, 1, 2, 3]
          .filter(i => train[G.stats[i]] < train.caps[i])
          .sort((a, b) => Number(a === train.lastSkill) - Number(b === train.lastSkill)
            || train[G.stats[a]] - train[G.stats[b]])[0];
        if (G.train(s, train, k, true, policy === 'casual' ? 2 : 3)) {
          actions.train++;
          return;
        }
      }
    }

    const choices = [];
    for (const h of candidates) {
      if (G.stop(s, h) || h.fatigue >= (policy === 'farmer' ? 50 : 38)) continue;
      if (h.energy < 88 && policy !== 'casual' && s.funds > reserve + 175)
        G.feed(s, h, h.energy < 65 ? 2 : 1);
      if (h.energy < (policy === 'casual' ? 75 : 80)) continue;
      for (const c of G.card(s.week)) {
        if (G.cannotRace(s, h, c)) continue;
        if (policy === 'casual' && c.i !== 0 && c.i !== 12) continue;
        const score = profile === 'purse'
          ? c.purse * 1000 + quality(h) + (c.surface === h.preferred ? 20 : 0)
          : policy === 'farmer'
            ? (c.i === 0 || c.i === 12 ? 10000 : 0) + quality(h) + (c.surface === h.preferred ? 20 : 0)
            : c.purse * (1 - Math.max(0, c.level - G.mean(h)) / 45)
              + (c.surface === h.preferred ? 200 : 0) + quality(h) * 2;
        choices.push({ h, c, score });
      }
    }
    choices.sort((a, b) => b.score - a.score);
    if (choices.length && !(policy === 'casual' && s.week % 6 === 4)) {
      race(choices[0].h, choices[0].c);
      return;
    }
    G.rest(s, candidates.at(-1) || s.horses[0]);
    actions.rest++;
  }

  // Capture cumulative snapshots along one continuous career.
  while (s.week < 240) {
    const before = s.week;
    week();
    G.awardMilestones(s);
    assert.equal(s.week, before + 1);
    assert.equal(s.funds, s.book.opening + s.book.earned - s.book.spent);
    if ([24, 120, 240].includes(s.week))
      rows.push({
        policy: profile,
        seed,
        mare: s.journal.founders[0],
        stallion: s.journal.founders[1],
        year: s.week / 24,
        cash: s.funds,
        earned: s.book.earned,
        spent: s.book.spent,
        wins: s.totals.wins,
        starts: s.totals.starts,
        foals: s.totals.foals,
        roster: s.horses.length,
        generation: Math.max(...s.horses.map(h => h.generation)),
        stars: s.book.stars,
        buildings: s.upgrades.reduce((a, b) => a + b, 0),
        ...actions,
        active: s.horses.filter(h => !G.retired(s, h)).length,
        lines: s.lines.length,
        deepestWinner,
        firstHomeWin,
        raceSeconds: +seconds.toFixed(2),
        openStarts,
        openCoins,
        otherStarts,
        otherCoins,
        hosted: s.book.shows,
        milestoneCoins: s.book.earned - s.totals.prizes,
        ...paid
      });
  }
  assert.equal(sum(Object.values(paid)), s.book.spent);
  const v = verifyCareer(JSON.parse(JSON.stringify(s)));
  assert.equal(v.status, 'Verified', profile + ' ' + seed + ' ' + v.reason);
  for (const row of rows) row.finalReplay = v.status;
  return rows;
}

const rows = [];
for (const p of policies)
  for (let seed = first; seed <= last; seed++) rows.push(...run(p, seed));

const keys = Object.keys(rows[0]);
console.log(keys.join(','));
for (const row of rows) console.log(keys.map(k => row[k]).join(','));
