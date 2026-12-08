// Hash table with separate chaining, recorded step by step.

export const HASH_PSEUDO = [
  'insert(key)',
  '  b ← hash(key) mod m',
  '  if key is already in bucket b: stop',
  '  append key to bucket b',
  'search(key)',
  '  b ← hash(key) mod m',
  '  for each item in bucket b',
  '    if item = key: return found',
  '  return not found',
  'delete(key)',
  '  b ← hash(key) mod m',
  '  remove key from bucket b if present',
];

/**
 * A deliberately simple hash so students can do it by hand: numbers hash to
 * themselves, strings to the sum of their character codes. Real hash functions
 * mix the bits far more, which is mentioned in the lesson.
 */
export function simpleHash(key) {
  if (typeof key === 'number') return Math.abs(Math.trunc(key));
  let sum = 0;
  for (const ch of String(key)) sum += ch.codePointAt(0);
  return sum;
}

export function explainHash(key, m) {
  const hash = simpleHash(key);
  if (typeof key === 'number') return { hash, bucket: hash % m, text: `${key} mod ${m} = ${hash % m}` };
  const codes = [...String(key)].map((c) => c.codePointAt(0));
  const shown = codes.length > 6 ? `${codes.slice(0, 5).join(' + ')} + …` : codes.join(' + ');
  return { hash, bucket: hash % m, text: `(${shown}) mod ${m} = ${hash} mod ${m} = ${hash % m}` };
}

export function parseKey(text) {
  const t = String(text).trim();
  if (t === '') return null;
  return /^-?\d+$/.test(t) ? Number(t) : t.slice(0, 16);
}

export class HashTable {
  constructor(m = 7) {
    this.m = m;
    this.buckets = Array.from({ length: m }, () => []);
    this.frames = [];
  }

  get size() {
    return this.buckets.reduce((s, b) => s + b.length, 0);
  }

  get loadFactor() {
    return this.size / this.m;
  }

  #snap(line, message, highlight = {}, calc = null) {
    this.frames.push({
      buckets: this.buckets.map((b) => b.slice()),
      line,
      message,
      highlight,
      calc,
      size: this.size,
      load: this.loadFactor,
    });
  }

  #record(fn) {
    this.frames = [];
    fn();
    return this.frames;
  }

  insert(key) {
    return this.#record(() => {
      const { bucket, text } = explainHash(key, this.m);
      this.#snap(1, `Hash "${key}" to choose a bucket.`, { bucket }, text);
      const chain = this.buckets[bucket];
      for (let i = 0; i < chain.length; i++) {
        this.#snap(2, `Check bucket ${bucket}: is "${chain[i]}" the same key?`, { bucket, item: i, state: 'compare' }, text);
        if (chain[i] === key) {
          this.#snap(2, `"${key}" is already stored, so nothing changes.`, { bucket, item: i, state: 'found' }, text);
          return;
        }
      }
      chain.push(key);
      this.#snap(
        3,
        chain.length > 1
          ? `Collision! Bucket ${bucket} already had ${chain.length - 1} item${chain.length > 2 ? 's' : ''}, so "${key}" joins the end of its chain.`
          : `Store "${key}" in bucket ${bucket}.`,
        { bucket, item: chain.length - 1, state: 'new' },
        text,
      );
    });
  }

  search(key) {
    return this.#record(() => {
      const { bucket, text } = explainHash(key, this.m);
      this.#snap(5, `Hash "${key}". Only bucket ${bucket} needs checking.`, { bucket }, text);
      const chain = this.buckets[bucket];
      for (let i = 0; i < chain.length; i++) {
        const match = chain[i] === key;
        this.#snap(
          match ? 7 : 6,
          match ? `Found "${key}" after checking ${i + 1} item${i ? 's' : ''}.` : `"${chain[i]}" isn't it. Next.`,
          { bucket, item: i, state: match ? 'found' : 'compare' },
          text,
        );
        if (match) return;
      }
      this.#snap(8, `Reached the end of bucket ${bucket}. "${key}" isn't in the table.`, { bucket }, text);
    });
  }

  delete(key) {
    return this.#record(() => {
      const { bucket, text } = explainHash(key, this.m);
      this.#snap(10, `Hash "${key}" to find its bucket.`, { bucket }, text);
      const chain = this.buckets[bucket];
      const i = chain.indexOf(key);
      if (i === -1) {
        this.#snap(11, `"${key}" isn't in bucket ${bucket}, so nothing to delete.`, { bucket }, text);
        return;
      }
      this.#snap(11, `Found "${key}". Remove it from the chain.`, { bucket, item: i, state: 'remove' }, text);
      chain.splice(i, 1);
      this.#snap(-1, `Deleted. The table now holds ${this.size} key${this.size === 1 ? '' : 's'}.`, { bucket }, text);
    });
  }

  /** A frame showing the current table, for when nothing is animating. */
  idle(message = 'Type a key and choose an operation.') {
    this.frames = [];
    this.#snap(-1, message);
    return this.frames;
  }
}
