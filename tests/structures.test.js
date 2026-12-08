import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGrid, bfs, dfs, dijkstra, astar, generateMaze, randomWalls, randomWeights, neighbours, CELL } from '../js/algorithms/graphs.js';
import { MinHeap } from '../js/algorithms/heap.js';
import { BST, layoutTree, BST_PSEUDO } from '../js/algorithms/bst.js';
import { HashTable, simpleHash, explainHash, parseKey } from '../js/algorithms/hashing.js';
import { bracketFrames, isBalanced } from '../js/algorithms/stack.js';
import { lcs, lcsFrames } from '../js/algorithms/dp.js';
import { rng } from '../js/algorithms/trace.js';

test('min-heap pops in priority order, ties in insertion order', () => {
  const heap = new MinHeap();
  [
    [5, 'e'],
    [1, 'a'],
    [3, 'c'],
    [1, 'b'],
    [4, 'd'],
  ].forEach(([p, v]) => heap.push(v, p));
  const out = [];
  while (heap.size) out.push(heap.pop().value);
  assert.deepEqual(out, ['a', 'b', 'c', 'd', 'e']);
});

test('BFS finds a shortest path on an open grid', () => {
  const g = createGrid(5, 9);
  g.start = 0;
  g.end = 4 * 9 + 8;
  const t = bfs(g);
  assert.equal(t.path.length - 1, 4 + 8); // Manhattan distance
});

test('BFS, Dijkstra and A* agree on path length without weights', () => {
  for (let seed = 1; seed < 15; seed++) {
    const g = randomWalls(createGrid(15, 25), 0.25, seed);
    const a = bfs(g).path;
    const b = dijkstra(g).path;
    const c = astar(g).path;
    assert.equal(a?.length, b?.length);
    assert.equal(b?.length, c?.length);
  }
});

test('Dijkstra and A* find the same cheapest cost with weights', () => {
  for (let seed = 1; seed < 15; seed++) {
    const g = randomWeights(createGrid(15, 25), 0.35, seed);
    const d = dijkstra(g);
    const a = astar(g);
    const costOf = (t) => t.frames[t.frames.length - 1].pathCost;
    assert.equal(costOf(d), costOf(a));
    assert.ok(a.visited <= d.visited, 'A* should explore no more than Dijkstra');
  }
});

test('DFS finds a path but reports no path when walled off', () => {
  const g = createGrid(7, 7);
  g.start = 0;
  g.end = 48;
  assert.ok(dfs(g).path);
  for (let r = 0; r < 7; r++) g.walls[r * 7 + 3] = 1;
  const t = dfs(g);
  assert.equal(t.path, undefined);
  assert.equal(t.frames[t.frames.length - 1].noPath, true);
});

test('generated mazes are solvable and start/end are open', () => {
  for (let seed = 1; seed < 10; seed++) {
    const g = generateMaze(createGrid(21, 45), seed);
    assert.equal(g.walls[g.start], 0);
    assert.equal(g.walls[g.end], 0);
    assert.ok(bfs(g).path, `maze ${seed} unsolvable`);
  }
});

test('neighbours never include walls or go off the grid', () => {
  const g = createGrid(3, 3);
  g.walls[1] = 1;
  assert.deepEqual(neighbours(g, 0), [3]);
  assert.deepEqual(neighbours(g, 4).sort(), [3, 5, 7]);
});

test('frames contain current/path states', () => {
  const g = createGrid(5, 5);
  g.start = 0;
  g.end = 24;
  const frames = bfs(g).frames;
  assert.ok(frames.some((f) => f.cells.includes(CELL.CURRENT)));
  assert.ok(frames[frames.length - 1].cells.includes(CELL.PATH));
});

test('BST insert/search/delete keeps in-order sorted', () => {
  const r = rng(3);
  const tree = new BST();
  const values = new Set();
  for (let i = 0; i < 40; i++) {
    const v = Math.floor(r() * 60);
    tree.insert(v);
    values.add(v);
  }
  assert.deepEqual(
    tree.inorder(),
    [...values].sort((a, b) => a - b),
  );
  for (const v of [...values].slice(0, 15)) {
    tree.delete(v);
    values.delete(v);
    assert.deepEqual(
      tree.inorder(),
      [...values].sort((a, b) => a - b),
    );
  }
});

test('BST search frames end in found / not found', () => {
  const tree = new BST([50, 30, 70, 20, 40]);
  assert.match(tree.search(40).at(-1).message, /Found 40/);
  assert.match(tree.search(45).at(-1).message, /not in the tree/);
  for (const f of tree.search(20)) assert.ok(f.line < BST_PSEUDO.length);
});

test('BST delete of a node with two children uses the successor', () => {
  const tree = new BST([50, 30, 70, 60, 80, 65]);
  tree.delete(50);
  const root = tree.nodes.get(tree.root);
  assert.equal(root.value, 60);
  assert.deepEqual(tree.inorder(), [30, 60, 65, 70, 80]);
});

test('traversal orders', () => {
  const tree = new BST([4, 2, 6, 1, 3, 5, 7]);
  const out = (o) => tree.traverse(o).at(-1).output;
  assert.deepEqual(out('in'), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(out('pre'), [4, 2, 1, 3, 6, 5, 7]);
  assert.deepEqual(out('post'), [1, 3, 2, 5, 7, 6, 4]);
  assert.deepEqual(out('level'), [4, 2, 6, 1, 3, 5, 7]);
});

test('tree layout puts nodes in sorted order left to right', () => {
  const tree = new BST([4, 2, 6, 1, 3]);
  const { pos, width, depth } = layoutTree(tree.snapshot());
  const xs = [...tree.nodes.values()].sort((a, b) => a.value - b.value).map((n) => pos.get(n.id).x);
  assert.deepEqual(xs, [0, 1, 2, 3, 4]);
  assert.equal(width, 5);
  assert.equal(depth, 3);
});

test('hash table insert, search, delete and collisions', () => {
  const t = new HashTable(5);
  t.insert(7);
  t.insert(12); // 12 mod 5 = 2, same as 7
  assert.deepEqual(t.buckets[2], [7, 12]);
  assert.match(t.insert(12).at(-1).message, /already stored/);
  assert.match(t.search(12).at(-1).message, /Found/);
  assert.match(t.search(17).at(-1).message, /isn't in the table/);
  t.delete(7);
  assert.deepEqual(t.buckets[2], [12]);
  assert.equal(t.size, 1);
});

test('string hash is the sum of char codes', () => {
  assert.equal(simpleHash('ab'), 97 + 98);
  assert.equal(explainHash('ab', 7).bucket, (97 + 98) % 7);
  assert.equal(parseKey(' 42 '), 42);
  assert.equal(parseKey('cat'), 'cat');
  assert.equal(parseKey('  '), null);
});

test('bracket matching', () => {
  assert.equal(isBalanced('{[()()]}'), true);
  assert.equal(isBalanced('a(b)c'), true);
  assert.equal(isBalanced('([)]'), false);
  assert.equal(isBalanced('(('), false);
  assert.equal(isBalanced(')'), false);
  assert.equal(isBalanced(''), true);
  const frames = bracketFrames('(]');
  assert.equal(frames.at(-1).status, 'fail');
});

test('LCS finds a longest common subsequence', () => {
  assert.equal(lcs('ABCBDAB', 'BDCABA').length, 4);
  const isSub = (sub, s) => {
    let i = 0;
    for (const ch of s) if (ch === sub[i]) i++;
    return i === sub.length;
  };
  const r = lcs('dynamic', 'program');
  assert.equal(r.length, 2);
  assert.ok(isSub(r, 'dynamic') && isSub(r, 'program'));
  assert.equal(lcs('abc', 'xyz'), '');
  assert.equal(lcs('same', 'same'), 'same');
  const frames = lcsFrames('AB', 'B');
  assert.equal(frames.at(-1).table[2][1], 1);
});
