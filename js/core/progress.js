// Derived numbers for the progress page and home screen. Pure functions.

import { todayKey } from './store.js';

const DAY = 86_400_000;

export function streak(activity, now = Date.now()) {
  let day = now;
  if (!activity[todayKey(day)]) day -= DAY; // today not started yet: count up to yesterday
  let n = 0;
  while (activity[todayKey(day)]) {
    n++;
    day -= DAY;
  }
  return n;
}

export function longestStreak(activity) {
  const days = Object.keys(activity)
    .filter((k) => activity[k] > 0)
    .sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const key of days) {
    const t = new Date(`${key}T12:00:00`).getTime();
    run = prev !== null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

/** Levels get progressively further apart: level n needs 25·n² XP. */
export function level(xp) {
  const lvl = Math.floor(Math.sqrt(xp / 25)) + 1;
  const floor = 25 * (lvl - 1) ** 2;
  const next = 25 * lvl ** 2;
  return { level: lvl, xp, into: xp - floor, needed: next - floor, progress: (xp - floor) / (next - floor) };
}

/** Weeks × 7 grid of activity counts ending this week (Monday first). */
export function heatmap(activity, weeks = 26, now = Date.now()) {
  const today = new Date(now);
  today.setHours(12, 0, 0, 0);
  const weekday = (today.getDay() + 6) % 7;
  const start = new Date(today);
  start.setDate(start.getDate() - weekday - (weeks - 1) * 7);

  const columns = [];
  let max = 0;
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      const count = activity[todayKey(date.getTime())] || 0;
      max = Math.max(max, count);
      col.push({ date: date.getTime(), count, future: date > today });
    }
    columns.push(col);
  }
  return { columns, max };
}

export function intensity(count, max) {
  if (!count || !max) return 0;
  return Math.min(4, Math.ceil((count / max) * 4));
}

/** "3 of 6" style progress for a list of ids against a record. */
export function completion(ids, isDone) {
  const done = ids.filter(isDone).length;
  return { done, total: ids.length, ratio: ids.length ? done / ids.length : 0 };
}
