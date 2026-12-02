// Pure matching logic — no DOM. Used by the UI and by node:test.

export const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

const STEP_CAP = 200000;

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Build allowed directed edges: Map<giverId, Set<receiverId>> */
export function buildEdges(state) {
  const { participants, knows, exclusions, lastYear, options } = state;
  const knowSet = new Set(knows);
  const exclSet = new Set(exclusions);
  const byName = new Map(participants.map((p) => [p.name.trim().toLowerCase(), p.id]));
  const lastSet = new Set();
  if (options.avoidLastYear) {
    for (const { giver, receiver } of lastYear || []) {
      const g = byName.get(String(giver).trim().toLowerCase());
      const r = byName.get(String(receiver).trim().toLowerCase());
      if (g && r) lastSet.add(`${g}>${r}`);
    }
  }
  const edges = new Map();
  for (const g of participants) {
    const set = new Set();
    for (const r of participants) {
      if (g.id === r.id) continue;
      const k = pairKey(g.id, r.id);
      if (!knowSet.has(k) || exclSet.has(k)) continue;
      if (lastSet.has(`${g.id}>${r.id}`)) continue;
      set.add(r.id);
    }
    edges.set(g.id, set);
  }
  return edges;
}

function feasibility(state, edges) {
  const { participants } = state;
  const name = new Map(participants.map((p) => [p.id, p.name]));
  if (participants.length < 2) return 'Add at least two participants.';
  const incoming = new Map(participants.map((p) => [p.id, 0]));
  for (const [, rs] of edges) for (const r of rs) incoming.set(r, incoming.get(r) + 1);
  for (const p of participants) {
    if (edges.get(p.id).size === 0)
      return `${name.get(p.id)} has nobody they can give to — check the "who knows whom" grid and rules.`;
    if (incoming.get(p.id) === 0)
      return `Nobody can give to ${name.get(p.id)} — check the "who knows whom" grid and rules.`;
  }
  if (state.options.noReciprocal && participants.length === 2)
    return 'With only two participants every match is reciprocal — turn off "no reciprocal pairs".';
  return null;
}

function mostConstrained(state, edges) {
  const name = new Map(state.participants.map((p) => [p.id, p.name]));
  return [...edges.entries()]
    .sort((a, b) => a[1].size - b[1].size)
    .slice(0, 3)
    .map(([id, s]) => `${name.get(id)} (${s.size})`)
    .join(', ');
}

function searchAssignment(ids, edges, noReciprocal, rng) {
  const order = ids.slice().sort((a, b) => edges.get(a).size - edges.get(b).size || rng() - 0.5);
  const used = new Set();
  const assign = new Map();
  let steps = 0;
  const rec = (i) => {
    if (i === order.length) return true;
    if (++steps > STEP_CAP) return false;
    // pick the unassigned giver with fewest remaining options (dynamic MRV)
    let best = -1, bestOpts = null;
    for (let k = i; k < order.length; k++) {
      const opts = [...edges.get(order[k])].filter(
        (r) => !used.has(r) && !(noReciprocal && assign.get(r) === order[k])
      );
      if (bestOpts === null || opts.length < bestOpts.length) { best = k; bestOpts = opts; }
      if (opts.length === 0) return false;
    }
    [order[i], order[best]] = [order[best], order[i]];
    const g = order[i];
    for (const r of shuffle(bestOpts, rng)) {
      assign.set(g, r); used.add(r);
      if (rec(i + 1)) return true;
      assign.delete(g); used.delete(r);
      if (steps > STEP_CAP) return false;
    }
    [order[i], order[best]] = [order[best], order[i]];
    return false;
  };
  return rec(0) ? assign : null;
}

function searchCycle(ids, edges, rng) {
  const n = ids.length;
  const start = ids[Math.floor(rng() * n)];
  const path = [start];
  const seen = new Set([start]);
  let steps = 0;
  const rec = () => {
    if (++steps > STEP_CAP) return false;
    const last = path[path.length - 1];
    if (path.length === n) return edges.get(last).has(start);
    const opts = [...edges.get(last)].filter((r) => !seen.has(r));
    opts.sort((a, b) => edges.get(a).size - edges.get(b).size);
    for (const r of shuffle(opts, rng)) {
      path.push(r); seen.add(r);
      if (rec()) return true;
      path.pop(); seen.delete(r);
      if (steps > STEP_CAP) return false;
    }
    return false;
  };
  if (!rec()) return null;
  const assign = new Map();
  for (let i = 0; i < n; i++) assign.set(path[i], path[(i + 1) % n]);
  return assign;
}

/**
 * generate(state, rng) -> { ok: true, result: [{giverId, receiverId}] }
 *                      |  { ok: false, error: string }
 */
export function generate(state, rng = Math.random) {
  const edges = buildEdges(state);
  const problem = feasibility(state, edges);
  if (problem) return { ok: false, error: problem };
  const ids = state.participants.map((p) => p.id);
  const { singleChain, noReciprocal } = state.options;
  const prev = state.result ? state.result.map((m) => `${m.giverId}>${m.receiverId}`).join(',') : null;

  let assign = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    assign = singleChain ? searchCycle(ids, edges, rng) : searchAssignment(ids, edges, noReciprocal, rng);
    if (!assign) break;
    const sig = ids.map((id) => `${id}>${assign.get(id)}`).join(',');
    const prevSorted = prev && state.result
      ? ids.map((id) => `${id}>${state.result.find((m) => m.giverId === id)?.receiverId}`).join(',')
      : null;
    if (sig !== prevSorted) break; // differs from current result (or no prior result)
  }
  if (!assign) {
    return {
      ok: false,
      error: `No valid set of matches found — the rules are too tight. Most constrained: ${mostConstrained(state, edges)}. Try adding connections or relaxing a rule.`,
    };
  }
  return { ok: true, result: ids.map((id) => ({ giverId: id, receiverId: assign.get(id) })) };
}

/** Deterministic seeded RNG (mulberry32) for tests. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
