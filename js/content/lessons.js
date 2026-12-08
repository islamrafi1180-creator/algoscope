// The lesson catalogue: categories, order and learning paths.

import { bigO, bubble, selection, insertion, merge, quick, heap } from './lessons/sorting.js';
import { linear, binary } from './lessons/searching.js';
import { bfs, dfs, dijkstra, astar } from './lessons/graphs.js';
import { stack, bst, hash, lcs } from './lessons/structures.js';

export const CATEGORIES = [
  { id: 'foundations', title: 'Foundations', icon: 'bolt', blurb: 'How to measure an algorithm before you write one.' },
  { id: 'searching', title: 'Searching', icon: 'search', blurb: 'Finding things fast, and why sorted data helps.' },
  { id: 'sorting', title: 'Sorting', icon: 'chart', blurb: 'Six ways to put things in order, from simple to clever.' },
  { id: 'structures', title: 'Data structures', icon: 'layers', blurb: 'Stacks, queues, trees and hash tables.' },
  { id: 'graphs', title: 'Graphs & path finding', icon: 'path', blurb: 'BFS, DFS, Dijkstra and A* on a grid you draw yourself.' },
  { id: 'dp', title: 'Dynamic programming', icon: 'table', blurb: 'Solve big problems from a table of small ones.' },
];

export const LESSONS = [bigO, linear, binary, bubble, selection, insertion, merge, quick, heap, stack, hash, bst, bfs, dfs, dijkstra, astar, lcs];

export const lessonById = new Map(LESSONS.map((l) => [l.id, l]));

export function lessonsIn(category) {
  return LESSONS.filter((l) => l.category === category);
}

/** Previous / next lesson in catalogue order, for the lesson footer. */
export function neighbours(id) {
  const i = LESSONS.findIndex((l) => l.id === id);
  return { prev: LESSONS[i - 1] || null, next: LESSONS[i + 1] || null };
}

export const PATHS = [
  {
    id: 'first-steps',
    title: 'First steps',
    level: 'Beginner',
    blurb: 'New to algorithms? Start here. Big-O, searching and the simple sorts.',
    lessons: ['big-o', 'linear-search', 'binary-search', 'bubble-sort', 'insertion-sort', 'stacks-queues'],
  },
  {
    id: 'interview-ready',
    title: 'Interview essentials',
    level: 'Intermediate',
    blurb: 'The algorithms that come up again and again in technical interviews.',
    lessons: ['merge-sort', 'quick-sort', 'hash-table', 'binary-search-tree', 'bfs', 'dfs'],
  },
  {
    id: 'going-deeper',
    title: 'Going deeper',
    level: 'Advanced',
    blurb: 'Heaps, weighted shortest paths, heuristics and dynamic programming.',
    lessons: ['heap-sort', 'dijkstra', 'a-star', 'dynamic-programming'],
  },
];
