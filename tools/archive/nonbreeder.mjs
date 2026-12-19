import assert from 'node:assert/strict';
import { eventType } from '../economy/career.mjs';

const reserve = 4000;
const category = { graded: 0, open: 1, age: 2 };

// A maximum bid beats every current rival. Never inspect the rival or hidden
// traits when choosing. Record insufficient funds separately from losing a bid.
export function recruit(G, s) {
  if (s.horses.filter(h => !G.retired(s, h)).length >= 3) return null;
  for (const slot of [1, 0, 2]) {
    const lot = G.lot(s, slot);
    if (!lot.sold && s.funds >= lot.top + reserve) {
      const result = G.bid(s, lot.id, lot.top);
      assert.ok(result, 'Invalid maximum bid');
      return result.won ? 'won' : 'lost';
    }
  }
  return 'no affordable lot';
}

function collect(G, s) {
  if (s.week % 6 === 0 && s.funds > 20000) {
    for (let i = 1; i < G.designs.length; i++) {
      if (s.book.styles.includes(i) || G.designStop(s, i)) continue;
      if (s.funds >= G.designs[i].cost + reserve) G.equip(s, i);
      break;
    }
  }
  if (s.week && s.week % 24 === 0 && s.funds > 35000) {
    const h = s.horses.find(h => !G.artStop(s, h, 0));
    if (h) G.cast(s, h, 0);
  }
}

export function createNonbreeder(job, G, s, race, recruitment) {
  const ready = () => s.horses.filter(h => !G.retired(s, h) && h.available <= s.week);
  const collecting = job.collecting === 'on';
  const score = h => G.sum(h) + .15 * h.energy - .65 * h.fatigue;
  const rank = (a, b) => score(b) - score(a) || a.id - b.id;

  function project(h) {
    const mix = h.energy < 65 ? 2 : 1;
    if (h.fed === s.week || h.energy >= 88 || s.funds < G.feeds[mix][4] + reserve)
      return { h, runner: h, feed: null };
    const energy = G.clamp(h.energy + G.feeds[mix][2] * (1 + s.upgrades[1]));
    return { h, runner: { ...h, energy }, feed: mix };
  }

  function start({ h, runner, feed }, c) {
    if (feed !== null) assert.ok(G.feed(s, h, feed));
    assert.equal(h.energy, runner.energy);
    assert.ok(!G.cannotRace(s, h, c), 'Invalid projected start');
    race(h, c);
  }

  return function decide() {
    if (G.resting(s)) G.rescue(s);
    for (const h of ready()) G.groom(s, h, 6);
    const building = [0, 2, 1].find(i => !s.upgrades[i]);
    if (building !== undefined && s.funds >= G.facilities[building][3] + reserve)
      G.build(s, building);
    if (collecting) collect(G, s);
    const attempt = recruit(G, s);
    if (attempt) recruitment(attempt);

    const candidates = ready().sort(rank);
    const projected = candidates.map(project);
    if (G.week(s.week) === 24) {
      const cup = G.meeting(s, 8);
      const best = projected.filter(({ runner }) => !G.cannotRace(s, runner, cup))
        .sort((a, b) => rank(a.runner, b.runner))[0];
      if (best) return start(best, cup);
    } else if (collecting && s.week % 6 === 3 && s.funds > 25000) {
      const h = candidates.find(h => !G.stop(s, h) && h.energy >= 75);
      const tier = s.funds > 65000 ? 2 : s.funds > 35000 ? 1 : 0;
      if (h && G.commission(s, h, tier, 'Estate Cup')) return race(h, G.meeting(s, 13 + tier));
    }

    if (s.week % 3 !== 0) {
      for (const h of candidates) {
        if (G.stop(s, h) || h.energy < 30 || h.fatigue >= 38 || !h.sessions || !G.spare(h)) continue;
        const skill = [0, 1, 2, 3].sort((a, b) =>
          Number(a === h.lastSkill) - Number(b === h.lastSkill) ||
          h[G.stats[a]] - h[G.stats[b]] || a - b)
          .find(i => G.workout(s, h, i, true, 3).gain > 0);
        if (skill !== undefined) {
          assert.ok(G.train(s, h, skill, true, 3));
          return;
        }
      }
    }

    const options = [];
    for (const c of G.card(s.week)) {
      for (const p of projected) {
        const h = p.runner;
        if (h.fatigue >= 50 || h.energy < 80 || G.cannotRace(s, h, c)) continue;
        options.push({ p, c, group: category[eventType(c)], preferred: h.preferred === c.surface });
      }
    }
    const best = options.sort((a, b) => a.group - b.group || a.c.level - b.c.level ||
      Number(b.preferred) - Number(a.preferred) || rank(a.p.runner, b.p.runner) || a.c.i - b.c.i)[0];
    if (best) return start(best.p, best.c);
    G.rest(s, candidates.sort((a, b) => a.energy - b.energy || a.id - b.id)[0]);
  };
}
