import { T, talentIds } from './talents.js';

// Deterministic, fixed-step racing. Positions are arc length on the centre line
// and signed offset from it. The rendered course uses these same coordinates.
const { min, max, abs, sin } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(x, b));
const approach = (x, target, amount) => x + clamp(target - x, -amount, amount);
const LENGTH = 3.6,
  WIDTH = 1.25,
  RAIL = 8.2,
  EPS = 1e-7;
const ordered = (a, b) =>
  a.finish != null || b.finish != null
    ? (a.finish ?? Infinity) - (b.finish ?? Infinity) || a.index - b.index
    : b.d - a.d || a.index - b.index;
function random(seed) {
  let n = 5381;
  for (const c of String(seed)) n = Math.imul(n, 33) ^ c.charCodeAt(0);
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function curve(remaining) {
  const u = (remaining + 600) % 600;
  return clamp(min(u - 240, 560 - u) / 20);
}

function makeRunner(r, index, distance, surface, rand, wet) {
  const speed = r.speed ?? 65,
    stamina = r.stamina ?? 65,
    power = r.power ?? 65;
  const handling = r.handling ?? 65,
    bond = r.bond ?? 50;
  const leader = r.style === 'Leader',
    closer = r.style === 'Closer',
    stalker = !leader && !closer;
  const lane = index * 2 - 7,
    energy = clamp(r.energy ?? 100, 0, 100);
  const fit = 1 + (65 - stamina) * 0.0066;
  const baseDrain = 0.3 * fit,
    pressDrain = 1.63 * fit;
  // Each rival's trip plan is rolled once, then revised from actual energy,
  // gaps, traffic and distance still to run. No catch-up or position boosts.
  const reserve = 5 + rand() * 9;
  const seconds = distance / (16.5 + (speed - 65) * 0.034) + 1.7;
  const budget = clamp((energy - reserve - seconds * baseDrain) / pressDrain, 0, seconds);
  const early = budget * (leader ? 0.34 + rand() * 0.18 : closer ? rand() * 0.11 : 0.12 + rand() * 0.15);
  const kickAt = 40 + rand() * 60;
  const plan = [
    kickAt,
    kickAt + 112 + rand() * 88,
    leader && rand() < 0.75 ? distance - 18 - rand() * 85 : (closer ? 303 : 345) + rand() * 150,
  ];
  if (distance <= 1000 && !closer) {
    plan[2] = leader ? distance - 9 : distance - 12 - rand() * 92;
    if (leader) plan[1] = distance - 162 - rand() * 148;
  }
  const cruise =
    15.6 +
    (speed - 65) * 0.033 +
    (bond - 50) * 0.004 +
    (r.preferred === surface ? 0.19 : 0) +
    (r.player ? 0.03 : -0.09 + (rand() - 0.5) * 0.4);
  const push = 1.75 + (power - 65) * 0.008;
  return {
    talents: r.ability == null ? [] : talentIds(r),
    activated: [],
    offSurface: r.preferred !== surface,
    legend: r.legend,
    wet: wet && surface === 'Dirt',
    stretchEntered: false,
    boostUntil: 0,
    lastRank: 0,
    index,
    name: r.name,
    player: !!r.player,
    d: 0,
    lane,
    vx: 0,
    speed: 0,
    energy,
    effort: 0,
    drafting: false,
    blocked: false,
    bursts: 3,
    surge: 0,
    cooldown: 0,
    finish: null,
    leader,
    stalker,
    closer,
    bond,
    plan,
    early,
    reserve,
    cruise: cruise - (r.pacePenalty || 0) - (wet && surface === 'Dirt' ? 0.21 : 0),
    push,
    accel: 4.6 + power * 0.025 + (leader ? 0.55 : 0),
    lateral: 1.85 + handling * 0.017 + bond * 0.003,
    turn: curve(distance),
    turnLoss: 0.63 - (handling - 65) * 0.009,
    baseDrain,
    pressDrain,
    gate: r.player ? 0.055 : 0.005 + rand() * 0.16,
    kick: 1.9 + power * 0.0075 + (closer ? 0.2 : 0),
    burstTime: 2.15 + bond * 0.005,
    target: lane,
    rethink: 0.75 + rand() * 0.65,
    personality: rand(),
    phase: rand() * 6.28,
    throttle: 0,
    trapped: false,
    advance: 0,
    pressMeters: (max(0, energy - 6) * (cruise + push)) / (pressDrain + baseDrain),
  };
}

// Evaluate realistic short passing lines, not a global route through the field.
// Avoid riding right into a rival, reward a tow while conserving energy and
// leave enough room to switch out before the final drive.
function chooseLane(h, horses, remaining) {
  const projectedBend = max(h.turn, curve(remaining - 70));
  const path = -7.7 + (h.leader ? 2 : h.stalker ? 4.5 : 6.5) * h.personality;
  const innerValue = 0.1 + 0.13 * projectedBend;
  let best = -Infinity,
    chosen = h.lane;
  for (let n = -1; n <= 10; n++) {
    const lane = n === -1 ? h.lane : (n - 5) * 1.54;
    const shift = abs(h.lane - lane);
    if (shift > 4.9) continue;
    let score = -abs(lane - path) * innerValue - shift * (h.blocked ? 0.08 : 0.1 + 0.05 * h.personality);
    if (abs(h.target - lane) < 0.12) score += 0.08;
    for (const o of horses) {
      if (o === h) continue;
      const delta = o.d - h.d;
      if (delta < -9 || delta > 15) continue;
      const gap = abs(lane - o.lane);
      const projected = delta + (o.advance - h.advance) * 1.65;
      if ((lane - o.lane) * (h.lane - o.lane) < 0 && abs(delta) < LENGTH + 0.7) score -= 15;
      if (gap > 1.6) continue;
      if (
        abs(delta) < LENGTH + 0.45 ||
        (delta < 0 && projected > -LENGTH) ||
        (delta > 0 && projected < LENGTH)
      ) {
        score -= gap < WIDTH + 0.07 ? 11 : 0.18;
      } else if (gap < WIDTH && delta > 0) {
        const closing = h.advance - o.advance;
        if (closing > 0.32 || h.throttle > 0.9 || h.surge > 0 || remaining < 180) {
          score -= clamp((13 - delta) / 7) * 1.9;
        } else if (delta < 12) score += h.stalker ? 1.15 : 0.49;
      }
    }
    if (score > best) {
      best = score;
      chosen = lane;
    }
  }
  return chosen;
}

function pilot(h, remaining, time) {
  // Estimate sustainable drive given the remaining time at racing pace.
  const seconds = remaining / max(16, h.cruise + h.push * 0.7) + max(0, 1.5 - time);
  const pressSeconds = (h.energy - h.reserve - seconds * h.baseDrain) / h.pressDrain;
  const stretch = pressSeconds >= seconds - 0.75 || remaining < 65;
  const opening = time < h.early || (h.leader && time < 3);
  let drive = stretch || opening ? 1 : clamp(pressSeconds / max(1, seconds)) * (h.closer ? 0.58 : 0.81);
  if (!stretch && h.energy < 9) drive = 0;
  if (h.energy < 4 && remaining > 120) drive = -0.75;
  return drive;
}

export class RaceSim {
  constructor({ runners, distance, surface, seed = 1, wet = false }) {
    this.time = 0;
    this.distance = distance;
    this.surface = surface;
    this.rand = random(seed);
    this.horses = runners.map((r, i) => makeRunner(r, i, distance, surface, this.rand, wet));
    const ratings = runners.map((r) =>
      Math.round(((r.speed ?? 65) + (r.stamina ?? 65) + (r.power ?? 65) + (r.handling ?? 65)) / 4),
    );
    const average = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    this.horses.forEach((h, i) => (h.underdog = ratings[i] < average));
    this.player = this.horses.find((h) => h.player);
    this.order = this.horses.slice();
    this.physical = this.horses.slice();
    this.held = false;
  }

  step(dt, controls = {}) {
    if (!(dt > 0)) return;
    const { distance, time, horses, order } = this;
    const tap = !!controls.burst && !this.held;
    this.held = !!controls.burst;
    for (const h of horses) {
      const remaining = distance - h.d;
      h.turn = curve(remaining);
      h.surge = h.surge > dt + 1e-8 ? h.surge - dt : 0;
      h.cooldown = h.cooldown > dt + 1e-8 ? h.cooldown - dt : 0;
      const ask = h.player ? tap : remaining <= h.plan[h.bursts - 1] && (!h.blocked || remaining < 100);
      if (h.finish === null && ask && h.bursts && h.cooldown === 0) {
        --h.bursts;
        h.surge = h.burstTime;
        h.cooldown = 6;
      }
      const steer = h.player ? clamp((controls.right || 0) - (controls.left || 0), -1, 1) : 0;
      if (!h.player && h.finish === null && time >= h.rethink) {
        h.target = chooseLane(h, horses, remaining);
        h.rethink = time + 0.31 + this.rand() * 0.32;
      }
      const desired = h.player
        ? steer * h.lateral
        : clamp((h.target - h.lane) * 2.9, -h.lateral * 0.76, h.lateral * 0.76);
      h.vx = approach(
        h.vx,
        h.d < 4 || h.finish !== null ? 0 : desired,
        dt * h.lateral * (steer ? 4.3 : 6.1),
      );
      let next = clamp(h.lane + h.vx * dt, -RAIL, RAIL);
      // Side by side, neither horse may be steered through its neighbour.
      for (const o of horses) {
        // At exact nose-to-tail contact, rounding must not turn a longitudinal
        // constraint into a sideways shove on the next simulation tick.
        if (o === h || abs(o.d - h.d) >= LENGTH - EPS) continue;
        if (o.lane > h.lane) next = min(next, o.lane - WIDTH);
        else next = max(next, o.lane + WIDTH);
      }
      h.trapped = abs(next - h.lane) < 0.00001 && abs(desired) > 0.15;
      h.vx = (next - h.lane) / dt;
      h.lane = next;
    }
    for (const h of horses) {
      const remaining = distance - h.d;
      let front = null,
        gap = Infinity;
      for (const o of horses) {
        if (o.d > h.d && o.d - h.d < gap && abs(o.lane - h.lane) < WIDTH - EPS) {
          gap = o.d - h.d;
          front = o;
        }
      }
      h.drafting = gap <= 12 && h.speed > 9 && h.finish === null;
      const demand = h.player
        ? clamp(controls.down ? -controls.down : +(controls.up || 0), -1, 1)
        : pilot(h, remaining, time);
      h.throttle = approach(h.throttle, demand, dt * 4);
      const urge = max(0, h.throttle),
        ease = max(0, -h.throttle);
      const fresh = clamp(h.energy / 10);
      const signature = h.leader
        ? 0.38 * clamp((min(0.58 * distance, 690) - h.d) / min(0.2 * distance, 220))
        : h.closer
          ? 0.6 * clamp((max(340, distance * 0.29) - remaining) / 130)
          : h.drafting
            ? 0.3
            : 0.09;
      let talent = 0,
        drain = 1,
        acceleration = 1;
      if (h.finish === null && h.talents.length) {
        const position = order.indexOf(h) + 1;
        for (const id of h.talents) {
          const seen = h.activated.includes(id);
          switch (id) {
            case T.secondWind:
              if (seen || remaining > 300) continue;
              h.energy = min(100, h.energy + 13);
              break;
            case T.ironLungs:
              drain *= 0.88;
              if (h.speed <= 1) continue;
              break;
            case T.lightningBreak:
              if (h.speed < 13) acceleration *= 1.24;
              if (h.speed <= 0) continue;
              break;
            case T.slipstream:
              if (!h.drafting) continue;
              talent += 0.24;
              drain *= 0.88;
              break;
            case T.heart:
              if (remaining > 200 || !horses.some((o) => o !== h && abs(o.d - h.d) < 5)) continue;
              talent += 0.54;
              break;
            case T.mudRunner:
              if (!h.wet) continue;
              talent += 0.55;
              break;
            case T.fightingSpirit:
              if (!seen && h.d > 60 && h.lastRank && position > h.lastRank) h.boostUntil = time + 3;
              if (time >= h.boostUntil) continue;
              talent += 1.15;
              break;
            case T.rail:
              if (h.speed <= 9 || h.lane > -RAIL + 1.5) continue;
              talent += 0.2;
              break;
            case T.loneWolf:
              if (h.speed <= 9 || position !== 1 || order[1]?.d === h.d) continue;
              drain *= 0.9;
              break;
            case T.giantKiller:
              if (!h.underdog) continue;
              talent += 0.24;
              break;
            case T.marathon:
              if (distance <= 2000) continue;
              drain *= 0.86;
              break;
            case T.sprint:
              if (distance > 1000) continue;
              acceleration *= 1.15;
              break;
            case T.sureFooted:
              if (!h.turn || h.speed <= 9) continue;
              talent += h.turn * h.turnLoss * 0.5;
              break;
            case T.unshakeable:
              if (h.speed <= 9 || !horses.some((o) =>
                o !== h && abs(o.d - h.d) < 2.5 && abs(o.lane - h.lane) < 3.5
              )) continue;
              drain *= 0.92;
              break;
            case T.comeback:
              if (remaining > 300 || (!seen && (h.stretchEntered || position <= horses.length / 2)))
                continue;
              talent += 0.64;
              break;
            case T.versatile:
              if (!h.offSurface) continue;
              talent += 0.19;
              break;
            default:
              continue;
          }
          if (!seen) h.activated.push(id);
        }
        h.stretchEntered = remaining <= 300;
        h.lastRank = position;
      }
      if (h.legend && remaining <= 250) talent += 0.42;
      const boost = h.surge > 0 ? h.kick : 0;
      const desired =
        h.cruise +
        h.push * urge * (0.3 + 0.7 * fresh) -
        ease * 2.35 +
        talent +
        signature +
        boost +
        (h.drafting ? 0.1 : 0) -
        1.35 * (1 - fresh) -
        h.turn * h.turnLoss +
        0.095 * sin(time * 0.88 + h.phase);
      const reaction = h.player && (controls.up || boost) ? 0 : h.gate;
      const target =
        h.finish !== null ? max(5, 16 - (time - h.finish) * 1.4) : time < reaction ? 0 : desired;
      const accel =
        h.speed < 13
          ? h.accel + urge * 0.63 + boost * 0.45
          : 1.7 + boost * 0.6 + urge * 0.48;
      h.speed = approach(h.speed, target, (target > h.speed ? accel * acceleration : 3.65) * dt);
      // A short inside line saves ground. Some of that gain is spent on
      // the tighter turn. Changing lanes also costs a little forward speed.
      const scale = 1 + h.turn * h.lane * 0.004;
      const straight = Math.sqrt(max(0, h.speed * h.speed - h.vx * h.vx));
      h.advance = straight / scale;
      h.blocked = false;
      if (front && gap < LENGTH + 1.5) {
        const allowed = front.advance + max(0, gap - LENGTH - 0.06) * 1.75;
        if (h.advance > allowed) {
          h.blocked = true;
          h.advance = allowed;
          h.speed = min(h.speed, h.advance * scale);
        }
      }
      if (h.finish === null) {
        const spend =
          (h.baseDrain + h.pressDrain * urge + 0.034 * abs(h.vx)) *
          (h.drafting ? (h.stalker ? 0.61 : 0.72) : 1) *
          (h.blocked ? 0.76 : 1) * drain;
        const breath = clamp((12 - h.energy) * 0.35) * (1 - urge) * (1 - ease);
        h.energy = clamp(h.energy + (ease * 1.83 + breath - spend) * dt, 0, 100);
        h.pressMeters = (max(0, h.energy - 6) * (h.cruise + h.push)) / ((h.pressDrain + h.baseDrain) * drain);
      }
      h.effort = h.finish !== null ? 0.12 : clamp(0.43 + h.throttle * 0.35 + (boost ? 0.34 : 0));
    }
    // Move front-to-back so a chain of slowing horses can never overlap,
    // then interpolate exact crossing times even on a shared simulation tick.
    for (const h of this.physical) {
      let next = h.d + h.advance * dt;
      for (const o of this.physical) {
        if (o === h) break;
        if (abs(o.lane - h.lane) < WIDTH - EPS && next > o.d - LENGTH) {
          next = max(h.d, o.d - LENGTH);
          h.blocked = true;
        }
      }
      if (h.finish === null && next >= distance) {
        h.finish = time + (dt * (distance - h.d)) / (next - h.d);
      }
      h.d = next;
    }
    this.time += dt;
    this.physical.sort((a, b) => b.d - a.d);
    order.sort(ordered);
  }
}
