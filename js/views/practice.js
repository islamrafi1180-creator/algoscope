import { h, icon } from '../core/dom.js';
import { difficultyChip } from '../core/ui.js';
import { PROBLEMS, DIFFICULTIES, dailyProblem } from '../content/problems.js';
import { lessonById } from '../content/lessons.js';
import { pageHead } from './common.js';

const filters = { difficulty: 'all', status: 'all', tag: 'all', q: '' };

export default {
  title: 'Practice',
  render({ store }) {
    const s = store.state;
    const statusOf = (p) => s.problems[p.id]?.status || 'todo';
    const solved = PROBLEMS.filter((p) => statusOf(p) === 'solved').length;
    const tags = [...new Set(PROBLEMS.flatMap((p) => p.tags))].sort();

    const ring = (diff) => {
      const all = PROBLEMS.filter((p) => p.difficulty === diff);
      const done = all.filter((p) => statusOf(p) === 'solved').length;
      return h(
        'div',
        { class: `diff-stat diff-${diff.toLowerCase()}` },
        h('div', { class: 'ring', style: { '--p': all.length ? done / all.length : 0 } }, h('span', {}, done)),
        h('div', {}, h('strong', {}, diff), h('span', { class: 'muted small' }, `${done} of ${all.length}`)),
      );
    };

    const rows = h('tbody');
    const count = h('span', { class: 'muted small' });
    const draw = () => {
      const q = filters.q.toLowerCase().trim();
      const list = PROBLEMS.filter(
        (p) =>
          (filters.difficulty === 'all' || p.difficulty === filters.difficulty) &&
          (filters.status === 'all' || statusOf(p) === filters.status) &&
          (filters.tag === 'all' || p.tags.includes(filters.tag)) &&
          (!q || `${p.title} ${p.tags.join(' ')}`.toLowerCase().includes(q)),
      );
      count.textContent = `${list.length} problem${list.length === 1 ? '' : 's'}`;
      rows.replaceChildren(
        ...(list.length
          ? list.map((p, i) => {
              const st = statusOf(p);
              return h(
                'tr',
                { onclick: (e) => e.target.tagName !== 'A' && (location.hash = `#/practice/${p.id}`) },
                h('td', { class: 'num muted' }, PROBLEMS.indexOf(p) + 1),
                h(
                  'td',
                  {},
                  h(
                    'span',
                    { class: ['status-dot', st !== 'todo' && `is-${st}`], title: st === 'todo' ? 'Not started' : st[0].toUpperCase() + st.slice(1) },
                    st === 'solved' && icon('check', 12),
                  ),
                ),
                h('td', {}, h('a', { href: `#/practice/${p.id}`, class: 'problem-title' }, p.title)),
                h('td', {}, difficultyChip(p.difficulty)),
                h(
                  'td',
                  { class: 'hide-sm' },
                  h(
                    'div',
                    { class: 'chips' },
                    p.tags.map((t) => h('span', { class: 'chip chip-soft' }, t)),
                  ),
                ),
                h(
                  'td',
                  { class: 'hide-sm' },
                  p.lessons[0] && h('a', { class: 'link small', href: `#/learn/${p.lessons[0]}` }, icon('learn', 13), lessonById.get(p.lessons[0]).title),
                ),
              );
            })
          : [h('tr', {}, h('td', { colspan: 6, class: 'muted empty-row' }, 'No problems match these filters.'))]),
      );
    };

    const select = (key, options, label) => {
      const el = h(
        'select',
        {
          'aria-label': label,
          onchange: () => {
            filters[key] = el.value;
            draw();
          },
        },
        options.map(([v, l]) => h('option', { value: v }, l)),
      );
      el.value = filters[key];
      return el;
    };
    const search = h('input', {
      type: 'search',
      placeholder: 'Search problems…',
      value: filters.q,
      'aria-label': 'Search problems',
      oninput: () => {
        filters.q = search.value;
        draw();
      },
    });

    const daily = dailyProblem();
    draw();
    return h(
      'div',
      { class: 'page' },
      pageHead(
        'Practice',
        'Write real JavaScript and run it against test cases, right in your browser. Hidden tests check edge cases and performance, just like an online judge.',
      ),
      h(
        'section',
        { class: 'practice-top' },
        h(
          'div',
          { class: 'card solved-card' },
          h('div', { class: 'big-num' }, h('strong', {}, solved), h('span', { class: 'muted' }, `/ ${PROBLEMS.length} solved`)),
          h('div', { class: 'diff-stats' }, DIFFICULTIES.map(ring)),
        ),
        h(
          'a',
          { class: 'card daily-mini', href: `#/practice/${daily.id}` },
          h('p', { class: 'eyebrow' }, icon('target', 14), 'Daily challenge'),
          h('strong', {}, daily.title),
          h(
            'div',
            { class: 'chips' },
            difficultyChip(daily.difficulty),
            statusOf(daily) === 'solved' && h('span', { class: 'done-pill' }, icon('check', 12), 'Solved'),
          ),
        ),
      ),
      h(
        'div',
        { class: 'toolbar' },
        h('label', { class: 'search-box' }, icon('search', 16), search),
        select('difficulty', [['all', 'All difficulties'], ...DIFFICULTIES.map((d) => [d, d])], 'Difficulty'),
        select('tag', [['all', 'All topics'], ...tags.map((t) => [t, t])], 'Topic'),
        select(
          'status',
          [
            ['all', 'Any status'],
            ['todo', 'Not started'],
            ['attempted', 'Attempted'],
            ['solved', 'Solved'],
          ],
          'Status',
        ),
        count,
      ),
      h(
        'div',
        { class: 'table-card' },
        h(
          'table',
          { class: 'problem-table' },
          h(
            'thead',
            {},
            h(
              'tr',
              {},
              h('th', {}, '#'),
              h('th', { 'aria-label': 'Status' }),
              h('th', {}, 'Problem'),
              h('th', {}, 'Difficulty'),
              h('th', { class: 'hide-sm' }, 'Topics'),
              h('th', { class: 'hide-sm' }, 'Related lesson'),
            ),
          ),
          rows,
        ),
      ),
    );
  },
};
