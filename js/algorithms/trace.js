// Recording array algorithms as a list of frames.
//
// An algorithm runs to completion straight away, calling methods on an
// ArrayTrace (compare, swap, write...). Each call records a snapshot. The
// visualiser then plays those frames, which makes stepping backwards free:
// it is just showing an earlier frame.

export class ArrayTrace {
  constructor(values) {
    this.a = values.slice();
    this.frames = [];
    this.sorted = new Set();
    this.comparisons = 0;
    this.swaps = 0;
    this.writes = 0;
    this.range = null; // [lo, hi] subarray currently being worked on
    this.extra = {}; // algorithm-specific data copied into frames (e.g. heap size)
  }

  get n() {
    return this.a.length;
  }

  snap(line, message, marks = {}, pointers = {}) {
    this.frames.push({
      array: this.a.slice(),
      marks,
      pointers,
      sorted: [...this.sorted],
      range: this.range ? [...this.range] : null,
      line,
      message,
      comparisons: this.comparisons,
      swaps: this.swaps,
      writes: this.writes,
      ...this.extra,
    });
  }

  /** Compare a[i] with a[j]. Returns a[i] - a[j]. */
  compare(i, j, { line, message, marks = {}, pointers = {} } = {}) {
    this.comparisons++;
    const diff = this.a[i] - this.a[j];
    this.snap(line, message ?? `Compare ${this.a[i]} with ${this.a[j]}`, { ...marks, [i]: 'compare', [j]: 'compare' }, pointers);
    return diff;
  }

  /** Compare a[i] with a value that is not in the array (e.g. a key or target). */
  compareTo(i, value, { line, message, marks = {}, pointers = {} } = {}) {
    this.comparisons++;
    this.snap(line, message ?? `Compare ${this.a[i]} with ${value}`, { ...marks, [i]: 'compare' }, pointers);
    return this.a[i] - value;
  }

  swap(i, j, { line, message, marks = {}, pointers = {} } = {}) {
    if (i === j) return;
    this.swaps++;
    [this.a[i], this.a[j]] = [this.a[j], this.a[i]];
    this.snap(line, message ?? `Swap ${this.a[j]} and ${this.a[i]}`, { ...marks, [i]: 'swap', [j]: 'swap' }, pointers);
  }

  write(i, value, { line, message, marks = {}, pointers = {} } = {}) {
    this.writes++;
    this.a[i] = value;
    this.snap(line, message ?? `Write ${value} to position ${i}`, { ...marks, [i]: 'write' }, pointers);
  }

  note(line, message, marks = {}, pointers = {}) {
    this.snap(line, message, marks, pointers);
  }

  markSorted(...indices) {
    for (const i of indices) this.sorted.add(i);
  }

  finish(message = 'Done. The array is sorted.') {
    this.range = null;
    for (let i = 0; i < this.n; i++) this.sorted.add(i);
    this.snap(-1, message);
  }
}

export function record(values, algorithm, ...args) {
  const trace = new ArrayTrace(values);
  trace.snap(-1, 'Here is the starting array.');
  algorithm(trace, ...args);
  return trace.frames;
}

// ---- input generators ---------------------------------------------------------

/** Small seedable random number generator (mulberry32), so tests are repeatable. */
export function rng(seed = Date.now()) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomArray(n, { min = 5, max = 99, random = Math.random } = {}) {
  return Array.from({ length: n }, () => min + Math.floor(random() * (max - min + 1)));
}

export function presetArray(kind, n, random = Math.random) {
  switch (kind) {
    case 'sorted':
      return randomArray(n, { random }).sort((a, b) => a - b);
    case 'reversed':
      return randomArray(n, { random }).sort((a, b) => b - a);
    case 'nearly': {
      const a = randomArray(n, { random }).sort((x, y) => x - y);
      for (let k = 0; k < Math.max(1, Math.floor(n / 8)); k++) {
        const i = Math.floor(random() * (n - 1));
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
      }
      return a;
    }
    case 'few':
      return Array.from({ length: n }, () => [20, 45, 70, 95][Math.floor(random() * 4)]);
    default:
      return randomArray(n, { random });
  }
}

/** Parse "5, 3 8;1" into numbers. Returns null if anything isn't a number. */
export function parseNumbers(text, { min = 1, max = 999, maxCount = 40 } = {}) {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (!parts.length || parts.length > maxCount) return null;
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isInteger(n) || n < min || n > max)) return null;
  return nums;
}
