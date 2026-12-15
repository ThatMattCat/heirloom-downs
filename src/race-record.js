import { RaceSim } from './sim.js';
import { cannotRace, courses, lineup, meeting, settle, shows } from './career.js';

// Only finished races enter the journal. Restarting or leaving discards the run.
export function makeRace(s, h, c) {
  const runners = lineup(s, h, c);
  const sim = new RaceSim({ runners, ...c, seed: s.week * 378 + c.i + 103 });
  return { runners, sim, c, steps: 0, inputs: [] };
}

// One flat tuple per change. Keep the exact analog stick values, including
// simultaneous keyboard/touch controls and single-tick burst taps.
const INPUT_WIDTH = 6;
export function ride(race, controls) {
  const { sim, inputs, steps } = race;
  if (sim.player.finish === null) {
    const left = +controls.left || 0, right = +controls.right || 0,
      up = +controls.up || 0, down = +controls.down || 0, burst = Number(!!controls.burst);
    const i = inputs.length - INPUT_WIDTH;
    if (
      i < 0 || inputs[i + 1] !== left || inputs[i + 2] !== right ||
      inputs[i + 3] !== up || inputs[i + 4] !== down || inputs[i + 5] !== burst
    )
      inputs.push(steps, left, right, up, down, burst);
  }
  sim.step(1 / 60, controls);
  race.steps++;
}

export function finishRace(s, h, race) {
  const { sim, c, inputs } = race;
  const p = sim.player;
  return settle(s, h, c, sim.order.indexOf(p) + 1, p.finish, p.activated, inputs);
}

const MAX_STEPS = 60 * 360;
const axis = (x) => Number.isFinite(x) && x >= 0 && x <= 1;
export function replayRace(s, h, course, inputs) {
  if (
    !Number.isInteger(course) || course < 0 || course >= courses.length + shows.length ||
    !Array.isArray(inputs) || !inputs.length || inputs[0] !== 0 ||
    inputs.length % INPUT_WIDTH || inputs.length > MAX_STEPS * INPUT_WIDTH
  )
    return false;
  const c = meeting(s, course);
  if (cannotRace(s, h, c)) return false;
  const race = makeRace(s, h, c);
  let i = 0, controls;
  while (race.sim.player.finish === null && race.steps < MAX_STEPS) {
    if (i < inputs.length && inputs[i] === race.steps) {
      const [, left, right, up, down, burst] = inputs.slice(i, i + INPUT_WIDTH);
      if (![left, right, up, down].every(axis) || (burst !== 0 && burst !== 1)) return false;
      controls = { left, right, up, down, burst };
      i += INPUT_WIDTH;
    }
    ride(race, controls);
  }
  // Unordered events and inputs after crossing the line are never consumed.
  if (race.sim.player.finish === null || i !== inputs.length) return false;
  return finishRace(s, h, race);
}
