// Interactive tools embedded in revision topics.

import { h, svg, icon } from '../core/dom.js';
import { toast } from '../core/ui.js';
import { schedule, ALGORITHMS } from '../tools/scheduler.js';
import { join, STUDENTS, ENROLMENTS, JOIN_SQL, JOIN_NOTES } from '../tools/joins.js';

// ---- CPU scheduling simulator -----------------------------------------------------------------

const DEFAULT_PROCS = [
  { id: 'P1', arrival: 0, burst: 8, priority: 3 },
  { id: 'P2', arrival: 1, burst: 4, priority: 1 },
  { id: 'P3', arrival: 2, burst: 9, priority: 4 },
  { id: 'P4', arrival: 3, burst: 5, priority: 2 },
];

export function schedulerTool() {
  let procs = DEFAULT_PROCS.map((p) => ({ ...p }));
  let algorithm = 'srtf';
  let quantum = 3;

  const table = h('tbody');
  const gantt = h('div', { class: 'gantt-wrap' });
  const stats = h('div', { class: 'sched-stats' });
  const compare = h('div', { class: 'sched-compare' });
  const quantumField = h('label', { class: 'viz-field' }, h('span', {}, 'Quantum'));
  const quantumInput = h('input', {
    type: 'number',
    min: 1,
    max: 10,
    value: quantum,
    class: 'num-input',
    oninput: () => {
      quantum = Math.max(1, Math.min(10, Number(quantumInput.value) || 1));
      draw();
    },
  });
  quantumField.append(quantumInput);

  const colour = (id) => `var(--series-${(procs.findIndex((p) => p.id === id) % 6) + 1})`;

  const numCell = (p, key, min, max) =>
    h(
      'td',
      {},
      h('input', {
        type: 'number',
        min,
        max,
        value: p[key],
        class: 'num-input sm',
        'aria-label': `${p.id} ${key}`,
        oninput: (e) => {
          const v = Number(e.target.value);
          if (Number.isInteger(v) && v >= min && v <= max) {
            p[key] = v;
            draw(false);
          }
        },
      }),
    );

  const drawTable = () => {
    table.replaceChildren(
      ...procs.map((p, i) =>
        h(
          'tr',
          {},
          h('td', {}, h('span', { class: 'proc-chip', style: { background: colour(p.id) } }, p.id)),
          numCell(p, 'arrival', 0, 30),
          numCell(p, 'burst', 1, 20),
          numCell(p, 'priority', 1, 9),
          h(
            'td',
            {},
            h(
              'button',
              {
                class: 'icon-btn',
                'aria-label': `Remove ${p.id}`,
                disabled: procs.length <= 1,
                onclick: () => {
                  procs.splice(i, 1);
                  draw();
                },
              },
              icon('trash', 15),
            ),
          ),
        ),
      ),
    );
  };

  const draw = (redrawTable = true) => {
    if (redrawTable) drawTable();
    quantumField.hidden = algorithm !== 'rr';
    const r = schedule(procs, algorithm, { quantum });
    const span = r.makespan || 1;

    gantt.replaceChildren(
      h(
        'div',
        { class: 'gantt', role: 'img', 'aria-label': `Gantt chart: ${r.segments.map((s) => `${s.id || 'idle'} ${s.start}–${s.end}`).join(', ')}` },
        r.segments.map((s) =>
          h(
            'div',
            {
              class: ['gantt-seg', !s.id && 'idle'],
              style: { flex: s.end - s.start, background: s.id ? colour(s.id) : null },
              title: `${s.id || 'Idle'}: ${s.start}–${s.end}`,
            },
            h('span', {}, s.id || 'idle'),
          ),
        ),
      ),
      h(
        'div',
        { class: 'gantt-ticks mono' },
        [0, ...r.segments.map((s) => s.end)].map((t) => h('span', { style: { left: `${(t / span) * 100}%` } }, t)),
      ),
    );

    stats.replaceChildren(
      h(
        'div',
        { class: 'table-wrap' },
        h(
          'table',
          { class: 'data' },
          h(
            'thead',
            {},
            h(
              'tr',
              {},
              ['Process', 'Arrival', 'Burst', 'Completion', 'Turnaround', 'Waiting', 'Response'].map((x) => h('th', {}, x)),
            ),
          ),
          h(
            'tbody',
            {},
            r.stats.map((s) =>
              h(
                'tr',
                {},
                h('td', {}, h('span', { class: 'proc-chip', style: { background: colour(s.id) } }, s.id)),
                [s.arrival, s.burst, s.completion, s.turnaround, s.waiting, s.response].map((v) => h('td', { class: 'mono num' }, v)),
              ),
            ),
            h(
              'tr',
              { class: 'avg-row' },
              h('td', { colspan: 4 }, 'Average'),
              [r.averages.turnaround, r.averages.waiting, r.averages.response].map((v) => h('td', { class: 'mono num' }, v.toFixed(2))),
            ),
          ),
        ),
      ),
      h('p', { class: 'muted small' }, `Total time ${r.makespan} · ${r.contextSwitches} context switch${r.contextSwitches === 1 ? '' : 'es'}`),
    );

    // Compare average waiting time across all algorithms.
    const all = Object.keys(ALGORITHMS).map((k) => ({ k, w: schedule(procs, k, { quantum }).averages.waiting }));
    const max = Math.max(...all.map((a) => a.w), 1);
    const best = Math.min(...all.map((a) => a.w));
    compare.replaceChildren(
      h('h4', {}, 'Average waiting time by algorithm'),
      ...all.map((a) =>
        h(
          'div',
          { class: ['cmp-row', a.k === algorithm && 'current'] },
          h('span', { class: 'cmp-label small' }, ALGORITHMS[a.k]),
          h('div', { class: 'cmp-bar' }, h('span', { style: { width: `${(a.w / max) * 100}%` }, class: a.w === best ? 'best' : '' })),
          h('span', { class: 'mono small' }, a.w.toFixed(2)),
        ),
      ),
    );
  };

  const algoSelect = h(
    'select',
    {
      'aria-label': 'Algorithm',
      onchange: () => {
        algorithm = algoSelect.value;
        draw(false);
      },
    },
    Object.entries(ALGORITHMS).map(([k, label]) => h('option', { value: k }, label)),
  );
  algoSelect.value = algorithm;

  draw();
  return h(
    'div',
    { class: 'panel tool scheduler' },
    h('h3', { class: 'panel-title' }, icon('cpu', 16), 'CPU scheduling simulator'),
    h(
      'div',
      { class: 'viz-controls' },
      h('label', { class: 'viz-field' }, h('span', {}, 'Algorithm'), algoSelect),
      quantumField,
      h(
        'button',
        {
          class: 'btn btn-sm',
          onclick: () => {
            if (procs.length >= 8) return toast('Eight processes is plenty to see the pattern.', { tone: 'warn' });
            const used = new Set(procs.map((p) => p.id));
            let n = 1;
            while (used.has(`P${n}`)) n++;
            procs.push({
              id: `P${n}`,
              arrival: Math.floor(Math.random() * 8),
              burst: 1 + Math.floor(Math.random() * 9),
              priority: 1 + Math.floor(Math.random() * 5),
            });
            draw();
          },
        },
        icon('sparkle', 14),
        'Add process',
      ),
      h(
        'button',
        {
          class: 'btn btn-sm',
          onclick: () => {
            procs = DEFAULT_PROCS.map((p) => ({ ...p }));
            draw();
          },
        },
        icon('refresh', 14),
        'Reset',
      ),
    ),
    h(
      'div',
      { class: 'sched-grid' },
      h(
        'div',
        { class: 'table-wrap' },
        h(
          'table',
          { class: 'data proc-table' },
          h(
            'thead',
            {},
            h(
              'tr',
              {},
              ['', 'Arrival', 'Burst', 'Priority', ''].map((x) => h('th', {}, x)),
            ),
          ),
          table,
        ),
      ),
      compare,
    ),
    gantt,
    stats,
    h('p', { class: 'muted small' }, 'Lower priority numbers run first. Edit any value and everything recalculates instantly.'),
  );
}

// ---- SQL joins playground ----------------------------------------------------------------------

export function joinsTool() {
  let type = 'inner';
  const result = h('div');
  const sql = h('pre', { class: 'code-block sql mono' });
  const note = h('p', { class: 'join-note' });
  const venn = h('div', { class: 'venn' });

  const sourceTable = (title, rows, cols, hl) =>
    h(
      'div',
      { class: 'src-table' },
      h('h4', {}, title),
      h(
        'table',
        { class: 'data' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            cols.map((c) => h('th', { class: 'mono' }, c)),
          ),
        ),
        h(
          'tbody',
          {},
          rows.map((r) =>
            h(
              'tr',
              { class: hl(r) ? 'kept' : 'dropped' },
              cols.map((c) => h('td', { class: 'mono' }, r[c])),
            ),
          ),
        ),
      ),
    );

  const sources = h('div', { class: 'join-sources' });

  const draw = () => {
    const rows = join(STUDENTS, ENROLMENTS, 'student_id', type);
    sql.textContent = JOIN_SQL[type];
    note.textContent = JOIN_NOTES[type];
    const keptLeft = new Set(rows.map((r) => r.left).filter(Boolean));
    const keptRight = new Set(rows.map((r) => r.right).filter(Boolean));
    sources.replaceChildren(
      sourceTable('students', STUDENTS, ['student_id', 'name'], (r) => keptLeft.has(r)),
      sourceTable('enrolments', ENROLMENTS, ['student_id', 'module'], (r) => keptRight.has(r)),
    );
    const nullCell = (v) => (v == null ? h('td', { class: 'null mono' }, 'NULL') : h('td', { class: 'mono' }, v));
    result.replaceChildren(
      h('h4', {}, `Result: ${rows.length} row${rows.length === 1 ? '' : 's'}`),
      h(
        'table',
        { class: 'data' },
        h('thead', {}, h('tr', {}, h('th', { class: 'mono' }, 'name'), h('th', { class: 'mono' }, 'module'))),
        h(
          'tbody',
          {},
          rows.map((r) => h('tr', {}, nullCell(r.left?.name), nullCell(r.right?.module))),
        ),
      ),
    );
    // Venn diagram showing which regions are included.
    const L = type === 'left' || type === 'full';
    const R = type === 'right' || type === 'full';
    venn.replaceChildren(
      svg(
        'svg',
        { viewBox: '0 0 200 110', role: 'img', 'aria-label': `${type} join Venn diagram` },
        svg('defs', {}, svg('clipPath', { id: 'clip-l' }, svg('circle', { cx: 75, cy: 55, r: 45 }))),
        svg('circle', { cx: 75, cy: 55, r: 45, class: L ? 'on' : 'off' }),
        svg('circle', { cx: 125, cy: 55, r: 45, class: R ? 'on' : 'off' }),
        svg('circle', { cx: 125, cy: 55, r: 45, class: 'on', 'clip-path': 'url(#clip-l)' }),
        svg('circle', { cx: 75, cy: 55, r: 45, class: 'ring' }),
        svg('circle', { cx: 125, cy: 55, r: 45, class: 'ring' }),
        svg('text', { x: 52, y: 58, 'text-anchor': 'middle' }, 'students'),
        svg('text', { x: 148, y: 58, 'text-anchor': 'middle' }, 'enrolments'),
      ),
    );
    buttons.forEach((b) => {
      b.classList.toggle('active', b.dataset.type === type);
      b.setAttribute('aria-pressed', String(b.dataset.type === type));
    });
  };

  const buttons = ['inner', 'left', 'right', 'full'].map((t) =>
    h(
      'button',
      {
        class: 'seg',
        dataset: { type: t },
        onclick: () => {
          type = t;
          draw();
        },
      },
      `${t === 'full' ? 'FULL OUTER' : t.toUpperCase()} JOIN`,
    ),
  );

  draw();
  return h(
    'div',
    { class: 'panel tool joins' },
    h('h3', { class: 'panel-title' }, icon('database', 16), 'SQL joins playground'),
    h('div', { class: 'segmented wrap', role: 'group', 'aria-label': 'Join type' }, buttons),
    h('div', { class: 'join-top' }, venn, h('div', {}, sql, note)),
    sources,
    h('div', { class: 'join-result' }, result),
  );
}
