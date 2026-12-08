// Everything the app remembers: settings, progress, quiz scores, saved code
// and activity. Stored in localStorage under one versioned key.
//
// Components read `store.state` and call methods to change it. Every change
// is saved (debounced) and announced to subscribers.

const KEY = 'algoscope:v1';
const VERSION = 1;

export const DEFAULT_SETTINGS = Object.freeze({
  theme: 'system', // system | light | dark
  accent: 'teal', // teal | violet | blue | amber | rose
  fontScale: 1, // 0.9 | 1 | 1.1 | 1.2
  readableFont: false,
  highContrast: false,
  motion: 'system', // system | reduce | full
  palette: 'default', // default | colourblind
  speed: 6, // 1..10, default visualiser speed
  showValues: true, // numbers on top of bars
  editorFontSize: 14,
  tabSize: 2,
  autoClose: true, // auto-close brackets in the editor
});

export function emptyState() {
  return {
    version: VERSION,
    settings: { ...DEFAULT_SETTINGS },
    lessons: {}, // id -> { visitedAt, completedAt }
    quizzes: {}, // "lesson:bubble-sort" -> { best, total, attempts, lastAt }
    problems: {}, // id -> { code, status: 'attempted' | 'solved', attempts, solvedAt, hintsUsed }
    topics: {}, // id -> { readAt }
    activity: {}, // "2026-12-07" -> number of things done that day
    achievements: {}, // id -> unlockedAt
    recent: [], // [{ kind, id, at }], newest first
    xp: 0,
  };
}

export function migrate(data) {
  const base = emptyState();
  if (!data || typeof data !== 'object') return base;
  return {
    ...base,
    ...data,
    settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
    version: VERSION,
  };
}

export function todayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const XP = { lesson: 10, quizPerfect: 5, Easy: 10, Medium: 20, Hard: 35, topic: 5 };

export function createStore({ storage = globalThis.localStorage, now = () => Date.now() } = {}) {
  let state = load();
  const listeners = new Set();
  let timer = null;

  function load() {
    try {
      const raw = storage?.getItem(KEY);
      return raw ? migrate(JSON.parse(raw)) : emptyState();
    } catch {
      return emptyState();
    }
  }

  function save() {
    clearTimeout(timer);
    timer = setTimeout(flush, 200);
  }

  function flush() {
    clearTimeout(timer);
    try {
      storage?.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Could not save progress', err);
    }
  }

  function changed(what) {
    save();
    for (const fn of listeners) fn(what, state);
  }

  function bump() {
    const key = todayKey(now());
    state.activity[key] = (state.activity[key] || 0) + 1;
  }

  function touchRecent(kind, id) {
    state.recent = [{ kind, id, at: now() }, ...state.recent.filter((r) => !(r.kind === kind && r.id === id))].slice(0, 8);
  }

  return {
    get state() {
      return state;
    },
    get settings() {
      return state.settings;
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    flush,

    setSetting(key, value) {
      state.settings[key] = value;
      changed('settings');
    },

    // ---- lessons ----------------------------------------------------------

    visitLesson(id) {
      const l = (state.lessons[id] ||= {});
      l.visitedAt = now();
      touchRecent('lesson', id);
      changed('lessons');
    },

    completeLesson(id) {
      const l = (state.lessons[id] ||= {});
      if (l.completedAt) return false;
      l.completedAt = now();
      state.xp += XP.lesson;
      bump();
      changed('lessons');
      return true;
    },

    isLessonDone(id) {
      return Boolean(state.lessons[id]?.completedAt);
    },

    // ---- quizzes ----------------------------------------------------------

    saveQuiz(key, score, total) {
      const q = (state.quizzes[key] ||= { best: 0, total, attempts: 0 });
      const firstPerfect = score === total && q.best < total;
      q.attempts++;
      q.total = total;
      q.best = Math.max(q.best, score);
      q.lastAt = now();
      if (firstPerfect) state.xp += XP.quizPerfect;
      bump();
      changed('quizzes');
      return q;
    },

    // ---- problems ---------------------------------------------------------

    saveCode(id, code) {
      const p = (state.problems[id] ||= { status: 'attempted', attempts: 0 });
      p.code = code;
      // Saving code is frequent, so don't notify listeners (no re-render needed).
      save();
    },

    visitProblem(id) {
      touchRecent('problem', id);
      changed('recent');
    },

    recordAttempt(id, passed, difficulty) {
      const p = (state.problems[id] ||= { status: 'attempted', attempts: 0 });
      p.attempts++;
      bump();
      let firstSolve = false;
      if (passed && p.status !== 'solved') {
        p.status = 'solved';
        p.solvedAt = now();
        state.xp += XP[difficulty] || 10;
        firstSolve = true;
      }
      changed('problems');
      return firstSolve;
    },

    useHint(id) {
      const p = (state.problems[id] ||= { status: 'attempted', attempts: 0 });
      p.hintsUsed = (p.hintsUsed || 0) + 1;
      save();
    },

    // ---- revision topics --------------------------------------------------

    readTopic(id) {
      const t = (state.topics[id] ||= {});
      touchRecent('topic', id);
      if (!t.readAt) {
        t.readAt = now();
        state.xp += XP.topic;
        bump();
      }
      changed('topics');
    },

    // ---- misc -------------------------------------------------------------

    logActivity() {
      bump();
      changed('activity');
    },

    unlock(id) {
      if (state.achievements[id]) return false;
      state.achievements[id] = now();
      changed('achievements');
      return true;
    },

    exportData() {
      return JSON.stringify({ app: 'algoscope', exportedAt: new Date(now()).toISOString(), ...state }, null, 2);
    },

    importData(text) {
      const data = JSON.parse(text);
      if (data.app !== 'algoscope') throw new Error('That file is not an AlgoScope backup.');
      delete data.app;
      delete data.exportedAt;
      state = migrate(data);
      flush();
      changed('all');
    },

    resetProgress({ keepSettings = true } = {}) {
      const settings = state.settings;
      state = emptyState();
      if (keepSettings) state.settings = settings;
      flush();
      changed('all');
    },
  };
}
