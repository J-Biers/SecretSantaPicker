import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, pairKey, seeded } from '../js/matcher.js';

function mk(n, { all = true, options = {}, exclusions = [], knows, lastYear = [] } = {}) {
  const participants = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, members: [] }));
  const k = knows ?? [];
  if (all && !knows) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) k.push(pairKey(`p${i}`, `p${j}`));
  return {
    participants, knows: k, exclusions, lastYear, result: null,
    options: { noReciprocal: false, singleChain: false, avoidLastYear: true, ...options },
  };
}
const map = (r) => new Map(r.map((m) => [m.giverId, m.receiverId]));

test('valid derangement, each person gives and receives once', () => {
  for (let s = 0; s < 50; s++) {
    const st = mk(7);
    const r = generate(st, seeded(s));
    assert.ok(r.ok);
    const m = map(r.result);
    assert.equal(new Set(m.values()).size, 7);
    for (const [g, v] of m) assert.notEqual(g, v);
  }
});

test('respects knows grid and exclusions', () => {
  const st = mk(6, { exclusions: [pairKey('p0', 'p1')] });
  st.knows = st.knows.filter((k) => k !== pairKey('p2', 'p3'));
  for (let s = 0; s < 50; s++) {
    const m = map(generate(st, seeded(s)).result);
    assert.notEqual(m.get('p0'), 'p1'); assert.notEqual(m.get('p1'), 'p0');
    assert.notEqual(m.get('p2'), 'p3'); assert.notEqual(m.get('p3'), 'p2');
  }
});

test('avoids last year when enabled', () => {
  const st = mk(5, { lastYear: [{ giver: 'P0', receiver: 'P1' }, { giver: 'p2', receiver: 'p3' }] });
  for (let s = 0; s < 50; s++) {
    const m = map(generate(st, seeded(s)).result);
    assert.notEqual(m.get('p0'), 'p1'); assert.notEqual(m.get('p2'), 'p3');
  }
});

test('no reciprocal pairs', () => {
  const st = mk(5, { options: { noReciprocal: true } });
  for (let s = 0; s < 100; s++) {
    const m = map(generate(st, seeded(s)).result);
    for (const [g, r] of m) assert.notEqual(m.get(r), g);
  }
});

test('single chain forms one cycle', () => {
  const st = mk(8, { options: { singleChain: true } });
  for (let s = 0; s < 30; s++) {
    const m = map(generate(st, seeded(s)).result);
    let cur = 'p0', count = 0;
    do { cur = m.get(cur); count++; } while (cur !== 'p0' && count < 20);
    assert.equal(count, 8);
  }
});

test('infeasible setups give clear errors', () => {
  let r = generate(mk(2, { options: { noReciprocal: true } }));
  assert.equal(r.ok, false); assert.match(r.error, /reciprocal/);
  r = generate(mk(4, { knows: [pairKey('p0', 'p1'), pairKey('p1', 'p2')] }));
  assert.equal(r.ok, false); assert.match(r.error, /P3/);
  r = generate(mk(1));
  assert.equal(r.ok, false);
});

test('tight but impossible case reports too tight', () => {
  // star: p0 knows everyone, others know only p0 -> p1..p3 all must give to p0
  const st = mk(4, { knows: [pairKey('p0', 'p1'), pairKey('p0', 'p2'), pairKey('p0', 'p3')] });
  const r = generate(st, seeded(1));
  assert.equal(r.ok, false);
});

test('seeded RNG is deterministic', () => {
  const a = generate(mk(9), seeded(42)).result;
  const b = generate(mk(9), seeded(42)).result;
  assert.deepEqual(a, b);
});

test('regenerate tends to differ from current result', () => {
  const st = mk(6);
  const first = generate(st, seeded(3));
  st.result = first.result;
  const second = generate(st, seeded(3));
  assert.notDeepEqual(first.result, second.result);
});
