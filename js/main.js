// AlgoScope entry point: builds the shell, wires the router to the pages and
// keeps the sidebar in sync with progress.

import { h, icon } from './core/dom.js';
import { createStore } from './core/store.js';
import { createRouter, parseHash, go } from './core/router.js';
import { applyAppearance, isDark } from './core/appearance.js';
import { toast } from './core/ui.js';
import { level, streak } from './core/progress.js';
import { newlyEarned, achievementById } from './core/achievements.js';
import { openPalette } from './core/palette.js';
import { LESSONS } from './content/lessons.js';
import { PROBLEMS } from './content/problems.js';
import { TOPICS } from './content/topics.js';

import home from './views/home.js';
import learn from './views/learn.js';
import lesson from './views/lesson.js';
import practice from './views/practice.js';
import problem from './views/problem.js';
import network from './views/network.js';
import { revise, topic } from './views/revise.js';
import progress from './views/progress.js';
import settings from './views/settings.js';

const store = createStore();
applyAppearance(store.settings);

const NAV = [
  { href: '#/', label: 'Home', icon: 'home', match: (p) => p === '/' },
  { href: '#/learn', label: 'Learn', icon: 'learn', match: (p) => p.startsWith('/learn') },
  { href: '#/practice', label: 'Practice', icon: 'code', match: (p) => p.startsWith('/practice') },
  { href: '#/network', label: 'Network lab', icon: 'globe', match: (p) => p.startsWith('/network') },
  { href: '#/revise', label: 'Revise', icon: 'notes', match: (p) => p.startsWith('/revise') },
  { href: '#/progress', label: 'Progress', icon: 'chart', match: (p) => p.startsWith('/progress') },
  { href: '#/settings', label: 'Settings', icon: 'settings', match: (p) => p.startsWith('/settings') },
];

// ---- shell --------------------------------------------------------------------------------

const navLinks = NAV.map((item) => h('a', { href: item.href, class: 'nav-link' }, icon(item.icon, 18), h('span', {}, item.label)));
const levelBox = h('a', { class: 'side-level', href: '#/progress' });
const sidebar = h(
  'aside',
  { class: 'sidebar', id: 'sidebar' },
  h('a', { class: 'brand', href: '#/', 'aria-label': 'AlgoScope home' }, logo(), h('span', {}, 'Algo', h('b', {}, 'Scope'))),
  h('nav', { class: 'nav', 'aria-label': 'Main' }, navLinks),
  levelBox,
);

const themeBtn = h('button', { class: 'icon-btn', onclick: toggleTheme });
const menuBtn = h(
  'button',
  {
    class: 'icon-btn menu-btn',
    'aria-label': 'Open menu',
    'aria-controls': 'sidebar',
    'aria-expanded': 'false',
    onclick: () => setMenu(!document.body.classList.contains('menu-open')),
  },
  icon('menu', 20),
);
const searchBtn = h(
  'button',
  { class: 'search-trigger', onclick: () => openPalette(paletteItems()) },
  icon('search', 16),
  h('span', {}, 'Search lessons, problems…'),
  h('kbd', {}, navigator.platform?.includes('Mac') ? '⌘K' : 'Ctrl K'),
);
const topbar = h(
  'header',
  { class: 'topbar' },
  menuBtn,
  searchBtn,
  h('span', { class: 'grow' }),
  h(
    'a',
    {
      class: 'icon-btn gh-link',
      href: 'https://github.com/islamrafi1180-creator/algoscope',
      target: '_blank',
      rel: 'noopener',
      'aria-label': 'Source code on GitHub',
      title: 'Source code',
    },
    icon('external', 18),
  ),
  themeBtn,
);

const main = h('main', { id: 'main', class: 'main', tabindex: '-1' });
const scrim = h('div', { class: 'scrim', onclick: () => setMenu(false) });
document
  .getElementById('app')
  .replaceChildren(
    h('a', { class: 'skip-link', href: '#main', onclick: (e) => (e.preventDefault(), main.focus()) }, 'Skip to content'),
    sidebar,
    scrim,
    h('div', { class: 'content' }, topbar, main),
  );

function logo() {
  return h('span', {
    class: 'logo',
    'aria-hidden': 'true',
    html: '<svg viewBox="0 0 32 32"><rect x="3" y="18" width="5" height="10" rx="1.5"/><rect x="10" y="11" width="5" height="17" rx="1.5"/><rect x="17" y="14" width="5" height="14" rx="1.5"/><rect x="24" y="5" width="5" height="23" rx="1.5"/><circle cx="12.5" cy="6.5" r="2.5"/></svg>',
  });
}

function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
}

function syncTheme() {
  themeBtn.replaceChildren(icon(isDark() ? 'sun' : 'moon', 18));
  themeBtn.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  themeBtn.title = themeBtn.getAttribute('aria-label');
}

function toggleTheme() {
  store.setSetting('theme', isDark() ? 'light' : 'dark');
  applyAppearance(store.settings);
  syncTheme();
}

function syncSidebar() {
  const s = store.state;
  const lvl = level(s.xp);
  const days = streak(s.activity);
  levelBox.replaceChildren(
    h(
      'div',
      { class: 'side-level-top' },
      h('span', { class: 'lvl' }, `Lvl ${lvl.level}`),
      h('span', { class: 'muted small' }, `${s.xp} XP`),
      days > 0 && h('span', { class: 'streak-pill', title: `${days}-day streak` }, icon('flame', 13), days),
    ),
    h('div', { class: 'progress thin' }, h('span', { style: { width: `${Math.round(lvl.progress * 100)}%` } })),
  );
}

new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
syncTheme();
syncSidebar();

// ---- achievements ----------------------------------------------------------------------------

function announceAchievement(id) {
  const a = achievementById.get(id);
  if (a) toast(`Achievement unlocked: ${a.title}`, { icon: 'award', tone: 'good', duration: 5000 });
}

store.subscribe((what) => {
  if (what === 'settings') return;
  syncSidebar();
  for (const id of newlyEarned(store.state)) {
    if (store.unlock(id)) announceAchievement(id);
  }
});

// ---- routing ------------------------------------------------------------------------------------

let cleanup = [];
let keyHandlers = [];

function show(route, params, query, path) {
  cleanup.forEach((fn) => fn());
  cleanup = [];
  keyHandlers = [];
  setMenu(false);

  const ctx = {
    store,
    params,
    query,
    onCleanup: (fn) => cleanup.push(fn),
    onKey: (fn) => keyHandlers.push(fn),
    announceAchievement,
  };

  let el;
  try {
    el = route.view.render(ctx);
  } catch (err) {
    console.error(err);
    el = h(
      'div',
      { class: 'page' },
      h('h1', {}, 'Something went wrong'),
      h('p', { class: 'muted' }, 'This page hit an error. Try going back home.'),
      h('pre', { class: 'mono small' }, String(err.stack || err)),
      h('a', { class: 'btn', href: '#/' }, 'Home'),
    );
  }
  main.replaceChildren(el);

  const pageTitle = route.title?.(params) || route.view.title;
  document.title = path === '/' ? 'AlgoScope · See algorithms think' : `${pageTitle} · AlgoScope`;
  NAV.forEach((item, i) => navLinks[i].toggleAttribute('aria-current', item.match(path)));

  // Only scroll to top on a real page change (not when a query/tab changes).
  if (show.lastPath !== path) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  show.lastPath = path;
}

const lessonTitle = (p) => LESSONS.find((l) => l.id === p.id)?.title;
const problemTitle = (p) => PROBLEMS.find((x) => x.id === p.id)?.title;
const topicTitle = (p) => TOPICS.find((x) => x.id === p.id)?.title;

createRouter(
  [
    { path: '/', view: home },
    { path: '/learn', view: learn },
    { path: '/learn/:id', view: lesson, title: lessonTitle },
    { path: '/practice', view: practice },
    { path: '/practice/:id', view: problem, title: problemTitle },
    { path: '/network', view: network },
    { path: '/revise', view: revise },
    { path: '/revise/:id', view: topic, title: topicTitle },
    { path: '/progress', view: progress },
    { path: '/settings', view: settings },
    {
      path: '*',
      view: {
        title: 'Not found',
        render: () =>
          h(
            'div',
            { class: 'page' },
            h('h1', {}, 'Page not found'),
            h('p', { class: 'muted' }, "That page doesn't exist."),
            h('a', { class: 'btn btn-primary', href: '#/' }, 'Go home'),
          ),
      },
    },
  ],
  show,
).start();

// ---- keyboard -------------------------------------------------------------------------------------

let gPressed = 0;
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openPalette(paletteItems());
    return;
  }
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
  if (document.querySelector('dialog[open]')) return;
  const typing = e.target.closest('input, textarea, select, [contenteditable]');
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

  for (const fn of keyHandlers) if (fn(e)) return;

  // "g" then a letter jumps between sections.
  if (e.key === 'g') {
    gPressed = Date.now();
    return;
  }
  if (Date.now() - gPressed < 1200) {
    const target = { h: '/', l: '/learn', p: '/practice', n: '/network', r: '/revise', s: '/settings' }[e.key];
    gPressed = 0;
    if (target) go(target);
  }
});

function paletteItems() {
  return [
    ...NAV.map((n) => ({ title: n.label, href: n.href.slice(1), kind: 'Page', icon: n.icon })),
    ...LESSONS.map((l) => ({ title: l.title, href: `/learn/${l.id}`, kind: 'Lesson', icon: 'learn', keywords: `${l.category} ${l.summary}` })),
    ...PROBLEMS.map((p) => ({ title: p.title, href: `/practice/${p.id}`, kind: `Problem · ${p.difficulty}`, icon: 'code', keywords: p.tags.join(' ') })),
    ...TOPICS.map((t) => ({ title: t.title, href: `/revise/${t.id}`, kind: 'Revision', icon: 'notes', keywords: t.blurb })),
    { title: 'Subnet calculator', href: '/network?tab=subnet', kind: 'Tool', icon: 'grid', keywords: 'ip cidr mask' },
    { title: 'CPU scheduling simulator', href: '/revise/operating-systems', kind: 'Tool', icon: 'cpu', keywords: 'round robin fcfs sjf' },
    { title: 'SQL joins playground', href: '/revise/databases', kind: 'Tool', icon: 'database', keywords: 'inner left outer' },
    {
      title: isDark() ? 'Switch to light theme' : 'Switch to dark theme',
      kind: 'Action',
      icon: isDark() ? 'sun' : 'moon',
      action: toggleTheme,
      keywords: 'theme dark light mode',
    },
  ];
}

window.addEventListener('pagehide', () => store.flush());
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && store.flush());

// Exposed for debugging in the console: `algoscope.store.state`
window.algoscope = { store, route: parseHash };
