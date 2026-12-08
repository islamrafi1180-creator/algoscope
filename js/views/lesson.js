import { h, icon, copyText } from '../core/dom.js';
import { tabs, toast, difficultyChip, confetti } from '../core/ui.js';
import { markdown, inline } from '../core/md.js';
import { highlightJS } from '../core/highlight.js';
import { quiz } from '../core/quiz.js';
import { setQuery } from '../core/router.js';
import { lessonById, neighbours } from '../content/lessons.js';
import { problemById } from '../content/problems.js';
import { createVisual } from '../viz/setups.js';
import { crumbs, categoryOf, problemLink } from './common.js';

const LEGENDS = {
  sort: [
    ['compare', 'Comparing'],
    ['swap', 'Swapping'],
    ['write', 'Writing'],
    ['pivot', 'Pivot / key / min'],
    ['sorted', 'In final place'],
  ],
  search: [
    ['compare', 'Checking'],
    ['pivot', 'Middle'],
    ['found', 'Found'],
    ['dim', 'Ruled out'],
  ],
  bst: [
    ['compare', 'Comparing'],
    ['path', 'Path taken'],
    ['found', 'Found / visited'],
    ['new', 'New / moved'],
    ['remove', 'Removing'],
  ],
  hash: [
    ['compare', 'Checking'],
    ['found', 'Found'],
    ['new', 'Inserted'],
    ['remove', 'Removing'],
  ],
};

export default {
  title: 'Lesson',
  render(ctx) {
    const { store, params, query } = ctx;
    const lesson = lessonById.get(params.id);
    if (!lesson) return notFound();
    store.visitLesson(lesson.id);
    const cat = categoryOf(lesson.category);

    // ---- side panel: explanation, counters and pseudocode ----
    const message = h('p', { class: 'step-message', 'aria-live': 'polite' });
    const statsRow = h('div', { class: 'step-stats' });
    const codeLines = (lesson.pseudocode || []).map((line, i) =>
      h('li', { class: 'pseudo-line', dataset: { line: i } }, h('span', { class: 'ln mono' }, i + 1), h('code', {}, line)),
    );
    let lastLine = -1;

    const onFrame = (frame, stats) => {
      message.innerHTML = inline(frame.message || '');
      statsRow.replaceChildren(
        ...stats.map(([label, value]) => h('div', { class: 'step-stat' }, h('span', { class: 'muted small' }, label), h('strong', { class: 'mono' }, value))),
      );
      if (frame.line !== lastLine) {
        codeLines[lastLine]?.classList.remove('active');
        const el = codeLines[frame.line];
        el?.classList.add('active');
        if (el?.parentElement?.isConnected) {
          const box = el.parentElement;
          const top = el.offsetTop - box.offsetTop;
          if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 30) box.scrollTop = top - 40;
        }
        lastLine = frame.line;
      }
    };

    const visual = createVisual(lesson, { store, onFrame });
    if (visual.player) ctx.onKey((e) => visual.player.handleKey(e));
    ctx.onCleanup(() => visual.player?.destroy());

    const legend = LEGENDS[lesson.visual.type];
    const side =
      lesson.visual.type === 'growth'
        ? null
        : h(
            'aside',
            { class: 'viz-side' },
            h('div', { class: 'panel step-panel' }, h('h2', { class: 'panel-title' }, icon('info', 16), "What's happening"), message, statsRow),
            codeLines.length > 0 &&
              h(
                'div',
                { class: 'panel pseudo-panel' },
                h('h2', { class: 'panel-title' }, icon('code', 16), 'Pseudocode'),
                h('ol', { class: 'pseudo' }, codeLines),
              ),
            legend &&
              h(
                'div',
                { class: 'legend' },
                legend
                  .filter(([k]) => k !== (lesson.visual.writes ? 'swap' : 'write'))
                  .map(([k, label]) => h('span', {}, h('i', { class: `sw sw-${k}` }), label)),
              ),
            visual.player && h('p', { class: 'muted small kbd-hint' }, h('kbd', {}, 'Space'), ' play/pause  ', h('kbd', {}, '←'), h('kbd', {}, '→'), ' step'),
          );

    // ---- header ----
    const completeBtn = h('button', { class: 'btn', onclick: () => toggleComplete() });
    const renderComplete = () => {
      const done = store.isLessonDone(lesson.id);
      completeBtn.className = done ? 'btn btn-done' : 'btn';
      completeBtn.replaceChildren(icon(done ? 'check' : 'target', 16), done ? 'Completed' : 'Mark complete');
      completeBtn.setAttribute('aria-pressed', String(done));
    };
    const toggleComplete = () => {
      if (store.isLessonDone(lesson.id)) {
        toast('Already completed. Retake the quiz any time to practise.', { icon: 'check' });
        return;
      }
      store.completeLesson(lesson.id);
      toast(`Lesson complete · +10 XP`, { icon: 'trophy', tone: 'good' });
      confetti(centreOf(completeBtn));
      renderComplete();
    };
    renderComplete();

    const header = h(
      'header',
      { class: 'lesson-head' },
      crumbs({ label: 'Learn', href: '#/learn' }, { label: cat.title, href: '#/learn' }, { label: lesson.title }),
      h('div', { class: 'lesson-title-row' }, h('div', {}, h('h1', {}, lesson.title), h('p', { class: 'lead muted' }, lesson.summary)), completeBtn),
      h(
        'div',
        { class: 'chips' },
        difficultyChip(lesson.level),
        h('span', { class: 'chip' }, icon('clock', 13), `${lesson.minutes} min read`),
        lesson.complexity?.worst && h('span', { class: 'chip mono', title: 'Worst-case time' }, `worst ${lesson.complexity.worst}`),
        lesson.complexity?.space && h('span', { class: 'chip mono', title: 'Extra space' }, `space ${lesson.complexity.space}`),
        lesson.complexity?.stable !== undefined && h('span', { class: 'chip' }, lesson.complexity.stable ? 'Stable' : 'Not stable'),
      ),
    );

    // ---- tabs ----
    const quizKey = `lesson:${lesson.id}`;
    const related = (lesson.problems || []).map((id) => problemById.get(id)).filter(Boolean);
    const tabList = [
      { id: 'lesson', label: 'Lesson', icon: 'learn', render: () => lessonBody(lesson) },
      lesson.code && { id: 'code', label: 'Code', icon: 'code', render: () => codeBlock(lesson.code) },
      {
        id: 'quiz',
        label: 'Quiz',
        icon: 'help',
        badge: store.state.quizzes[quizKey] ? `${store.state.quizzes[quizKey].best}/${store.state.quizzes[quizKey].total}` : null,
        render: () =>
          quiz(lesson.quiz, {
            title: `${lesson.title} quiz`,
            best: store.state.quizzes[quizKey]?.best,
            onFinish: (score, total) => {
              store.saveQuiz(quizKey, score, total);
              if (score / total >= 0.75 && !store.isLessonDone(lesson.id)) {
                store.completeLesson(lesson.id);
                renderComplete();
                toast('Quiz passed, lesson complete · +10 XP', { icon: 'trophy', tone: 'good' });
                confetti();
              } else if (score === total) {
                toast('Perfect score!', { icon: 'star', tone: 'good' });
              }
            },
          }),
      },
      related.length && {
        id: 'practice',
        label: 'Practice',
        icon: 'target',
        badge: related.length,
        render: () =>
          h(
            'div',
            { class: 'related' },
            h('p', { class: 'muted' }, 'Put this lesson to work. These problems use the same ideas:'),
            h(
              'div',
              { class: 'problem-links' },
              related.map((p) => problemLink(p, store)),
            ),
          ),
      },
    ].filter(Boolean);

    const t = tabs(tabList, { active: query.tab || 'lesson', onChange: (id) => setQuery({ tab: id === 'lesson' ? '' : id }) });

    const { prev, next } = neighbours(lesson.id);
    const footer = h(
      'nav',
      { class: 'lesson-nav', 'aria-label': 'Lesson navigation' },
      prev
        ? h(
            'a',
            { class: 'card nav-card', href: `#/learn/${prev.id}` },
            h('span', { class: 'muted small' }, icon('left', 14), 'Previous'),
            h('strong', {}, prev.title),
          )
        : h('span'),
      next
        ? h(
            'a',
            { class: 'card nav-card next', href: `#/learn/${next.id}` },
            h('span', { class: 'muted small' }, 'Next', icon('right', 14)),
            h('strong', {}, next.title),
          )
        : h('span'),
    );

    return h(
      'div',
      { class: 'page lesson' },
      header,
      h('section', { class: ['viz-layout', !side && 'no-side'] }, h('div', { class: 'viz-main panel' }, visual.el), side),
      t.el,
      footer,
    );
  },
};

function lessonBody(lesson) {
  const c = lesson.complexity;
  let table = null;
  if (c?.rows) {
    table = h(
      'table',
      { class: 'complexity' },
      h(
        'tbody',
        {},
        c.rows.map(([k, v]) => h('tr', {}, h('th', {}, k), h('td', { class: 'mono' }, v))),
      ),
    );
  } else if (c) {
    table = h(
      'table',
      { class: 'complexity' },
      h(
        'thead',
        {},
        h(
          'tr',
          {},
          ['Best', 'Average', 'Worst', 'Space'].map((x) => h('th', {}, x)),
        ),
      ),
      h(
        'tbody',
        {},
        h(
          'tr',
          {},
          [c.best, c.average, c.worst, c.space].map((x) => h('td', { class: 'mono' }, x)),
        ),
      ),
    );
  }
  return h(
    'div',
    { class: 'lesson-body' },
    h('article', { class: 'prose', html: markdown(lesson.body) }),
    h(
      'aside',
      { class: 'lesson-aside' },
      table && h('div', { class: 'panel' }, h('h3', { class: 'panel-title' }, icon('bolt', 16), 'Complexity'), table),
      lesson.takeaways &&
        h(
          'div',
          { class: 'panel takeaways' },
          h('h3', { class: 'panel-title' }, icon('bulb', 16), 'Key takeaways'),
          h(
            'ul',
            {},
            lesson.takeaways.map((x) => h('li', { html: inline(x) })),
          ),
        ),
    ),
  );
}

export function codeBlock(code, lang = 'JavaScript') {
  const btn = h(
    'button',
    {
      class: 'btn btn-sm btn-ghost copy-btn',
      onclick: async () => {
        const ok = await copyText(code);
        toast(ok ? 'Copied to clipboard' : 'Copy failed. Select the code instead.', { icon: ok ? 'check' : 'info' });
      },
    },
    icon('copy', 14),
    'Copy',
  );
  return h(
    'div',
    { class: 'code-card' },
    h('div', { class: 'code-card-head' }, h('span', { class: 'muted small' }, lang), btn),
    h('pre', { class: 'code-block' }, h('code', { html: highlightJS(code) })),
  );
}

function centreOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function notFound() {
  return h('div', { class: 'page' }, h('h1', {}, 'Lesson not found'), h('p', {}, h('a', { href: '#/learn' }, 'Back to all lessons')));
}
