// Read-only projections. No UI imports or derived data in the save. The
// seven hired sires are endpoints, never display subjects or family founders.
const stud = id => Number.isInteger(id) && id >= 21 && id <= 27;
const owned = id => Number.isSafeInteger(id) && id > 0 && !stud(id);
const original = [
  null, ['Mare', 0, 2, 9], ['Stallion', 1, 1, 4], ['Mare', 2, 0, 11],
];

function estateFounder(s, h, origin) {
  if (h.parents.length || h.generation !== 1 || h.auction != null) return false;
  if (s.journal) return s.journal.founders.includes(h.id) &&
    origin?.source === 'founder' && origin.week === 0 && !origin.parents.length;
  if (h.ancestors.length || h.available !== 0) return false;
  const stock = original[h.id];
  return !!stock && stock.every((v, i) => v === [h.sex, h.color, h.blaze, h.socks][i]);
}

export function gradeEvidence(s, h) {
  const record = !s.journal && s.book.legacyRecords?.find(r => r.id === h.id);
  const gradeUnknown = !!record?.gradeUnknown || !Number.isSafeInteger(h.graded) ||
    h.graded < 0 || h.graded > h.podiums;
  const graded = gradeUnknown ? (record?.gradedWeek != null ? 1 : null) : h.graded;
  return { graded, gradeUnknown };
}

// Validate once on load, independently of replay. Kahn's algorithm admits
// shared ancestors and uses bounded space even at the 5,000 horse limit.
export function validateFamily(s) {
  const horses = new Map(s.horses.map(h => [h.id, h]));
  if (horses.size !== s.horses.length || s.lastId < 27 || !Number.isSafeInteger(s.lastId) || !owned(s.lastId + 1))
    throw Error('Invalid stable identity');
  const children = new Map(), remaining = new Map(), queue = [];
  const lines = new Set();
  for (const [i, line] of s.lines.entries()) {
    if (lines.has(line.id) || !horses.get(line.id)?.lines.includes(i)) throw Error('Invalid founder');
    lines.add(line.id);
  }
  for (const h of s.horses) {
    if (!owned(h.id) || h.id > s.lastId || !Array.isArray(h.lines) ||
        !['Mare', 'Stallion'].includes(h.sex) || !Number.isSafeInteger(h.generation) || h.generation < 1 ||
        new Set(h.lines).size !== h.lines.length ||
        h.lines.some(i => !Number.isInteger(i) || !s.lines[i]) ||
        (h.parents.length && h.parents.length !== 2)) throw Error('Invalid pedigree');
    let n = 0;
    for (const [position, id] of h.parents.entries()) {
      if (position === 1 && stud(id)) continue;
      if (horses.get(id)?.sex !== (position ? 'Stallion' : 'Mare')) throw Error('Invalid parent');
      if (!children.has(id)) children.set(id, []);
      children.get(id).push(h.id);
      n++;
    }
    if (n === 0) queue.push(h.id);
    remaining.set(h.id, n);
  }
  for (const id of queue) {
    for (const child of children.get(id) || []) {
      const n = remaining.get(child) - 1;
      remaining.set(child, n);
      if (!n) queue.push(child);
    }
  }
  if (queue.length !== horses.size) throw Error('Circular pedigree');
  if (s.journal) {
    if (s.journal.origins.length !== horses.size) throw Error('Incomplete origins');
    const seen = new Set();
    for (const o of s.journal.origins) {
      const h = horses.get(o.id);
      if (!h || seen.has(o.id) || typeof o.name !== 'string' || !Array.isArray(o.parents) ||
          o.sex !== h.sex || o.generation !== h.generation ||
          o.parents.length !== h.parents.length || o.parents.some((id, i) => h.parents[i] !== id) ||
          !Array.isArray(o.lines) || new Set(o.lines).size !== o.lines.length ||
          o.lines.some(i => !h.lines.includes(i) || s.lines[i].id === h.id) ||
          !Number.isSafeInteger(o.week) || o.week < 0 || o.week > s.week) throw Error('Invalid origin');
      const founder = s.journal.founders.includes(h.id);
      const source = founder ? 'founder' : h.parents.length ? 'foal' : h.auction != null ? 'auction' : 'rescue';
      if (o.source !== source || (founder && !estateFounder(s, h, o))) throw Error('Invalid provenance');
      seen.add(o.id);
    }
    if (s.journal.founders.some((id, i) =>
      !seen.has(id) || horses.get(id)?.sex !== (i ? 'Stallion' : 'Mare'))) throw Error('Invalid founders');
  }
  const index = familyIndex(s);
  for (const h of s.horses)
    if (h.lines.some(i => s.lines[i].id !== h.id && !index.inherited.get(h.id).has(i)))
      throw Error('Unconnected bloodline');
  return index;
}

const no = reason => ({ ok: false, reason });

// The observer can reuse this graph until the next acquisition or line.
// Performance counters and the current week are read live, never cached.
export function familyIndex(s) {
  const horses = new Map(s.horses.map(h => [h.id, h]));
  const origins = new Map(s.journal?.origins.map(o => [o.id, o]));
  const children = new Map(), inherited = new Map(), founders = new Set();
  const lineOf = new Map(s.lines.map((l, i) => [l.id, i]));
  for (const h of s.horses) {
    children.set(h.id, []);
    inherited.set(h.id, new Set());
    if (estateFounder(s, h, origins.get(h.id))) founders.add(h.id);
  }
  for (const h of s.horses)
    for (const id of h.parents) children.get(id)?.push(h.id);
  // Propagate each line only along an unbroken chain of recorded carriers.
  // A later declaration cannot attach the line to an earlier foal.
  for (const [id, i] of lineOf) {
    if (!horses.get(id)?.lines.includes(i)) continue;
    const queue = [id];
    for (const parent of queue) {
      for (const child of children.get(parent)) {
        const carries = inherited.get(child);
        if (child === id || carries.has(i) || !horses.get(child).lines.includes(i)) continue;
        if (s.journal && !origins.get(child)?.lines.includes(i)) continue;
        carries.add(i);
        queue.push(child);
      }
    }
  }

  // Breadth first, dam before sire. Keep only a predecessor per horse.
  function path(subject, ancestor, line) {
    if (subject === ancestor || !horses.has(subject) || !horses.has(ancestor)) return null;
    if (line != null && (lineOf.get(ancestor) !== line || !inherited.get(subject).has(line))) return null;
    const queue = [subject], from = new Map([[subject, null]]);
    for (const current of queue) {
      for (const id of horses.get(current).parents) {
        if (id === ancestor) {
          const route = [id];
          for (let at = current; at != null; at = from.get(at)) route.push(at);
          return route.reverse();
        }
        if (!horses.has(id) || from.has(id) || (line != null && !inherited.get(id).has(line))) continue;
        from.set(id, current);
        queue.push(id);
      }
    }
    return null;
  }

  // Listing the whole archive needs reachability, never a route for every pair.
  // A named line already has a proven chain. Only the original estate founders
  // (two or three) may need a separate search, once per founder per index.
  const descendants = new Map();
  function descends(subject, ancestor) {
    if (!descendants.has(ancestor)) {
      const seen = new Set(children.get(ancestor));
      for (const id of seen) for (const child of children.get(id)) seen.add(child);
      descendants.set(ancestor, seen);
    }
    return descendants.get(ancestor).has(subject);
  }

  function eligible(kind, subjectId, founderId = null, trace = true) {
    const subject = horses.get(subjectId), founder = horses.get(founderId);
    if (!['family', 'racing'].includes(kind) || (kind === 'racing' && founderId !== null))
      return no('Choose a family or racing display.');
    if (!subject || !owned(subjectId)) return no('Choose a horse from your stable.');
    if (kind === 'family' && (!founder || !owned(founderId))) return no('Choose an owned founder.');
    if (subject === founder) return no('Choose two different horses.');
    if (subject.available > s.week || founder?.available > s.week) return no('Wait for the foal to mature.');
    if (kind === 'racing') {
      if (subject.podiums < 3) return no('Earn three podiums with this horse, including one graded podium.');
      if (!(gradeEvidence(s, subject).graded >= 1)) return no('Earn a graded podium with this horse.');
      return { ok: true, reason: '' };
    }
    if (!(subject.wins > 0)) return no('Win a race with the heir.');
    const estate = founders.has(founderId);
    const index = lineOf.get(founderId);
    const line = inherited.get(subjectId).has(index) ? index : null;
    if (!estate && line === null) return no('The heir must inherit this founder’s line.');
    const route = trace ? path(subjectId, founderId, line) : null;
    if (trace ? !route : line === null && !descends(subjectId, founderId))
      return no('Choose a direct descendant of this founder.');
    return { ok: true, reason: '', path: route, estate, line };
  }

  function choices(subjectId, trace = true) {
    const result = [], candidates = new Set(founders);
    for (const i of inherited.get(subjectId) || []) candidates.add(s.lines[i].id);
    for (const founderId of [...candidates].sort((a, b) => a - b)) {
      const evidence = eligible('family', subjectId, founderId, trace);
      if (evidence.ok) result.push({ kind: 'family', subjectId, founderId, ...evidence });
    }
    if (eligible('racing', subjectId).ok) result.push({ kind: 'racing', subjectId, founderId: null });
    return result;
  }
  return { horses, origins, children, inherited, founders, path, eligible, choices };
}

export function eligibility(s, kind, subjectId, founderId = null) {
  return familyIndex(s).eligible(kind, subjectId, founderId);
}

// The browser builds this once when opening the book. Keep race inputs,
// hidden talents and mutable results out of the history and inscriptions.
export function familyRecords(s) {
  const index = familyIndex(s);
  const { horses, origins, children, inherited, founders } = index;
  const facts = new Map(), legacy = new Map(s.book.legacyRecords?.map(r => [r.id, r]));
  for (const h of horses.values()) {
    const o = origins.get(h.id), old = legacy.get(h.id), founder = founders.has(h.id);
    const source = founder ? 'founder' : h.parents.length ? 'foal' : h.auction != null ? 'auction' :
      o?.source === 'rescue' ? 'rescue' : 'unknown';
    facts.set(h.id, {
      source, founder, registered: o?.name ?? null, arrived: o?.week ?? null,
      aliases: [...new Set([o?.name, h.name].filter(Boolean))], renames: [],
      children: children.get(h.id), inherited: [...inherited.get(h.id)],
      ...gradeEvidence(s, h),
      firstWin: old?.firstWinWeek == null ? null : { week: old.firstWinWeek, course: null, ordinal: null },
      cups: old?.firstCupWinWeek == null ? [] : [{ week: old.firstCupWinWeek, place: 1, ordinal: null }],
      champion: old?.firstCupWinWeek != null, lineWeek: old?.lineWeek ?? null,
    });
  }
  let week = 0;
  const advances = new Set(['train', 'breed', 'race', 'rest']);
  for (const [ordinal, action] of (s.journal?.actions ?? []).entries()) {
    const [kind, id, a, , place] = action;
    const f = facts.get(id);
    if (kind === 'rename' && f) {
      f.renames.push({ name: a, week, ordinal });
    } else if (kind === 'line' && f) f.lineWeek = week;
    else if (kind === 'race' && f) {
      if (place === 1) f.firstWin ??= { week, course: a, ordinal };
      if (a === 8) {
        f.cups.push({ week, place, ordinal });
        if (place === 1) f.champion = true;
      }
    }
    if (advances.has(kind)) week++;
  }
  const lines = s.lines.map((line, index) => ({
    ...line, index, week: facts.get(line.id).lineWeek, carriers: [], winners: [], deepest: 0,
  }));
  for (const [id, f] of facts) {
    f.aliases = [...new Set([...f.aliases, ...f.renames.map(r => r.name)])];
    const h = horses.get(id);
    for (const i of f.inherited) {
      lines[i].carriers.push(id);
      if (h.wins > 0) {
        lines[i].winners.push(id);
        lines[i].deepest = Math.max(lines[i].deepest, h.generation);
      }
    }
  }
  return { ...index, facts, lines };
}
