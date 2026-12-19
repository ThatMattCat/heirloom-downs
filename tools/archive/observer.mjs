import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as Game from '../../src/career.js';
import { familyIndex } from '../../src/family.js';

const dateKeys = [
  'homeWin', 'original', 'line', 'family', 'gen3', 'threeWins', 'graded', 'standard',
  'cupLegal', 'cupStart', 'cupPodium', 'cupWin', 'cash15', 'cash19', 'earned',
  'joint15', 'joint19', 'choice', 'offer15', 'offer19', 'wing', 'second',
  'cash5', 'cash9', 'joint5', 'joint9', 'offer5', 'offer9', 'bay', 'two', 'bundle20', 'bundle24',
  'ever15', 'ever19', 'ever5', 'ever9',
];

export function nextChoice(policy, choices, orders) {
  const available = c => !orders.some(order => order.subject === c.subjectId);
  const family = choices.family.find(available);
  if (policy !== 'nonbreeder' && (family || (!orders.length && ['breeder', 'casual'].includes(policy))))
    return family;
  return choices.racing.find(available);
}

// Cup flags record simultaneous exclusions, not only the first UI message.
// Each row contains the initial state or changes since the previous observation.
function cupFlags(s, h) {
  return Number(Game.retired(s, h)) | (h.available > s.week ? 2 : 0) |
    (h.recovering || h.fatigue >= 90 ? 4 : 0) | (h.energy < 45 ? 8 : 0) |
    (h.podiums < 3 ? 16 : 0) | (h.graded < 1 ? 32 : 0);
}

export function createObserver(job, s) {
  const dates = Object.fromEntries(dateKeys.map(k => [k, null]));
  const orders = [], choices = { family: [], racing: [] };
  const counts = {
    wingSpend: 0, baySpend: 0, below650: 0, zero: 0, hires: 0, bids: 0, bidWins: 0,
    bidLosses: 0, recruitMisses: 0, rescues: 0, noLegalRace: 0, cupStandard: 0, cupLegal: 0,
    cupDeclines: 0, cupStarts: 0, cupPodiums: 0, cupWins: 0, finishes: Array(8).fill(0),
  };
  const trace = {
    actions: [], milestones: [], decisions: [], qualifications: [], first: [],
    cupWindows: [], cupDeclines: [], recruitment: [],
  };
  const heirs = new Set(), lines = new Set(), earned = new Set(), runners = new Set();
  const legal = new Set(), flags = new Map();
  const weekly = [], path = createHash('sha256');
  let week, hasRace, start, firstFoal = null, index = familyIndex(s);
  const ordinal = () => s.journal.actions.length;

  function first(key, ...evidence) {
    if (dates[key] !== null) return;
    dates[key] = week;
    trace.first.push([week, ordinal(), key, ...evidence]);
  }

  function observeOpening() {
    // Clover Sprint is on every card and has no extra entry conditions.
    if (!hasRace) {
      const open = Game.meeting(s, 0);
      hasRace = s.horses.some(h => !Game.cannotRace(s, h, open));
    }
    if (week % 24) return;
    const cup = Game.meeting(s, 8);
    const changed = [];
    for (const h of s.horses) {
      const mask = cupFlags(s, h);
      assert.equal(!Game.cannotRace(s, h, cup), mask === 0);
      assert.equal((mask & 48) === 0, runners.has(h.id));
      if (flags.get(h.id) !== mask) changed.push([h.id, mask]);
      if (!flags.has(h.id) && runners.has(h.id)) counts.cupStandard++;
      flags.set(h.id, mask);
      if (mask === 0 && !legal.has(h.id)) {
        legal.add(h.id);
        counts.cupLegal++;
        first('cupLegal', h.id);
      }
    }
    trace.cupWindows.push([week, ordinal(), changed]);
  }

  function thresholds() {
    const cash = s.funds;
    // Keep unrestricted balances separate from the offer window: an eager
    // buyer can reach 19k only after the first display is already installed.
    if (cash >= 15000) first('ever15');
    if (cash >= 19000) first('ever19');
    if (orders.length && cash >= 5000) first('ever5');
    if (orders.length && cash >= 9000) first('ever9');
    if (!orders.length) {
      if (cash >= 15000) first('cash15');
      if (cash >= 19000) first('cash19');
      if (earned.size && cash >= 15000) first('joint15');
      if (earned.size && cash >= 19000) first('joint19');
      if (job.arm === 'never' && earned.size >= 2) {
        first('two');
        if (cash >= 20000) first('bundle20');
        if (cash >= 24000) first('bundle24');
      }
    } else if (orders.length === 1) {
      if (cash >= 5000) first('cash5');
      if (cash >= 9000) first('cash9');
      if (earned.size >= 2) {
        first('second');
        if (cash >= 5000) first('joint5');
        if (cash >= 9000) first('joint9');
      }
    }
  }

  function open(G) {
    week = s.week + 1;
    hasRace = false;
    start = ordinal();
    legal.clear();
    flags.clear();
    observeOpening();

    const slot = orders.length, cash = s.funds, price = Game.archivePrice(slot);
    const reserve = job.arm === 'guarded' ? 4000 : 0;
    const choice = nextChoice(job.policy, choices, orders);
    if (choice && slot < 2) {
      if (!slot) first('choice', choice.subjectId, choice.founderId);
      if (cash >= price) first(slot ? 'offer5' : 'offer15', choice.subjectId, choice.founderId);
      if (cash >= price + 4000) first(slot ? 'offer9' : 'offer19', choice.subjectId, choice.founderId);
    }
    const reason = slot >= 2 ? 'cap' : !earned.size ? 'unearned'
      : !choice ? slot ? 'same subject' : 'waiting for family'
      : cash < price ? 'price' : cash < price + reserve ? 'reserve'
      : job.arm === 'never' ? 'control' : 'order';
    if (reason === 'order') {
      assert.ok(G.archive(s, slot, choice.kind, choice.subjectId, choice.founderId));
      assert.equal(orders.length, slot + 1);
    }
    assert.equal(cash - s.funds, reason === 'order' ? price : 0);
    trace.decisions.push([week, start, slot, choice?.kind ?? null, choice?.subjectId ?? null,
      choice?.founderId ?? null, price, cash, reserve, reason, cash - s.funds, s.funds]);
  }

  // All entrants are available. Parentage and inherited lines are fixed at
  // birth, so family qualification can occur only on the first win. Arrival
  // in retirement at settlement must not disqualify that finish.
  function finish(id, course, place) {
    const h = s.horses.find(h => h.id === id);
    if (place === 1) {
      if (h.wins === 3) first('threeWins', id, course);
      if (h.generation > 1) first('homeWin', id, course);
      if (h.generation >= 3) first('gen3', id, course);
      if (h.wins === 1) {
        const pairs = index.choices(id).filter(c => c.kind === 'family')
          .sort((a, b) => a.founderId - b.founderId);
        for (const c of pairs) {
          const { founderId, estate, line } = c;
          assert.ok(estate || line != null);
          if (estate) first('original', id, founderId);
          if (line != null) {
            lines.add(line);
            first('line', id, founderId, line);
          }
          heirs.add(id);
          earned.add(id);
          first('family', id, founderId);
          first('earned', id, founderId);
          choices.family.push(c);
          trace.qualifications.push([week, ordinal(), 'family', id, founderId, estate, line, course]);
        }
      }
    }
    if (h.graded) first('graded', id, course);
    if (place <= 3 && !runners.has(id) && index.eligible('racing', id, null).ok) {
      runners.add(id);
      earned.add(id);
      first('standard', id, course);
      first('earned', id, null);
      choices.racing.push({ kind: 'racing', subjectId: id, founderId: null });
      trace.qualifications.push([week, ordinal(), 'racing', id, null, false, null, course]);
    }
    if (course === 8) {
      assert.ok(legal.has(id));
      first('cupStart', id);
      counts.cupStarts++;
      counts.finishes[place - 1]++;
      if (place <= 3) {
        counts.cupPodiums++;
        first('cupPodium', id);
      }
      if (place === 1) {
        counts.cupWins++;
        first('cupWin', id);
      }
    }
  }

  function action(cost, income, trophies, result) {
    const [name, id, a, b, c] = s.journal.actions.at(-1);
    const row = [week, name, id ?? null, cost, income];
    trace.actions.push(row);
    if (trophies.length) trace.milestones.push([week, ordinal(), trophies]);
    if (name === 'hire') counts.hires++;
    if (name === 'rescue') counts.rescues++;
    if (name === 'bid') {
      counts.bids++;
      counts[result.won ? 'bidWins' : 'bidLosses']++;
      row.push(a, result.won, result.horse);
    }
    if (name === 'breed' && !firstFoal)
      firstFoal = { id: result.id, sex: result.sex, mutation: Boolean(result.mutation), variation: result.mutation };
    if (['breed', 'rescue', 'line'].includes(name) || (name === 'bid' && result.won))
      index = familyIndex(s);
    if (name === 'race') {
      row.push(a, c);
      finish(id, a, c);
    }
    if (name === 'archive') {
      assert.equal(id, orders.length);
      assert.equal(cost, Game.archivePrice(id));
      assert.equal(income, 0);
      assert.ok(!orders.some(o => o.subject === b));
      orders.push({ week, ordinal: ordinal(), kind: a, subject: b, founder: c,
        cost, before: s.funds + cost, after: s.funds });
      first(id ? 'bay' : 'wing', b, c);
      counts[id ? 'baySpend' : 'wingSpend'] += cost;
    }
    thresholds();
    if (s.week === week - 1) observeOpening();
  }

  function close() {
    assert.equal(s.week, week);
    if (!hasRace) counts.noLegalRace++;
    if (s.funds < 650) counts.below650++;
    if (s.funds === 0) counts.zero++;
    const [kind, id, course] = s.journal.actions.at(-1);
    if (legal.size) {
      const cup = kind === 'race' && course === 8;
      if (!cup) counts.cupDeclines++;
      for (const available of legal) {
        if (cup && id === available) continue;
        trace.cupDeclines.push([week, ordinal(), available, cup ? 'other Cup starter' : kind]);
      }
      if (job.policy === 'nonbreeder') assert.ok(cup, 'Nonbreeder missed a legal Cup start');
    }
    // Retain user inputs only. Race results, rolled horses and seed metadata
    // are outcomes or initial conditions, not differences in decisions.
    const commands = s.journal.actions.slice(start).map(a => a[0] === 'race' ? a.slice(0, 4) : a);
    path.update(JSON.stringify(commands));
    const ordinary = JSON.stringify(commands.filter(a => a[0] !== 'archive'));
    weekly.push(createHash('sha256').update(ordinary).digest().subarray(0, 12));
  }

  function snapshot() {
    const founderWinners = s.lines.filter(l => s.horses.find(h => h.id === l.id).wins > 0).length;
    return { dates, orders, ...counts, heirs: heirs.size, pairs: choices.family.length,
      lines: lines.size, founderWinners, runners: runners.size, firstFoal,
      decisionPath: path.copy().digest('hex'),
      ...(week === 240 ? { weekly: Buffer.concat(weekly).toString('base64') } : {}) };
  }

  function recruitment(status) {
    trace.recruitment.push([week, ordinal(), status]);
    if (status !== 'won') counts.recruitMisses++;
  }

  return { open, close, action, snapshot, recruitment, trace };
}
