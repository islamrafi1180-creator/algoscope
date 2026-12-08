// Quiz component, used by lessons, revision topics and the network lab.
//
// questions: [{ q, options: [..], answer: index, explain }]
// `q` and `explain` may contain inline markdown (`code`, **bold**).

import { h, icon } from './dom.js';
import { inline } from './md.js';

export function quiz(questions, { title = 'Check your understanding', best, onFinish } = {}) {
  const root = h('section', { class: 'quiz', 'aria-label': title });
  let index = 0;
  let score = 0;
  const answers = [];

  function renderQuestion() {
    const item = questions[index];
    let locked = false;

    const feedback = h('div', { class: 'quiz-feedback', 'aria-live': 'polite' });
    const nextBtn = h(
      'button',
      { class: 'btn btn-primary', hidden: true, onclick: () => (index + 1 < questions.length ? (index++, renderQuestion()) : renderResult()) },
      index + 1 < questions.length ? 'Next question' : 'See result',
      icon('arrow', 16),
    );

    const options = item.options.map((text, i) =>
      h(
        'button',
        {
          class: 'quiz-option',
          onclick: (e) => {
            if (locked) return;
            locked = true;
            const correct = i === item.answer;
            if (correct) score++;
            answers.push({ chosen: i, correct });
            e.currentTarget.classList.add(correct ? 'is-correct' : 'is-wrong');
            optionEls[item.answer].classList.add('is-correct');
            optionEls.forEach((b) => (b.disabled = true));
            feedback.className = `quiz-feedback ${correct ? 'good' : 'bad'}`;
            feedback.replaceChildren(h('strong', {}, correct ? 'Correct. ' : 'Not quite. '), h('span', { html: inline(item.explain || '') }));
            nextBtn.hidden = false;
            nextBtn.focus();
          },
        },
        h('span', { class: 'quiz-letter' }, String.fromCharCode(65 + i)),
        h('span', { html: inline(text) }),
      ),
    );
    const optionEls = options;

    root.replaceChildren(
      h(
        'header',
        { class: 'quiz-head' },
        h('h3', {}, title),
        h(
          'div',
          { class: 'quiz-dots', 'aria-label': `Question ${index + 1} of ${questions.length}` },
          questions.map((_, i) => h('span', { class: ['dot', i < index && (answers[i]?.correct ? 'good' : 'bad'), i === index && 'current'] })),
        ),
      ),
      h('p', { class: 'quiz-q', html: `<span class="muted">Q${index + 1}.</span> ${inline(item.q)}` }),
      h('div', { class: 'quiz-options' }, options),
      feedback,
      h('div', { class: 'quiz-actions' }, nextBtn),
    );
  }

  function renderResult() {
    const pct = Math.round((score / questions.length) * 100);
    const message =
      pct === 100
        ? 'Perfect score. You really know this.'
        : pct >= 75
          ? 'Nice work, you have the key ideas.'
          : pct >= 50
            ? 'Getting there. Skim the lesson again and retry.'
            : 'Worth another read through the lesson, then try again.';
    onFinish?.(score, questions.length);
    root.replaceChildren(
      h(
        'div',
        { class: 'quiz-result' },
        h(
          'div',
          { class: ['quiz-score', pct >= 75 ? 'good' : pct >= 50 ? 'ok' : 'bad'] },
          h('strong', {}, `${score}/${questions.length}`),
          h('span', {}, `${pct}%`),
        ),
        h('h3', {}, message),
        best != null && h('p', { class: 'muted small' }, `Previous best: ${best}/${questions.length}`),
        h(
          'ol',
          { class: 'quiz-review' },
          questions.map((item, i) =>
            h(
              'li',
              { class: answers[i].correct ? 'good' : 'bad' },
              icon(answers[i].correct ? 'check' : 'x', 16),
              h('span', { html: inline(item.q.split('\n')[0]) }),
            ),
          ),
        ),
        h(
          'button',
          {
            class: 'btn',
            onclick: () => {
              index = 0;
              score = 0;
              answers.length = 0;
              best = undefined;
              renderQuestion();
            },
          },
          icon('refresh', 16),
          'Try again',
        ),
      ),
    );
  }

  renderQuestion();
  return root;
}
