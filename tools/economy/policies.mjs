// The six historical decision scripts share the same action interface as
// the two new controls. Race inputs are supplied separately by the runner.
export function createPolicy(job, G, s, race) {
  const profile = job.policy, collecting = job.collecting === 'on';
  const selective = profile === 'selective';
  const policy = ['noStaff', 'selective'].includes(profile) ? 'experienced'
    : ['purse', 'graded'].includes(profile) ? 'farmer' : profile;
  const coached = new Set();
  let focus = null;

  // Hold the casual grooming schedule fixed across estate seeds.
  let r = 1;
  function rng() {
    r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
    return r / 4294967296;
  }
  const ready = () => s.horses.filter(h => !G.retired(s, h) && h.available <= s.week);
  const living = () => s.horses.filter(h => !G.retired(s, h));
  const quality = h => G.sum(h) + h.energy * .15 - h.fatigue * .65;
  const reserve = policy === 'casual' ? 2500 : policy === 'farmer' ? 1000 : 4000;

  function spend(cost, fn) {
    return s.funds >= cost + reserve && fn();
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
    return !!G.breed(s, p.a, p.b, 'Heir ' + (s.lastId + 1));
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

    if (s.week % 6 === 0) {
      if (profile === 'experienced' || profile === 'breeder')
        spend(G.crew[0][2], () => G.hire(s, 0));
      if (profile === 'experienced') spend(G.crew[1][2], () => G.hire(s, 1));
      if (selective && s.upgrades[0]) {
        // One six-week block per prospect. Aim to spend two banked
        // drills on this horse, then use the rider across the stable.
        focus = hs.filter(h => !G.stop(s, h) && h.sessions >= 2 && G.spare(h) >= 8
          && G.left(s, h) >= 6 && !coached.has(h.id)).sort((a, b) => quality(b) - quality(a))[0];
        if (focus && spend(G.crew[0][2], () => G.hire(s, 0))) coached.add(focus.id);
        else focus = null;
      }
      if (collecting && s.funds > 20000) {
        for (let i = 1; i < G.designs.length; i++)
          if (!s.book.styles.includes(i) && !G.designStop(s, i)) {
            spend(G.designs[i].cost, () => G.equip(s, i));
            break;
          }
      }
    }
    if (collecting && s.week % 24 === 0 && s.week > 0) {
      const h = s.horses.find(h => !G.artStop(s, h, 0));
      if (h && s.funds > 35000) G.cast(s, h, 0);
    }

    const target = policy === 'casual' ? 2 : policy === 'breeder' ? 5 : 3;
    if (living().length < target && (policy !== 'casual' || s.week % 6 === 0)) {
      if (policy === 'experienced' && s.funds > 20000 && buy()) {
        // Buying leaves the weekly action available.
      } else if (breed()) return;
    }
    if (policy === 'breeder' && s.week % 12 === 5 && living().length < 7 && breed()) return;

    const candidates = ready().sort((a, b) => quality(b) - quality(a));
    if (collecting && s.week % 6 === 3 && s.funds > 25000) {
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
          : Number(b === focus) - Number(a === focus) || quality(b) - quality(a))[0];
      if (train) {
        const k = [0, 1, 2, 3]
          .filter(i => train[G.stats[i]] < train.caps[i])
          .sort((a, b) => Number(a === train.lastSkill) - Number(b === train.lastSkill)
            || train[G.stats[a]] - train[G.stats[b]])[0];
        if (G.train(s, train, k, true, policy === 'casual' ? 2 : 3)) return;
      }
    }

    const choices = [];
    for (const h of candidates) {
      if (G.stop(s, h) || h.fatigue >= (policy === 'farmer' ? 50 : 38)) continue;
      const feed = h.energy < 88 && policy !== 'casual' && s.funds > reserve + 175;
      const mix = h.energy < 65 ? 2 : 1;
      if (feed && !selective) G.feed(s, h, mix);
      // For the selective trainer only, score a prospective feed without
      // changing the save or spending anything on runners left at home.
      const runner = selective && feed
        ? { ...h, energy: G.clamp(h.energy + G.feeds[mix][2] * (1 + s.upgrades[1])) } : h;
      if (runner.energy < (policy === 'casual' ? 75 : 80)) continue;
      for (const c of G.card(s.week)) {
        if (G.cannotRace(s, runner, c)) continue;
        const open = c.grade === 'Open';
        if (policy === 'casual' && !open) continue;
        const matches = c.surface === h.preferred;
        let score = quality(runner) + (matches ? 20 : 0);
        if (profile === 'purse') score += c.purse * 1000;
        else if (profile === 'graded' && (c.grade.startsWith('Grade') || c.grade === 'Final'))
          score += 20000 + c.purse;
        else if (policy === 'farmer') score += open ? 10000 : 0;
        else score = c.purse * (1 - Math.max(0, c.level - G.mean(h)) / 45)
          + (matches ? 200 : 0) + quality(runner) * 2;
        choices.push({ h, c, score, feed: selective && feed, mix });
      }
    }
    choices.sort((a, b) => b.score - a.score);
    if (choices.length && !(policy === 'casual' && s.week % 6 === 4)) {
      const { h, c, feed, mix } = choices[0];
      if (feed) G.feed(s, h, mix);
      race(h, c);
      return;
    }
    G.rest(s, candidates.at(-1) || s.horses[0]);
  }

  return week;
}
