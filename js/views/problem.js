import { h, icon, plural } from '../core/dom.js';
import { tabs, toast, difficultyChip, confirmDialog, confetti } from '../core/ui.js';
import { markdown } from '../core/md.js';
import { setQuery } from '../core/router.js';
import { problemById, resolveTests, PROBLEMS } from '../content/problems.js';
import { lessonById } from '../content/lessons.js';
import { CodeEditor } from '../practice/editor.js';
import { runTests } from '../practice/runner.js';
import { isCorrect, show, checkForbidden, verdict } from '../practice/judge.js';
import { codeBlock } from './lesson.js';
import { crumbs } from './common.js';

export default {
  title: 'Problem',
  render(ctx) {
    const { store, params, query } = ctx;
    const problem = problemById.get(params.id);
    if (!problem) return h('div', { class: 'page' }, h('h1', {}, 'Problem not found'), h('a', { href: '#/practice' }, 'Back to practice'));
    store.visitProblem(problem.id);

    const record = () => store.state.problems[problem.id] || {};
    const tests = resolveTests(problem);
    const visibleTests = tests.filter((t) => !t.hidden);
    let running = false;

    // ---- left: description, hints, solution ----
    const statusBadge = h('span');
    const renderStatus = () => {
      const st = record().status;
      statusBadge.replaceChildren(
        st === 'solved' ? h('span', { class: 'done-pill' }, icon('check', 12), 'Solved') : st === 'attempted' ? h('span', { class: 'chip' }, 'Attempted') : '',
      );
    };
    renderStatus();

    const hintList = h('div', { class: 'hints' });
    let shownHints = 0;
    const renderHints = () => {
      hintList.replaceChildren(
        ...problem.hints
          .slice(0, shownHints)
          .map((text, i) => h('div', { class: 'hint-card' }, h('strong', {}, `Hint ${i + 1}`), h('div', { html: markdown(text) }))),
        shownHints < problem.hints.length
          ? h(
              'button',
              {
                class: 'btn',
                onclick: () => {
                  shownHints++;
                  store.useHint(problem.id);
                  renderHints();
                },
              },
              icon('bulb', 16),
              shownHints ? 'Show another hint' : 'Show a hint',
            )
          : h('p', { class: 'muted small' }, "That's all the hints. You've got this!"),
      );
    };
    renderHints();

    const solutionPanel = h('div', { class: 'solution' });
    const renderSolution = (revealed) => {
      if (revealed || record().status === 'solved') {
        solutionPanel.replaceChildren(h('div', { class: 'prose', html: markdown(problem.explanation) }), codeBlock(problem.solution));
        return;
      }
      solutionPanel.replaceChildren(
        h(
          'div',
          { class: 'locked' },
          icon('lock', 28),
          h('p', {}, 'Have a real go first. Struggling a bit is how it sticks.'),
          h(
            'button',
            {
              class: 'btn',
              onclick: async () => {
                if (await confirmDialog("Reveal the solution? It's more useful after you've tried the problem yourself.", { confirm: 'Show solution' }))
                  renderSolution(true);
              },
            },
            icon('eye', 16),
            'Reveal solution',
          ),
        ),
      );
    };
    renderSolution(false);

    const lessonLinks = problem.lessons.map((id) => lessonById.get(id)).filter(Boolean);
    const left = tabs(
      [
        {
          id: 'description',
          label: 'Description',
          icon: 'notes',
          render: () =>
            h(
              'div',
              {},
              h('div', { class: 'prose', html: markdown(problem.description) }),
              h(
                'div',
                { class: 'tag-row' },
                problem.tags.map((t) => h('span', { class: 'chip chip-soft' }, t)),
              ),
              lessonLinks.length > 0 &&
                h(
                  'div',
                  { class: 'related-lessons' },
                  h('span', { class: 'muted small' }, 'Related lessons:'),
                  lessonLinks.map((l) => h('a', { class: 'link small', href: `#/learn/${l.id}` }, icon('learn', 13), l.title)),
                ),
            ),
        },
        { id: 'hints', label: 'Hints', icon: 'bulb', badge: problem.hints.length, render: () => hintList },
        { id: 'solution', label: 'Solution', icon: 'eye', render: () => solutionPanel },
      ],
      { active: query.tab || 'description', onChange: (id) => setQuery({ tab: id === 'description' ? '' : id }), className: 'problem-tabs' },
    );

    // ---- right: editor and results ----
    const editor = new CodeEditor({
      value: record().code ?? problem.starter,
      tabSize: store.settings.tabSize,
      autoClose: store.settings.autoClose,
      label: `Code editor for ${problem.title}`,
      onChange: (code) => store.saveCode(problem.id, code),
      onRun: (mode) => (mode === 'save' ? toast('Your code saves automatically', { icon: 'check' }) : run(mode === 'submit')),
    });

    const verdictEl = h('div', { class: 'verdict', 'aria-live': 'polite' });
    const caseList = h('div', { class: 'cases' });
    const consoleEl = h('pre', { class: 'console mono' });
    const results = h(
      'div',
      { class: 'results' },
      verdictEl,
      h(
        'div',
        { class: 'results-tabs' },
        h('h3', {}, 'Test cases'),
        caseList,
        h('details', { class: 'console-wrap' }, h('summary', {}, icon('terminal', 14), 'Console output'), consoleEl),
      ),
    );

    const showIdle = () => {
      verdictEl.className = 'verdict idle';
      verdictEl.replaceChildren(
        h(
          'span',
          { class: 'muted' },
          'Run your code to check the ',
          h('strong', {}, plural(visibleTests.length, 'example')),
          ', then submit to run all ',
          plural(tests.length, 'test'),
          ' including hidden ones.',
        ),
      );
      caseList.replaceChildren(...visibleTests.map((t, i) => caseCard(t, i, null, problem)));
      consoleEl.textContent = 'console.log output will appear here.';
    };
    showIdle();

    const runBtn = h('button', { class: 'btn', onclick: () => run(false), title: 'Ctrl + Enter' }, icon('play', 14), 'Run');
    const submitBtn = h('button', { class: 'btn btn-primary', onclick: () => run(true), title: 'Ctrl + Shift + Enter' }, icon('upload', 14), 'Submit');

    async function run(submit) {
      if (running) return;
      const code = editor.value;
      const banned = checkForbidden(code, problem.forbid);
      if (banned) {
        verdictEl.className = 'verdict bad';
        verdictEl.replaceChildren(icon('x', 18), h('div', {}, h('strong', {}, 'Not allowed'), h('p', {}, banned)));
        return;
      }
      running = true;
      runBtn.disabled = submitBtn.disabled = true;
      editor.markError(null);
      const set = submit ? tests : visibleTests;
      verdictEl.className = 'verdict running';
      verdictEl.replaceChildren(h('span', { class: 'spinner' }), h('span', {}, `Running ${plural(set.length, 'test')}…`));
      caseList.replaceChildren(...set.map((t, i) => caseCard(t, i, 'pending', problem)));

      const graded = [];
      const outcome = await runTests({
        code,
        fn: problem.fn,
        tests: set,
        timeLimit: submit ? 6000 : 4000,
        onResult: (r) => {
          const t = set.find((x) => x.index === r.index);
          const pass = r.ok && isCorrect(r.output, t.expected, problem.compare);
          graded.push({ ...r, pass, test: t });
          const pos = set.indexOf(t);
          caseList.children[pos]?.replaceWith(caseCard(t, pos, { ...r, pass }, problem));
        },
      });
      running = false;
      runBtn.disabled = submitBtn.disabled = false;

      const logs = graded.flatMap((g, i) => (g.logs?.length ? [`── Test ${i + 1} ──`, ...g.logs.map((l) => l.text)] : []));
      consoleEl.textContent = logs.length ? logs.join('\n') : 'No console output.';

      if (outcome.compileError) {
        editor.markError(outcome.compileError.line || null);
        verdictEl.className = 'verdict bad';
        verdictEl.replaceChildren(
          icon('x', 18),
          h(
            'div',
            {},
            h('strong', {}, 'Syntax error'),
            h('p', { class: 'mono small' }, outcome.compileError.message, outcome.compileError.line ? ` (line ${outcome.compileError.line})` : ''),
          ),
        );
        caseList.replaceChildren();
        store.recordAttempt(problem.id, false, problem.difficulty);
        renderStatus();
        return;
      }

      // Anything that didn't report back was cut off by the time limit.
      if (outcome.timedOut) {
        set.forEach((t, pos) => {
          if (!graded.some((g) => g.index === t.index)) caseList.children[pos]?.replaceWith(caseCard(t, pos, { timeout: true }, problem));
        });
      }

      const v = verdict(graded, set.length);
      const err = graded.find((g) => g.error);
      if (err?.line) editor.markError(err.line);
      const totalMs = graded.reduce((s, g) => s + (g.ms || 0), 0);

      if (v.status === 'accepted') {
        verdictEl.className = 'verdict good';
        verdictEl.replaceChildren(
          icon('check', 18),
          h(
            'div',
            {},
            h('strong', {}, submit ? 'Accepted' : 'All examples pass'),
            h('p', {}, submit ? `${v.passed}/${v.total} tests passed in ${Math.round(totalMs)} ms.` : `Nice. Now submit to run the hidden tests too.`),
          ),
        );
      } else if (v.status === 'timeout') {
        verdictEl.className = 'verdict bad';
        verdictEl.replaceChildren(
          icon('clock', 18),
          h(
            'div',
            {},
            h('strong', {}, 'Time limit exceeded'),
            h('p', {}, `${v.passed} passed before the time ran out. Look for an infinite loop, or a faster algorithm for the big inputs.`),
          ),
        );
      } else if (v.status === 'error') {
        verdictEl.className = 'verdict bad';
        verdictEl.replaceChildren(
          icon('x', 18),
          h('div', {}, h('strong', {}, 'Runtime error'), h('p', { class: 'mono small' }, v.first.error, v.first.line ? ` (line ${v.first.line})` : '')),
        );
      } else {
        verdictEl.className = 'verdict bad';
        verdictEl.replaceChildren(
          icon('x', 18),
          h('div', {}, h('strong', {}, 'Wrong answer'), h('p', {}, `${v.passed}/${v.total} passed. Check the first failing test below.`)),
        );
      }

      if (submit) {
        const firstSolve = store.recordAttempt(problem.id, v.status === 'accepted', problem.difficulty);
        if (firstSolve) {
          const xp = { Easy: 10, Medium: 20, Hard: 35 }[problem.difficulty];
          toast(`Solved! +${xp} XP`, { icon: 'trophy', tone: 'good' });
          confetti(centre(submitBtn));
          if (new Date().getHours() < 5 && store.unlock('night-owl')) ctx.announceAchievement('night-owl');
          if (problem.difficulty !== 'Easy' && !record().hintsUsed && store.unlock('no-hints')) ctx.announceAchievement('no-hints');
          renderSolution(true);
          nextLink.hidden = false;
        }
        renderStatus();
      }
    }

    const nextProblem = PROBLEMS[(PROBLEMS.indexOf(problem) + 1) % PROBLEMS.length];
    const nextLink = h(
      'a',
      { class: 'btn btn-sm', href: `#/practice/${nextProblem.id}`, hidden: record().status !== 'solved' },
      'Next problem',
      icon('arrow', 14),
    );

    const toolbar = h(
      'div',
      { class: 'editor-toolbar' },
      h('span', { class: 'muted small mono' }, 'JavaScript'),
      h('span', { class: 'grow' }),
      h(
        'button',
        {
          class: 'btn btn-sm btn-ghost',
          title: 'Reset to the starter code',
          onclick: async () => {
            if (await confirmDialog('Replace your code with the starter code?', { confirm: 'Reset', danger: true })) {
              editor.value = problem.starter;
              store.saveCode(problem.id, problem.starter);
              showIdle();
            }
          },
        },
        icon('refresh', 14),
        'Reset',
      ),
      nextLink,
      runBtn,
      submitBtn,
    );

    const pos = PROBLEMS.indexOf(problem) + 1;
    return h(
      'div',
      { class: 'page wide problem' },
      h(
        'header',
        { class: 'problem-head' },
        crumbs({ label: 'Practice', href: '#/practice' }, { label: problem.title }),
        h('div', { class: 'problem-title-row' }, h('h1', {}, `${pos}. ${problem.title}`), difficultyChip(problem.difficulty), statusBadge),
      ),
      h(
        'div',
        { class: 'problem-grid' },
        h('section', { class: 'panel problem-left' }, left.el),
        h(
          'section',
          { class: 'problem-right' },
          h(
            'div',
            { class: 'panel editor-panel' },
            toolbar,
            editor.el,
            h(
              'p',
              { class: 'editor-hint muted small' },
              h('kbd', {}, 'Ctrl'),
              '+',
              h('kbd', {}, 'Enter'),
              ' run · ',
              h('kbd', {}, 'Ctrl'),
              '+',
              h('kbd', {}, 'Shift'),
              '+',
              h('kbd', {}, 'Enter'),
              ' submit · ',
              h('kbd', {}, 'Ctrl'),
              '+',
              h('kbd', {}, '/'),
              ' comment',
            ),
          ),
          h('div', { class: 'panel' }, results),
        ),
      ),
    );
  },
};

function caseCard(test, i, result, problem) {
  const label = test.hidden ? `Hidden test ${i + 1}` : `Example ${i + 1}`;
  const args = test.args.map((a) => show(a, 120)).join(', ');
  let state = 'idle';
  let body;
  if (result === 'pending') state = 'pending';
  else if (result?.timeout) state = 'timeout';
  else if (result) state = result.pass ? 'pass' : 'fail';

  const row = (k, v, cls) => h('div', { class: 'io-row' }, h('span', { class: 'io-key muted small' }, k), h('code', { class: ['io-val', cls] }, v));
  const input = row('Input', `${problem.fn}(${args})`);
  if (state === 'idle' || state === 'pending') body = [input, row('Expected', show(test.expected))];
  else if (state === 'timeout') body = [input, h('p', { class: 'muted small' }, "Didn't finish within the time limit.")];
  else if (result.error) body = [input, row('Error', result.error, 'bad')];
  else
    body = [
      input,
      row('Expected', show(test.expected)),
      row('Your output', show(result.output), result.pass ? 'good' : 'bad'),
      result.ms != null && h('span', { class: 'muted small' }, `${result.ms < 1 ? '<1' : Math.round(result.ms)} ms`),
    ];

  const iconName = { pass: 'check', fail: 'x', timeout: 'clock', pending: 'dot', idle: 'dot' }[state];
  return h(
    'details',
    { class: ['case', `case-${state}`], open: state === 'fail' || (state === 'idle' && i === 0) },
    h('summary', {}, icon(iconName, 14), label),
    h('div', { class: 'case-body' }, body),
  );
}

function centre(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top };
}
