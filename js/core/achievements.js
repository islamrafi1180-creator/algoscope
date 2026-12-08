// Achievements. Most are checked automatically from the saved state; a few
// ("manual") are unlocked directly by the page where they happen.

import { LESSONS, lessonsIn } from '../content/lessons.js';
import { PROBLEMS } from '../content/problems.js';
import { TOPICS } from '../content/topics.js';
import { streak } from './progress.js';

const doneLessons = (s, list = LESSONS) => list.filter((l) => s.lessons[l.id]?.completedAt).length;
const solved = (s, filter = () => true) => PROBLEMS.filter((p) => filter(p) && s.problems[p.id]?.status === 'solved').length;
const perfectQuizzes = (s) => Object.values(s.quizzes).filter((q) => q.best === q.total && q.total > 0).length;

export const ACHIEVEMENTS = [
  { id: 'first-lesson', title: 'First steps', desc: 'Complete your first lesson', icon: 'learn', test: (s) => doneLessons(s) >= 1 },
  {
    id: 'sorting-hat',
    title: 'Sorting hat',
    desc: 'Complete all six sorting lessons',
    icon: 'chart',
    test: (s) => doneLessons(s, lessonsIn('sorting')) === lessonsIn('sorting').length,
  },
  {
    id: 'pathfinder',
    title: 'Pathfinder',
    desc: 'Complete every graph lesson',
    icon: 'path',
    test: (s) => doneLessons(s, lessonsIn('graphs')) === lessonsIn('graphs').length,
  },
  {
    id: 'architect',
    title: 'Architect',
    desc: 'Complete every data structures lesson',
    icon: 'layers',
    test: (s) => doneLessons(s, lessonsIn('structures')) === lessonsIn('structures').length,
  },
  { id: 'completionist', title: 'Completionist', desc: 'Complete every lesson', icon: 'award', test: (s) => doneLessons(s) === LESSONS.length },
  { id: 'hello-world', title: 'Hello, world', desc: 'Solve your first problem', icon: 'code', test: (s) => solved(s) >= 1 },
  { id: 'on-a-roll', title: 'On a roll', desc: 'Solve 5 problems', icon: 'bolt', test: (s) => solved(s) >= 5 },
  {
    id: 'easy-does-it',
    title: 'Easy does it',
    desc: 'Solve every Easy problem',
    icon: 'check',
    test: (s) => solved(s, (p) => p.difficulty === 'Easy') === PROBLEMS.filter((p) => p.difficulty === 'Easy').length,
  },
  { id: 'hard-mode', title: 'Hard mode', desc: 'Solve a Hard problem', icon: 'trophy', test: (s) => solved(s, (p) => p.difficulty === 'Hard') >= 1 },
  { id: 'full-marks', title: 'Full marks', desc: 'Score 100% on any quiz', icon: 'star', test: (s) => perfectQuizzes(s) >= 1 },
  { id: 'quiz-master', title: 'Quiz master', desc: 'Score 100% on five quizzes', icon: 'sparkle', test: (s) => perfectQuizzes(s) >= 5 },
  { id: 'revision-ready', title: 'Revision ready', desc: 'Read every revision topic', icon: 'notes', test: (s) => TOPICS.every((t) => s.topics[t.id]?.readAt) },
  { id: 'warming-up', title: 'Warming up', desc: 'Learn 3 days in a row', icon: 'flame', test: (s) => streak(s.activity) >= 3 },
  { id: 'week-streak', title: 'Week streak', desc: 'Learn 7 days in a row', icon: 'flame', test: (s) => streak(s.activity) >= 7 },
  { id: 'packet-tracer', title: 'Packet tracer', desc: 'Follow a web request all the way through the network lab', icon: 'globe', manual: true },
  { id: 'no-hints', title: 'No help needed', desc: 'Solve a Medium or Hard problem without opening a hint', icon: 'bulb', manual: true },
  { id: 'night-owl', title: 'Night owl', desc: 'Solve a problem between midnight and 5 am', icon: 'moon', manual: true },
];

export const achievementById = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

/** Ids of automatic achievements that are now earned but not yet unlocked. */
export function newlyEarned(state) {
  return ACHIEVEMENTS.filter((a) => !a.manual && !state.achievements[a.id] && a.test(state)).map((a) => a.id);
}
