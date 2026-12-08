import { h, icon, plural, prefersReducedMotion } from '../core/dom.js';
import { progressBar } from '../core/ui.js';
import { record, presetArray } from '../algorithms/trace.js';
import { quickSort, mergeSort, heapSort, insertionSort } from '../algorithms/sorting.js';
import { LESSONS, PATHS, lessonById } from '../content/lessons.js';
import { PROBLEMS, problemById, dailyProblem } from '../content/problems.js';
import { TOPICS, topicById } from '../content/topics.js';
import { streak, level } from '../core/progress.js';
import { difficultyChip } from '../core/ui.js';

export default {
  title: 'Home',
  render(ctx) {
    const { store } = ctx;
    const s = store.state;
    const lessonsDone = LESSONS.filter((l) => store.isLessonDone(l.id)).length;
    const solved = PROBLEMS.filter((p) => s.problems[p.id]?.status === 'solved').length;
    const days = streak(s.activity);
    const lvl = level(s.xp);
    const firstVisit = !s.recent.length && lessonsDone === 0 && solved === 0;

    const hero = h(
      'section',
      { class: 'hero' },
      heroBars(ctx),
      h(
        'div',
        { class: 'hero-copy' },
        h('p', { class: 'eyebrow' }, firstVisit ? 'Welcome to AlgoScope' : greeting()),
        h('h1', {}, 'See algorithms ', h('span', { class: 'accent-text' }, 'think'), '.'),
        h(
          'p',
          { class: 'lead' },
          'Step through 17 algorithms line by line, solve coding problems in your browser, follow a packet across the internet and revise for your CS modules. Free, and everything stays on your device.',
        ),
        h(
          'div',
          { class: 'hero-actions' },
          h(
            'a',
            { class: 'btn btn-primary btn-lg', href: firstVisit ? '#/learn/big-o' : '#/learn' },
            icon('play', 16),
            firstVisit ? 'Start with Big-O' : 'Keep learning',
          ),
          h('a', { class: 'btn btn-lg', href: '#/practice' }, icon('code', 16), 'Practice problems'),
        ),
        h('p', { class: 'hero-hint muted small' }, h('kbd', {}, navigator.platform?.includes('Mac') ? '⌘' : 'Ctrl'), h('kbd', {}, 'K'), ' to search anything'),
      ),
    );

    const stats = h(
      'section',
      { class: 'home-stats' },
      stat('Level', lvl.level, `${s.xp} XP`, 'trophy', lvl.progress),
      stat('Lessons', `${lessonsDone}/${LESSONS.length}`, 'completed', 'learn', lessonsDone / LESSONS.length),
      stat('Problems', `${solved}/${PROBLEMS.length}`, 'solved', 'code', solved / PROBLEMS.length),
      stat('Streak', plural(days, 'day'), days ? 'keep it going' : 'learn today to start one', 'flame', Math.min(1, days / 7)),
    );

    return h(
      'div',
      { class: 'page home' },
      hero,
      stats,
      continueSection(store),
      h(
        'section',
        { class: 'section' },
        h('div', { class: 'section-head' }, h('h2', {}, 'Learning paths'), h('a', { href: '#/learn', class: 'link' }, 'All lessons', icon('arrow', 14))),
        h(
          'div',
          { class: 'path-grid' },
          PATHS.map((p) => pathCard(p, store)),
        ),
      ),
      h(
        'section',
        { class: 'section explore' },
        h('div', { class: 'section-head' }, h('h2', {}, 'Explore')),
        h(
          'div',
          { class: 'explore-grid' },
          exploreCard('#/learn', 'learn', 'Visual lessons', '17 algorithms you can pause, rewind and feed your own input.'),
          exploreCard('#/practice', 'code', 'Coding practice', `${PROBLEMS.length} problems with a real editor, hidden tests and hints.`),
          exploreCard('#/network', 'globe', 'Network lab', 'Follow a web request through DNS, TCP, TLS and HTTP, packet by packet.'),
          exploreCard('#/revise', 'notes', 'Revision hub', 'Notes and quizzes for databases, OS, networks and more, with interactive tools.'),
        ),
      ),
      dailyCard(store),
    );
  },
};

function stat(label, value, sub, iconName, ratio) {
  return h(
    'div',
    { class: 'home-stat' },
    h('span', { class: 'stat-icon' }, icon(iconName, 18)),
    h('div', {}, h('span', { class: 'muted small' }, label), h('strong', {}, value), h('span', { class: 'muted small' }, sub)),
    progressBar(ratio, label),
  );
}

function greeting() {
  const hr = new Date().getHours();
  return hr < 5 ? 'Burning the midnight oil' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
}

function continueSection(store) {
  const recent = store.state.recent
    .map((r) => {
      if (r.kind === 'lesson' && lessonById.has(r.id)) return { href: `#/learn/${r.id}`, title: lessonById.get(r.id).title, kind: 'Lesson', icon: 'learn' };
      if (r.kind === 'problem' && problemById.has(r.id))
        return { href: `#/practice/${r.id}`, title: problemById.get(r.id).title, kind: 'Problem', icon: 'code' };
      if (r.kind === 'topic' && topicById.has(r.id)) return { href: `#/revise/${r.id}`, title: topicById.get(r.id).title, kind: 'Revision', icon: 'notes' };
      return null;
    })
    .filter(Boolean)
    .slice(0, 4);
  if (!recent.length) return null;
  return h(
    'section',
    { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', {}, 'Pick up where you left off')),
    h(
      'div',
      { class: 'continue-row' },
      recent.map((r) =>
        h(
          'a',
          { class: 'card continue-card', href: r.href },
          h('span', { class: 'stat-icon' }, icon(r.icon, 16)),
          h('div', {}, h('span', { class: 'muted small' }, r.kind), h('strong', {}, r.title)),
          icon('arrow', 16),
        ),
      ),
    ),
  );
}

function pathCard(path, store) {
  const done = path.lessons.filter((id) => store.isLessonDone(id)).length;
  const next = path.lessons.find((id) => !store.isLessonDone(id));
  return h(
    'article',
    { class: 'card path-card' },
    h('div', { class: 'path-top' }, difficultyChip(path.level), h('span', { class: 'muted small' }, `${done}/${path.lessons.length}`)),
    h('h3', {}, path.title),
    h('p', { class: 'muted small' }, path.blurb),
    h(
      'ol',
      { class: 'path-steps' },
      path.lessons.map((id) =>
        h('li', { class: store.isLessonDone(id) ? 'done' : id === next ? 'next' : '' }, h('a', { href: `#/learn/${id}` }, lessonById.get(id).title)),
      ),
    ),
    progressBar(done / path.lessons.length, `${path.title} progress`),
    h('a', { class: 'btn btn-sm', href: `#/learn/${next || path.lessons[0]}` }, next ? (done ? 'Continue' : 'Start path') : 'Review', icon('arrow', 14)),
  );
}

function exploreCard(href, iconName, title, text) {
  return h(
    'a',
    { class: 'card explore-card', href },
    h('span', { class: 'explore-icon' }, icon(iconName, 22)),
    h('h3', {}, title),
    h('p', { class: 'muted small' }, text),
    h('span', { class: 'link small' }, 'Open', icon('arrow', 14)),
  );
}

function dailyCard(store) {
  const p = dailyProblem();
  const status = store.state.problems[p.id]?.status;
  return h(
    'section',
    { class: 'card daily' },
    h(
      'div',
      {},
      h('p', { class: 'eyebrow' }, icon('target', 14), 'Daily challenge'),
      h('h2', {}, p.title),
      h(
        'div',
        { class: 'chips' },
        difficultyChip(p.difficulty),
        p.tags.map((t) => h('span', { class: 'chip' }, t)),
      ),
    ),
    h(
      'a',
      { class: ['btn', status === 'solved' ? '' : 'btn-primary'], href: `#/practice/${p.id}` },
      status === 'solved' ? [icon('check', 16), 'Solved today'] : ['Solve it', icon('arrow', 16)],
    ),
  );
}

/** Animated sorting bars behind the hero text. Loops through a few algorithms. */
function heroBars(ctx) {
  const wrap = h('div', { class: 'hero-bars', 'aria-hidden': 'true' });
  const n = 36;
  const bars = Array.from({ length: n }, () => h('span'));
  wrap.append(...bars);
  const label = h('span', { class: 'hero-bars-label mono' });
  wrap.append(label);

  const algos = [
    ['Quick sort', quickSort],
    ['Merge sort', mergeSort],
    ['Heap sort', heapSort],
    ['Insertion sort', insertionSort],
  ];
  let a = 0;
  let frames = [];
  let i = 0;
  let timer;

  const draw = (f) => {
    const max = Math.max(...f.array);
    const sorted = new Set(f.sorted);
    f.array.forEach((v, k) => {
      bars[k].style.height = `${8 + (v / max) * 92}%`;
      bars[k].className = f.marks[k] ? `m-${f.marks[k]}` : sorted.has(k) ? 'm-sorted' : '';
    });
    label.textContent = `${algos[a][0]} · ${f.comparisons} comparisons`;
  };

  const next = () => {
    a = (a + 1) % algos.length;
    frames = record(presetArray('random', n), algos[a][1]);
    i = 0;
  };

  if (prefersReducedMotion()) {
    draw(record(presetArray('sorted', n), quickSort).at(-1));
    label.textContent = '';
    return wrap;
  }

  a = -1;
  next();
  const tick = () => {
    if (!wrap.isConnected) return;
    if (document.hidden) {
      timer = setTimeout(tick, 500);
      return;
    }
    draw(frames[i]);
    i++;
    if (i >= frames.length) {
      timer = setTimeout(() => {
        next();
        tick();
      }, 1600);
      return;
    }
    timer = setTimeout(tick, 28);
  };
  timer = setTimeout(tick, 60);
  ctx.onCleanup(() => clearTimeout(timer));
  return wrap;
}
