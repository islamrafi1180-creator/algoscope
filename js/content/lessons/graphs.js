import {
  bfs as runBfs,
  dfs as runDfs,
  dijkstra as runDijkstra,
  astar as runAstar,
  BFS_PSEUDO,
  DFS_PSEUDO,
  DIJKSTRA_PSEUDO,
  ASTAR_PSEUDO,
} from '../../algorithms/graphs.js';

const gridNote = `
> [!tip] How to use the grid
> Click and drag to draw walls. Drag the green start and red goal to move them. Switch to **Weight** to draw cells that cost 5 to cross instead of 1. Then press **Visualise**.
`;

export const bfs = {
  id: 'bfs',
  title: 'Breadth-first search',
  category: 'graphs',
  level: 'Intermediate',
  minutes: 9,
  summary: 'Explore in rings: everything 1 step away, then 2 steps, then 3…',
  visual: { type: 'grid', run: runBfs },
  pseudocode: BFS_PSEUDO,
  complexity: {
    rows: [
      ['Time', 'O(V + E)'],
      ['Space', 'O(V)'],
      ['Shortest path?', 'Yes, if all edges cost the same'],
    ],
  },
  body: `
## Graphs in one paragraph

A **graph** is a set of **vertices** (nodes) joined by **edges**. Road maps, social networks, web links, dependencies between modules: all graphs. Here, every grid cell is a vertex and it has an edge to each open neighbour (up, right, down, left).
${gridNote}
## The idea

BFS explores outward from the start in **layers**. First every cell 1 step away, then every cell 2 steps away, and so on, like ripples on a pond. Watch the blue frontier spread evenly in every direction.

The secret ingredient is a **queue** (first in, first out). New cells join the back and are processed from the front, so closer cells are always handled before farther ones.

## Why BFS finds the shortest path

Because it explores in order of distance, the **first time** BFS reaches the goal, it has reached it by a shortest route. Each cell remembers which cell discovered it (its *parent*), so the path can be rebuilt by following parents back from the goal.

> [!warn] Only for unweighted graphs
> BFS counts **steps**, not costs. Add some weights with the Weight tool and BFS will happily walk straight through them. For weighted graphs you need Dijkstra.

## Complexity

Every vertex is enqueued at most once and every edge is looked at once: **O(V + E)**. The queue can hold up to O(V) vertices.

## Where it's used

- Shortest paths in unweighted graphs (fewest moves in a puzzle, fewest hops in a network)
- "Degrees of separation" in social networks
- Web crawlers exploring links level by level
- Flood fill and finding connected regions (see the *Number of islands* problem)
`,
  code: `function bfs(graph, start, goal) {
  const queue = [start];
  const parent = new Map([[start, null]]);
  while (queue.length) {
    const node = queue.shift();
    if (node === goal) return buildPath(parent, goal);
    for (const next of graph[node]) {
      if (!parent.has(next)) {
        parent.set(next, node);
        queue.push(next);
      }
    }
  }
  return null; // no path
}

function buildPath(parent, goal) {
  const path = [];
  for (let n = goal; n !== null; n = parent.get(n)) path.push(n);
  return path.reverse();
}`,
  takeaways: ['A queue makes BFS explore in order of distance.', 'Finds shortest paths when every edge costs the same.', 'O(V + E) time.'],
  quiz: [
    {
      q: 'Which data structure drives BFS?',
      options: ['Stack', 'Queue', 'Priority queue', 'Hash table'],
      answer: 1,
      explain: 'First in, first out keeps closer nodes ahead of farther ones.',
    },
    {
      q: 'BFS finds the shortest path when…',
      options: ['Edges have different weights', 'All edges have the same cost', 'The graph is a tree only', 'Never'],
      answer: 1,
      explain: 'It minimises the number of edges, not the total weight.',
    },
    {
      q: 'How is the actual path recovered once the goal is found?',
      options: ['Run BFS backwards', 'Follow the parent links from the goal', 'Sort the visited cells', "It can't be"],
      answer: 1,
      explain: 'Each node stores who discovered it.',
    },
    {
      q: "What is BFS's time complexity on a graph with V vertices and E edges?",
      options: ['O(V)', 'O(E log V)', 'O(V + E)', 'O(V²)'],
      answer: 2,
      explain: 'Each vertex and each edge is processed once.',
    },
  ],
  problems: ['number-of-islands', 'shortest-path-grid'],
};

export const dfs = {
  id: 'dfs',
  title: 'Depth-first search',
  category: 'graphs',
  level: 'Intermediate',
  minutes: 8,
  summary: 'Go as deep as you can down one route, and only back up at a dead end.',
  visual: { type: 'grid', run: runDfs },
  pseudocode: DFS_PSEUDO,
  complexity: {
    rows: [
      ['Time', 'O(V + E)'],
      ['Space', 'O(V)'],
      ['Shortest path?', 'No'],
    ],
  },
  body: `
## The idea

DFS is how you'd explore a maze with no map: keep walking forward, and only turn back when you hit a dead end. Then take the most recent junction you haven't fully explored.

It uses a **stack** (last in, first out), either an explicit one like here or the call stack in a recursive version. The most recently discovered cell is always explored next, so the search dives deep before it goes wide.
${gridNote}
## DFS vs BFS on the grid

Run both on the same grid and compare:

- **BFS** spreads out in an even circle and finds the shortest path.
- **DFS** snakes off in one direction and often finds a long, winding path. It does find *a* path if one exists, but not necessarily a good one.

## So why use DFS?

Because many problems aren't about shortest paths:

- **Is there any path at all?** (connectivity)
- **Cycle detection**, for example finding circular dependencies
- **Topological sort**: putting tasks in an order that respects dependencies
- **Maze generation.** The "Maze" button uses a randomised DFS to carve its corridors.
- **Backtracking** puzzles like Sudoku and N-Queens

DFS can also use less memory than BFS on wide graphs, since it only stores the current path plus unexplored siblings.

## Recursive version

\`\`\`js
function dfs(graph, node, seen = new Set()) {
  seen.add(node);
  for (const next of graph[node]) {
    if (!seen.has(next)) dfs(graph, next, seen);
  }
  return seen;
}
\`\`\`

> [!warn] Stack overflow
> On a very deep graph (a path of 100,000 nodes), the recursive version can blow the call stack. The iterative version with an explicit stack avoids that.
`,
  code: `function dfs(graph, start, goal) {
  const stack = [start];
  const parent = new Map([[start, null]]);
  const visited = new Set();
  while (stack.length) {
    const node = stack.pop();
    if (visited.has(node)) continue;
    visited.add(node);
    if (node === goal) return parent;
    for (const next of graph[node]) {
      if (!visited.has(next)) {
        parent.set(next, node);
        stack.push(next);
      }
    }
  }
  return null;
}`,
  takeaways: [
    'A stack (or recursion) makes DFS dive deep first.',
    'Finds a path if one exists, but not necessarily the shortest.',
    'Great for connectivity, cycles, topological sort and backtracking.',
  ],
  quiz: [
    {
      q: 'Which data structure does iterative DFS use?',
      options: ['Queue', 'Stack', 'Heap', 'Array sorted by distance'],
      answer: 1,
      explain: 'Last in, first out means the newest cell is explored next.',
    },
    { q: 'Does DFS guarantee the shortest path?', options: ['Yes', 'No'], answer: 1, explain: 'It takes whichever route it dives into first.' },
    {
      q: 'Which task suits DFS better than BFS?',
      options: ['Fewest moves in a puzzle', 'Detecting a cycle in dependencies', 'Shortest route on a map', 'Nearest neighbour'],
      answer: 1,
      explain: 'DFS naturally tracks the current path, which makes cycles easy to spot.',
    },
    {
      q: 'What can go wrong with recursive DFS on a huge graph?',
      options: ['It returns the wrong answer', 'Stack overflow', 'It becomes O(n²)', 'Nothing'],
      answer: 1,
      explain: 'Each recursive call uses call-stack space.',
    },
  ],
  problems: ['number-of-islands'],
};

export const dijkstra = {
  id: 'dijkstra',
  title: "Dijkstra's algorithm",
  category: 'graphs',
  level: 'Advanced',
  minutes: 11,
  summary: 'Always expand the closest unsettled node, so costs are never underestimated.',
  visual: { type: 'grid', run: runDijkstra, weights: true },
  pseudocode: DIJKSTRA_PSEUDO,
  complexity: {
    rows: [
      ['Time', 'O((V + E) log V) with a binary heap'],
      ['Space', 'O(V)'],
      ['Shortest path?', 'Yes, with non-negative weights'],
    ],
  },
  body: `
## The problem BFS can't solve

On this grid, the brown **weight** cells cost 5 to enter instead of 1. Now "fewest steps" and "cheapest" are different things: walking around a weight might be cheaper than walking through it.
${gridNote}
## The idea

Dijkstra's algorithm keeps a tentative distance for every node, starting with 0 for the start and ∞ for the rest. Then it repeats:

1. Take the **unsettled node with the smallest distance**. Its distance is now final ("settled").
2. For each neighbour, see if going through this node is cheaper than the neighbour's current best. If it is, update it. This is called **relaxing** an edge.

It's BFS with a **priority queue** instead of a normal queue. The frontier grows by cost rather than by step count, so it bulges out more slowly through expensive regions.

## Why does it work?

When a node is popped with the smallest distance, no cheaper route to it can turn up later. Any other route would have to go through a node that is already at least as far away, and weights can't be negative, so it can only get more expensive.

> [!warn] Negative weights break it
> If an edge could have negative cost, a "settled" node might later get cheaper, and the guarantee is gone. Use **Bellman–Ford** for graphs with negative weights.

## The priority queue

Popping the minimum quickly is what makes Dijkstra fast. With a **binary heap** (see the heap sort lesson), each push and pop is O(log V), giving O((V + E) log V) overall.

## Where it's used

Sat-nav routing, network routing protocols like OSPF, and game AI. Anything that needs the cheapest route through a weighted network.
`,
  code: `// graph: { node: [[neighbour, cost], ...] }
function dijkstra(graph, start) {
  const dist = { [start]: 0 };
  const pq = new MinHeap(); // see heap sort
  pq.push(start, 0);
  const settled = new Set();
  while (pq.size) {
    const { value: node } = pq.pop();
    if (settled.has(node)) continue; // stale entry
    settled.add(node);
    for (const [next, cost] of graph[node]) {
      const d = dist[node] + cost;
      if (d < (dist[next] ?? Infinity)) {
        dist[next] = d;
        pq.push(next, d);
      }
    }
  }
  return dist;
}`,
  takeaways: [
    'Always expand the cheapest unsettled node using a priority queue.',
    'Correct only for non-negative edge weights.',
    'O((V + E) log V) with a binary heap.',
  ],
  quiz: [
    {
      q: "What replaces BFS's queue in Dijkstra?",
      options: ['A stack', 'A priority queue ordered by distance', 'A hash set', 'A sorted array of edges'],
      answer: 1,
      explain: 'The cheapest frontier node must come out first.',
    },
    {
      q: 'What does "relaxing" an edge mean?',
      options: ['Deleting it', 'Checking if going through it gives a cheaper distance, and updating if so', 'Halving its weight', 'Visiting it twice'],
      answer: 1,
      explain: 'If dist[u] + w < dist[v], update dist[v].',
    },
    {
      q: 'Dijkstra can give wrong answers when…',
      options: ['The graph has cycles', 'There are negative edge weights', 'The graph is large', 'Weights are all equal'],
      answer: 1,
      explain: 'A settled node could later get cheaper via a negative edge.',
    },
    {
      q: 'If every edge has weight 1, Dijkstra behaves like…',
      options: ['DFS', 'BFS', 'Binary search', 'Bubble sort'],
      answer: 1,
      explain: 'With equal weights, ordering by cost is the same as ordering by steps.',
    },
  ],
  problems: ['network-delay'],
};

export const astar = {
  id: 'a-star',
  title: 'A* search',
  category: 'graphs',
  level: 'Advanced',
  minutes: 10,
  summary: 'Dijkstra plus a sense of direction: prefer nodes that look closer to the goal.',
  visual: { type: 'grid', run: runAstar, weights: true },
  pseudocode: ASTAR_PSEUDO,
  complexity: {
    rows: [
      ['Time', 'O((V + E) log V) worst case, usually far less'],
      ['Space', 'O(V)'],
      ['Shortest path?', 'Yes, with an admissible heuristic'],
    ],
  },
  body: `
## The idea

Dijkstra explores in every direction equally, including away from the goal. A* adds a **heuristic**: an estimate of how far each node is from the goal. It prioritises nodes by

\`\`\`text
f(n) = g(n) + h(n)
       │       └── estimated cost from n to the goal
       └────────── actual cost from the start to n
\`\`\`

so it heads towards the goal unless something gets in the way. Run A* and Dijkstra on the same grid and compare the **Explored** counter.
${gridNote}
## The heuristic

On a grid where you can move up, down, left and right, the natural estimate is the **Manhattan distance**: |Δrow| + |Δcol|. It's the distance if there were no walls at all.

For A* to guarantee the shortest path, the heuristic must be **admissible**: it must never *overestimate* the true remaining cost. Manhattan distance is admissible here, because walls and weights can only make the real path longer.

| Heuristic | Result |
| --- | --- |
| h = 0 | Exactly Dijkstra |
| Admissible (never overestimates) | Optimal path, explores less |
| Overestimates | Faster, but the path may not be the cheapest |

## Where it's used

A* is the standard path-finding algorithm in video games, robotics and route planning. Real systems tune the heuristic, and many use variants like weighted A* that trade a little optimality for a lot of speed.

> [!note] Same answer, less work
> With an admissible heuristic, A* finds a path just as cheap as Dijkstra's. It usually gets there exploring far fewer cells.
`,
  code: `function aStar(grid, start, goal) {
  const h = (c) => Math.abs(c.r - goal.r) + Math.abs(c.c - goal.c);
  const g = new Map([[key(start), 0]]);
  const pq = new MinHeap();
  pq.push(start, h(start));
  while (pq.size) {
    const { value: cur } = pq.pop();
    if (cur.r === goal.r && cur.c === goal.c) return g.get(key(cur));
    for (const next of neighbours(grid, cur)) {
      const d = g.get(key(cur)) + cost(grid, next);
      if (d < (g.get(key(next)) ?? Infinity)) {
        g.set(key(next), d);
        pq.push(next, d + h(next)); // f = g + h
      }
    }
  }
  return Infinity;
}
const key = (c) => c.r + ',' + c.c;`,
  takeaways: ['A* orders nodes by f = g + h.', 'With an admissible heuristic it is still optimal.', 'Usually explores far fewer nodes than Dijkstra.'],
  quiz: [
    {
      q: 'In A*, what is f(n)?',
      options: ['The number of neighbours', 'g(n) + h(n)', 'h(n) only', "The node's depth"],
      answer: 1,
      explain: 'Cost so far plus estimated cost to go.',
    },
    {
      q: 'What does "admissible" mean for a heuristic?',
      options: ['It is fast to compute', 'It never overestimates the true remaining cost', 'It is always zero', 'It counts walls'],
      answer: 1,
      explain: "Optimism guarantees A* won't skip the best path.",
    },
    {
      q: 'A* with h(n) = 0 for every node is the same as…',
      options: ['BFS', 'DFS', "Dijkstra's algorithm", 'Greedy best-first'],
      answer: 2,
      explain: 'With no heuristic, f = g, which is exactly Dijkstra.',
    },
    {
      q: 'Why is Manhattan distance admissible on a 4-direction grid?',
      options: ['It counts diagonals', 'Walls and weights can only make the real path longer', 'It is always zero', 'It is exact'],
      answer: 1,
      explain: 'It is the cost on an empty grid of all-1 cells, a lower bound.',
    },
  ],
  problems: ['shortest-path-grid'],
};
