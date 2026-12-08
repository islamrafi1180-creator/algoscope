import { test } from 'node:test';
import assert from 'node:assert/strict';
import { record, rng, randomArray, presetArray, parseNumbers } from '../js/algorithms/trace.js';
import * as sorting from '../js/algorithms/sorting.js';
import { linearSearch, binarySearch } from '../js/algorithms/searching.js';

const random = rng(42);
const inputs = [
  [],
  [1],
  [2, 1],
  [5, 5, 5, 5],
  [9, 8, 7, 6, 5, 4, 3, 2, 1],
  ...Array.from({ length: 20 }, () => randomArray(1 + Math.floor(random() * 30), { random })),
];

const sorters = {
  bubble: sorting.bubbleSort,
  selection: sorting.selectionSort,
  insertion: sorting.insertionSort,
  merge: sorting.mergeSort,
  quick: sorting.quickSort,
  heap: sorting.heapSort,
};

for (const [name, sort] of Object.entries(sorters)) {
  test(`${name} sort leaves every input sorted`, () => {
    for (const input of inputs) {
      const frames = record(input, sort);
      const last = frames[frames.length - 1].array;
      assert.deepEqual(
        last,
        [...input].sort((a, b) => a - b),
        `failed on [${input}]`,
      );
    }
  });

  test(`${name} sort frames point at real pseudocode lines`, () => {
    const pseudo = sorting[`${name.toUpperCase()}_PSEUDO`];
    const frames = record(randomArray(12, { random }), sort);
    for (const f of frames) assert.ok(f.line === -1 || (f.line >= 0 && f.line < pseudo.length), `bad line ${f.line}`);
  });
}

test('bubble sort stops early on sorted input', () => {
  const frames = record([1, 2, 3, 4, 5], sorting.bubbleSort);
  assert.equal(frames[frames.length - 1].comparisons, 4);
});

test('insertion sort makes n − 1 comparisons on sorted input', () => {
  const frames = record([1, 2, 3, 4, 5, 6], sorting.insertionSort);
  assert.equal(frames[frames.length - 1].comparisons, 5);
});

test('selection sort always makes n(n − 1)/2 comparisons', () => {
  const frames = record([3, 1, 2, 5, 4], sorting.selectionSort);
  assert.equal(frames[frames.length - 1].comparisons, 10);
});

test('linear search finds the first match or reports -1', () => {
  const run = (arr, target) => {
    const frames = record(arr, (t) => linearSearch(t, target));
    return frames[frames.length - 1];
  };
  assert.deepEqual(
    Object.entries(run([4, 7, 7, 1], 7).marks).find(([, v]) => v === 'found'),
    ['1', 'found'],
  );
  assert.equal(run([4, 7, 1], 9).comparisons, 3);
});

test('binary search agrees with indexOf on sorted arrays', () => {
  for (let k = 0; k < 50; k++) {
    const arr = [...new Set(randomArray(1 + Math.floor(random() * 25), { random }))].sort((a, b) => a - b);
    const target = random() < 0.7 ? arr[Math.floor(random() * arr.length)] : 1000;
    let result;
    record(arr, (t) => (result = binarySearch(t, target)));
    assert.equal(result, arr.indexOf(target));
  }
});

test('binary search needs at most ⌊log2 n⌋ + 1 comparisons', () => {
  const arr = Array.from({ length: 1000 }, (_, i) => i * 2);
  const frames = record(arr, (t) => binarySearch(t, 1));
  assert.ok(frames[frames.length - 1].comparisons <= 10);
});

test('preset arrays have the right shape', () => {
  const r = rng(1);
  const sorted = presetArray('sorted', 10, r);
  assert.deepEqual(
    sorted,
    [...sorted].sort((a, b) => a - b),
  );
  const rev = presetArray('reversed', 10, r);
  assert.deepEqual(
    rev,
    [...rev].sort((a, b) => b - a),
  );
  assert.ok(new Set(presetArray('few', 30, r)).size <= 4);
});

test('parseNumbers accepts commas and spaces and rejects junk', () => {
  assert.deepEqual(parseNumbers('5, 3 8;1'), [5, 3, 8, 1]);
  assert.equal(parseNumbers('5, x'), null);
  assert.equal(parseNumbers(''), null);
  assert.equal(parseNumbers('0'), null);
});
