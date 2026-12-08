// Interactive Big-O growth chart: drag n and watch the curves pull apart.

import { h, svg } from '../core/dom.js';

export const CLASSES = [
  { id: 'O(1)', f: () => 1, example: 'Reading an array element' },
  { id: 'O(log n)', f: (n) => Math.max(1, Math.log2(n)), example: 'Binary search' },
  { id: 'O(n)', f: (n) => n, example: 'Linear search' },
  { id: 'O(n log n)', f: (n) => n * Math.max(1, Math.log2(n)), example: 'Merge sort' },
  { id: 'O(n²)', f: (n) => n * n, example: 'Bubble sort' },
  { id: 'O(2ⁿ)', f: (n) => 2 ** n, example: 'Trying every subset' },
];

/** Human-friendly time for `ops` operations at one operation per microsecond. */
export function formatDuration(ops) {
  const s = ops / 1e6;
  if (!Number.isFinite(s) || s > 4.35e17) return 'longer than the age of the universe';
  if (s < 1e-3) return `${+(s * 1e6).toPrecision(3)} µs`;
  if (s < 1) return `${+(s * 1e3).toPrecision(3)} ms`;
  if (s < 60) return `${+s.toPrecision(3)} s`;
  if (s < 3600) return `${+(s / 60).toPrecision(3)} minutes`;
  if (s < 86400) return `${+(s / 3600).toPrecision(3)} hours`;
  if (s < 3.156e7) return `${+(s / 86400).toPrecision(3)} days`;
  return `${(s / 3.156e7).toExponential(2).replace('e+', ' × 10^')} years`;
}

export function formatOps(x) {
  if (!Number.isFinite(x)) return '∞';
  if (x < 1e6) return Math.round(x).toLocaleString();
  return x.toExponential(2).replace('e+', ' × 10^');
}

export function growthView() {
  const visible = new Set(CLASSES.map((c) => c.id));
  let n = 16;

  const chart = h('div', { class: 'growth-chart' });
  const table = h('tbody');
  const nLabel = h('output', { class: 'mono' }, n);
  const slider = h('input', {
    type: 'range',
    min: 2,
    max: 64,
    value: n,
    'aria-label': 'Input size n',
    oninput: () => {
      n = Number(slider.value);
      nLabel.textContent = n;
      draw();
    },
  });

  const legend = h(
    'div',
    { class: 'growth-legend' },
    CLASSES.map((c, i) =>
      h(
        'button',
        {
          class: 'legend-chip on',
          style: { '--c': `var(--series-${i + 1})` },
          'aria-pressed': 'true',
          onclick: (e) => {
            if (visible.has(c.id)) visible.delete(c.id);
            else visible.add(c.id);
            e.currentTarget.classList.toggle('on', visible.has(c.id));
            e.currentTarget.setAttribute('aria-pressed', String(visible.has(c.id)));
            draw();
          },
        },
        h('span', { class: 'swatch' }),
        c.id,
      ),
    ),
  );

  function draw() {
    const W = 640;
    const H = 300;
    const pad = { l: 56, r: 16, t: 14, b: 30 };
    const shown = CLASSES.map((c, i) => ({ ...c, i })).filter((c) => visible.has(c.id));
    const finite = shown.filter((c) => c.id !== 'O(2ⁿ)');
    const yMax = Math.max(1, ...(finite.length ? finite : shown).map((c) => c.f(n))) * 1.08;
    const x = (v) => pad.l + ((v - 1) / (n - 1)) * (W - pad.l - pad.r);
    const y = (v) => H - pad.b - (Math.min(v, yMax * 1.5) / yMax) * (H - pad.t - pad.b);

    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Growth of each complexity class up to n = ${n}` });
    // Grid lines and labels
    for (let k = 0; k <= 4; k++) {
      const v = (yMax / 4) * k;
      root.append(svg('line', { x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v), class: 'gridline' }));
      root.append(svg('text', { x: pad.l - 8, y: y(v), 'text-anchor': 'end', dy: '0.35em', class: 'axis' }, formatOps(v)));
    }
    root.append(svg('text', { x: W - pad.r, y: H - 8, 'text-anchor': 'end', class: 'axis' }, `n = ${n}`));
    root.append(svg('text', { x: pad.l, y: H - 8, class: 'axis' }, 'n = 1'));
    const clip = svg('clipPath', { id: 'growth-clip' }, svg('rect', { x: pad.l, y: pad.t, width: W - pad.l - pad.r, height: H - pad.t - pad.b }));
    root.append(svg('defs', {}, clip));

    for (const c of shown) {
      const pts = [];
      for (let k = 0; k <= 80; k++) {
        const v = 1 + ((n - 1) * k) / 80;
        pts.push(`${x(v).toFixed(1)},${y(c.f(v)).toFixed(1)}`);
      }
      root.append(svg('polyline', { points: pts.join(' '), class: 'series', style: `stroke: var(--series-${c.i + 1})`, 'clip-path': 'url(#growth-clip)' }));
    }
    chart.replaceChildren(root);

    table.replaceChildren(
      ...CLASSES.map((c, i) =>
        h(
          'tr',
          { class: !visible.has(c.id) && 'faded' },
          h('td', {}, h('span', { class: 'swatch', style: { background: `var(--series-${i + 1})` } }), h('strong', { class: 'mono' }, c.id)),
          h('td', { class: 'muted' }, c.example),
          h('td', { class: 'mono num' }, formatOps(c.f(n))),
          h('td', { class: 'mono num' }, formatOps(c.f(1e6))),
          h('td', {}, formatDuration(c.f(1e6))),
        ),
      ),
    );
  }

  draw();

  return h(
    'div',
    { class: 'growth' },
    h('div', { class: 'growth-controls' }, h('label', {}, 'Input size ', h('strong', {}, 'n = ', nLabel)), slider),
    legend,
    chart,
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        { class: 'growth-table' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', {}, 'Class'),
            h('th', {}, 'Example'),
            h('th', {}, 'Steps at n (slider)'),
            h('th', {}, 'Steps at n = 1,000,000'),
            h('th', {}, 'Time at 1 µs per step'),
          ),
        ),
        table,
      ),
    ),
  );
}
