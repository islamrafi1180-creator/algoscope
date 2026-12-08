import * as S from '../../algorithms/sorting.js';

export const bigO = {
  id: 'big-o',
  title: 'Big-O notation',
  category: 'foundations',
  level: 'Beginner',
  minutes: 8,
  summary: 'How to describe the speed of an algorithm without a stopwatch.',
  visual: { type: 'growth' },
  complexity: null,
  body: `
## Why not just time it?

You could run two programs and time them, but the answer would depend on your laptop, the language, what else is running, and the input you happened to pick. Big-O sidesteps all of that. It describes **how the amount of work grows as the input grows**.

If an algorithm is O(n), doubling the input roughly doubles the work. If it's O(n²), doubling the input makes it about four times slower. Drag the slider above and watch how quickly the curves separate.

## The rules of thumb

1. **Count the steps that grow with n.** One loop over the input is O(n). A loop inside a loop is usually O(n²).
2. **Drop constants.** 3n + 5 steps is still O(n). Constants matter in practice, but not for growth.
3. **Keep the biggest term.** n² + n is O(n²), because when n is large the n² part dominates.
4. **Halving is logarithmic.** If each step throws away half the remaining work (like binary search), it's O(log n).

## Reading code

\`\`\`js
// O(n): one pass
for (const x of items) total += x;

// O(n²): every pair
for (let i = 0; i < n; i++)
  for (let j = 0; j < n; j++) compare(i, j);

// O(log n): the range halves each time
while (lo <= hi) { const mid = (lo + hi) >> 1; /* … */ }
\`\`\`

## Best, average and worst case

Many algorithms behave differently depending on the input. Quick sort is O(n log n) on average but O(n²) if every pivot is a bad choice. When people quote one Big-O, they usually mean the **worst case**, because that's the guarantee you can rely on.

> [!tip] Space matters too
> Big-O also describes memory. Merge sort needs O(n) extra space for its temporary arrays, while heap sort sorts in place with O(1) extra.

## The ladder to remember

| Class | Name | n = 1,000 |
| --- | --- | --- |
| O(1) | constant | 1 step |
| O(log n) | logarithmic | ~10 steps |
| O(n) | linear | 1,000 steps |
| O(n log n) | linearithmic | ~10,000 steps |
| O(n²) | quadratic | 1,000,000 steps |
| O(2ⁿ) | exponential | more than atoms in the universe |
`,
  takeaways: [
    'Big-O describes growth, not exact time.',
    'Drop constants and lower-order terms.',
    'Nested loops over the input usually mean O(n²); halving means O(log n).',
  ],
  quiz: [
    {
      q: 'An algorithm does `3n + 20` steps. What is its Big-O?',
      options: ['O(3n + 20)', 'O(n)', 'O(1)', 'O(20)'],
      answer: 1,
      explain: 'Constants and smaller terms are dropped, leaving O(n).',
    },
    {
      q: 'You double the input size of an O(n²) algorithm. Roughly how much longer does it take?',
      options: ['Twice as long', 'The same', 'Four times as long', 'Eight times as long'],
      answer: 2,
      explain: '(2n)² = 4n², so about four times the work.',
    },
    {
      q: 'Which is the fastest-growing (worst) for large n?',
      options: ['O(n log n)', 'O(n²)', 'O(2ⁿ)', 'O(n)'],
      answer: 2,
      explain: 'Exponential growth beats any polynomial eventually.',
    },
    {
      q: 'An algorithm halves the remaining work at each step. Its complexity is…',
      options: ['O(n/2)', 'O(log n)', 'O(n)', 'O(√n)'],
      answer: 1,
      explain: 'Halving repeatedly takes log₂ n steps to get down to 1.',
    },
    {
      q: 'What does O(1) extra space mean?',
      options: ['It uses no memory at all', 'It uses one byte', 'The extra memory does not grow with n', 'It only works on one item'],
      answer: 2,
      explain: 'Constant space: a fixed number of variables no matter how big the input is.',
    },
  ],
  problems: ['contains-duplicate'],
};

export const bubble = {
  id: 'bubble-sort',
  title: 'Bubble sort',
  category: 'sorting',
  level: 'Beginner',
  minutes: 6,
  summary: 'Repeatedly swap neighbours that are in the wrong order until nothing moves.',
  visual: { type: 'sort', run: S.bubbleSort },
  pseudocode: S.BUBBLE_PSEUDO,
  complexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, inPlace: true },
  body: `
## The idea

Walk through the array comparing each pair of neighbours. If they're in the wrong order, swap them. After one full pass, the largest value has "bubbled" all the way to the end. Repeat for the rest of the array.

## Step by step

1. Compare positions 0 and 1, then 1 and 2, then 2 and 3, and so on.
2. Swap whenever the left value is bigger.
3. At the end of the pass, the last position is final. Mark it as sorted.
4. Repeat on the unsorted part, which is now one shorter.
5. If a pass makes **no swaps**, everything is already in order and you can stop.

## Why O(n²)?

The first pass makes n − 1 comparisons, the next n − 2, and so on. That adds up to n(n − 1)/2, which is O(n²). The early exit means already-sorted input takes just one pass: O(n) in the best case. Try the "Already sorted" input above to see it.

## When would you use it?

Almost never in real code. Insertion sort does the same job with fewer writes. Bubble sort is worth learning because it's the simplest sort to reason about, and it introduces ideas you'll see again: **passes**, **invariants** ("after pass k, the last k items are final") and **early termination**.

> [!note] Stable
> Bubble sort only swaps when the left value is strictly bigger, so equal values never pass each other. That makes it stable.
`,
  code: `function bubbleSort(arr) {
  const a = arr.slice();
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - i - 1; j++) {
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
      }
    }
    if (!swapped) break; // already sorted
  }
  return a;
}`,
  takeaways: [
    'After each pass the largest remaining value is in its final place.',
    'O(n²) comparisons in general, O(n) if already sorted thanks to the early exit.',
    'Stable and in place, but rarely used in practice.',
  ],
  quiz: [
    {
      q: 'After the first pass of bubble sort, what is guaranteed?',
      options: ['The smallest value is first', 'The largest value is last', 'The array is half sorted', 'Nothing yet'],
      answer: 1,
      explain: 'The biggest value gets carried to the end by the swaps.',
    },
    {
      q: "What is bubble sort's best case with the early-exit check?",
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
      answer: 2,
      explain: 'On sorted input one pass makes no swaps, so it stops after n − 1 comparisons.',
    },
    {
      q: 'How many comparisons does the first pass make on 8 elements?',
      options: ['8', '7', '28', '64'],
      answer: 1,
      explain: 'Pairs (0,1) through (6,7): 7 comparisons.',
    },
    {
      q: 'Why is bubble sort stable?',
      options: ['It uses extra memory', 'It never swaps equal values', 'It sorts from the right', 'It uses recursion'],
      answer: 1,
      explain: 'It only swaps when `a[j] > a[j+1]`, so equal items keep their order.',
    },
  ],
  problems: ['sort-array'],
};

export const selection = {
  id: 'selection-sort',
  title: 'Selection sort',
  category: 'sorting',
  level: 'Beginner',
  minutes: 6,
  summary: 'Find the smallest remaining value and put it next. Repeat.',
  visual: { type: 'sort', run: S.selectionSort },
  pseudocode: S.SELECTION_PSEUDO,
  complexity: { best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: false, inPlace: true },
  body: `
## The idea

Split the array into a sorted part (on the left, empty at first) and an unsorted part. Scan the unsorted part for its smallest value, then swap it to the front of the unsorted part. The sorted part grows by one each time.

## Step by step

1. Assume the first unsorted value is the minimum.
2. Scan the rest of the unsorted part. Whenever you see something smaller, remember its position.
3. Swap the minimum into place.
4. Move the boundary one step right and repeat.

## Complexity

Selection sort always scans the whole unsorted part, even if the array is already sorted, so it's O(n²) in **every** case: exactly n(n − 1)/2 comparisons.

Its one strength is that it makes **at most n − 1 swaps**. If writing to memory is much more expensive than reading (old flash memory, for example), that can matter.

> [!warn] Not stable
> The long-distance swap can jump a value over an equal one. Sort [5a, 5b, 2] and 5a gets swapped to the end, behind 5b.

## Compared with bubble sort

Both are O(n²), but selection sort does far fewer swaps. Bubble sort can stop early on sorted data; selection sort can't. Insertion sort usually beats both.
`,
  code: `function selectionSort(arr) {
  const a = arr.slice();
  for (let i = 0; i < a.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < a.length; j++) {
      if (a[j] < a[min]) min = j;
    }
    if (min !== i) [a[i], a[min]] = [a[min], a[i]];
  }
  return a;
}`,
  takeaways: [
    'Always n(n − 1)/2 comparisons, whatever the input.',
    'At most n − 1 swaps, which is the fewest of the simple sorts.',
    'Not stable because of the long-distance swap.',
  ],
  quiz: [
    {
      q: 'How many comparisons does selection sort make on an already sorted array of 10?',
      options: ['9', '10', '45', '100'],
      answer: 2,
      explain: 'It always does n(n − 1)/2 = 45. There is no early exit.',
    },
    {
      q: 'What is the maximum number of swaps for n items?',
      options: ['n − 1', 'n²', 'n log n', 'n(n − 1)/2'],
      answer: 0,
      explain: 'One swap per position, and the last item is placed automatically.',
    },
    {
      q: "Why isn't selection sort stable?",
      options: ['It uses recursion', 'Swapping the minimum can jump over an equal value', 'It compares with ≥', 'It works right to left'],
      answer: 1,
      explain: 'The swap moves the old front value far away, possibly past its equal twin.',
    },
    {
      q: 'After k passes, what is true?',
      options: ['The first k values are the k smallest, in order', 'The last k values are sorted', 'k swaps have happened', 'The array is k% sorted'],
      answer: 0,
      explain: 'Each pass puts the next smallest value at the front of the unsorted part.',
    },
  ],
  problems: ['sort-array', 'kth-largest'],
};

export const insertion = {
  id: 'insertion-sort',
  title: 'Insertion sort',
  category: 'sorting',
  level: 'Beginner',
  minutes: 7,
  summary: 'Take each value and slide it left into its place, like sorting a hand of cards.',
  visual: { type: 'sort', run: S.insertionSort, writes: true },
  pseudocode: S.INSERTION_PSEUDO,
  complexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: true, inPlace: true },
  body: `
## The idea

This is how most people sort playing cards. Hold the sorted cards in your left hand. Pick up the next card and slide it left past every bigger card until it fits.

In the visualiser, the shaded region on the left is the part that's sorted so far.

## Step by step

1. Treat the first value as a sorted list of one.
2. Take the next value as the **key**.
3. While the value to its left is bigger, shift that value one place right.
4. Drop the key into the gap.
5. Repeat until every value has been inserted.

## Why it's better than it looks

In the worst case (reversed input), every key slides all the way to the front: O(n²). But on **nearly sorted** data each key only moves a little, so it's close to O(n). Try the "Nearly sorted" preset and compare the comparison count with bubble or selection sort.

That's why real libraries use it. Python's Timsort and many quicksort implementations switch to insertion sort for small or nearly sorted chunks, often 16–64 elements.

> [!tip] Online
> Insertion sort can sort data as it arrives, one item at a time. Algorithms with this property are called *online*.

## Shifting vs swapping

Notice the key isn't swapped step by step. Bigger values are **shifted** right (one write each) and the key is written once at the end. That's fewer writes than swapping it down.
`,
  code: `function insertionSort(arr) {
  const a = arr.slice();
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j]; // shift right
      j--;
    }
    a[j + 1] = key;
  }
  return a;
}`,
  takeaways: [
    'Grows a sorted prefix by inserting one value at a time.',
    'O(n) on nearly sorted data, which is why real libraries use it for small chunks.',
    'Stable, in place, and works on data as it arrives.',
  ],
  quiz: [
    {
      q: 'Which input makes insertion sort do the most work?',
      options: ['Sorted', 'Reversed', 'All equal', 'Random'],
      answer: 1,
      explain: 'Every key has to slide all the way to the front.',
    },
    {
      q: 'Why do libraries like Timsort use insertion sort for small chunks?',
      options: ['It is O(log n)', 'It has low overhead and is fast on nearly sorted data', 'It uses less memory than O(1)', 'It is not stable'],
      answer: 1,
      explain: 'Simple inner loop, no recursion, and close to linear when data is almost in order.',
    },
    {
      q: 'How many comparisons for an already sorted array of 6?',
      options: ['0', '5', '15', '36'],
      answer: 1,
      explain: 'Each of the 5 keys is compared once with its left neighbour and stays put.',
    },
    {
      q: 'In the code, what does `a[j + 1] = a[j]` do?',
      options: ['Swaps two values', 'Shifts a bigger value one place right', 'Inserts the key', 'Deletes a value'],
      answer: 1,
      explain: 'It makes room for the key by shifting.',
    },
  ],
  problems: ['sort-array', 'merge-intervals'],
};

export const merge = {
  id: 'merge-sort',
  title: 'Merge sort',
  category: 'sorting',
  level: 'Intermediate',
  minutes: 9,
  summary: 'Split in half, sort each half, then merge the two sorted halves.',
  visual: { type: 'sort', run: S.mergeSort, writes: true },
  pseudocode: S.MERGE_PSEUDO,
  complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: true, inPlace: false },
  body: `
## Divide and conquer

Merge sort is the classic **divide and conquer** algorithm:

1. **Divide**: split the array into two halves.
2. **Conquer**: sort each half recursively. A single element is already sorted.
3. **Combine**: merge the two sorted halves into one sorted array.

The highlighted band in the visualiser shows which range is being worked on.

## Merging is the clever part

Merging two **sorted** lists is easy. Look at the front of each and take the smaller one. Repeat until both are used up. Each value is moved exactly once, so merging n values takes O(n) time.

\`\`\`text
[2, 5, 8]  +  [1, 6, 9]
 ^             ^        1 < 2  → take 1
 ^                ^     2 < 6  → take 2
    ^             ^     5 < 6  → take 5   … and so on
\`\`\`

## Why O(n log n), always

The array is halved until the pieces have size 1. That takes log₂ n levels. Each level merges a total of n values. So the total is n × log n, **whatever the input**. Unlike quick sort, there's no bad case.

## The cost: memory

Merging needs a temporary array, so merge sort uses **O(n) extra space**. That's its main drawback compared with heap sort or quick sort.

> [!tip] Where you'll see it
> Merge sort is stable and predictable, which makes it a common choice for sorting linked lists and for *external sorting*, where data is too big for memory and chunks are merged from disk.
`,
  code: `function mergeSort(a) {
  if (a.length <= 1) return a;
  const mid = Math.floor(a.length / 2);
  const left = mergeSort(a.slice(0, mid));
  const right = mergeSort(a.slice(mid));
  return merge(left, right);
}

function merge(left, right) {
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    // <= keeps the sort stable
    if (left[i] <= right[j]) out.push(left[i++]);
    else out.push(right[j++]);
  }
  return out.concat(left.slice(i), right.slice(j));
}`,
  takeaways: ['Split, sort halves recursively, merge.', 'Always O(n log n): log n levels, O(n) merging per level.', 'Stable, but needs O(n) extra memory.'],
  quiz: [
    {
      q: 'How long does it take to merge two sorted lists with n values in total?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
      answer: 2,
      explain: 'Each value is taken once from the front of one list.',
    },
    {
      q: 'How many levels of splitting are there for 64 elements?',
      options: ['6', '8', '32', '64'],
      answer: 0,
      explain: '64 → 32 → 16 → 8 → 4 → 2 → 1 is 6 halvings (log₂ 64).',
    },
    {
      q: "What is merge sort's main disadvantage?",
      options: ['O(n²) worst case', 'It is not stable', 'It needs O(n) extra memory', 'It only works on numbers'],
      answer: 2,
      explain: 'The merge step needs a temporary array.',
    },
    {
      q: 'Why does the merge use `<=` instead of `<`?',
      options: ['It is faster', 'To keep equal values in their original order (stability)', 'To avoid infinite loops', 'It makes no difference'],
      answer: 1,
      explain: 'Taking from the left half on ties keeps equal items in order.',
    },
    {
      q: "What is merge sort's best-case time?",
      options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'],
      answer: 1,
      explain: 'It always splits and merges fully, even on sorted input.',
    },
  ],
  problems: ['sort-array', 'merge-intervals'],
};

export const quick = {
  id: 'quick-sort',
  title: 'Quick sort',
  category: 'sorting',
  level: 'Intermediate',
  minutes: 10,
  summary: 'Pick a pivot, put smaller values left and bigger right, then recurse on each side.',
  visual: { type: 'sort', run: S.quickSort },
  pseudocode: S.QUICK_PSEUDO,
  complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', stable: false, inPlace: true },
  body: `
## The idea

Choose one value as the **pivot**. Rearrange the array so everything smaller than the pivot is on its left and everything else is on its right. The pivot is now in its **final position**. Then quick sort the left part and the right part.

## Partitioning (Lomuto scheme)

The visualiser uses the Lomuto partition, which is the easiest to follow:

1. Use the last value as the pivot.
2. Keep a boundary \`i\`. Everything before \`i\` is smaller than the pivot.
3. Scan \`j\` across the range. When \`A[j]\` is smaller than the pivot, swap it to position \`i\` and move \`i\` right.
4. Finally swap the pivot into position \`i\`.

## Fast on average, slow in the worst case

If pivots split the range roughly in half, there are about log n levels of O(n) work: **O(n log n)**.

But if the pivot is always the smallest or largest value, one side is empty and the other has n − 1 values. That gives n levels: **O(n²)**. With "last element as pivot", this happens on **already sorted** input. Try the "Already sorted" preset and watch the comparison count jump.

> [!tip] How real implementations avoid it
> Pick the pivot at random, or use the *median of three* (first, middle and last). Many libraries also switch to heap sort if the recursion gets too deep. That hybrid is called **introsort**, and C++'s \`std::sort\` uses it.

## Why it's so popular

Quick sort sorts in place (only the recursion stack, O(log n) on average), and its inner loop is very tight and cache-friendly. In practice it's often the fastest general-purpose comparison sort.
`,
  code: `function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo < hi) {
    const p = partition(a, lo, hi);
    quickSort(a, lo, p - 1);
    quickSort(a, p + 1, hi);
  }
  return a;
}

function partition(a, lo, hi) {
  const pivot = a[hi];
  let i = lo;
  for (let j = lo; j < hi; j++) {
    if (a[j] < pivot) {
      [a[i], a[j]] = [a[j], a[i]];
      i++;
    }
  }
  [a[i], a[hi]] = [a[hi], a[i]];
  return i; // the pivot's final position
}`,
  takeaways: [
    'After partitioning, the pivot is in its final position.',
    'O(n log n) on average, O(n²) when pivots are consistently bad.',
    'Random or median-of-three pivots avoid the worst case in practice.',
  ],
  quiz: [
    {
      q: 'After one partition, what is guaranteed about the pivot?',
      options: ['It is the median', 'It is in its final sorted position', 'It is at index 0', 'Nothing'],
      answer: 1,
      explain: 'Everything left is smaller and everything right is bigger or equal.',
    },
    {
      q: 'With "last element as pivot", which input triggers the O(n²) worst case?',
      options: ['Random', 'Already sorted', 'All different', 'Small arrays'],
      answer: 1,
      explain: 'The pivot is always the maximum, so each partition only removes one element.',
    },
    {
      q: 'Which technique helps avoid the worst case?',
      options: ['Using a bigger array', 'Choosing a random pivot', 'Sorting twice', 'Using bubble sort first'],
      answer: 1,
      explain: 'A random pivot makes consistently bad splits extremely unlikely.',
    },
    {
      q: 'What extra space does quick sort need on average?',
      options: ['O(1)', 'O(log n) for the recursion stack', 'O(n)', 'O(n²)'],
      answer: 1,
      explain: 'It sorts in place, but the recursion is about log n deep.',
    },
    { q: 'Is quick sort stable?', options: ['Yes', 'No'], answer: 1, explain: 'Long-distance swaps during partitioning can reorder equal values.' },
  ],
  problems: ['kth-largest', 'sort-array'],
};

export const heap = {
  id: 'heap-sort',
  title: 'Heap sort',
  category: 'sorting',
  level: 'Advanced',
  minutes: 10,
  summary: 'Turn the array into a max-heap, then repeatedly move the max to the end.',
  visual: { type: 'sort', run: S.heapSort, heapTree: true },
  pseudocode: S.HEAP_PSEUDO,
  complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: false, inPlace: true },
  body: `
## What's a heap?

A **binary max-heap** is a tree where every parent is at least as big as its children. So the biggest value is always at the root.

The trick is that you don't need a real tree. Store it in an array: the children of index \`i\` are at \`2i + 1\` and \`2i + 2\`, and the parent is at \`⌊(i − 1) / 2⌋\`. The tree above the bars shows the same array drawn as a heap.

## The two phases

**1. Build the heap.** Starting from the last parent and working backwards, *sift down* each node: swap it with its bigger child until it's bigger than both children. Surprisingly, this whole phase takes only O(n).

**2. Sort.** The max is at index 0. Swap it with the last item of the heap, shrink the heap by one (that last spot is now final) and sift the new root down to restore the heap. Repeat.

## Complexity

Each sift-down follows one path from root to leaf, which is O(log n) long. There are n of them, so the sort takes O(n log n) in **every** case. And it sorts in place with O(1) extra memory.

## Heap sort vs quick sort vs merge sort

| | Worst case | Extra space | Stable |
| --- | --- | --- | --- |
| Quick sort | O(n²) | O(log n) | No |
| Merge sort | O(n log n) | O(n) | Yes |
| Heap sort | O(n log n) | O(1) | No |

Heap sort has the best guarantees on paper, but jumping around the array is unfriendly to the CPU cache, so quick sort is usually faster in practice. Heaps really shine as **priority queues**, which Dijkstra's algorithm depends on.
`,
  code: `function heapSort(a) {
  const n = a.length;
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(a, i, n);
  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]]; // move max to the end
    siftDown(a, 0, end);
  }
  return a;
}

function siftDown(a, i, size) {
  while (true) {
    let largest = i;
    const l = 2 * i + 1, r = 2 * i + 2;
    if (l < size && a[l] > a[largest]) largest = l;
    if (r < size && a[r] > a[largest]) largest = r;
    if (largest === i) return;
    [a[i], a[largest]] = [a[largest], a[i]];
    i = largest;
  }
}`,
  takeaways: [
    'A heap stored in an array: children of i are 2i + 1 and 2i + 2.',
    'Build the heap in O(n), then extract the max n times at O(log n) each.',
    'Guaranteed O(n log n) with O(1) extra memory, but not stable.',
  ],
  quiz: [
    {
      q: 'In an array heap, where are the children of index 3?',
      options: ['4 and 5', '6 and 7', '7 and 8', '1 and 2'],
      answer: 2,
      explain: '2·3 + 1 = 7 and 2·3 + 2 = 8.',
    },
    {
      q: 'In a max-heap, where is the largest value?',
      options: ['The last index', 'Index 0 (the root)', 'The middle', 'Anywhere'],
      answer: 1,
      explain: 'Every parent is ≥ its children, so the root is the maximum.',
    },
    {
      q: "What is heap sort's worst case?",
      options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
      answer: 1,
      explain: 'n extractions, each sifting down at most log n levels.',
    },
    {
      q: 'Why is quick sort often faster than heap sort in practice?',
      options: ['Heap sort is O(n²)', 'Heap sort uses more memory', 'Quick sort uses the CPU cache better', 'Heap sort is not in place'],
      answer: 2,
      explain: 'Heap sort jumps around the array; quick sort scans memory sequentially.',
    },
  ],
  problems: ['kth-largest', 'network-delay'],
};
