// Path-finding on a grid: BFS, DFS, Dijkstra and A*.
//
// The grid is a flat array of cells (index = row * cols + col). Walls block
// movement; "weight" cells cost WEIGHT_COST to enter instead of 1, which is
// what makes the difference between BFS and Dijkstra visible.
//
// Frames store a Uint8Array snapshot of cell states, so any frame can be drawn
// on its own (needed for stepping backwards).

import { MinHeap } from './heap.js';
import { rng } from './trace.js';

export const WEIGHT_COST = 5;

export const CELL = { EMPTY: 0, FRONTIER: 1, VISITED: 2, PATH: 3, CURRENT: 4 };

export function createGrid(rows, cols) {
  return {
    rows,
    cols,
    walls: new Uint8Array(rows * cols),
    weights: new Uint8Array(rows * cols),
    start: Math.floor(rows / 2) * cols + Math.floor(cols / 5),
    end: Math.floor(rows / 2) * cols + Math.floor((cols * 4) / 5),
  };
}

export function neighbours(grid, cell) {
  const { rows, cols } = grid;
  const r = Math.floor(cell / cols);
  const c = cell % cols;
  const out = [];
  // Up, right, down, left: a fixed order keeps the animations predictable.
  if (r > 0) out.push(cell - cols);
  if (c < cols - 1) out.push(cell + 1);
  if (r < rows - 1) out.push(cell + cols);
  if (c > 0) out.push(cell - 1);
  return out.filter((n) => !grid.walls[n]);
}

export function cost(grid, cell) {
  return grid.weights[cell] ? WEIGHT_COST : 1;
}

export function manhattan(grid, a, b) {
  const { cols } = grid;
  return Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) + Math.abs((a % cols) - (b % cols));
}

class GridTrace {
  constructor(grid) {
    this.grid = grid;
    this.state = new Uint8Array(grid.rows * grid.cols);
    this.frames = [];
    this.visited = 0;
  }

  snap(line, message, extra = {}) {
    this.frames.push({ cells: this.state.slice(), line, message, visited: this.visited, ...extra });
  }

  /** Reveal the path one cell at a time, then return it. */
  tracePath(parent, end, line) {
    const path = [];
    for (let c = end; c !== -1; c = parent[c]) path.push(c);
    path.reverse();
    let total = 0;
    for (const [i, cell] of path.entries()) {
      if (i > 0) total += cost(this.grid, cell);
      this.state[cell] = CELL.PATH;
      if (i % 2 === 0 || i === path.length - 1) {
        this.snap(line, `Following parent links back from the goal… ${i + 1}/${path.length}`, { pathLength: i + 1, pathCost: total });
      }
    }
    this.snap(-1, `Path found: ${path.length - 1} steps, total cost ${total}. ${this.visited} cells were explored.`, {
      pathLength: path.length,
      pathCost: total,
      done: true,
    });
    return path;
  }

  noPath(line) {
    this.snap(line, `Every reachable cell was explored (${this.visited}) and the goal was never reached. There is no path.`, { done: true, noPath: true });
  }
}

// ---- BFS ---------------------------------------------------------------------------

export const BFS_PSEUDO = [
  'procedure BFS(start, goal)',
  '  queue ← [start];  mark start as seen',
  '  while queue is not empty',
  '    node ← queue.dequeue()',
  '    if node = goal: return path',
  '    for each neighbour n of node',
  '      if n is not seen',
  '        mark n as seen;  parent[n] ← node',
  '        queue.enqueue(n)',
  '  return "no path"',
];

export function bfs(grid) {
  const t = new GridTrace(grid);
  const parent = new Int32Array(grid.rows * grid.cols).fill(-1);
  const seen = new Uint8Array(grid.rows * grid.cols);
  const queue = [grid.start];
  let head = 0;
  seen[grid.start] = 1;
  t.state[grid.start] = CELL.FRONTIER;
  t.snap(1, 'Put the start cell in the queue.', { frontier: 1 });

  while (head < queue.length) {
    const node = queue[head++];
    t.state[node] = CELL.CURRENT;
    t.visited++;
    if (node === grid.end) {
      t.state[node] = CELL.VISITED;
      t.snap(4, 'Dequeued the goal!');
      t.path = t.tracePath(parent, node, 4);
      return t;
    }
    let added = 0;
    for (const n of neighbours(grid, node)) {
      if (seen[n]) continue;
      seen[n] = 1;
      parent[n] = node;
      queue.push(n);
      t.state[n] = CELL.FRONTIER;
      added++;
    }
    t.snap(
      added ? 8 : 6,
      `Visit a cell at distance ${depth(parent, node)}. ${added ? `Queue ${added} new neighbour${added > 1 ? 's' : ''}.` : 'No new neighbours.'}`,
      {
        frontier: queue.length - head,
        current: node,
      },
    );
    t.state[node] = CELL.VISITED;
  }
  t.noPath(9);
  return t;
}

function depth(parent, node) {
  let d = 0;
  while (parent[node] !== -1) {
    node = parent[node];
    d++;
  }
  return d;
}

// ---- DFS ---------------------------------------------------------------------------

export const DFS_PSEUDO = [
  'procedure DFS(start, goal)',
  '  stack ← [start]',
  '  while stack is not empty',
  '    node ← stack.pop()',
  '    if node was visited: continue',
  '    mark node as visited',
  '    if node = goal: return path',
  '    for each neighbour n of node',
  '      if n is not visited',
  '        parent[n] ← node;  stack.push(n)',
  '  return "no path"',
];

export function dfs(grid) {
  const t = new GridTrace(grid);
  const parent = new Int32Array(grid.rows * grid.cols).fill(-1);
  const visited = new Uint8Array(grid.rows * grid.cols);
  const stack = [grid.start];
  t.state[grid.start] = CELL.FRONTIER;
  t.snap(1, 'Push the start cell onto the stack.', { frontier: 1 });

  while (stack.length) {
    const node = stack.pop();
    if (visited[node]) continue;
    visited[node] = 1;
    t.visited++;
    t.state[node] = CELL.CURRENT;
    if (node === grid.end) {
      t.state[node] = CELL.VISITED;
      t.snap(6, 'Popped the goal!');
      t.path = t.tracePath(parent, node, 6);
      return t;
    }
    // Push in reverse so the first neighbour (up) is explored first.
    const ns = neighbours(grid, node).filter((n) => !visited[n]);
    for (const n of ns.reverse()) {
      parent[n] = node;
      stack.push(n);
      t.state[n] = CELL.FRONTIER;
    }
    t.snap(9, `Go as deep as possible. ${stack.length} cell${stack.length === 1 ? '' : 's'} waiting on the stack.`, { frontier: stack.length, current: node });
    t.state[node] = CELL.VISITED;
  }
  t.noPath(10);
  return t;
}

// ---- Dijkstra & A* (shared) ----------------------------------------------------------

export const DIJKSTRA_PSEUDO = [
  'procedure Dijkstra(start, goal)',
  '  dist[start] ← 0;  push start with priority 0',
  '  while the priority queue is not empty',
  '    node ← pop the cell with the smallest dist',
  '    if node = goal: return path',
  '    for each neighbour n of node',
  '      d ← dist[node] + cost(n)',
  '      if d < dist[n]',
  '        dist[n] ← d;  parent[n] ← node',
  '        push n with priority d',
  '  return "no path"',
];

export const ASTAR_PSEUDO = [
  'procedure AStar(start, goal)',
  '  g[start] ← 0;  push start with priority h(start)',
  '  while the priority queue is not empty',
  '    node ← pop the cell with the smallest f = g + h',
  '    if node = goal: return path',
  '    for each neighbour n of node',
  '      d ← g[node] + cost(n)',
  '      if d < g[n]',
  '        g[n] ← d;  parent[n] ← node',
  '        push n with priority d + h(n)   ▹ h = Manhattan distance',
  '  return "no path"',
];

function bestFirst(grid, useHeuristic) {
  const t = new GridTrace(grid);
  const size = grid.rows * grid.cols;
  const dist = new Float64Array(size).fill(Infinity);
  const parent = new Int32Array(size).fill(-1);
  const done = new Uint8Array(size);
  const h = (c) => (useHeuristic ? manhattan(grid, c, grid.end) : 0);
  const pq = new MinHeap();

  dist[grid.start] = 0;
  pq.push(grid.start, h(grid.start));
  t.state[grid.start] = CELL.FRONTIER;
  t.snap(1, useHeuristic ? 'Start with g = 0. The heuristic h is the Manhattan distance to the goal.' : 'Start has distance 0; everything else is ∞.', {
    frontier: 1,
  });

  while (pq.size) {
    const { value: node } = pq.pop();
    if (done[node]) continue; // stale entry: we already found a shorter way here
    done[node] = 1;
    t.visited++;
    t.state[node] = CELL.CURRENT;
    if (node === grid.end) {
      t.state[node] = CELL.VISITED;
      t.snap(4, `Reached the goal with total cost ${dist[node]}.`);
      t.path = t.tracePath(parent, node, 4);
      return t;
    }
    let improved = 0;
    for (const n of neighbours(grid, node)) {
      if (done[n]) continue;
      const d = dist[node] + cost(grid, n);
      if (d < dist[n]) {
        dist[n] = d;
        parent[n] = node;
        pq.push(n, d + h(n));
        t.state[n] = CELL.FRONTIER;
        improved++;
      }
    }
    const label = useHeuristic ? `g = ${dist[node]}, h = ${h(node)}, f = ${dist[node] + h(node)}` : `distance ${dist[node]}`;
    t.snap(improved ? 9 : 5, `Settle the closest cell (${label}). ${improved ? `Updated ${improved} neighbour${improved > 1 ? 's' : ''}.` : ''}`, {
      frontier: pq.size,
      current: node,
    });
    t.state[node] = CELL.VISITED;
  }
  t.noPath(10);
  return t;
}

export const dijkstra = (grid) => bestFirst(grid, false);
export const astar = (grid) => bestFirst(grid, true);

// ---- grid generators ------------------------------------------------------------------

/** Maze using a randomised depth-first search ("recursive backtracker"). */
export function generateMaze(grid, seed) {
  const random = rng(seed);
  const { rows, cols } = grid;
  grid.walls.fill(1);
  grid.weights.fill(0);
  const carve = (r, c) => (grid.walls[r * cols + c] = 0);
  const stack = [[1, 1]];
  carve(1, 1);
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const options = [
      [r - 2, c],
      [r, c + 2],
      [r + 2, c],
      [r, c - 2],
    ].filter(([nr, nc]) => nr > 0 && nc > 0 && nr < rows - 1 && nc < cols - 1 && grid.walls[nr * cols + nc]);
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nr, nc] = options[Math.floor(random() * options.length)];
    carve((r + nr) / 2, (c + nc) / 2);
    carve(nr, nc);
    stack.push([nr, nc]);
  }
  // Knock out a few extra walls so there is more than one route.
  for (let k = 0; k < (rows * cols) / 30; k++) {
    const r = 1 + Math.floor(random() * (rows - 2));
    const c = 1 + Math.floor(random() * (cols - 2));
    grid.walls[r * cols + c] = 0;
  }
  // Put start and end on open odd cells near the corners.
  grid.start = 1 * cols + 1;
  grid.end = (rows - 2 - ((rows - 3) % 2)) * cols + (cols - 2 - ((cols - 3) % 2));
  grid.walls[grid.start] = 0;
  grid.walls[grid.end] = 0;
  return grid;
}

export function randomWalls(grid, density = 0.28, seed) {
  const random = rng(seed);
  grid.weights.fill(0);
  for (let i = 0; i < grid.walls.length; i++) grid.walls[i] = random() < density ? 1 : 0;
  grid.walls[grid.start] = 0;
  grid.walls[grid.end] = 0;
  return grid;
}

export function randomWeights(grid, density = 0.3, seed) {
  const random = rng(seed);
  grid.walls.fill(0);
  for (let i = 0; i < grid.weights.length; i++) grid.weights[i] = random() < density ? 1 : 0;
  grid.weights[grid.start] = 0;
  grid.weights[grid.end] = 0;
  return grid;
}
