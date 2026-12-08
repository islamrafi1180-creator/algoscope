import { h, icon } from '../core/dom.js';
import { markdown, headings } from '../core/md.js';
import { quiz } from '../core/quiz.js';
import { toast } from '../core/ui.js';
import { TOPICS, topicById } from '../content/topics.js';
import { growthView } from '../viz/growth.js';
import { pageHead, crumbs } from './common.js';
import { schedulerTool, joinsTool } from './tools.js';

export const revise = {
  title: 'Revise',
  render({ store }) {
    return h(
      'div',
      { class: 'page' },
      pageHead('Revision hub', 'Concise notes for core second-year modules, with self-check cards, quizzes and interactive tools where they help most.'),
      h(
        'div',
        { class: 'topic-grid' },
        TOPICS.map((t) => {
          const read = store.state.topics[t.id]?.readAt;
          const q = store.state.quizzes[`topic:${t.id}`];
          return h(
            'a',
            { class: ['card topic-card', read && 'is-read'], href: `#/revise/${t.id}` },
            h(
              'div',
              { class: 'topic-top' },
              h('span', { class: 'cat-icon lg' }, icon(t.icon, 22)),
              read && h('span', { class: 'done-pill' }, icon('check', 12), 'Read'),
            ),
            h('h2', {}, t.title),
            h('p', { class: 'muted' }, t.blurb),
            h(
              'div',
              { class: 'lesson-card-meta small muted' },
              h('span', {}, icon('clock', 14), `${t.minutes} min`),
              h('span', {}, icon('help', 14), `${t.quiz.length} questions`),
              t.tool && h('span', {}, icon('sparkle', 14), 'Interactive'),
              q && h('span', {}, icon('star', 14), `Best ${q.best}/${q.total}`),
            ),
          );
        }),
      ),
    );
  },
};

const TOOL_ANCHORS = { joins: 'joins', scheduler: 'cpu-scheduling', growth: 'data-structures', network: 'layers' };

export const topic = {
  title: 'Topic',
  render(ctx) {
    const { store, params } = ctx;
    const t = topicById.get(params.id);
    if (!t) return h('div', { class: 'page' }, h('h1', {}, 'Topic not found'), h('a', { href: '#/revise' }, 'Back to the revision hub'));
    const firstRead = !store.state.topics[t.id]?.readAt;
    store.readTopic(t.id);
    if (firstRead) setTimeout(() => toast(`+5 XP for opening ${t.title}`, { icon: 'notes' }), 600);

    const prose = h('article', { class: 'prose', html: markdown(t.body) });

    // Drop the interactive tool in right after the section that introduces it.
    if (t.tool) {
      const tool =
        t.tool === 'joins'
          ? joinsTool()
          : t.tool === 'scheduler'
            ? schedulerTool()
            : t.tool === 'growth'
              ? h('div', { class: 'panel' }, growthView())
              : networkCard();
      const wrap = h('div', { class: 'embedded-tool' }, h('p', { class: 'eyebrow' }, icon('sparkle', 14), 'Interactive'), tool);
      const anchor = prose.querySelector(`#${TOOL_ANCHORS[t.tool]}`);
      let after = anchor?.nextElementSibling;
      // Skip forward past the intro paragraph (and any table) under that heading.
      while (after?.nextElementSibling && !/^H[23]$/.test(after.nextElementSibling.tagName) && after.tagName !== 'P') after = after.nextElementSibling;
      if (after) after.after(wrap);
      else prose.append(wrap);
    }

    const toc = headings(t.body).filter((x) => x.level === 2);
    const cards = h(
      'div',
      { class: 'flash-grid' },
      t.check.map((c) =>
        h(
          'button',
          {
            class: 'flash',
            'aria-expanded': 'false',
            onclick: (e) => {
              const b = e.currentTarget;
              const open = b.classList.toggle('revealed');
              b.setAttribute('aria-expanded', String(open));
            },
          },
          h('span', { class: 'flash-q' }, c.q),
          h('span', { class: 'flash-a' }, c.a),
          h('span', { class: 'flash-hint muted small' }, 'Tap to reveal'),
        ),
      ),
    );

    const key = `topic:${t.id}`;
    return h(
      'div',
      { class: 'page topic' },
      crumbs({ label: 'Revise', href: '#/revise' }, { label: t.title }),
      h(
        'header',
        { class: 'topic-head' },
        h('span', { class: 'cat-icon lg' }, icon(t.icon, 24)),
        h('div', {}, h('h1', {}, t.title), h('p', { class: 'lead muted' }, t.blurb)),
      ),
      h(
        'div',
        { class: 'topic-layout' },
        h(
          'nav',
          { class: 'toc', 'aria-label': 'On this page' },
          h('p', { class: 'eyebrow' }, 'On this page'),
          h(
            'ul',
            {},
            toc.map((x) =>
              h(
                'li',
                {},
                h(
                  'a',
                  {
                    href: `#/revise/${t.id}`,
                    onclick: (e) => (e.preventDefault(), document.getElementById(x.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })),
                  },
                  x.text,
                ),
              ),
            ),
            h(
              'li',
              {},
              h(
                'a',
                {
                  href: `#/revise/${t.id}`,
                  onclick: (e) => (e.preventDefault(), document.getElementById('check-yourself')?.scrollIntoView({ behavior: 'smooth' })),
                },
                'Check yourself',
              ),
            ),
            h(
              'li',
              {},
              h(
                'a',
                {
                  href: `#/revise/${t.id}`,
                  onclick: (e) => (e.preventDefault(), document.getElementById('topic-quiz')?.scrollIntoView({ behavior: 'smooth' })),
                },
                'Quiz',
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'topic-main' },
          prose,
          h(
            'section',
            { class: 'section', id: 'check-yourself' },
            h('h2', {}, 'Check yourself'),
            h('p', { class: 'muted' }, 'Answer in your head first, then tap the card to check.'),
            cards,
          ),
          h(
            'section',
            { class: 'section', id: 'topic-quiz' },
            quiz(t.quiz, {
              title: `${t.title} quiz`,
              best: store.state.quizzes[key]?.best,
              onFinish: (score, total) => {
                store.saveQuiz(key, score, total);
                if (score === total) toast('Perfect score!', { icon: 'star', tone: 'good' });
              },
            }),
          ),
        ),
      ),
    );
  },
};

function networkCard() {
  return h(
    'a',
    { class: 'card explore-card network-card', href: '#/network' },
    h('span', { class: 'explore-icon' }, icon('globe', 22)),
    h('h3', {}, 'Open the Network lab'),
    h(
      'p',
      { class: 'muted small' },
      'Watch DNS, the TCP handshake, TLS and HTTP happen one packet at a time, see encapsulation build up layer by layer, and practise subnetting with a calculator that shows the binary.',
    ),
    h('span', { class: 'link small' }, 'Go to the lab', icon('arrow', 14)),
  );
}
