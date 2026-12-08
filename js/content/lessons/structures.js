import { BRACKETS_PSEUDO } from '../../algorithms/stack.js';
import { BST_PSEUDO } from '../../algorithms/bst.js';
import { HASH_PSEUDO } from '../../algorithms/hashing.js';
import { LCS_PSEUDO } from '../../algorithms/dp.js';

export const stack = {
  id: 'stacks-queues',
  title: 'Stacks & queues',
  category: 'structures',
  level: 'Beginner',
  minutes: 7,
  summary: 'Two simple ways to line things up: last in first out, and first in first out.',
  visual: { type: 'stack' },
  pseudocode: BRACKETS_PSEUDO,
  complexity: {
    rows: [
      ['push / pop (stack)', 'O(1)'],
      ['enqueue / dequeue (queue)', 'O(1)*'],
      ['peek', 'O(1)'],
      ['search', 'O(n)'],
    ],
  },
  body: `
## Stack: last in, first out (LIFO)

Think of a stack of plates. You can only add to the top (**push**) or take from the top (**pop**). The last plate you put down is the first one you pick up.

Stacks are everywhere once you notice them:

- **The call stack.** Every function call pushes a frame, and returning pops it.
- **Undo** in an editor, where the most recent change is undone first.
- The browser's **back button**.
- **Checking brackets**, like the visualiser above, which is how compilers and code editors do it.

## The bracket checker

Read the text left to right. Push every opening bracket. When you see a closing bracket, the top of the stack **must** be its matching opener; if it is, pop it. At the end, the stack must be empty. Try the "Crossed" preset: \`( [ ) ]\` fails because \`)\` arrives while \`[\` is on top.

## Queue: first in, first out (FIFO)

A queue is a line at a shop: join at the **back** (**enqueue**), leave from the **front** (**dequeue**). It's fair, so the first to arrive is served first.

- **BFS** uses a queue to explore a graph layer by layer.
- **Print queues**, task schedulers and message queues between services.
- **Buffers** for keyboard input or network packets.

> [!warn] Queues in JavaScript
> \`array.shift()\` removes from the front, but it has to move every other element along, which makes it **O(n)**. For a real queue, keep a \`head\` index that moves forward, or use a linked list. That's why the table says O(1)*: it's only O(1) if implemented properly.

## Implementing them

| Operation | Stack (array) | Queue (array + head index) |
| --- | --- | --- |
| Add | \`a.push(x)\` | \`a.push(x)\` |
| Remove | \`a.pop()\` | \`a[head++]\` |
| Peek | \`a[a.length − 1]\` | \`a[head]\` |
`,
  code: `class Queue {
  #items = [];
  #head = 0;
  enqueue(x) { this.#items.push(x); }
  dequeue() {
    if (this.#head === this.#items.length) return undefined;
    const x = this.#items[this.#head++];
    // Occasionally compact so memory doesn't grow forever
    if (this.#head > 1000 && this.#head * 2 > this.#items.length) {
      this.#items = this.#items.slice(this.#head);
      this.#head = 0;
    }
    return x;
  }
  get size() { return this.#items.length - this.#head; }
}

function isBalanced(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const c of s) {
    if ('([{'.includes(c)) stack.push(c);
    else if (c in pairs && stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0;
}`,
  takeaways: [
    'Stack = LIFO (push/pop at the top). Queue = FIFO (add at the back, remove at the front).',
    'The call stack, undo and bracket matching are all stacks; BFS and schedulers use queues.',
    'array.shift() is O(n); use a head index for an O(1) queue.',
  ],
  quiz: [
    { q: 'You push A, B, C onto a stack then pop once. What comes out?', options: ['A', 'B', 'C', 'Nothing'], answer: 2, explain: 'Last in, first out.' },
    { q: 'You enqueue A, B, C then dequeue once. What comes out?', options: ['A', 'B', 'C'], answer: 0, explain: 'First in, first out.' },
    {
      q: 'Why does `( [ ) ]` fail the bracket check?',
      options: ['There are four brackets', '`)` arrives while `[` is on top of the stack', 'It starts with `(`', 'The stack is empty at the end'],
      answer: 1,
      explain: 'A closer must match the most recent unmatched opener.',
    },
    {
      q: 'What is the cost of `array.shift()` in JavaScript?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
      answer: 2,
      explain: 'Every remaining element is moved one place.',
    },
    {
      q: 'Which structure does a recursive function rely on?',
      options: ['A queue', 'The call stack', 'A hash table', 'A heap'],
      answer: 1,
      explain: 'Each call pushes a frame; returning pops it.',
    },
  ],
  problems: ['valid-parentheses'],
};

export const bst = {
  id: 'binary-search-tree',
  title: 'Binary search trees',
  category: 'structures',
  level: 'Intermediate',
  minutes: 10,
  summary: 'A tree where everything to the left is smaller and everything to the right is bigger.',
  visual: { type: 'bst' },
  pseudocode: BST_PSEUDO,
  complexity: {
    rows: [
      ['Search / insert / delete (balanced)', 'O(log n)'],
      ['Search / insert / delete (worst)', 'O(n)'],
      ['In-order traversal', 'O(n)'],
      ['Space', 'O(n)'],
    ],
  },
  body: `
## The BST rule

Every node has at most two children, and for **every** node:

- everything in its **left** subtree is smaller, and
- everything in its **right** subtree is bigger.

That one rule turns the tree into a search structure. To find a value, start at the root and go left or right at each node. Each step throws away a whole subtree, just like binary search throws away half an array.

## Try it

- **Insert** follows the search path and adds the value where it falls off the tree.
- **Search** highlights the path it takes. Count the comparisons.
- **Delete** has three cases. A leaf is simply removed. A node with one child is replaced by that child. A node with **two children** is the interesting one: copy in its **in-order successor** (the smallest value in its right subtree), then delete that successor instead.

## Traversals

Choose a traversal from the menu and watch the output build up:

| Order | Visit | Use |
| --- | --- | --- |
| In-order | left, node, right | Gives values **sorted** |
| Pre-order | node, left, right | Copying or serialising a tree |
| Post-order | left, right, node | Deleting a tree, evaluating expressions |
| Level-order | row by row (BFS) | Printing by depth |

## Balance is everything

Operations cost O(height). A nicely balanced tree with n nodes has height about log₂ n. But insert values in sorted order and every node goes to the right: the tree becomes a linked list with height n. Press **Worst case** to see it.

> [!tip] Self-balancing trees
> **AVL trees** and **red–black trees** rotate nodes after inserts and deletes to keep the height O(log n). Java's \`TreeMap\` and C++'s \`std::map\` are red–black trees.
`,
  code: `class BST {
  root = null;
  insert(value) {
    const node = { value, left: null, right: null };
    if (!this.root) return (this.root = node);
    let cur = this.root;
    while (true) {
      if (value === cur.value) return cur; // no duplicates
      const side = value < cur.value ? 'left' : 'right';
      if (!cur[side]) return (cur[side] = node);
      cur = cur[side];
    }
  }
  has(value) {
    let cur = this.root;
    while (cur) {
      if (value === cur.value) return true;
      cur = value < cur.value ? cur.left : cur.right;
    }
    return false;
  }
  *inOrder(node = this.root) {
    if (!node) return;
    yield* this.inOrder(node.left);
    yield node.value;
    yield* this.inOrder(node.right);
  }
}`,
  takeaways: [
    'Left subtree < node < right subtree, at every node.',
    'Operations cost O(height): O(log n) if balanced, O(n) if degenerate.',
    'In-order traversal returns the values in sorted order.',
  ],
  quiz: [
    {
      q: 'Which traversal of a BST outputs values in sorted order?',
      options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
      answer: 1,
      explain: 'Left (smaller), node, right (bigger).',
    },
    {
      q: "You insert 1, 2, 3, 4, 5 in that order. What is the tree's height?",
      options: ['3', '5', '2', '1'],
      answer: 1,
      explain: 'Each value goes to the right of the last: a chain of 5.',
    },
    {
      q: 'Deleting a node with two children: what replaces its value?',
      options: ['Its left child', 'The root', 'Its in-order successor (smallest in the right subtree)', "Nothing, you can't delete it"],
      answer: 2,
      explain: 'The successor is bigger than everything on the left and smaller than the rest of the right.',
    },
    {
      q: 'Search in a balanced BST of 1,000,000 nodes takes about…',
      options: ['20 comparisons', '1,000 comparisons', '500,000 comparisons', '1,000,000 comparisons'],
      answer: 0,
      explain: 'Height ≈ log₂ 1,000,000 ≈ 20.',
    },
  ],
  problems: ['kth-largest'],
};

export const hash = {
  id: 'hash-table',
  title: 'Hash tables',
  category: 'structures',
  level: 'Intermediate',
  minutes: 10,
  summary: 'Turn a key into an array index with a hash function, for near-instant lookups.',
  visual: { type: 'hash' },
  pseudocode: HASH_PSEUDO,
  complexity: {
    rows: [
      ['Insert / search / delete (average)', 'O(1)'],
      ['Insert / search / delete (worst)', 'O(n)'],
      ['Space', 'O(n)'],
    ],
  },
  body: `
## The idea

Arrays are fast because you can jump straight to \`a[5]\`. A hash table gets the same speed for **any** key, like a word or an ID, by converting the key into an array index:

\`\`\`text
bucket = hash(key) mod m
\`\`\`

where \`m\` is the number of buckets. The visualiser uses a deliberately simple hash: numbers hash to themselves, and words hash to the sum of their character codes. The calculation is shown above the buckets for every operation.

## Collisions

Different keys can land in the same bucket. With only 7 buckets that's guaranteed once you have 8 keys (the **pigeonhole principle**). This visualiser uses **separate chaining**: each bucket holds a small list, and colliding keys join the end of it.

The other common approach is **open addressing**: if a bucket is taken, probe the next one (linear probing) until a free slot turns up.

## Load factor

The **load factor** α = keys ÷ buckets is the average chain length. Keep it small and chains stay short, so operations are O(1) on average. Real hash tables **resize** (usually doubling) when α passes a threshold such as 0.75, rehashing every key into the new array. Press **Add a batch** a few times, then change the number of buckets to see rehashing in action.

## Why the hash function matters

Our "sum of characters" hash is weak: "cat", "act" and "tac" all collide because they contain the same letters. Good hash functions mix every bit of the key so that similar keys end up far apart. If every key landed in one bucket, every operation would degrade to O(n).

> [!tip] You use these every day
> JavaScript's \`Map\`, \`Set\` and plain objects, Python's \`dict\` and Java's \`HashMap\` are all hash tables. When a coding problem says "in O(n)", a hash map is often the trick (see *Two sum*).
`,
  code: `class HashTable {
  constructor(m = 8) {
    this.buckets = Array.from({ length: m }, () => []);
    this.size = 0;
  }
  #index(key) {
    let h = 0;
    for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return h % this.buckets.length;
  }
  set(key, value) {
    const bucket = this.buckets[this.#index(key)];
    const entry = bucket.find((e) => e[0] === key);
    if (entry) entry[1] = value;
    else {
      bucket.push([key, value]);
      if (++this.size / this.buckets.length > 0.75) this.#resize();
    }
  }
  get(key) {
    return this.buckets[this.#index(key)].find((e) => e[0] === key)?.[1];
  }
  #resize() {
    const old = this.buckets.flat();
    this.buckets = Array.from({ length: this.buckets.length * 2 }, () => []);
    this.size = 0;
    for (const [k, v] of old) this.set(k, v);
  }
}`,
  takeaways: [
    'A hash function maps a key to a bucket index: O(1) average access.',
    'Collisions are handled by chaining or open addressing.',
    'Keep the load factor low by resizing; a bad hash function ruins performance.',
  ],
  quiz: [
    { q: 'With 7 buckets, which bucket does the number 23 go into (key mod m)?', options: ['1', '2', '3', '23'], answer: 1, explain: '23 mod 7 = 2.' },
    {
      q: 'What is a collision?',
      options: ['Two identical keys', 'Two different keys mapping to the same bucket', 'A full table', 'A key with no hash'],
      answer: 1,
      explain: 'Different keys, same bucket.',
    },
    {
      q: 'What is the load factor?',
      options: ['Number of collisions', 'Keys ÷ buckets', 'Buckets ÷ keys', 'Longest chain'],
      answer: 1,
      explain: 'α = n / m, the average chain length.',
    },
    {
      q: 'Why do "cat" and "act" collide with the sum-of-characters hash?',
      options: ['They are the same length', 'They contain the same characters, so the sums are equal', 'They both start with a vowel', "They don't"],
      answer: 1,
      explain: 'Addition ignores order, so anagrams always collide.',
    },
    {
      q: 'When would every hash table operation become O(n)?',
      options: ['When the table is empty', 'When all keys land in the same bucket', 'When the load factor is 0.5', 'Never'],
      answer: 1,
      explain: 'One long chain means a linear search every time.',
    },
  ],
  problems: ['two-sum', 'valid-anagram', 'contains-duplicate'],
};

export const lcs = {
  id: 'dynamic-programming',
  title: 'Dynamic programming: LCS',
  category: 'dp',
  level: 'Advanced',
  minutes: 12,
  summary: 'Solve a big problem by filling in a table of small overlapping subproblems.',
  visual: { type: 'lcs' },
  pseudocode: LCS_PSEUDO,
  complexity: {
    rows: [
      ['Time', 'O(m · n)'],
      ['Space', 'O(m · n), or O(min(m, n)) for the length only'],
      ['Brute force', 'O(2ᵐ · n)'],
    ],
  },
  body: `
## What is dynamic programming?

**Dynamic programming (DP)** solves problems that break into **overlapping subproblems**: the same smaller question gets asked again and again. Instead of recomputing, solve each subproblem once and store the answer, either in a table (*bottom-up*) or a cache (*top-down memoisation*).

DP works when a problem has **optimal substructure**: the best answer can be built from best answers to smaller versions.

## The problem: longest common subsequence

A **subsequence** keeps characters in order but may skip some. "ACE" is a subsequence of "ABCDE". The **LCS** of two strings is the longest subsequence they share. It's how \`diff\` and \`git\` work out what changed between two files, and how biologists compare DNA.

Trying every subsequence of a string of length m means 2ᵐ options. That's hopeless for long strings.

## The table

Let \`T[i][j]\` be the LCS length of the first \`i\` characters of A and the first \`j\` characters of B:

- If \`A[i−1] = B[j−1]\`, the characters match, so extend the diagonal: \`T[i][j] = T[i−1][j−1] + 1\`.
- Otherwise, drop one character from either string and take the better result: \`T[i][j] = max(T[i−1][j], T[i][j−1])\`.

Watch the cells it reads from light up as each one is filled. The answer ends up in the bottom-right corner. Then **walk back** through the table: every diagonal step on a match is a character of the LCS.

## The DP recipe

1. **Define the state**: what does \`T[i][j]\` mean?
2. **Find the recurrence**: how does a cell depend on smaller ones?
3. **Base cases**: row 0 and column 0 are 0.
4. **Order**: fill so that every dependency is ready, here row by row.
5. **Answer**: \`T[m][n]\`, plus a walk back if you need the actual sequence.

> [!tip] Same recipe, different problems
> *Climbing stairs*, *Coin change* and *Max subarray* in the Practice section all use this recipe. Once you can spot the state and the recurrence, DP problems get much less scary.
`,
  code: `function lcs(a, b) {
  const T = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      T[i][j] = a[i - 1] === b[j - 1]
        ? T[i - 1][j - 1] + 1
        : Math.max(T[i - 1][j], T[i][j - 1]);
    }
  }
  // Walk back to recover the subsequence itself
  let i = a.length, j = b.length, out = '';
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { out = a[i - 1] + out; i--; j--; }
    else if (T[i - 1][j] >= T[i][j - 1]) i--;
    else j--;
  }
  return out;
}`,
  takeaways: [
    'DP = solve each overlapping subproblem once and store it.',
    'LCS: match → diagonal + 1, otherwise max(above, left).',
    'O(m·n) instead of exponential brute force.',
  ],
  quiz: [
    {
      q: 'Which two properties make a problem suitable for DP?',
      options: ['Sorted input and no duplicates', 'Overlapping subproblems and optimal substructure', 'Recursion and a stack', 'Small input and integers'],
      answer: 1,
      explain: 'You reuse answers to repeated subproblems and build the best answer from best sub-answers.',
    },
    {
      q: 'If `A[i−1] = B[j−1]`, then `T[i][j]` equals…',
      options: ['T[i−1][j] + 1', 'T[i−1][j−1] + 1', 'max(T[i−1][j], T[i][j−1])', '0'],
      answer: 1,
      explain: 'A matching pair extends the LCS of both shorter prefixes.',
    },
    { q: 'What is the LCS of "ABC" and "AC"?', options: ['"A"', '"AC"', '"ABC"', '"C"'], answer: 1, explain: '"AC" appears in order in both.' },
    {
      q: 'What is the time complexity for strings of length m and n?',
      options: ['O(m + n)', 'O(m · n)', 'O(2ᵐ)', 'O(log m)'],
      answer: 1,
      explain: 'One constant-time step per table cell.',
    },
    {
      q: 'Which real tool relies on LCS-style algorithms?',
      options: ['`ls`', '`diff` / `git diff`', '`ping`', '`cd`'],
      answer: 1,
      explain: 'Diffs find the longest shared sequence of lines and show the rest as changes.',
    },
  ],
  problems: ['longest-common-subsequence', 'climbing-stairs', 'coin-change'],
};
