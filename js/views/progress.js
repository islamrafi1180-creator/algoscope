import { h, icon, plural } from '../core/dom.js';
import { progressBar } from '../core/ui.js';
import { streak, longestStreak, level, heatmap, intensity } from '../core/progress.js';
import { ACHIEVEMENTS } from '../core/achievements.js';
import { CATEGORIES, LESSONS, lessonsIn } from '../content/lessons.js';
import { PROBLEMS, DIFFICULTIES } from '../content/problems.js';
import { TOPICS } from '../content/topics.js';
import { pageHead, statTile } from './common.js';

export default {
  title: 'Progress',
  render({ store }) {
    const s = store.state;
    const lvl = level(s.xp);
    const lessonsDone = LESSONS.filter((l) => store.isLessonDone(l.id)).length;
    const solved = PROBLEMS.filter((p) => s.problems[p.id]?.status === 'solved').length;
    const perfect = Object.values(s.quizzes).filter((q) => q.best === q.total).length;
    const unlocked = ACHIEVEMENTS.filter((a) => s.achievements[a.id]).length;

    return h(
      'div',
      { class: 'page' },
      pageHead('Your progress', 'Everything is saved in this browser. Back it up from Settings if you switch devices.'),
      h(
        'section',
        { class: 'level-card card' },
        h('div', { class: 'level-badge' }, h('span', { class: 'muted small' }, 'Level'), h('strong', {}, lvl.level)),
        h(
          'div',
          { class: 'grow' },
          h(
            'div',
            { class: 'level-row' },
            h('strong', {}, `${s.xp} XP`),
            h('span', { class: 'muted small' }, `${lvl.needed - lvl.into} XP to level ${lvl.level + 1}`),
          ),
          progressBar(lvl.progress, 'Level progress'),
          h(
            'p',
            { class: 'muted small' },
            'Earn XP by completing lessons (+10), solving problems (+10 / +20 / +35), acing quizzes (+5) and opening revision topics (+5).',
          ),
        ),
      ),
      h(
        'section',
        { class: 'stat-grid' },
        statTile('Lessons completed', `${lessonsDone}/${LESSONS.length}`, null, 'learn'),
        statTile('Problems solved', `${solved}/${PROBLEMS.length}`, null, 'code'),
        statTile('Perfect quizzes', perfect, null, 'star'),
        statTile('Current streak', plural(streak(s.activity), 'day'), `Best: ${plural(longestStreak(s.activity), 'day')}`, 'flame'),
      ),
      h('section', { class: 'panel' }, h('h2', { class: 'panel-title' }, icon('chart', 16), 'Activity'), activityMap(s.activity)),
      h(
        'div',
        { class: 'two-col' },
        h(
          'section',
          { class: 'panel' },
          h('h2', { class: 'panel-title' }, icon('learn', 16), 'Lessons by topic'),
          h(
            'ul',
            { class: 'bar-list' },
            CATEGORIES.map((c) => {
              const all = lessonsIn(c.id);
              const done = all.filter((l) => store.isLessonDone(l.id)).length;
              return h(
                'li',
                {},
                h('span', {}, c.title),
                progressBar(done / all.length, c.title),
                h('span', { class: 'mono small muted' }, `${done}/${all.length}`),
              );
            }),
            (() => {
              const read = TOPICS.filter((t) => s.topics[t.id]?.readAt).length;
              return h(
                'li',
                {},
                h('span', {}, 'Revision topics read'),
                progressBar(read / TOPICS.length, 'Revision'),
                h('span', { class: 'mono small muted' }, `${read}/${TOPICS.length}`),
              );
            })(),
          ),
        ),
        h(
          'section',
          { class: 'panel' },
          h('h2', { class: 'panel-title' }, icon('code', 16), 'Problems by difficulty'),
          h(
            'ul',
            { class: 'bar-list' },
            DIFFICULTIES.map((d) => {
              const all = PROBLEMS.filter((p) => p.difficulty === d);
              const done = all.filter((p) => s.problems[p.id]?.status === 'solved').length;
              return h(
                'li',
                { class: `diff-${d.toLowerCase()}` },
                h('span', {}, d),
                progressBar(done / all.length, d),
                h('span', { class: 'mono small muted' }, `${done}/${all.length}`),
              );
            }),
          ),
          h('p', { class: 'muted small' }, `${Object.values(s.problems).reduce((n, p) => n + (p.attempts || 0), 0)} submissions in total.`),
        ),
      ),
      h(
        'section',
        { class: 'section' },
        h('div', { class: 'section-head' }, h('h2', {}, 'Achievements'), h('span', { class: 'muted' }, `${unlocked} of ${ACHIEVEMENTS.length} unlocked`)),
        h(
          'div',
          { class: 'achievements' },
          ACHIEVEMENTS.map((a) => {
            const at = s.achievements[a.id];
            return h(
              'div',
              { class: ['achievement', at ? 'unlocked' : 'locked'] },
              h('span', { class: 'ach-icon' }, icon(at ? a.icon : 'lock', 20)),
              h(
                'div',
                {},
                h('strong', {}, a.title),
                h('span', { class: 'muted small' }, a.desc),
                at &&
                  h(
                    'span',
                    { class: 'small ach-date' },
                    `Unlocked ${new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`,
                  ),
              ),
            );
          }),
        ),
      ),
    );
  },
};

function activityMap(activity) {
  const { columns, max } = heatmap(activity, 26);
  let lastMonth = -1;
  const months = columns.map((col, i) => {
    const m = new Date(col[0].date).getMonth();
    if (m === lastMonth) return null;
    lastMonth = m;
    return h('span', { style: { gridColumn: i + 1 } }, new Date(col[0].date).toLocaleDateString(undefined, { month: 'short' }));
  });
  const total = Object.values(activity).reduce((a, b) => a + b, 0);
  return h(
    'div',
    { class: 'heat' },
    h('div', { class: 'heat-months', style: { gridTemplateColumns: `repeat(${columns.length}, minmax(9px, 17px))` } }, months),
    h(
      'div',
      { class: 'heat-grid', style: { gridTemplateColumns: `repeat(${columns.length}, minmax(9px, 17px))` } },
      columns.map((col) =>
        col.map((cell) =>
          h('span', {
            class: ['heat-cell', `l${intensity(cell.count, max)}`, cell.future && 'future'],
            title: cell.future
              ? ''
              : `${plural(cell.count, 'activity', 'activities')} on ${new Date(cell.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`,
          }),
        ),
      ),
    ),
    h(
      'div',
      { class: 'heat-foot muted small' },
      h('span', {}, `${plural(total, 'activity', 'activities')} in total`),
      h(
        'span',
        { class: 'heat-legend' },
        'Less',
        [0, 1, 2, 3, 4].map((l) => h('i', { class: `heat-cell l${l}` })),
        'More',
      ),
    ),
  );
}
