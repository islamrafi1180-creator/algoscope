import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROBLEMS, resolveTests, compile, dailyProblem, problemById } from '../js/content/problems.js';
import { deepEqual, isCorrect, show, stripCode, checkForbidden, verdict } from '../js/practice/judge.js';
import { LESSONS, lessonById } from '../js/content/lessons.js';

for (const p of PROBLEMS) {
  test(`reference solution passes every test: ${p.id}`, () => {
    const fn = compile(p.solution, p.fn);
    for (const t of p.tests) {
      if (!('expected' in t)) continue;
      const args = t.gen ? t.gen() : structuredClone(t.args);
      assert.ok(isCorrect(fn(...args), t.expected, p.compare), `${p.id}: failed on ${JSON.stringify(t.args ?? 'generated')}`);
    }
  });
}

test('every problem is well formed', () => {
  const ids = new Set();
  for (const p of PROBLEMS) {
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    ids.add(p.id);
    assert.ok(['Easy', 'Medium', 'Hard'].includes(p.difficulty));
    assert.ok(p.starter.includes(`function ${p.fn}`), `${p.id} starter should define ${p.fn}`);
    assert.ok(
      p.tests.some((t) => !t.hidden),
      `${p.id} needs visible tests`,
    );
    assert.ok(
      p.tests.some((t) => t.hidden),
      `${p.id} needs hidden tests`,
    );
    assert.ok(p.hints.length >= 2);
    for (const l of p.lessons) assert.ok(lessonById.has(l), `${p.id} links to unknown lesson ${l}`);
    if (p.forbid) assert.equal(checkForbidden(p.solution, p.forbid), null, `${p.id} solution breaks its own rule`);
    assert.equal(checkForbidden(p.starter, p.forbid || []), null, `${p.id} starter breaks its own rule`);
  }
});

test('lessons link to problems that exist', () => {
  for (const l of LESSONS) for (const id of l.problems || []) assert.ok(problemById.has(id), `${l.id} → ${id}`);
});

test('resolveTests fills in expected values from the reference', () => {
  const p = problemById.get('fizz-buzz');
  const tests = resolveTests(p);
  const big = tests.find((t) => t.args[0] === 100);
  assert.equal(big.expected.length, 100);
  assert.equal(big.expected[14], 'FizzBuzz');
});

test('deepEqual handles nested arrays, objects and -0', () => {
  assert.ok(deepEqual([1, [2, 3]], [1, [2, 3]]));
  assert.ok(!deepEqual([1, 2], [1, 2, 3]));
  assert.ok(deepEqual({ a: 1, b: [1] }, { b: [1], a: 1 }));
  assert.ok(deepEqual(-0, 0));
  assert.ok(!deepEqual('1', 1));
  assert.ok(!deepEqual(null, {}));
});

test('unordered comparison', () => {
  assert.ok(isCorrect([1, 0], [0, 1], 'unordered'));
  assert.ok(!isCorrect([1, 0], [0, 1]));
});

test('show() keeps output readable', () => {
  assert.equal(show('hi'), '"hi"');
  assert.equal(show(undefined), 'undefined');
  assert.equal(show(Infinity), 'Infinity');
  assert.ok(show(Array(1000).fill(1)).endsWith('(1000 items)'));
});

test('forbidden-pattern checks ignore comments and strings', () => {
  const rule = [{ pattern: /\.sort\s*\(/, message: 'no' }];
  assert.equal(checkForbidden('// a.sort()\nconst s = ".sort(";', rule), null);
  assert.equal(checkForbidden('nums.sort((a, b) => a - b)', rule), 'no');
  assert.equal(checkForbidden('// Your code here', [{ pattern: /\//, message: 'div' }]), null);
  assert.equal(checkForbidden('x = a / b', [{ pattern: /\//, message: 'div' }]), 'div');
  assert.ok(stripCode('/* hi */ x').trim() === 'x');
});

test('verdict summarises a run', () => {
  assert.equal(verdict([{ pass: true }, { pass: true }], 2).status, 'accepted');
  assert.equal(verdict([{ pass: true }, { pass: false }], 2).status, 'wrong');
  assert.equal(verdict([{ pass: false, error: 'TypeError' }], 1).status, 'error');
  assert.equal(verdict([{ pass: true }], 3).status, 'timeout');
});

test('daily problem is stable for a date', () => {
  const d = new Date('2026-12-07T10:00:00');
  assert.equal(dailyProblem(d).id, dailyProblem(new Date('2026-12-07T22:00:00')).id);
});
