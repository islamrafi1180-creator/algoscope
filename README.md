# AlgoScope

**Learn algorithms by watching them think.** AlgoScope is an interactive learning platform for computer science students. You can step through 17 algorithms line by line, solve coding problems in a real in-browser editor, follow a web request packet by packet through a network lab, and revise core CS modules with notes, quizzes and simulators.

Everything runs in the browser. There's no backend and no tracking, and your progress is saved locally.

**[Try it live →](https://islamrafi1180-creator.github.io/algoscope/)**

![AlgoScope home page](docs/home.png)

| Step-by-step visualisations | In-browser coding practice |
| --- | --- |
| ![Quick sort lesson with synced pseudocode](docs/lesson.png) | ![Problem page with editor and test results](docs/practice.png) |
| **Path finding on a grid you draw (dark mode)** | **Network lab: following a TCP handshake** |
| ![A* search solving a maze](docs/pathfinding-dark.png) | ![Network lab journey of a request](docs/network.png) |

## What's inside

### Learn: 17 visual lessons

Every lesson has a visualiser you control (play, pause, step backwards and forwards, scrub, change speed). The matching pseudocode line is highlighted, a plain-English explanation of each step updates as you go, and live counters show comparisons and swaps. Each lesson also includes a written explanation, complexity table, a JavaScript implementation and a quiz.

| Category | Lessons |
| --- | --- |
| Foundations | Big-O notation (interactive growth chart) |
| Searching | Linear search, binary search |
| Sorting | Bubble, selection, insertion, merge, quick, heap (with a live heap-tree view) |
| Data structures | Stacks & queues (bracket matcher), hash tables (chaining, load factor, rehashing), binary search trees (insert, search, delete, four traversals) |
| Graphs | BFS, DFS, Dijkstra, A*, on a grid where you draw walls and weights, drag the start and goal, or generate a maze |
| Dynamic programming | Longest common subsequence, filled in one table cell at a time |

You can feed most visualisers your own input, for example your own numbers to sort, strings to compare or brackets to check.

### Practice: 19 coding problems

A small online judge, built from scratch:

- A **code editor** with syntax highlighting, line numbers, auto-indent, bracket pairing, comment toggling and native undo
- Code runs in a **sandboxed Web Worker** with a time limit, so an infinite loop can't freeze the page
- **Visible examples plus hidden tests**, including large inputs that catch O(n²) solutions
- Verdicts like a real judge: *Accepted*, *Wrong answer*, *Runtime error* (with line number), *Time limit exceeded*, *Syntax error*
- Captured `console.log` output, progressive hints, and a locked solution with an explanation
- Some problems enforce constraints, e.g. "no `.sort()`" or "no division"

### Network lab

- **Journey of a request**: an animated 20-step walkthrough of what happens after you press Enter, covering DNS resolution (root → TLD → authoritative), NAT, the TCP three-way handshake, a TLS 1.3 handshake, HTTP request/response and rendering. A packet inspector shows the headers at each step.
- **Encapsulation**: watch HTTP data get wrapped in TCP, IP and Ethernet layers.
- **Subnet calculator**: CIDR maths with the address shown in binary (network vs host bits), plus subnet splitting.

### Revise: second-year CS modules

Notes, self-check flashcards and quizzes for **Databases**, **Operating Systems**, **Computer Networks**, a **Complexity cheat sheet** and **Software Engineering**, with interactive tools built in:

- **CPU scheduling simulator**: FCFS, SJF, SRTF, Round Robin and Priority, with a Gantt chart, per-process stats and a comparison of average waiting times
- **SQL joins playground**: inner/left/right/full joins with a Venn diagram and the resulting rows

![CPU scheduling simulator](docs/scheduler-dark.png)

### And around it all

- **Progress tracking**: XP and levels, streaks, an activity heatmap, and 17 achievements
- **Learning paths** for beginner, intermediate and advanced learners, plus a **daily challenge**
- **Command palette** (`Ctrl/⌘ + K`) to jump to anything
- **Settings**: light/dark/system theme, 5 accent colours, text size, a readable-font mode, high contrast, reduced motion, a colour-blind-friendly palette (Okabe–Ito), playback speed and editor preferences
- **Backup and restore** of all progress as JSON

## Accessibility

Accessibility was a design goal from the start, not an afterthought:

- Fully keyboard operable: visualiser shortcuts, arrow-key tabs, focus-trapped dialogs, and a skip link
- Live regions announce each visualisation step for screen readers
- Respects `prefers-reduced-motion`, with a manual override
- Colour is never the only signal: states are labelled in legends, and there's a colour-blind palette
- High-contrast and readable-font modes, and scalable text

## How it works

### Recording algorithms as frames

Each algorithm runs to completion once, calling a small tracing API (`compare`, `swap`, `write`, `note`…) as it goes. Every call records a **frame**: a snapshot of the data, highlights, pointer labels, the current pseudocode line and a message. The `Player` then just shows frame *i*, so stepping **backwards is free** and the visualisation can never drift out of sync with the real algorithm.

```js
export function bubbleSort(t) {
  for (let i = 0; i < t.n - 1; i++) {
    for (let j = 0; j < t.n - i - 1; j++) {
      if (t.compare(j, j + 1, { line: 4 }) > 0) t.swap(j, j + 1, { line: 5 });
    }
    t.markSorted(t.n - 1 - i);
  }
  t.finish();
}
```

Because the algorithms are pure, they can be **unit tested in Node**: every sort is checked against `Array.prototype.sort` on random inputs, and every pseudocode line reference is validated.

### Running untrusted code safely

User code is sent to a Web Worker created from a Blob. The worker runs each test, posts results back one at a time, and captures `console` output. The main thread terminates the worker if it exceeds the time limit, which is how "Time limit exceeded" works without freezing the UI. Expected outputs for hidden tests are generated by the reference solution, and a unit test checks that every reference solution passes every hand-written expectation.

### No framework

The UI is built with a ~60-line `h()` hyperscript helper, a hash router (so GitHub Pages needs no configuration), and a small store that persists to `localStorage` with a versioned schema. The whole app is native ES modules with **zero runtime dependencies and no build step**.

## Project structure

```
algoscope/
├── index.html
├── css/                  base (tokens & themes), layout, components, visualiser, pages
├── js/
│   ├── main.js           app shell, routing, keyboard shortcuts, achievements
│   ├── core/             dom helpers, router, store, markdown, highlighter, quiz, palette…
│   ├── algorithms/       pure, tested algorithm implementations that record frames
│   ├── viz/              step player, renderers (bars, grid, tree, buckets, stack, table)
│   ├── practice/         code editor, sandboxed runner, judge
│   ├── tools/            subnet maths, CPU scheduler, SQL joins
│   ├── content/          lessons, problems, network steps, revision topics
│   └── views/            one module per page
├── tests/                79 unit tests (Node's built-in test runner)
└── .github/workflows/    CI: runs the tests on every push
```

## Running locally

The app uses ES modules, which browsers won't load from `file://`. Serve the folder with any static server:

```bash
python -m http.server 8000     # then open http://localhost:8000
# or
npx serve .
```

Or use the **Live Server** extension in VS Code.

## Tests

```bash
npm test
```

The tests use Node's built-in test runner (Node 18+), so there's nothing to install. They cover all the sorting and searching algorithms, BFS/DFS/Dijkstra/A* (including that A* never explores more than Dijkstra and finds the same cost), maze solvability, BST operations and traversals, hashing, bracket matching, LCS, every practice problem's reference solution, the judge, subnet maths, all five CPU scheduling algorithms against textbook examples, SQL joins, and the store.

## Ideas for the future

- Python support in the practice section (via Pyodide)
- More algorithms: Kruskal/Prim, topological sort, union-find, KMP
- AVL tree rotations in the BST visualiser
- Shareable links that encode a visualiser's input
- PWA support for offline use

## Licence

[MIT](LICENSE)
