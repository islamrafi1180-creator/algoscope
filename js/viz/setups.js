// Builds the interactive stage for each kind of lesson: inputs, the view and
// a Player. The lesson page supplies `onFrame(frame, stats)` so it can update
// the pseudocode highlight, the explanation and the counters.

import { h, icon, debounce } from '../core/dom.js';
import { toast } from '../core/ui.js';
import { Player } from './player.js';
import { BarsView, GridView, TreeView, BucketsView, StackView, TableView } from './renderers.js';
import { growthView } from './growth.js';
import { record, presetArray, parseNumbers } from '../algorithms/trace.js';
import { createGrid, generateMaze, randomWalls, randomWeights } from '../algorithms/graphs.js';
import { BST } from '../algorithms/bst.js';
import { HashTable, parseKey } from '../algorithms/hashing.js';
import { bracketFrames } from '../algorithms/stack.js';
import { lcsFrames } from '../algorithms/dp.js';

export function createVisual(lesson, ctx) {
  const builders = {
    sort: sortVisual,
    search: searchVisual,
    grid: gridVisual,
    bst: bstVisual,
    hash: hashVisual,
    stack: stackVisual,
    lcs: lcsVisual,
    growth: growthVisual,
  };
  return builders[lesson.visual.type](lesson, ctx);
}

function makePlayer(ctx, view, statsFor) {
  const player = new Player({
    speed: ctx.store.settings.speed,
    onSpeedChange: debounce((s) => ctx.store.setSetting('speed', s), 400),
    render: (frame, index) => {
      view.render(frame);
      ctx.onFrame(frame, statsFor(frame), index);
    },
  });
  return player;
}

function field(label, control, extra) {
  return h('label', { class: 'viz-field' }, h('span', {}, label), control, extra);
}

function select(options, value, onchange) {
  const el = h(
    'select',
    { onchange: () => onchange(el.value) },
    options.map(([v, label]) => h('option', { value: v }, label)),
  );
  el.value = value;
  return el;
}

// ---- Sorting ----------------------------------------------------------------------------

function sortVisual(lesson, ctx) {
  let size = 16;
  let preset = 'random';
  let values = presetArray(preset, size);
  const view = new BarsView({ showValues: ctx.store.settings.showValues, heapTree: lesson.visual.heapTree });
  const player = makePlayer(ctx, view, (f) => {
    const stats = [['Comparisons', f.comparisons]];
    if (lesson.visual.writes) stats.push(['Writes', f.writes]);
    else stats.push(['Swaps', f.swaps]);
    stats.push(['Sorted', `${f.sorted.length}/${f.array.length}`]);
    return stats;
  });

  const run = (autoplay = false) => player.load(record(values, lesson.visual.run), { autoplay });

  const sizeOut = h('output', { class: 'mono' }, size);
  const sizeInput = h('input', {
    type: 'range',
    min: 4,
    max: 48,
    value: size,
    oninput: () => {
      size = Number(sizeInput.value);
      sizeOut.textContent = size;
    },
    onchange: () => {
      values = presetArray(preset, size);
      custom.value = '';
      run();
    },
  });
  const presetSelect = select(
    [
      ['random', 'Random'],
      ['nearly', 'Nearly sorted'],
      ['reversed', 'Reversed'],
      ['sorted', 'Already sorted'],
      ['few', 'Few unique values'],
    ],
    preset,
    (v) => {
      preset = v;
      values = presetArray(preset, size);
      custom.value = '';
      run();
    },
  );
  const custom = h('input', { type: 'text', placeholder: 'e.g. 5, 2, 9, 1, 7', 'aria-label': 'Your own numbers' });
  const applyCustom = (e) => {
    e.preventDefault();
    const nums = parseNumbers(custom.value, { max: 999, maxCount: 48 });
    if (!nums || nums.length < 2) {
      toast('Enter 2–48 whole numbers between 1 and 999, separated by commas or spaces.', { tone: 'warn', icon: 'info' });
      return;
    }
    values = nums;
    size = nums.length;
    sizeInput.value = Math.min(48, Math.max(4, size));
    sizeOut.textContent = size;
    run(true);
  };

  const controls = h(
    'div',
    { class: 'viz-controls' },
    field('Size', sizeInput, sizeOut),
    field('Input', presetSelect),
    h('form', { class: 'viz-field custom', onsubmit: applyCustom }, h('span', {}, 'Your own'), custom, h('button', { class: 'btn btn-sm' }, 'Use')),
    h(
      'button',
      {
        class: 'btn btn-sm',
        onclick: () => {
          values = presetArray(preset, size);
          run(true);
        },
      },
      icon('shuffle', 16),
      'New array',
    ),
  );

  run();
  return { el: h('div', { class: 'viz' }, controls, h('div', { class: 'stage' }, view.el), player.el), player };
}

// ---- Searching ----------------------------------------------------------------------------

function searchVisual(lesson, ctx) {
  const binary = lesson.visual.binary;
  let size = 20;
  let values;
  let target;
  const view = new BarsView({ showValues: true });
  const player = makePlayer(ctx, view, (f) => [
    ['Comparisons', f.comparisons],
    ['Still possible', f.range ? f.range[1] - f.range[0] + 1 : binary ? 0 : f.array.length],
  ]);

  const targetInput = h('input', { type: 'number', min: 1, max: 999, class: 'num-input', 'aria-label': 'Target value' });
  const newArray = () => {
    const raw = presetArray('random', size * 2);
    values = binary ? [...new Set(raw)].slice(0, size).sort((a, b) => a - b) : raw.slice(0, size);
    target = values[Math.floor(Math.random() * values.length)];
    targetInput.value = target;
  };
  const run = (autoplay = false) => {
    target = Number(targetInput.value);
    player.load(
      record(values, (t) => lesson.visual.run(t, target)),
      { autoplay },
    );
  };

  const sizeOut = h('output', { class: 'mono' }, size);
  const sizeInput = h('input', {
    type: 'range',
    min: 5,
    max: 40,
    value: size,
    oninput: () => (sizeOut.textContent = sizeInput.value),
    onchange: () => {
      size = Number(sizeInput.value);
      newArray();
      run();
    },
  });

  const controls = h(
    'div',
    { class: 'viz-controls' },
    field('Size', sizeInput, sizeOut),
    h(
      'form',
      {
        class: 'viz-field',
        onsubmit: (e) => {
          e.preventDefault();
          run(true);
        },
      },
      h('span', {}, 'Find'),
      targetInput,
      h('button', { class: 'btn btn-sm btn-primary' }, icon('search', 14), 'Search'),
    ),
    h(
      'button',
      {
        class: 'btn btn-sm',
        onclick: () => {
          let missing;
          do missing = 1 + Math.floor(Math.random() * 99);
          while (values.includes(missing));
          targetInput.value = missing;
          run(true);
        },
      },
      'Try a missing value',
    ),
    h(
      'button',
      {
        class: 'btn btn-sm',
        onclick: () => {
          newArray();
          run();
        },
      },
      icon('shuffle', 16),
      'New array',
    ),
  );

  newArray();
  run();
  return {
    el: h(
      'div',
      { class: 'viz' },
      controls,
      binary && h('p', { class: 'viz-note muted small' }, icon('info', 14), 'Binary search only works on sorted data, so this array is kept sorted.'),
      h('div', { class: 'stage' }, view.el),
      player.el,
    ),
    player,
  };
}

// ---- Grid path finding ----------------------------------------------------------------------

function gridVisual(lesson, ctx) {
  const narrow = matchMedia('(max-width: 700px)').matches;
  const grid = createGrid(narrow ? 17 : 21, narrow ? 21 : 45);
  if (lesson.visual.weights) randomWeights(grid, 0.22, 7);
  else randomWalls(grid, 0.22, 7);

  const view = new GridView();
  view.setGrid(grid);
  let tool = 'wall';
  let dragging = null; // 'paint' | 'start' | 'end'
  let hasRun = false;

  const player = makePlayer(ctx, view, (f) => [
    ['Explored', f.visited],
    ['Frontier', f.frontier ?? 0],
    ['Path', f.pathLength ? `${f.pathLength - 1} steps` : '–'],
    ['Cost', f.pathCost ?? '–'],
  ]);

  const run = (autoplay = true) => {
    const result = lesson.visual.run(grid);
    hasRun = true;
    player.load(result.frames, { autoplay });
  };

  const reset = () => {
    hasRun = false;
    player.pause();
    player.frames = [];
    view.render(null);
    ctx.onFrame(
      { line: -1, message: 'Draw some walls, then press Visualise.' },
      [
        ['Explored', 0],
        ['Frontier', 0],
        ['Path', '–'],
        ['Cost', '–'],
      ],
      0,
    );
  };

  // Drawing on the grid with mouse, pen or touch.
  const paint = (i) => {
    if (i < 0 || i === grid.start || i === grid.end) return;
    if (tool === 'wall') {
      grid.walls[i] = 1;
      grid.weights[i] = 0;
    } else if (tool === 'weight') {
      grid.weights[i] = 1;
      grid.walls[i] = 0;
    } else {
      grid.walls[i] = 0;
      grid.weights[i] = 0;
    }
  };
  view.el.addEventListener('pointerdown', (e) => {
    const i = view.cellAt(e.target);
    if (i < 0) return;
    e.preventDefault();
    view.el.setPointerCapture?.(e.pointerId);
    if (hasRun) reset();
    dragging = i === grid.start ? 'start' : i === grid.end ? 'end' : 'paint';
    if (dragging === 'paint') paint(i);
    view.render(null);
  });
  view.el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const i = view.cellAt(el);
    if (i < 0) return;
    if (dragging === 'paint') paint(i);
    else if (!grid.walls[i] && i !== grid.start && i !== grid.end) grid[dragging] = i;
    view.render(null);
  });
  const stop = () => (dragging = null);
  view.el.addEventListener('pointerup', stop);
  view.el.addEventListener('pointercancel', stop);

  const toolButtons = [
    ['wall', 'wall', 'Wall'],
    ['weight', 'weight', `Weight (cost 5)`],
    ['erase', 'eraser', 'Erase'],
  ].map(([id, ic, label]) =>
    h(
      'button',
      {
        class: ['seg', id === tool && 'active'],
        'aria-pressed': String(id === tool),
        onclick: (e) => {
          tool = id;
          toolButtons.forEach((b) => {
            b.classList.toggle('active', b === e.currentTarget);
            b.setAttribute('aria-pressed', String(b === e.currentTarget));
          });
        },
      },
      icon(ic, 16),
      label,
    ),
  );

  const action = (label, ic, fn) =>
    h(
      'button',
      {
        class: 'btn btn-sm',
        onclick: () => {
          fn();
          reset();
          view.render(null);
        },
      },
      icon(ic, 16),
      label,
    );

  const seed = () => Math.floor(Math.random() * 1e9);
  const controls = h(
    'div',
    { class: 'viz-controls' },
    h('button', { class: 'btn btn-sm btn-primary', onclick: () => run(true) }, icon('play', 14), 'Visualise'),
    h('div', { class: 'segmented', role: 'group', 'aria-label': 'Drawing tool' }, toolButtons),
    action('Maze', 'maze', () => generateMaze(grid, seed())),
    action('Random walls', 'shuffle', () => randomWalls(grid, 0.28, seed())),
    action('Random weights', 'weight', () => randomWeights(grid, 0.3, seed())),
    action('Clear', 'trash', () => {
      grid.walls.fill(0);
      grid.weights.fill(0);
    }),
  );

  const legend = h(
    'div',
    { class: 'grid-legend small' },
    [
      ['start', 'Start (drag me)'],
      ['end', 'Goal (drag me)'],
      ['wall', 'Wall'],
      ['weight', 'Weight'],
      ['frontier', 'Frontier'],
      ['visited', 'Explored'],
      ['path', 'Path'],
    ].map(([cls, label]) => h('span', {}, h('i', { class: `cell ${cls}` }), label)),
  );

  reset();
  setTimeout(() => run(false), 0);
  return { el: h('div', { class: 'viz' }, controls, h('div', { class: 'stage stage-grid' }, view.el), legend, player.el), player };
}

// ---- Binary search tree ----------------------------------------------------------------------

function bstVisual(lesson, ctx) {
  let tree = new BST([50, 30, 70, 20, 40, 60, 80, 35, 65]);
  const view = new TreeView();
  const player = makePlayer(ctx, view, (f) => [
    ['Nodes', f.tree.nodes.length],
    ['Height', heightOf(f.tree)],
  ]);
  const input = h('input', { type: 'number', min: 0, max: 999, class: 'num-input', placeholder: '45', 'aria-label': 'Value' });

  const op = (name) => {
    const v = Number(input.value);
    if (input.value === '' || !Number.isInteger(v) || v < 0 || v > 999) {
      toast('Enter a whole number from 0 to 999.', { tone: 'warn', icon: 'info' });
      input.focus();
      return;
    }
    if (name === 'insert' && tree.size >= 31 && !tree.inorder().includes(v)) {
      toast('The tree is full enough to read: delete something first.', { tone: 'warn' });
      return;
    }
    player.load(tree[name](v), { autoplay: true });
    if (name !== 'search') input.select();
  };

  const controls = h(
    'div',
    { class: 'viz-controls' },
    h(
      'form',
      {
        class: 'viz-field',
        onsubmit: (e) => {
          e.preventDefault();
          op('insert');
        },
      },
      h('span', {}, 'Value'),
      input,
    ),
    h('button', { class: 'btn btn-sm btn-primary', onclick: () => op('insert') }, 'Insert'),
    h('button', { class: 'btn btn-sm', onclick: () => op('search') }, 'Search'),
    h('button', { class: 'btn btn-sm', onclick: () => op('delete') }, 'Delete'),
    h('span', { class: 'divider' }),
    field(
      'Traverse',
      select(
        [
          ['', 'Choose…'],
          ['in', 'In-order'],
          ['pre', 'Pre-order'],
          ['post', 'Post-order'],
          ['level', 'Level-order'],
        ],
        '',
        (v) => v && player.load(tree.traverse(v), { autoplay: true }),
      ),
    ),
    h(
      'button',
      {
        class: 'btn btn-sm',
        onclick: () => {
          const vals = new Set();
          while (vals.size < 10) vals.add(5 + Math.floor(Math.random() * 90));
          tree = new BST([...vals]);
          player.load(tree.idle('A new random tree.'));
        },
      },
      icon('shuffle', 16),
      'Random',
    ),
    h(
      'button',
      {
        class: 'btn btn-sm',
        title: 'Insert 1–7 in order to see a degenerate tree',
        onclick: () => {
          tree = new BST([10, 20, 30, 40, 50, 60, 70]);
          player.load(tree.idle('Sorted inserts make the tree a "linked list": height 7, so searches are O(n).'));
        },
      },
      'Worst case',
    ),
  );

  player.load(tree.idle());
  return { el: h('div', { class: 'viz' }, controls, h('div', { class: 'stage stage-tree' }, view.el), player.el), player };
}

function heightOf(tree) {
  const byId = new Map(tree.nodes.map((n) => [n.id, n]));
  const hgt = (id) => (id === null || id === undefined ? 0 : 1 + Math.max(hgt(byId.get(id).left), hgt(byId.get(id).right)));
  return hgt(tree.root);
}

// ---- Hash table -----------------------------------------------------------------------------

function hashVisual(lesson, ctx) {
  let table = new HashTable(7);
  ['cat', 'dog', 'owl', 'bee', 42].forEach((k) => table.insert(k));
  const view = new BucketsView();
  const player = makePlayer(ctx, view, (f) => [
    ['Keys', f.size],
    ['Buckets', f.buckets.length],
    ['Load factor', f.load.toFixed(2)],
    ['Longest chain', Math.max(...f.buckets.map((b) => b.length))],
  ]);
  const input = h('input', { type: 'text', maxlength: 16, placeholder: 'e.g. fox or 19', 'aria-label': 'Key' });

  const op = (name) => {
    const key = parseKey(input.value);
    if (key === null) {
      toast('Type a word or a number first.', { tone: 'warn', icon: 'info' });
      input.focus();
      return;
    }
    if (name === 'insert' && table.size >= 40) {
      toast('That is plenty of keys for one screen. Try deleting some.', { tone: 'warn' });
      return;
    }
    player.load(table[name](key), { autoplay: true });
    input.select();
  };

  const controls = h(
    'div',
    { class: 'viz-controls' },
    h(
      'form',
      {
        class: 'viz-field',
        onsubmit: (e) => {
          e.preventDefault();
          op('insert');
        },
      },
      h('span', {}, 'Key'),
      input,
    ),
    h('button', { class: 'btn btn-sm btn-primary', onclick: () => op('insert') }, 'Insert'),
    h('button', { class: 'btn btn-sm', onclick: () => op('search') }, 'Search'),
    h('button', { class: 'btn btn-sm', onclick: () => op('delete') }, 'Delete'),
    field(
      'Buckets (m)',
      select(
        [
          ['5', '5'],
          ['7', '7'],
          ['11', '11'],
          ['13', '13'],
        ],
        '7',
        (v) => {
          const keys = table.buckets.flat();
          table = new HashTable(Number(v));
          keys.forEach((k) => table.insert(k));
          player.load(table.idle(`Rehashed ${keys.length} keys into ${v} buckets. Notice how the chains change.`));
        },
      ),
    ),
    h(
      'button',
      {
        class: 'btn btn-sm',
        onclick: () => {
          ['ant', 'elk', 'yak', 'emu', 'cow', 'pig', 'hen'].forEach((k) => table.insert(k));
          player.load(table.idle('Added 7 more animals. Watch the load factor and the chain lengths.'));
        },
      },
      'Add a batch',
    ),
  );

  player.load(table.idle());
  return { el: h('div', { class: 'viz' }, controls, h('div', { class: 'stage' }, view.el), player.el), player };
}

// ---- Stack: bracket matching ------------------------------------------------------------------

function stackVisual(lesson, ctx) {
  const view = new StackView();
  const player = makePlayer(ctx, view, (f) => [
    ['Position', f.index < 0 ? '–' : `${Math.min(f.index + 1, f.chars.length)}/${f.chars.length}`],
    ['Stack depth', f.stack.length],
  ]);
  const input = h('input', { type: 'text', maxlength: 40, value: '{ [ ( ) ( ) ] }', class: 'mono', 'aria-label': 'Brackets to check' });
  const run = (autoplay = true) => player.load(bracketFrames(input.value), { autoplay });
  const preset = (text) => () => {
    input.value = text;
    run();
  };

  const controls = h(
    'div',
    { class: 'viz-controls' },
    h(
      'form',
      {
        class: 'viz-field grow',
        onsubmit: (e) => {
          e.preventDefault();
          run();
        },
      },
      h('span', {}, 'Check'),
      input,
      h('button', { class: 'btn btn-sm btn-primary' }, 'Run'),
    ),
    h('button', { class: 'btn btn-sm', onclick: preset('if (a[i] > (b + c)) { go(); }') }, 'Code'),
    h('button', { class: 'btn btn-sm', onclick: preset('( [ ) ]') }, 'Crossed'),
    h('button', { class: 'btn btn-sm', onclick: preset('( ( ( )') }, 'Unclosed'),
  );
  run(false);
  return { el: h('div', { class: 'viz' }, controls, h('div', { class: 'stage' }, view.el), player.el), player };
}

// ---- LCS dynamic programming table --------------------------------------------------------------

function lcsVisual(lesson, ctx) {
  const view = new TableView();
  const player = makePlayer(ctx, view, (f) => {
    const filled = f.table.flat().filter((v) => v !== null).length;
    return [
      ['Cells filled', `${filled}/${f.table.length * f.table[0].length}`],
      ['Best so far', f.table.flat().reduce((m, v) => Math.max(m, v ?? 0), 0)],
    ];
  });
  const a = h('input', { type: 'text', value: 'ABCBDAB', maxlength: 12, class: 'mono', 'aria-label': 'First string' });
  const b = h('input', { type: 'text', value: 'BDCABA', maxlength: 12, class: 'mono', 'aria-label': 'Second string' });
  const run = (autoplay = true) => player.load(lcsFrames(a.value.trim(), b.value.trim()), { autoplay });
  const controls = h(
    'form',
    {
      class: 'viz-controls',
      onsubmit: (e) => {
        e.preventDefault();
        run();
      },
    },
    field('String A', a),
    field('String B', b),
    h('button', { class: 'btn btn-sm btn-primary' }, 'Fill the table'),
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn-sm',
        onclick: () => {
          a.value = 'GATTACA';
          b.value = 'TAGACCA';
          run();
        },
      },
      'DNA example',
    ),
  );
  run(false);
  return { el: h('div', { class: 'viz' }, controls, h('div', { class: 'stage' }, view.el), player.el), player };
}

// ---- Big-O growth -------------------------------------------------------------------------------

function growthVisual() {
  return { el: h('div', { class: 'viz' }, h('div', { class: 'stage stage-growth' }, growthView())), player: null };
}
