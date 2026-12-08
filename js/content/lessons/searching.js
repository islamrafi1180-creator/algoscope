import { linearSearch, binarySearch, LINEAR_PSEUDO, BINARY_PSEUDO } from '../../algorithms/searching.js';

export const linear = {
  id: 'linear-search',
  title: 'Linear search',
  category: 'searching',
  level: 'Beginner',
  minutes: 4,
  summary: "Check every item, one by one, until you find what you're looking for.",
  visual: { type: 'search', run: linearSearch },
  pseudocode: LINEAR_PSEUDO,
  complexity: { best: 'O(1)', average: 'O(n)', worst: 'O(n)', space: 'O(1)' },
  body: `
## The idea

Start at the beginning and look at each value in turn. Stop as soon as you find the target. If you reach the end, it isn't there.

It's the simplest possible search, and it works on **any** list: sorted or not, an array or a linked list.

## How fast is it?

- **Best case:** the target is first, so one comparison: O(1).
- **Worst case:** the target is last or missing, so n comparisons: O(n).
- **Average:** if the target is equally likely to be anywhere, you check about n/2 items. That's still O(n).

Press **Try a missing value** and watch it check every single element before giving up.

## When is linear search the right choice?

More often than you'd think:

- The data is **unsorted** and you only search once. Sorting first costs O(n log n), which is more than one linear scan.
- The list is **small**. For a few dozen items, the simple loop is often faster than anything clever.
- You're searching a **linked list** or a stream, where you can't jump to the middle.

> [!tip] In JavaScript
> \`array.indexOf(x)\`, \`array.includes(x)\` and \`array.find(fn)\` are all linear searches under the hood.
`,
  code: `function linearSearch(a, target) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === target) return i;
  }
  return -1;
}`,
  takeaways: [
    'Works on any list, sorted or not.',
    'O(n) worst case: a missing value means checking everything.',
    'Often the right choice for small or unsorted data you search once.',
  ],
  quiz: [
    {
      q: 'Worst-case comparisons for linear search on 1,000 items?',
      options: ['1', '10', '500', '1,000'],
      answer: 3,
      explain: 'If the target is last or missing, every item is checked.',
    },
    { q: 'Does linear search need sorted input?', options: ['Yes', 'No'], answer: 1, explain: "It checks everything, so order doesn't matter." },
    {
      q: 'Which JavaScript method is a linear search?',
      options: ['`Array.prototype.sort`', '`Array.prototype.includes`', '`Math.max`', '`JSON.parse`'],
      answer: 1,
      explain: '`includes` scans the array from the start.',
    },
  ],
  problems: ['two-sum', 'contains-duplicate'],
};

export const binary = {
  id: 'binary-search',
  title: 'Binary search',
  category: 'searching',
  level: 'Beginner',
  minutes: 7,
  summary: "Look in the middle, throw away the half that can't contain the target, and repeat.",
  visual: { type: 'search', run: binarySearch, binary: true },
  pseudocode: BINARY_PSEUDO,
  complexity: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)', space: 'O(1)' },
  body: `
## The idea

You do this when you look up a word in a dictionary. Open it in the middle. If your word comes earlier alphabetically, ignore the second half. Open the remaining half in its middle. Repeat.

Binary search does exactly that on a **sorted** array. Every comparison halves the number of places the target could be.

## Step by step

1. Keep two markers: \`lo\` (start) and \`hi\` (end) of the range that could still contain the target.
2. Look at the middle element, \`mid\`.
3. If it's the target, done.
4. If it's smaller than the target, the target must be to the right: \`lo = mid + 1\`.
5. If it's bigger, the target must be to the left: \`hi = mid − 1\`.
6. If \`lo\` passes \`hi\`, the range is empty, so the target isn't there.

## Why it's so fast

Each step halves the range. Starting from n, how many halvings until 1 remains? That's log₂ n.

| Array size | Max comparisons |
| --- | --- |
| 1,000 | 10 |
| 1,000,000 | 20 |
| 1,000,000,000 | 30 |

A billion items in 30 steps. That's the power of O(log n).

> [!warn] The classic bug
> \`mid = (lo + hi) / 2\` can overflow in languages with fixed-size integers (Java, C++) when \`lo + hi\` is huge. The safe version is \`lo + (hi − lo) / 2\`. This bug sat in Java's standard library for about nine years.

## Beyond arrays

The same idea, "halve the search space using a yes/no question", turns up everywhere: \`git bisect\` finding the commit that broke your code, guessing a number between 1 and 100, or finding the smallest value that makes a condition true.
`,
  code: `function binarySearch(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
  takeaways: [
    'Only works on sorted data.',
    'Each comparison halves the search space: O(log n).',
    'Watch out for off-by-one errors and the overflow in (lo + hi) / 2.',
  ],
  quiz: [
    {
      q: 'What must be true of the array for binary search?',
      options: ['It has no duplicates', 'It is sorted', 'Its length is a power of 2', 'It contains the target'],
      answer: 1,
      explain: 'Throwing away half only works because order tells you which half.',
    },
    {
      q: 'At most how many comparisons to search 1,000,000 sorted items?',
      options: ['20', '1,000', '500,000', '1,000,000'],
      answer: 0,
      explain: '2²⁰ ≈ 1,000,000, so about 20 halvings.',
    },
    {
      q: 'If `A[mid] < target`, what happens next?',
      options: ['hi = mid − 1', 'lo = mid + 1', 'return mid', 'mid = mid + 1'],
      answer: 1,
      explain: 'The target can only be to the right of mid.',
    },
    {
      q: 'Why is `lo + (hi − lo) / 2` safer than `(lo + hi) / 2`?',
      options: ['It is faster', 'It avoids integer overflow', 'It rounds better', 'It works on unsorted data'],
      answer: 1,
      explain: '`lo + hi` can exceed the maximum integer in fixed-width languages.',
    },
    {
      q: 'When does the loop end without finding the target?',
      options: ['When mid = 0', 'When lo > hi', 'After n steps', 'When hi = n'],
      answer: 1,
      explain: 'An empty range means there is nowhere left to look.',
    },
  ],
  problems: ['binary-search'],
};
