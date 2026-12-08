// Small pieces shared between pages.

import { h, icon } from '../core/dom.js';
import { CATEGORIES } from '../content/lessons.js';
import { difficultyChip } from '../core/ui.js';

export function pageHead(title, subtitle, ...actions) {
  return h(
    'header',
    { class: 'page-head' },
    h('div', {}, h('h1', {}, title), subtitle && h('p', { class: 'lead muted' }, subtitle)),
    actions.length > 0 && h('div', { class: 'page-actions' }, actions),
  );
}

export function crumbs(...items) {
  return h(
    'nav',
    { class: 'crumbs', 'aria-label': 'Breadcrumb' },
    items.map((item, i) => [
      i > 0 && h('span', { class: 'sep', 'aria-hidden': 'true' }, '/'),
      item.href ? h('a', { href: item.href }, item.label) : h('span', { 'aria-current': 'page' }, item.label),
    ]),
  );
}

export function categoryOf(id) {
  return CATEGORIES.find((c) => c.id === id);
}

export function lessonCard(lesson, store) {
  const done = store.isLessonDone(lesson.id);
  const quiz = store.state.quizzes[`lesson:${lesson.id}`];
  const cat = categoryOf(lesson.category);
  return h(
    'a',
    { class: ['card lesson-card', done && 'is-done'], href: `#/learn/${lesson.id}` },
    h(
      'div',
      { class: 'lesson-card-top' },
      h('span', { class: 'cat-icon' }, icon(cat.icon, 18)),
      done ? h('span', { class: 'done-pill' }, icon('check', 14), 'Done') : difficultyChip(lesson.level),
    ),
    h('h3', {}, lesson.title),
    h('p', { class: 'muted small' }, lesson.summary),
    h(
      'div',
      { class: 'lesson-card-meta small muted' },
      h('span', {}, icon('clock', 14), `${lesson.minutes} min`),
      lesson.complexity?.average && h('span', { class: 'mono' }, lesson.complexity.average),
      quiz && h('span', {}, icon('star', 14), `${quiz.best}/${quiz.total}`),
    ),
  );
}

export function problemLink(problem, store) {
  const status = store.state.problems[problem.id]?.status;
  return h(
    'a',
    { class: 'problem-link', href: `#/practice/${problem.id}` },
    h(
      'span',
      { class: ['status-dot', status && `is-${status}`], title: status === 'solved' ? 'Solved' : status === 'attempted' ? 'Attempted' : 'Not started' },
      status === 'solved' && icon('check', 12),
    ),
    h('span', { class: 'grow' }, problem.title),
    difficultyChip(problem.difficulty),
    icon('right', 16),
  );
}

export function statTile(label, value, sub, iconName) {
  return h(
    'div',
    { class: 'stat-tile' },
    h('span', { class: 'stat-label' }, iconName && icon(iconName, 15), label),
    h('strong', { class: 'stat-value' }, value),
    sub && h('span', { class: 'muted small' }, sub),
  );
}
