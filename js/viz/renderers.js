// Views that draw a single frame. Each has an `el` to put on the page and a
// `render(frame)` method. They keep their DOM nodes between frames and only
// update what changed, so playback stays smooth even at full speed.

import { h, svg, prefersReducedMotion } from '../core/dom.js';
import { CELL } from '../algorithms/graphs.js';
import { layoutTree } from '../algorithms/bst.js';

// ---- Bars (sorting & searching) ----------------------------------------------------

export class BarsView {
  constructor({ showValues = true, heapTree = false } = {}) {
    this.showValues = showValues;
    this.bars = [];
    this.stage = h('div', { class: 'bars', 'aria-hidden': 'true' });
    this.pointerRow = h('div', { class: 'pointers', 'aria-hidden': 'true' });
    this.tree = heapTree ? h('div', { class: 'heap-tree', 'aria-hidden': 'true' }) : null;
    this.el = h('div', { class: 'bars-view' }, this.tree, this.stage, this.pointerRow);
  }

  render(frame) {
    const { array, marks = {}, pointers = {}, sorted = [], range } = frame;
    const n = array.length;
    const max = Math.max(1, ...array);
    const sortedSet = new Set(sorted);

    if (this.bars.length !== n) {
      this.stage.replaceChildren();
      this.pointerRow.replaceChildren();
      this.bars = array.map(() => {
        const label = h('span', { class: 'bar-value' });
        const bar = h('div', { class: 'bar' }, label);
        this.stage.append(bar);
        this.pointerRow.append(h('div', { class: 'ptr-cell' }));
        return { bar, label, cls: '' };
      });
      this.stage.style.setProperty('--n', n);
      this.pointerRow.style.setProperty('--n', n);
    }
    this.el.classList.toggle('dense', n > 24);
    this.el.classList.toggle('no-values', !this.showValues);

    array.forEach((value, i) => {
      const b = this.bars[i];
      const inRange = !range || (i >= range[0] && i <= range[1]);
      const cls = ['bar', marks[i] && `is-${marks[i]}`, sortedSet.has(i) && !marks[i] && 'is-sorted', !inRange && 'is-out'].filter(Boolean).join(' ');
      if (cls !== b.cls) {
        b.bar.className = cls;
        b.cls = cls;
      }
      b.bar.style.height = `${Math.max(3, (value / max) * 100)}%`;
      if (b.label.textContent !== String(value)) b.label.textContent = value;
    });

    // Pointer labels (i, j, lo, hi, mid…) under the bars.
    const byIndex = {};
    for (const [name, idx] of Object.entries(pointers)) {
      if (idx == null || idx < 0 || idx >= n) continue;
      (byIndex[idx] ||= []).push(name);
    }
    [...this.pointerRow.children].forEach((cell, i) => {
      const names = byIndex[i] || [];
      const text = names.join(' ');
      if (cell.dataset.text !== text) {
        cell.dataset.text = text;
        cell.replaceChildren(...names.map((nm) => h('span', { class: 'ptr' }, nm)));
      }
    });

    if (this.tree) this.#renderHeap(frame);
  }

  #renderHeap({ array, marks = {}, heapSize = array.length }) {
    const n = Math.min(array.length, 31);
    const W = 640;
    const levels = Math.max(1, Math.ceil(Math.log2(n + 1)));
    const H = levels * 50 + 10;
    const pos = (i) => {
      const level = Math.floor(Math.log2(i + 1));
      const p = i - (2 ** level - 1);
      return { x: ((p + 0.5) / 2 ** level) * W, y: level * 50 + 22 };
    };
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'heap-svg', role: 'img', 'aria-label': 'Heap drawn as a tree' });
    for (let i = 1; i < n; i++) {
      const a = pos(Math.floor((i - 1) / 2));
      const b = pos(i);
      root.append(svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: i < heapSize ? 'edge' : 'edge out' }));
    }
    for (let i = 0; i < n; i++) {
      const { x, y } = pos(i);
      const cls = ['hnode', i >= heapSize && 'out', marks[i] && `is-${marks[i]}`].filter(Boolean).join(' ');
      root.append(
        svg(
          'g',
          { class: cls, transform: `translate(${x} ${y})` },
          svg('circle', { r: 15 }),
          svg('text', { 'text-anchor': 'middle', dy: '0.35em' }, String(array[i])),
        ),
      );
    }
    this.tree.replaceChildren(root);
  }
}

// ---- Grid (path finding) ---------------------------------------------------------------

const CELL_CLASS = {
  [CELL.EMPTY]: '',
  [CELL.FRONTIER]: 'frontier',
  [CELL.VISITED]: 'visited',
  [CELL.PATH]: 'path',
  [CELL.CURRENT]: 'current',
};

export class GridView {
  constructor() {
    this.el = h('div', { class: 'grid-view', 'aria-label': 'Path-finding grid. Use the mouse or touch to draw walls.' });
    this.cells = [];
    this.classes = [];
  }

  setGrid(grid) {
    this.grid = grid;
    const total = grid.rows * grid.cols;
    if (this.cells.length !== total) {
      this.el.style.setProperty('--cols', grid.cols);
      this.el.style.setProperty('--rows', grid.rows);
      this.cells = Array.from({ length: total }, (_, i) => h('div', { class: 'cell', dataset: { i } }));
      this.classes = new Array(total).fill(null);
      this.el.replaceChildren(...this.cells);
    }
    this.render(null);
  }

  render(frame) {
    const g = this.grid;
    const states = frame?.cells;
    for (let i = 0; i < this.cells.length; i++) {
      let cls = 'cell';
      if (i === g.start) cls += ' start';
      else if (i === g.end) cls += ' end';
      else if (g.walls[i]) cls += ' wall';
      else {
        if (g.weights[i]) cls += ' weight';
        const s = states ? CELL_CLASS[states[i]] : '';
        if (s) cls += ` ${s}`;
      }
      if (this.classes[i] !== cls) {
        this.cells[i].className = cls;
        this.classes[i] = cls;
      }
    }
  }

  cellAt(target) {
    const i = target?.closest?.('.cell')?.dataset.i;
    return i === undefined ? -1 : Number(i);
  }
}

// ---- Tree (BST) ---------------------------------------------------------------------------

export class TreeView {
  constructor() {
    this.svg = svg('svg', { class: 'tree-svg', role: 'img', 'aria-label': 'Binary search tree' });
    this.edges = svg('g', { class: 'edges' });
    this.nodesLayer = svg('g', { class: 'nodes' });
    this.svg.append(this.edges, this.nodesLayer);
    this.output = h('div', { class: 'traversal-output', 'aria-live': 'polite' });
    this.emptyMsg = h('p', { class: 'tree-empty muted' }, 'The tree is empty. Insert a value to start.');
    this.el = h('div', { class: 'tree-view' }, this.emptyMsg, this.svg, this.output);
    this.positions = new Map(); // id -> {x, y} currently drawn
    this.nodeEls = new Map();
  }

  render(frame) {
    const { tree, highlight = {}, output } = frame;
    const { pos, width, depth } = layoutTree(tree);
    const spacing = 52;
    const gap = 70;
    const W = Math.max(320, width * spacing + 20);
    const H = Math.max(120, depth * gap + 20);
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.emptyMsg.hidden = tree.nodes.length > 0;
    this.svg.style.maxWidth = `${W * 1.4}px`;

    const target = new Map();
    for (const node of tree.nodes) {
      const p = pos.get(node.id);
      if (p) target.set(node.id, { x: 10 + (p.x + 0.5) * spacing, y: 30 + p.y * gap });
    }

    // Add new node elements, remove old ones.
    for (const [id, el] of this.nodeEls) {
      if (!target.has(id)) {
        el.remove();
        this.nodeEls.delete(id);
        this.positions.delete(id);
      }
    }
    for (const node of tree.nodes) {
      let el = this.nodeEls.get(node.id);
      if (!el) {
        el = svg('g', { class: 'tnode' }, svg('circle', { r: 19 }), svg('text', { 'text-anchor': 'middle', dy: '0.35em' }));
        this.nodesLayer.append(el);
        this.nodeEls.set(node.id, el);
        const t = target.get(node.id);
        // New nodes appear in place (and pop in via CSS).
        this.positions.set(node.id, { ...t });
      }
      el.querySelector('text').textContent = node.value;
      el.setAttribute('class', ['tnode', highlight[node.id] && `is-${highlight[node.id]}`].filter(Boolean).join(' '));
    }

    this.#animate(tree, target);

    if (output) {
      this.output.hidden = false;
      this.output.replaceChildren(h('span', { class: 'muted' }, 'Output: '), ...output.map((v) => h('span', { class: 'out-item' }, v)));
    } else {
      this.output.hidden = true;
    }
  }

  #animate(tree, target) {
    cancelAnimationFrame(this.raf);
    const from = new Map([...target.keys()].map((id) => [id, this.positions.get(id) || target.get(id)]));
    const draw = (t) => {
      const cur = new Map();
      for (const [id, to] of target) {
        const f = from.get(id);
        const p = { x: f.x + (to.x - f.x) * t, y: f.y + (to.y - f.y) * t };
        cur.set(id, p);
        this.nodeEls.get(id)?.setAttribute('transform', `translate(${p.x} ${p.y})`);
      }
      this.edges.replaceChildren(
        ...tree.nodes.flatMap((n) =>
          [n.left, n.right]
            .filter((c) => c !== null && cur.has(c))
            .map((c) => svg('line', { x1: cur.get(n.id).x, y1: cur.get(n.id).y, x2: cur.get(c).x, y2: cur.get(c).y })),
        ),
      );
      this.positions = cur;
    };
    const moving = [...target].some(([id, to]) => {
      const f = from.get(id);
      return f.x !== to.x || f.y !== to.y;
    });
    if (!moving || prefersReducedMotion()) {
      draw(1);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 280);
      draw(1 - (1 - t) ** 3);
      if (t < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}

// ---- Hash table buckets ---------------------------------------------------------------------

export class BucketsView {
  constructor() {
    this.calc = h('div', { class: 'hash-calc mono' });
    this.rows = h('div', { class: 'buckets' });
    this.el = h('div', { class: 'buckets-view' }, this.calc, this.rows);
  }

  render({ buckets, highlight = {}, calc }) {
    this.calc.textContent = calc ? `hash → ${calc}` : 'hash(key) mod m';
    this.calc.classList.toggle('active', Boolean(calc));
    this.rows.replaceChildren(
      ...buckets.map((chain, b) =>
        h(
          'div',
          { class: ['bucket', highlight.bucket === b && 'active'] },
          h('span', { class: 'bucket-index mono' }, b),
          h(
            'div',
            { class: 'chain' },
            chain.length
              ? chain.flatMap((key, i) => [
                  i > 0 && h('span', { class: 'chain-arrow', 'aria-hidden': 'true' }, '→'),
                  h('span', { class: ['chain-item', highlight.bucket === b && highlight.item === i && `is-${highlight.state}`] }, String(key)),
                ])
              : h('span', { class: 'chain-empty muted' }, 'empty'),
          ),
        ),
      ),
    );
  }
}

// ---- Stack (bracket matching) -------------------------------------------------------------------

export class StackView {
  constructor() {
    this.chars = h('div', { class: 'char-row mono' });
    this.stack = h('div', { class: 'stack-col' });
    this.status = h('div', { class: 'stack-status' });
    this.el = h(
      'div',
      { class: 'stack-view' },
      h('div', { class: 'stack-input' }, h('span', { class: 'label' }, 'Input'), this.chars),
      h('div', { class: 'stack-side' }, h('span', { class: 'label' }, 'Stack'), this.stack, h('span', { class: 'stack-base' })),
      this.status,
    );
  }

  render(frame) {
    const matched = new Set();
    // Work out which characters have been matched so far, for colouring.
    if (frame.index >= 0) {
      const opens = [];
      for (let i = 0; i <= Math.min(frame.index, frame.chars.length - 1); i++) {
        const c = frame.chars[i];
        if ('([{'.includes(c)) opens.push(i);
        else if (')]}'.includes(c) && opens.length) {
          const o = opens[opens.length - 1];
          const ok = { ')': '(', ']': '[', '}': '{' }[c] === frame.chars[o];
          if (ok && (i < frame.index || frame.op === 'pop')) {
            matched.add(o);
            matched.add(i);
            opens.pop();
          }
        }
      }
    }
    this.chars.replaceChildren(
      ...frame.chars.map((c, i) =>
        h(
          'span',
          {
            class: [
              'ch',
              i === frame.index && 'current',
              matched.has(i) && 'matched',
              frame.match === i && 'pair',
              frame.status === 'fail' && i === frame.index && 'bad',
            ],
          },
          c === ' ' ? '␣' : c,
        ),
      ),
    );
    this.stack.replaceChildren(
      ...frame.stack
        .map((c, i) =>
          h('div', { class: ['stack-item', i === frame.stack.length - 1 && 'top', i === frame.stack.length - 1 && frame.op === 'push' && 'pushed'] }, c),
        )
        .reverse(),
    );
    if (!frame.stack.length) this.stack.append(h('div', { class: 'stack-empty muted' }, 'empty'));
    this.status.className = ['stack-status', frame.status && `is-${frame.status}`].filter(Boolean).join(' ');
    this.status.textContent = frame.status === 'ok' ? 'Balanced ✓' : frame.status === 'fail' ? 'Not balanced ✗' : '';
  }
}

// ---- DP table (LCS) ---------------------------------------------------------------------------------

export class TableView {
  constructor() {
    this.result = h('div', { class: 'dp-result' });
    this.wrap = h('div', { class: 'dp-wrap' });
    this.el = h('div', { class: 'dp-view' }, this.wrap, this.result);
  }

  render({ a, b, table, cell, refs = [], path = [], result }) {
    const key = (i, j) => `${i},${j}`;
    const refSet = new Set(refs.map(([i, j]) => key(i, j)));
    const pathSet = new Set(path.map(([i, j]) => key(i, j)));
    const matchCols = new Set();
    const matchRows = new Set();
    if (cell) {
      matchRows.add(cell[0]);
      matchCols.add(cell[1]);
    }
    const head = h(
      'tr',
      {},
      h('th', {}),
      h('th', { class: 'muted' }, 'ε'),
      [...b].map((ch, j) => h('th', { class: matchCols.has(j + 1) && 'hl' }, ch)),
    );
    const rows = table.map((row, i) =>
      h(
        'tr',
        {},
        h('th', { class: [i === 0 && 'muted', matchRows.has(i) && 'hl'] }, i === 0 ? 'ε' : a[i - 1]),
        row.map((v, j) => {
          const k = key(i, j);
          const diag = pathSet.has(k) && i > 0 && j > 0 && a[i - 1] === b[j - 1];
          return h(
            'td',
            { class: [cell && cell[0] === i && cell[1] === j && 'current', refSet.has(k) && 'ref', pathSet.has(k) && 'path', diag && 'diag'] },
            v ?? '',
          );
        }),
      ),
    );
    this.wrap.replaceChildren(h('table', { class: 'dp-table mono' }, h('thead', {}, head), h('tbody', {}, rows)));
    this.result.hidden = result == null;
    if (result != null)
      this.result.replaceChildren(
        h('span', { class: 'muted' }, 'LCS: '),
        h('strong', { class: 'mono' }, result ? `"${result}"` : '(none)'),
        h('span', { class: 'muted' }, ` · length ${result.length}`),
      );
  }
}
