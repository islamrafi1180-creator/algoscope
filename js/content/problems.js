// Practice problems. Each has visible example tests and hidden tests.
// Hidden tests without an `expected` value get it from the reference solution
// (the same code shown in the Solution tab), and a unit test checks that the
// reference solution passes every hand-written expectation.
//
// Test args can be a literal array or `gen`, a function that builds big inputs.

import { rng } from '../algorithms/trace.js';

const r = rng(2026);
const ints = (n, min, max) => Array.from({ length: n }, () => min + Math.floor(r() * (max - min + 1)));

export const PROBLEMS = [
  {
    id: 'fizz-buzz',
    title: 'Fizz Buzz',
    difficulty: 'Easy',
    tags: ['Basics', 'Strings'],
    lessons: ['big-o'],
    fn: 'fizzBuzz',
    description: `
Return an array of strings for the numbers from \`1\` to \`n\`, where:

- multiples of 3 become \`"Fizz"\`
- multiples of 5 become \`"Buzz"\`
- multiples of both become \`"FizzBuzz"\`
- every other number becomes its own string, e.g. \`"7"\`

**Example**

\`\`\`text
fizzBuzz(5) → ["1", "2", "Fizz", "4", "Buzz"]
\`\`\`

**Constraints:** \`1 ≤ n ≤ 10⁴\`
`,
    starter: `function fizzBuzz(n) {
  // Your code here
}`,
    tests: [
      { args: [3], expected: ['1', '2', 'Fizz'] },
      { args: [5], expected: ['1', '2', 'Fizz', '4', 'Buzz'] },
      { args: [15], expected: ['1', '2', 'Fizz', '4', 'Buzz', 'Fizz', '7', '8', 'Fizz', 'Buzz', '11', 'Fizz', '13', '14', 'FizzBuzz'] },
      { args: [1], expected: ['1'], hidden: true },
      { args: [100], hidden: true },
    ],
    hints: [
      'Check the "both" case first, otherwise 15 would just become "Fizz".',
      'A number is a multiple of 15 exactly when it is a multiple of both 3 and 5.',
    ],
    solution: `function fizzBuzz(n) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    if (i % 15 === 0) out.push('FizzBuzz');
    else if (i % 3 === 0) out.push('Fizz');
    else if (i % 5 === 0) out.push('Buzz');
    else out.push(String(i));
  }
  return out;
}`,
    explanation: 'One pass from 1 to n with the most specific case checked first. **O(n) time**, O(n) for the output.',
  },
  {
    id: 'two-sum',
    title: 'Two sum',
    difficulty: 'Easy',
    tags: ['Arrays', 'Hash map'],
    lessons: ['hash-table'],
    fn: 'twoSum',
    compare: 'unordered',
    description: `
Given an array of numbers \`nums\` and a number \`target\`, return the **indices** of the two numbers that add up to \`target\`.

There is exactly one answer, and you can't use the same element twice. The indices can be in either order.

**Example**

\`\`\`text
twoSum([2, 7, 11, 15], 9) → [0, 1]   because 2 + 7 = 9
\`\`\`

**Challenge:** the obvious nested loop is O(n²). Can you do it in **one pass**?
`,
    starter: `function twoSum(nums, target) {
  // Your code here
}`,
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
      { args: [[-3, 4, 3, 90], 0], expected: [0, 2], hidden: true },
      { gen: () => [Array.from({ length: 20000 }, (_, i) => i * 3), 3 * 19998 + 3 * 19999], expected: [19998, 19999], hidden: true },
    ],
    hints: ['For each number x, the partner you need is target − x.', 'A Map from value → index lets you check "have I seen my partner already?" in O(1).'],
    solution: `function twoSum(nums, target) {
  const seen = new Map(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    explanation:
      'Walk the array once, remembering every value in a hash map. Before storing `nums[i]`, check whether its partner `target − nums[i]` is already there. **O(n) time, O(n) space**, compared with O(n²) for checking every pair.',
  },
  {
    id: 'valid-parentheses',
    title: 'Valid parentheses',
    difficulty: 'Easy',
    tags: ['Stack', 'Strings'],
    lessons: ['stacks-queues'],
    fn: 'isValid',
    description: `
Given a string containing only \`()[]{}\`, return \`true\` if every bracket is closed by the same type of bracket, in the correct order.

**Examples**

\`\`\`text
isValid("()[]{}") → true
isValid("([)]")   → false
isValid("{[]}")   → true
\`\`\`
`,
    starter: `function isValid(s) {
  // Your code here
}`,
    tests: [
      { args: ['()'], expected: true },
      { args: ['()[]{}'], expected: true },
      { args: ['(]'], expected: false },
      { args: ['([)]'], expected: false },
      { args: ['{[]}'], expected: true },
      { args: [''], expected: true, hidden: true },
      { args: ['('], expected: false, hidden: true },
      { args: [')('], expected: false, hidden: true },
      { gen: () => ['('.repeat(5000) + ')'.repeat(5000)], expected: true, hidden: true },
    ],
    hints: [
      'Watch the Stacks & queues visualiser: it solves exactly this problem.',
      'When you see a closer, the top of the stack must be its matching opener.',
      "Don't forget: anything left on the stack at the end means unclosed brackets.",
    ],
    solution: `function isValid(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') stack.push(c);
    else if (stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0;
}`,
    explanation:
      'Push openers. For each closer, pop and check it matches. The string is valid only if nothing goes wrong and the stack ends up empty. **O(n) time, O(n) space.**',
  },
  {
    id: 'binary-search',
    title: 'Binary search',
    difficulty: 'Easy',
    tags: ['Binary search', 'Arrays'],
    lessons: ['binary-search'],
    fn: 'search',
    description: `
\`nums\` is sorted in ascending order with no duplicates. Return the index of \`target\`, or \`-1\` if it isn't there.

You must write an **O(log n)** algorithm. One hidden test has 200,000 elements and is searched many times.

**Example**

\`\`\`text
search([-1, 0, 3, 5, 9, 12], 9) → 4
search([-1, 0, 3, 5, 9, 12], 2) → -1
\`\`\`
`,
    starter: `function search(nums, target) {
  // Your code here
}`,
    tests: [
      { args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { args: [[5], 5], expected: 0 },
      { args: [[5], -5], expected: -1, hidden: true },
      { args: [[1, 3], 3], expected: 1, hidden: true },
      { gen: () => [Array.from({ length: 200000 }, (_, i) => i * 2), 399998], expected: 199999, hidden: true },
      { gen: () => [Array.from({ length: 200000 }, (_, i) => i * 2), 7], expected: -1, hidden: true },
    ],
    hints: [
      'Keep a range [lo, hi] that could still contain the target.',
      'Loop while lo ≤ hi. Be careful to use mid + 1 and mid − 1 so the range always shrinks.',
    ],
    solution: `function search(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
    explanation: 'Classic binary search: compare with the middle and discard the half that cannot contain the target. **O(log n) time, O(1) space.**',
  },
  {
    id: 'contains-duplicate',
    title: 'Contains duplicate',
    difficulty: 'Easy',
    tags: ['Hash set', 'Arrays'],
    lessons: ['hash-table', 'big-o'],
    fn: 'containsDuplicate',
    description: `
Return \`true\` if any value appears **at least twice** in \`nums\`, and \`false\` if every element is distinct.

**Example**

\`\`\`text
containsDuplicate([1, 2, 3, 1]) → true
containsDuplicate([1, 2, 3, 4]) → false
\`\`\`

There's a hidden test with 100,000 numbers, so an O(n²) approach will probably time out.
`,
    starter: `function containsDuplicate(nums) {
  // Your code here
}`,
    tests: [
      { args: [[1, 2, 3, 1]], expected: true },
      { args: [[1, 2, 3, 4]], expected: false },
      { args: [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], expected: true },
      { args: [[]], expected: false, hidden: true },
      { gen: () => [Array.from({ length: 100000 }, (_, i) => i)], expected: false, hidden: true },
    ],
    hints: [
      'A Set can tell you in O(1) whether you have seen a value before.',
      'Alternative: sort first, then duplicates are next to each other (O(n log n)).',
    ],
    solution: `function containsDuplicate(nums) {
  const seen = new Set();
  for (const x of nums) {
    if (seen.has(x)) return true;
    seen.add(x);
  }
  return false;
}`,
    explanation:
      'A hash set gives O(1) membership checks, so one pass is enough. **O(n) time, O(n) space.** Sorting first would use O(1) extra space but O(n log n) time: a classic time/space trade-off.',
  },
  {
    id: 'valid-anagram',
    title: 'Valid anagram',
    difficulty: 'Easy',
    tags: ['Hash map', 'Strings'],
    lessons: ['hash-table'],
    fn: 'isAnagram',
    description: `
Return \`true\` if \`t\` is an anagram of \`s\`: the same letters, the same number of times, in any order.

**Example**

\`\`\`text
isAnagram("anagram", "nagaram") → true
isAnagram("rat", "car")         → false
\`\`\`
`,
    starter: `function isAnagram(s, t) {
  // Your code here
}`,
    tests: [
      { args: ['anagram', 'nagaram'], expected: true },
      { args: ['rat', 'car'], expected: false },
      { args: ['listen', 'silent'], expected: true },
      { args: ['ab', 'a'], expected: false, hidden: true },
      { args: ['aacc', 'ccac'], expected: false, hidden: true },
      { args: ['', ''], expected: true, hidden: true },
    ],
    hints: ["If the lengths differ, they can't be anagrams.", 'Count each character of s, then subtract the counts for t. Everything should end at zero.'],
    solution: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const count = new Map();
  for (const c of s) count.set(c, (count.get(c) || 0) + 1);
  for (const c of t) {
    if (!count.get(c)) return false;
    count.set(c, count.get(c) - 1);
  }
  return true;
}`,
    explanation:
      'Count characters with a hash map: add for `s`, subtract for `t`. If a count would go negative, `t` has an extra character. **O(n) time.** Sorting both strings and comparing also works, in O(n log n).',
  },
  {
    id: 'best-time-stock',
    title: 'Best time to buy and sell',
    difficulty: 'Easy',
    tags: ['Arrays', 'Greedy'],
    lessons: ['big-o'],
    fn: 'maxProfit',
    description: `
\`prices[i]\` is a stock's price on day \`i\`. Choose **one** day to buy and a **later** day to sell. Return the biggest profit you can make, or \`0\` if no profit is possible.

**Example**

\`\`\`text
maxProfit([7, 1, 5, 3, 6, 4]) → 5   buy at 1, sell at 6
maxProfit([7, 6, 4, 3, 1])    → 0   prices only fall
\`\`\`
`,
    starter: `function maxProfit(prices) {
  // Your code here
}`,
    tests: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { args: [[7, 6, 4, 3, 1]], expected: 0 },
      { args: [[2, 4, 1]], expected: 2 },
      { args: [[1]], expected: 0, hidden: true },
      { args: [[3, 2, 6, 5, 0, 3]], expected: 4, hidden: true },
      { gen: () => [ints(100000, 1, 10000)], hidden: true },
    ],
    hints: ['If you sell on day i, the best buy day is the cheapest price before i.', 'Track the lowest price so far as you walk forward.'],
    solution: `function maxProfit(prices) {
  let lowest = Infinity, best = 0;
  for (const p of prices) {
    lowest = Math.min(lowest, p);
    best = Math.max(best, p - lowest);
  }
  return best;
}`,
    explanation: "Keep the minimum price seen so far; on each day, the best sale is today's price minus that minimum. **O(n) time, O(1) space.**",
  },
  {
    id: 'climbing-stairs',
    title: 'Climbing stairs',
    difficulty: 'Easy',
    tags: ['Dynamic programming'],
    lessons: ['dynamic-programming'],
    fn: 'climbStairs',
    description: `
You're climbing a staircase with \`n\` steps. Each move, you climb **1 or 2** steps. How many different ways are there to reach the top?

**Example**

\`\`\`text
climbStairs(3) → 3   (1+1+1, 1+2, 2+1)
\`\`\`

**Constraints:** \`1 ≤ n ≤ 45\`. A plain recursive solution is O(2ⁿ) and will time out on the hidden tests.
`,
    starter: `function climbStairs(n) {
  // Your code here
}`,
    tests: [
      { args: [2], expected: 2 },
      { args: [3], expected: 3 },
      { args: [5], expected: 8 },
      { args: [1], expected: 1, hidden: true },
      { args: [10], expected: 89, hidden: true },
      { args: [45], expected: 1836311903, hidden: true },
    ],
    hints: [
      'To reach step n, your last move came from step n − 1 or step n − 2.',
      'So ways(n) = ways(n − 1) + ways(n − 2). Does that remind you of a famous sequence?',
      'Store results (or just keep the last two) instead of recomputing them.',
    ],
    solution: `function climbStairs(n) {
  let a = 1, b = 1; // ways to reach step 0 and step 1
  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
  return b;
}`,
    explanation: 'ways(n) = ways(n−1) + ways(n−2): the Fibonacci recurrence. Bottom-up DP only needs the last two values. **O(n) time, O(1) space.**',
  },
  {
    id: 'max-subarray',
    title: 'Maximum subarray',
    difficulty: 'Medium',
    tags: ['Dynamic programming', 'Arrays'],
    lessons: ['dynamic-programming'],
    fn: 'maxSubArray',
    description: `
Find the contiguous subarray (at least one number) with the **largest sum**, and return that sum.

**Example**

\`\`\`text
maxSubArray([-2, 1, -3, 4, -1, 2, 1, -5, 4]) → 6   from [4, -1, 2, 1]
\`\`\`

A hidden test has 100,000 numbers.
`,
    starter: `function maxSubArray(nums) {
  // Your code here
}`,
    tests: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
      { args: [[-3, -1, -2]], expected: -1, hidden: true },
      { gen: () => [ints(100000, -100, 100)], hidden: true },
    ],
    hints: [
      'For each position, what is the best sum of a subarray that ends exactly here?',
      'Either extend the previous best-ending-here, or start fresh at this element. Take the bigger.',
    ],
    solution: `function maxSubArray(nums) {
  let endingHere = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    endingHere = Math.max(nums[i], endingHere + nums[i]);
    best = Math.max(best, endingHere);
  }
  return best;
}`,
    explanation:
      "**Kadane's algorithm.** The best subarray ending at i is either `nums[i]` alone or the best ending at i−1 plus `nums[i]`. Track the best of those as you go. **O(n) time, O(1) space.**",
  },
  {
    id: 'merge-intervals',
    title: 'Merge intervals',
    difficulty: 'Medium',
    tags: ['Sorting', 'Arrays'],
    lessons: ['merge-sort', 'insertion-sort'],
    fn: 'merge',
    description: `
Given an array of intervals \`[start, end]\`, merge all overlapping intervals and return the result **sorted by start**.

Intervals that touch, like \`[1, 4]\` and \`[4, 5]\`, count as overlapping.

**Example**

\`\`\`text
merge([[1,3],[2,6],[8,10],[15,18]]) → [[1,6],[8,10],[15,18]]
\`\`\`

The input is **not** necessarily sorted.
`,
    starter: `function merge(intervals) {
  // Your code here
}`,
    tests: [
      {
        args: [
          [
            [1, 3],
            [2, 6],
            [8, 10],
            [15, 18],
          ],
        ],
        expected: [
          [1, 6],
          [8, 10],
          [15, 18],
        ],
      },
      {
        args: [
          [
            [1, 4],
            [4, 5],
          ],
        ],
        expected: [[1, 5]],
      },
      {
        args: [
          [
            [4, 7],
            [1, 4],
          ],
        ],
        expected: [[1, 7]],
      },
      {
        args: [
          [
            [1, 4],
            [2, 3],
          ],
        ],
        expected: [[1, 4]],
        hidden: true,
      },
      { args: [[[1, 2]]], expected: [[1, 2]], hidden: true },
      {
        args: [
          [
            [5, 6],
            [1, 2],
            [3, 4],
          ],
        ],
        expected: [
          [1, 2],
          [3, 4],
          [5, 6],
        ],
        hidden: true,
      },
    ],
    hints: [
      'Sort the intervals by their start first.',
      'Then walk through them: if an interval starts before the last merged one ends, extend that one.',
      'Careful: [1,4] and [2,3] merge to [1,4], not [1,3].',
    ],
    solution: `function merge(intervals) {
  const sorted = intervals.map((x) => x.slice()).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [start, end] of sorted) {
    const last = out[out.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}`,
    explanation:
      'Sorting by start means overlaps can only happen with the most recently merged interval. **O(n log n)** for the sort, then a single O(n) pass.',
  },
  {
    id: 'product-except-self',
    title: 'Product of array except self',
    difficulty: 'Medium',
    tags: ['Arrays', 'Prefix sums'],
    lessons: ['dynamic-programming'],
    fn: 'productExceptSelf',
    description: `
Return an array \`answer\` where \`answer[i]\` is the product of every element of \`nums\` **except** \`nums[i]\`.

You **may not use division**, and it should run in O(n).

**Example**

\`\`\`text
productExceptSelf([1, 2, 3, 4]) → [24, 12, 8, 6]
\`\`\`
`,
    starter: `function productExceptSelf(nums) {
  // Your code here
}`,
    forbid: [{ pattern: /\//, message: 'Division is not allowed in this problem (no "/" operator).' }],
    tests: [
      { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { args: [[2, 3]], expected: [3, 2], hidden: true },
      { args: [[0, 0]], expected: [0, 0], hidden: true },
      { gen: () => [ints(50000, -2, 2)], hidden: true },
    ],
    hints: [
      'answer[i] = (product of everything to the left) × (product of everything to the right).',
      'Do one pass left-to-right for prefix products, and one pass right-to-left for suffix products.',
    ],
    solution: `function productExceptSelf(nums) {
  const n = nums.length;
  const answer = new Array(n).fill(1);
  let left = 1;
  for (let i = 0; i < n; i++) {
    answer[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = n - 1; i >= 0; i--) {
    answer[i] *= right;
    right *= nums[i];
  }
  return answer;
}`,
    explanation:
      'Each answer is a prefix product times a suffix product. Build prefixes in the output array, then multiply in suffixes on the way back. **O(n) time, O(1) extra space** (not counting the output).',
  },
  {
    id: 'number-of-islands',
    title: 'Number of islands',
    difficulty: 'Medium',
    tags: ['Graphs', 'BFS', 'DFS'],
    lessons: ['bfs', 'dfs'],
    fn: 'numIslands',
    description: `
\`grid\` is a 2D array of \`1\` (land) and \`0\` (water). An **island** is a group of land cells connected up, down, left or right. Count the islands.

**Example**

\`\`\`text
[[1,1,0,0,0],
 [1,1,0,0,0],
 [0,0,1,0,0],
 [0,0,0,1,1]]  → 3
\`\`\`
`,
    starter: `function numIslands(grid) {
  // Your code here
}`,
    tests: [
      {
        args: [
          [
            [1, 1, 1, 1, 0],
            [1, 1, 0, 1, 0],
            [1, 1, 0, 0, 0],
            [0, 0, 0, 0, 0],
          ],
        ],
        expected: 1,
      },
      {
        args: [
          [
            [1, 1, 0, 0, 0],
            [1, 1, 0, 0, 0],
            [0, 0, 1, 0, 0],
            [0, 0, 0, 1, 1],
          ],
        ],
        expected: 3,
      },
      { args: [[[0]]], expected: 0 },
      { args: [[[1, 0, 1, 0, 1]]], expected: 3, hidden: true },
      { args: [[[1], [1], [0], [1]]], expected: 2, hidden: true },
      {
        gen: () => [Array.from({ length: 200 }, (_, i) => Array.from({ length: 200 }, (_, j) => (i % 4 < 2 && j % 4 < 2 ? 1 : 0)))],
        expected: 2500,
        hidden: true,
      },
    ],
    hints: [
      "Scan every cell. When you find unvisited land, that's a new island.",
      'Then flood-fill (BFS or DFS) from it to mark the whole island as visited.',
      'You can mark visited cells by setting them to 0, or use a separate visited grid.',
    ],
    solution: `function numIslands(grid) {
  const rows = grid.length, cols = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1 || seen[r][c]) continue;
      count++;
      const stack = [[r, c]];
      seen[r][c] = true;
      while (stack.length) {
        const [y, x] = stack.pop();
        for (const [dy, dx] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const ny = y + dy, nx = x + dx;
          if (ny >= 0 && nx >= 0 && ny < rows && nx < cols && grid[ny][nx] === 1 && !seen[ny][nx]) {
            seen[ny][nx] = true;
            stack.push([ny, nx]);
          }
        }
      }
    }
  }
  return count;
}`,
    explanation:
      'Each new unvisited land cell starts an island; a DFS (or BFS) flood fill then marks the rest of it. Every cell is visited once: **O(rows × cols)**.',
  },
  {
    id: 'shortest-path-grid',
    title: 'Shortest path in a grid',
    difficulty: 'Medium',
    tags: ['Graphs', 'BFS'],
    lessons: ['bfs', 'a-star'],
    fn: 'shortestPath',
    description: `
\`grid\` contains \`0\` (open) and \`1\` (wall). Starting at the top-left cell, return the **fewest moves** needed to reach the bottom-right cell, moving up, down, left or right through open cells. Return \`-1\` if it can't be reached, including when the start or end is a wall.

**Example**

\`\`\`text
[[0,0,0],
 [1,1,0],
 [0,0,0]]  → 4
\`\`\`
`,
    starter: `function shortestPath(grid) {
  // Your code here
}`,
    tests: [
      {
        args: [
          [
            [0, 0, 0],
            [1, 1, 0],
            [0, 0, 0],
          ],
        ],
        expected: 4,
      },
      {
        args: [
          [
            [0, 1],
            [1, 0],
          ],
        ],
        expected: -1,
      },
      { args: [[[0]]], expected: 0 },
      {
        args: [
          [
            [1, 0],
            [0, 0],
          ],
        ],
        expected: -1,
        hidden: true,
      },
      {
        args: [
          [
            [0, 0, 0, 0],
            [1, 1, 1, 0],
            [0, 0, 0, 0],
            [0, 1, 1, 1],
            [0, 0, 0, 0],
          ],
        ],
        expected: 13,
        hidden: true,
      },
      { gen: () => [Array.from({ length: 300 }, () => Array(300).fill(0))], expected: 598, hidden: true },
    ],
    hints: [
      'Every move costs the same, so BFS finds the shortest route.',
      'Store the distance with each cell in the queue, or process the queue level by level.',
      'Use an index pointer instead of queue.shift() to keep it O(1) per pop.',
    ],
    solution: `function shortestPath(grid) {
  const rows = grid.length, cols = grid[0].length;
  if (grid[0][0] === 1 || grid[rows - 1][cols - 1] === 1) return -1;
  const dist = grid.map((row) => row.map(() => -1));
  dist[0][0] = 0;
  const queue = [[0, 0]];
  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head];
    if (r === rows - 1 && c === cols - 1) return dist[r][c];
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && grid[nr][nc] === 0 && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        queue.push([nr, nc]);
      }
    }
  }
  return -1;
}`,
    explanation:
      'BFS from the start: cells come off the queue in order of distance, so the first time the goal is dequeued its distance is the minimum. **O(rows × cols).**',
  },
  {
    id: 'kth-largest',
    title: 'Kth largest element',
    difficulty: 'Medium',
    tags: ['Heap', 'Sorting', 'Quickselect'],
    lessons: ['heap-sort', 'quick-sort'],
    fn: 'findKthLargest',
    description: `
Return the \`k\`th largest element of \`nums\` (in sorted order, not the kth distinct value).

**Example**

\`\`\`text
findKthLargest([3, 2, 1, 5, 6, 4], 2)          → 5
findKthLargest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4) → 4
\`\`\`

Sorting works, but can you beat O(n log n)? Try a min-heap of size k, or **quickselect**.
`,
    starter: `function findKthLargest(nums, k) {
  // Your code here
}`,
    tests: [
      { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
      { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4 },
      { args: [[1], 1], expected: 1 },
      { args: [[2, 1], 2], expected: 1, hidden: true },
      { gen: () => [ints(100000, -10000, 10000), 500], hidden: true },
    ],
    hints: [
      'Simplest: sort descending and take index k − 1.',
      'Quickselect: partition like quick sort, but only recurse into the side that contains position n − k.',
    ],
    solution: `function findKthLargest(nums, k) {
  const a = nums.slice();
  const target = a.length - k; // index in ascending order
  let lo = 0, hi = a.length - 1;
  while (true) {
    // random pivot avoids the O(n²) worst case
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    [a[p], a[hi]] = [a[hi], a[p]];
    let i = lo;
    for (let j = lo; j < hi; j++) {
      if (a[j] < a[hi]) { [a[i], a[j]] = [a[j], a[i]]; i++; }
    }
    [a[i], a[hi]] = [a[hi], a[i]];
    if (i === target) return a[i];
    if (i < target) lo = i + 1;
    else hi = i - 1;
  }
}`,
    explanation:
      '**Quickselect** partitions around a pivot like quick sort, but only continues into the side containing the answer. With random pivots that is **O(n) on average** (n + n/2 + n/4 + …). A size-k min-heap gives O(n log k), and sorting gives O(n log n).',
  },
  {
    id: 'sort-array',
    title: 'Sort an array (no built-ins)',
    difficulty: 'Medium',
    tags: ['Sorting'],
    lessons: ['merge-sort', 'quick-sort', 'heap-sort'],
    fn: 'sortArray',
    forbid: [{ pattern: /\.sort\s*\(/, message: 'Write your own sort: Array.prototype.sort is not allowed here.' }],
    description: `
Return \`nums\` sorted in ascending order **without** using \`Array.prototype.sort\`.

One hidden test has **60,000** numbers. An O(n²) sort like bubble sort will take billions of steps and hit the time limit. Use one of the O(n log n) sorts from the lessons.
`,
    starter: `function sortArray(nums) {
  // Your code here
}`,
    tests: [
      { args: [[5, 2, 3, 1]], expected: [1, 2, 3, 5] },
      { args: [[5, 1, 1, 2, 0, 0]], expected: [0, 0, 1, 1, 2, 5] },
      { args: [[]], expected: [] },
      { args: [[-4, 10, -4, 3]], expected: [-4, -4, 3, 10], hidden: true },
      { gen: () => [ints(60000, -50000, 50000)], hidden: true },
    ],
    hints: [
      'Merge sort is the easiest O(n log n) sort to get right: split, sort halves, merge.',
      "If you pick quick sort, use a random pivot so sorted input doesn't hit O(n²).",
    ],
    solution: `function sortArray(nums) {
  if (nums.length <= 1) return nums.slice();
  const mid = nums.length >> 1;
  const left = sortArray(nums.slice(0, mid));
  const right = sortArray(nums.slice(mid));
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    out.push(left[i] <= right[j] ? left[i++] : right[j++]);
  }
  while (i < left.length) out.push(left[i++]);
  while (j < right.length) out.push(right[j++]);
  return out;
}`,
    explanation: 'Merge sort guarantees **O(n log n)** whatever the input, at the cost of O(n) extra memory. Heap sort would also work in O(1) extra space.',
  },
  {
    id: 'longest-common-subsequence',
    title: 'Longest common subsequence',
    difficulty: 'Medium',
    tags: ['Dynamic programming', 'Strings'],
    lessons: ['dynamic-programming'],
    fn: 'longestCommonSubsequence',
    description: `
Return the **length** of the longest common subsequence of two strings. A subsequence keeps characters in order but can skip some.

**Example**

\`\`\`text
longestCommonSubsequence("abcde", "ace") → 3   ("ace")
longestCommonSubsequence("abc", "def")   → 0
\`\`\`

The Dynamic programming lesson animates exactly this table.
`,
    starter: `function longestCommonSubsequence(a, b) {
  // Your code here
}`,
    tests: [
      { args: ['abcde', 'ace'], expected: 3 },
      { args: ['abc', 'abc'], expected: 3 },
      { args: ['abc', 'def'], expected: 0 },
      { args: ['ABCBDAB', 'BDCABA'], expected: 4, hidden: true },
      { gen: () => ['ab'.repeat(500), 'ba'.repeat(500)], hidden: true },
    ],
    hints: [
      'T[i][j] = LCS length of the first i chars of a and the first j chars of b.',
      'If the characters match, take the diagonal + 1. Otherwise take the max of above and left.',
    ],
    solution: `function longestCommonSubsequence(a, b) {
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    prev = cur;
  }
  return prev[b.length];
}`,
    explanation: 'The DP table from the lesson. Each row only depends on the previous row, so two rows are enough: **O(m·n) time, O(n) space.**',
  },
  {
    id: 'coin-change',
    title: 'Coin change',
    difficulty: 'Medium',
    tags: ['Dynamic programming'],
    lessons: ['dynamic-programming', 'bfs'],
    fn: 'coinChange',
    description: `
Given coin values \`coins\` (you have unlimited coins of each) and an \`amount\`, return the **fewest coins** that add up to the amount, or \`-1\` if it's impossible.

**Example**

\`\`\`text
coinChange([1, 2, 5], 11) → 3   (5 + 5 + 1)
coinChange([2], 3)        → -1
\`\`\`

> [!warn] Greedy fails
> Always taking the biggest coin doesn't work. With coins [1, 3, 4] and amount 6, greedy picks 4+1+1 (3 coins), but 3+3 is only 2.
`,
    starter: `function coinChange(coins, amount) {
  // Your code here
}`,
    tests: [
      { args: [[1, 2, 5], 11], expected: 3 },
      { args: [[2], 3], expected: -1 },
      { args: [[1], 0], expected: 0 },
      { args: [[1, 3, 4], 6], expected: 2, hidden: true },
      { args: [[186, 419, 83, 408], 6249], expected: 20, hidden: true },
      { args: [[7, 13], 1000], hidden: true },
    ],
    hints: [
      'Let best[x] = fewest coins to make amount x. best[0] = 0.',
      'best[x] = 1 + min(best[x − c]) over every coin c ≤ x.',
      'Fill best[] from 0 up to amount.',
    ],
    solution: `function coinChange(coins, amount) {
  const best = new Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (let x = 1; x <= amount; x++) {
    for (const c of coins) {
      if (c <= x && best[x - c] + 1 < best[x]) best[x] = best[x - c] + 1;
    }
  }
  return best[amount] === Infinity ? -1 : best[amount];
}`,
    explanation:
      "Bottom-up DP over amounts: the best way to make x is one coin plus the best way to make what's left. **O(amount × coins) time, O(amount) space.**",
  },
  {
    id: 'network-delay',
    title: 'Network delay time',
    difficulty: 'Hard',
    tags: ['Graphs', 'Dijkstra', 'Heap'],
    lessons: ['dijkstra', 'heap-sort'],
    fn: 'networkDelayTime',
    description: `
There are \`n\` network nodes labelled \`1\` to \`n\`. \`times[i] = [u, v, w]\` means a signal takes \`w\` milliseconds to travel **from u to v** (one-way).

A signal is sent from node \`k\`. Return how long it takes for **all** nodes to receive it, or \`-1\` if some node never does.

**Example**

\`\`\`text
networkDelayTime([[2,1,1],[2,3,1],[3,4,1]], 4, 2) → 2
\`\`\`
`,
    starter: `function networkDelayTime(times, n, k) {
  // Your code here
}`,
    tests: [
      {
        args: [
          [
            [2, 1, 1],
            [2, 3, 1],
            [3, 4, 1],
          ],
          4,
          2,
        ],
        expected: 2,
      },
      { args: [[[1, 2, 1]], 2, 1], expected: 1 },
      { args: [[[1, 2, 1]], 2, 2], expected: -1 },
      {
        args: [
          [
            [1, 2, 5],
            [1, 3, 1],
            [3, 2, 1],
          ],
          3,
          1,
        ],
        expected: 2,
        hidden: true,
      },
      {
        args: [
          [
            [1, 2, 1],
            [2, 3, 2],
            [1, 3, 4],
          ],
          3,
          1,
        ],
        expected: 3,
        hidden: true,
      },
      {
        gen: () => {
          const n = 2000;
          const times = [];
          for (let i = 1; i < n; i++) times.push([i, i + 1, 1 + (i % 7)]);
          for (let i = 0; i < 6000; i++) times.push([1 + ((i * 37) % n), 1 + ((i * 91) % n), 50 + (i % 13)]);
          return [times, n, 1];
        },
        hidden: true,
      },
    ],
    hints: [
      'This is single-source shortest paths with non-negative weights: Dijkstra.',
      'The answer is the largest of all the shortest distances, or −1 if any is infinite.',
      'A simple O(n²) Dijkstra without a heap is fine for these sizes.',
    ],
    solution: `function networkDelayTime(times, n, k) {
  const graph = Array.from({ length: n + 1 }, () => []);
  for (const [u, v, w] of times) graph[u].push([v, w]);
  const dist = new Array(n + 1).fill(Infinity);
  const done = new Array(n + 1).fill(false);
  dist[k] = 0;
  for (let round = 0; round < n; round++) {
    // pick the closest unsettled node (O(n) scan instead of a heap)
    let u = -1;
    for (let v = 1; v <= n; v++) {
      if (!done[v] && (u === -1 || dist[v] < dist[u])) u = v;
    }
    if (dist[u] === Infinity) break;
    done[u] = true;
    for (const [v, w] of graph[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  let worst = 0;
  for (let v = 1; v <= n; v++) worst = Math.max(worst, dist[v]);
  return worst === Infinity ? -1 : worst;
}`,
    explanation:
      'Run Dijkstra from k; the signal reaches everything when the **farthest** node gets it, so the answer is the maximum shortest distance. This version scans for the minimum in O(n), giving **O(n² + E)**. With a binary heap it is O((n + E) log n).',
  },
  {
    id: 'edit-distance',
    title: 'Edit distance',
    difficulty: 'Hard',
    tags: ['Dynamic programming', 'Strings'],
    lessons: ['dynamic-programming'],
    fn: 'minDistance',
    description: `
Return the minimum number of single-character **insertions, deletions or replacements** needed to turn \`a\` into \`b\`. This is the *Levenshtein distance*, used by spell checkers.

**Example**

\`\`\`text
minDistance("horse", "ros") → 3
  horse → rorse (replace h with r)
  rorse → rose  (delete r)
  rose  → ros   (delete e)
\`\`\`
`,
    starter: `function minDistance(a, b) {
  // Your code here
}`,
    tests: [
      { args: ['horse', 'ros'], expected: 3 },
      { args: ['intention', 'execution'], expected: 5 },
      { args: ['', 'abc'], expected: 3 },
      { args: ['same', 'same'], expected: 0, hidden: true },
      { args: ['kitten', 'sitting'], expected: 3, hidden: true },
      { gen: () => ['algorithm'.repeat(60), 'logarithm'.repeat(60)], hidden: true },
    ],
    hints: [
      'D[i][j] = edits to turn the first i chars of a into the first j chars of b.',
      'Base cases: D[i][0] = i (delete everything), D[0][j] = j (insert everything).',
      'If a[i−1] = b[j−1], D[i][j] = D[i−1][j−1]. Otherwise 1 + min(replace, delete, insert).',
    ],
    solution: `function minDistance(a, b) {
  const D = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      D[i][j] = a[i - 1] === b[j - 1]
        ? D[i - 1][j - 1]
        : 1 + Math.min(D[i - 1][j - 1], D[i - 1][j], D[i][j - 1]);
    }
  }
  return D[a.length][b.length];
}`,
    explanation:
      'Same table shape as LCS. Each cell takes the cheapest of replace (diagonal), delete (above) or insert (left), or free if the characters already match. **O(m·n) time and space.**',
  },
];

export const problemById = new Map(PROBLEMS.map((p) => [p.id, p]));

export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

/** Materialise test inputs (running any `gen` functions) and fill in expected outputs from the reference solution. */
export function resolveTests(problem) {
  if (problem._resolved) return problem._resolved;
  const reference = compile(problem.solution, problem.fn);
  problem._resolved = problem.tests.map((t, i) => {
    const args = t.gen ? t.gen() : t.args;
    const expected = 'expected' in t ? t.expected : reference(...structuredClone(args));
    return { index: i, args, expected, hidden: Boolean(t.hidden) };
  });
  return problem._resolved;
}

export function compile(code, fnName) {
  // eslint-disable-next-line no-new-func
  return new Function(`${code}\nreturn ${fnName};`)();
}

/** The same problem for everyone on a given day. */
export function dailyProblem(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return PROBLEMS[day % PROBLEMS.length];
}
