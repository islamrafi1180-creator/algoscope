// Sorting algorithms, written against ArrayTrace so every step is recorded.
// Each algorithm has matching pseudocode; the `line` numbers below index into
// that pseudocode so the visualiser can highlight the line being executed.

// ---- Bubble sort -----------------------------------------------------------------

export const BUBBLE_PSEUDO = [
  'procedure bubbleSort(A)',
  '  for i from 0 to n − 2',
  '    swapped ← false',
  '    for j from 0 to n − i − 2',
  '      if A[j] > A[j + 1]',
  '        swap A[j] and A[j + 1]',
  '        swapped ← true',
  '    if not swapped',
  '      stop: the array is already sorted',
];

export function bubbleSort(t) {
  const n = t.n;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    t.note(1, `Pass ${i + 1}. The largest unsorted value will bubble up to position ${n - 1 - i}.`);
    for (let j = 0; j < n - i - 1; j++) {
      const ptr = { j, 'j+1': j + 1 };
      if (t.compare(j, j + 1, { line: 4, pointers: ptr, message: `Is ${t.a[j]} > ${t.a[j + 1]}?` }) > 0) {
        t.swap(j, j + 1, { line: 5, pointers: ptr, message: `Yes, so swap them.` });
        swapped = true;
      }
    }
    t.markSorted(n - 1 - i);
    if (!swapped) {
      for (let k = 0; k < n - i; k++) t.markSorted(k);
      t.note(8, 'No swaps in this whole pass, so everything is in order. Stop early.');
      break;
    }
  }
  t.finish();
}

// ---- Selection sort --------------------------------------------------------------

export const SELECTION_PSEUDO = [
  'procedure selectionSort(A)',
  '  for i from 0 to n − 2',
  '    min ← i',
  '    for j from i + 1 to n − 1',
  '      if A[j] < A[min]',
  '        min ← j',
  '    if min ≠ i',
  '      swap A[i] and A[min]',
];

export function selectionSort(t) {
  const n = t.n;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    t.note(2, `Find the smallest value in positions ${i}–${n - 1}. Start by assuming it's ${t.a[i]}.`, { [i]: 'pivot' }, { i, min });
    for (let j = i + 1; j < n; j++) {
      const smaller =
        t.compare(j, min, {
          line: 4,
          marks: { [min]: 'pivot' },
          pointers: { i, j, min },
          message: `Is ${t.a[j]} smaller than the current minimum ${t.a[min]}?`,
        }) < 0;
      if (smaller) {
        min = j;
        t.note(5, `Yes. New minimum is ${t.a[min]}.`, { [min]: 'pivot' }, { i, j, min });
      }
    }
    if (min !== i) t.swap(i, min, { line: 7, pointers: { i, min }, message: `Move the minimum ${t.a[min]} to position ${i}.` });
    else t.note(6, `${t.a[i]} is already in the right place.`, {}, { i });
    t.markSorted(i);
  }
  t.finish();
}

// ---- Insertion sort --------------------------------------------------------------

export const INSERTION_PSEUDO = [
  'procedure insertionSort(A)',
  '  for i from 1 to n − 1',
  '    key ← A[i]',
  '    j ← i − 1',
  '    while j ≥ 0 and A[j] > key',
  '      A[j + 1] ← A[j]',
  '      j ← j − 1',
  '    A[j + 1] ← key',
];

export function insertionSort(t) {
  const n = t.n;
  for (let i = 1; i < n; i++) {
    const key = t.a[i];
    t.range = [0, i];
    t.note(2, `Take ${key} and insert it into the sorted part on the left.`, { [i]: 'pivot' }, { i });
    let j = i - 1;
    while (j >= 0 && t.compareTo(j, key, { line: 4, pointers: { j }, message: `Is ${t.a[j]} > ${key}?` }) > 0) {
      t.write(j + 1, t.a[j], { line: 5, pointers: { j }, message: `Yes. Shift ${t.a[j]} one place right.` });
      j--;
    }
    t.write(j + 1, key, { line: 7, pointers: { 'j+1': j + 1 }, message: `Drop ${key} into position ${j + 1}.`, marks: { [j + 1]: 'pivot' } });
  }
  t.finish();
}

// ---- Merge sort ------------------------------------------------------------------

export const MERGE_PSEUDO = [
  'procedure mergeSort(A, lo, hi)',
  '  if lo ≥ hi: return',
  '  mid ← ⌊(lo + hi) / 2⌋',
  '  mergeSort(A, lo, mid)',
  '  mergeSort(A, mid + 1, hi)',
  '  merge(A, lo, mid, hi)',
  'procedure merge(A, lo, mid, hi)',
  '  temp ← copy of A[lo..hi]',
  '  i ← lo,  j ← mid + 1',
  '  for k from lo to hi',
  '    if i ≤ mid and (j > hi or temp[i] ≤ temp[j])',
  '      A[k] ← temp[i];  i ← i + 1',
  '    else',
  '      A[k] ← temp[j];  j ← j + 1',
];

export function mergeSort(t) {
  sortRange(t, 0, t.n - 1);
  t.finish();
}

function sortRange(t, lo, hi) {
  if (lo >= hi) return;
  const mid = Math.floor((lo + hi) / 2);
  t.range = [lo, hi];
  t.note(2, `Split positions ${lo}–${hi} into ${lo}–${mid} and ${mid + 1}–${hi}.`, {}, { lo, mid, hi });
  sortRange(t, lo, mid);
  sortRange(t, mid + 1, hi);
  merge(t, lo, mid, hi);
}

function merge(t, lo, mid, hi) {
  t.range = [lo, hi];
  const temp = t.a.slice(lo, hi + 1);
  const at = (idx) => temp[idx - lo];
  t.note(7, `Merge the sorted halves [${temp.slice(0, mid - lo + 1).join(', ')}] and [${temp.slice(mid - lo + 1).join(', ')}].`, {}, { lo, mid, hi });
  let i = lo;
  let j = mid + 1;
  for (let k = lo; k <= hi; k++) {
    let takeLeft;
    if (i > mid) takeLeft = false;
    else if (j > hi) takeLeft = true;
    else {
      t.comparisons++;
      takeLeft = at(i) <= at(j);
    }
    const value = takeLeft ? at(i) : at(j);
    const why = i > mid ? 'Left half is used up' : j > hi ? 'Right half is used up' : `${at(i)} ${takeLeft ? '≤' : '>'} ${at(j)}`;
    t.write(k, value, { line: takeLeft ? 11 : 13, pointers: { k }, message: `${why}, so place ${value} at position ${k}.` });
    if (takeLeft) i++;
    else j++;
  }
  if (lo === 0 && hi === t.n - 1) t.range = null;
}

// ---- Quick sort (Lomuto partition) ----------------------------------------------

export const QUICK_PSEUDO = [
  'procedure quickSort(A, lo, hi)',
  '  if lo < hi',
  '    p ← partition(A, lo, hi)',
  '    quickSort(A, lo, p − 1)',
  '    quickSort(A, p + 1, hi)',
  'procedure partition(A, lo, hi)',
  '  pivot ← A[hi]',
  '  i ← lo',
  '  for j from lo to hi − 1',
  '    if A[j] < pivot',
  '      swap A[i] and A[j];  i ← i + 1',
  '  swap A[i] and A[hi]',
  '  return i',
];

export function quickSort(t) {
  quick(t, 0, t.n - 1);
  t.finish();
}

function quick(t, lo, hi) {
  if (lo > hi) return;
  if (lo === hi) {
    t.markSorted(lo);
    return;
  }
  t.range = [lo, hi];
  const p = partition(t, lo, hi);
  t.markSorted(p);
  t.note(2, `${t.a[p]} is now in its final position (${p}). Sort each side separately.`, { [p]: 'pivot' }, { p });
  quick(t, lo, p - 1);
  quick(t, p + 1, hi);
}

function partition(t, lo, hi) {
  const pivot = t.a[hi];
  const marks = { [hi]: 'pivot' };
  t.note(6, `Pick the last value, ${pivot}, as the pivot.`, marks, { lo, hi });
  let i = lo;
  for (let j = lo; j < hi; j++) {
    if (t.compare(j, hi, { line: 9, marks, pointers: { i, j }, message: `Is ${t.a[j]} smaller than the pivot ${pivot}?` }) < 0) {
      if (i !== j) t.swap(i, j, { line: 10, marks, pointers: { i, j }, message: `Yes. Move ${t.a[j]} into the "smaller" zone at ${i}.` });
      else t.note(10, `Yes, and it's already in the "smaller" zone.`, marks, { i, j });
      i++;
    }
  }
  if (i !== hi) t.swap(i, hi, { line: 11, pointers: { i }, message: `Put the pivot between the two zones, at position ${i}.` });
  return i;
}

// ---- Heap sort -------------------------------------------------------------------

export const HEAP_PSEUDO = [
  'procedure heapSort(A)',
  '  for i from ⌊n/2⌋ − 1 down to 0',
  '    siftDown(A, i, n)          ▹ build a max-heap',
  '  for end from n − 1 down to 1',
  '    swap A[0] and A[end]       ▹ move the max to the end',
  '    siftDown(A, 0, end)',
  'procedure siftDown(A, i, size)',
  '  largest ← i;  l ← 2i + 1;  r ← 2i + 2',
  '  if l < size and A[l] > A[largest]: largest ← l',
  '  if r < size and A[r] > A[largest]: largest ← r',
  '  if largest ≠ i',
  '    swap A[i] and A[largest]',
  '    siftDown(A, largest, size)',
];

export function heapSort(t) {
  const n = t.n;
  t.extra.heapSize = n;
  t.note(1, 'First, rearrange the array into a max-heap: every parent is bigger than its children.');
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) siftDown(t, i, n);
  t.note(3, `The heap is built. The biggest value, ${t.a[0]}, is at the root.`, { 0: 'pivot' });
  for (let end = n - 1; end > 0; end--) {
    t.swap(0, end, { line: 4, message: `Move the max (${t.a[0]}) to position ${end}, where it belongs.` });
    t.markSorted(end);
    t.extra.heapSize = end;
    siftDown(t, 0, end);
  }
  t.extra.heapSize = 0;
  t.finish();
}

function siftDown(t, i, size) {
  for (;;) {
    let largest = i;
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    if (l < size && t.compare(l, largest, { line: 8, pointers: { i, l }, message: `Is the left child ${t.a[l]} bigger than ${t.a[largest]}?` }) > 0)
      largest = l;
    if (r < size && t.compare(r, largest, { line: 9, pointers: { i, r }, message: `Is the right child ${t.a[r]} bigger than ${t.a[largest]}?` }) > 0)
      largest = r;
    if (largest === i) return;
    t.swap(i, largest, { line: 11, pointers: { i, largest }, message: `Swap ${t.a[i]} down with its bigger child ${t.a[largest]}.` });
    i = largest;
  }
}
