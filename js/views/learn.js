import { h, icon } from '../core/dom.js';
import { progressBar } from '../core/ui.js';
import { CATEGORIES, LESSONS, lessonsIn } from '../content/lessons.js';
import { pageHead, lessonCard } from './common.js';

const filters = { level: 'all', status: 'all', q: '' };

export default {
  title: 'Learn',
  render({ store }) {
    const done = LESSONS.filter((l) => store.isLessonDone(l.id)).length;
    const body = h('div', { class: 'catalogue' });

    const draw = () => {
      const q = filters.q.trim().toLowerCase();
      const visible = (l) =>
        (filters.level === 'all' || l.level === filters.level) &&
        (filters.status === 'all' || (filters.status === 'done') === store.isLessonDone(l.id)) &&
        (!q || `${l.title} ${l.summary} ${l.category}`.toLowerCase().includes(q));
      const sections = CATEGORIES.map((cat) => {
        const all = lessonsIn(cat.id);
        const shown = all.filter(visible);
        if (!shown.length) return null;
        const catDone = all.filter((l) => store.isLessonDone(l.id)).length;
        return h(
          'section',
          { class: 'cat-section', id: `cat-${cat.id}` },
          h(
            'header',
            { class: 'cat-head' },
            h('span', { class: 'cat-icon lg' }, icon(cat.icon, 22)),
            h('div', { class: 'grow' }, h('h2', {}, cat.title), h('p', { class: 'muted small' }, cat.blurb)),
            h(
              'div',
              { class: 'cat-progress' },
              h('span', { class: 'muted small' }, `${catDone}/${all.length}`),
              progressBar(catDone / all.length, `${cat.title} progress`),
            ),
          ),
          h(
            'div',
            { class: 'card-grid' },
            shown.map((l) => lessonCard(l, store)),
          ),
        );
      }).filter(Boolean);
      body.replaceChildren(...(sections.length ? sections : [h('p', { class: 'empty-state muted' }, 'No lessons match those filters.')]));
    };

    const seg = (key, options) =>
      h(
        'div',
        { class: 'segmented', role: 'group' },
        options.map(([value, label]) =>
          h(
            'button',
            {
              class: ['seg', filters[key] === value && 'active'],
              'aria-pressed': String(filters[key] === value),
              onclick: (e) => {
                filters[key] = value;
                e.currentTarget.parentElement.querySelectorAll('.seg').forEach((b) => {
                  b.classList.toggle('active', b === e.currentTarget);
                  b.setAttribute('aria-pressed', String(b === e.currentTarget));
                });
                draw();
              },
            },
            label,
          ),
        ),
      );

    const search = h('input', {
      type: 'search',
      placeholder: 'Filter lessons…',
      value: filters.q,
      'aria-label': 'Filter lessons',
      oninput: () => {
        filters.q = search.value;
        draw();
      },
    });

    draw();
    return h(
      'div',
      { class: 'page' },
      pageHead(
        'Learn',
        `${LESSONS.length} interactive lessons. You've completed ${done}. Every lesson has a visualiser you can control, the code, and a quiz.`,
      ),
      h(
        'div',
        { class: 'toolbar' },
        h('label', { class: 'search-box' }, icon('search', 16), search),
        seg('level', [
          ['all', 'All levels'],
          ['Beginner', 'Beginner'],
          ['Intermediate', 'Intermediate'],
          ['Advanced', 'Advanced'],
        ]),
        seg('status', [
          ['all', 'All'],
          ['todo', 'To do'],
          ['done', 'Done'],
        ]),
      ),
      h(
        'nav',
        { class: 'cat-jump', 'aria-label': 'Jump to category' },
        CATEGORIES.map((c) =>
          h(
            'a',
            { href: `#/learn`, onclick: (e) => (e.preventDefault(), document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: 'smooth' })) },
            icon(c.icon, 14),
            c.title,
          ),
        ),
      ),
      body,
    );
  },
};
