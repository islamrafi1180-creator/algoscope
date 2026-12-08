// Linear and binary search, recorded with ArrayTrace.

export const LINEAR_PSEUDO = [
  'procedure linearSearch(A, target)',
  '  for i from 0 to n − 1',
  '    if A[i] = target',
  '      return i',
  '  return −1   ▹ not found',
];

export function linearSearch(t, target) {
  for (let i = 0; i < t.n; i++) {
    const dim = {};
    for (let k = 0; k < i; k++) dim[k] = 'dim';
    if (t.compareTo(i, target, { line: 2, marks: dim, pointers: { i }, message: `Is A[${i}] = ${t.a[i]} equal to ${target}?` }) === 0) {
      t.note(3, `Found ${target} at position ${i} after ${t.comparisons} comparison${t.comparisons === 1 ? '' : 's'}.`, { ...dim, [i]: 'found' }, { i });
      t.result = i;
      return i;
    }
  }
  const all = Object.fromEntries(t.a.map((_, k) => [k, 'dim']));
  t.note(4, `${target} isn't in the array. We had to check all ${t.n} values to be sure.`, all);
  t.result = -1;
  return -1;
}

export const BINARY_PSEUDO = [
  'procedure binarySearch(A, target)     ▹ A must be sorted',
  '  lo ← 0,  hi ← n − 1',
  '  while lo ≤ hi',
  '    mid ← ⌊(lo + hi) / 2⌋',
  '    if A[mid] = target: return mid',
  '    else if A[mid] < target: lo ← mid + 1',
  '    else: hi ← mid − 1',
  '  return −1   ▹ not found',
];

export function binarySearch(t, target) {
  let lo = 0;
  let hi = t.n - 1;
  const dimOutside = () => {
    const marks = {};
    for (let k = 0; k < t.n; k++) if (k < lo || k > hi) marks[k] = 'dim';
    return marks;
  };
  t.range = [lo, hi];
  t.note(1, `Search the whole array: positions ${lo}–${hi}.`, {}, { lo, hi });
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    t.range = [lo, hi];
    t.note(3, `Look at the middle of ${lo}–${hi}: position ${mid}.`, { ...dimOutside(), [mid]: 'pivot' }, { lo, mid, hi });
    const diff = t.compareTo(mid, target, {
      line: 4,
      marks: dimOutside(),
      pointers: { lo, mid, hi },
      message: `Compare A[${mid}] = ${t.a[mid]} with ${target}.`,
    });
    if (diff === 0) {
      t.range = null;
      t.note(
        4,
        `Found ${target} at position ${mid} with just ${t.comparisons} comparison${t.comparisons === 1 ? '' : 's'}.`,
        { ...dimOutside(), [mid]: 'found' },
        { mid },
      );
      t.result = mid;
      return mid;
    }
    if (diff < 0) {
      lo = mid + 1;
      t.range = lo <= hi ? [lo, hi] : null;
      t.note(5, `${t.a[mid]} < ${target}, so the target can only be to the right. Throw away the left half.`, dimOutside(), { lo, hi });
    } else {
      hi = mid - 1;
      t.range = lo <= hi ? [lo, hi] : null;
      t.note(6, `${t.a[mid]} > ${target}, so the target can only be to the left. Throw away the right half.`, dimOutside(), { lo, hi });
    }
  }
  t.range = null;
  t.note(7, `lo passed hi, so there's nowhere left to look: ${target} isn't in the array.`, Object.fromEntries(t.a.map((_, k) => [k, 'dim'])));
  t.result = -1;
  return -1;
}
