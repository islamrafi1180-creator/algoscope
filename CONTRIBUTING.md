# Contributing

Thanks for wanting to help! AlgoScope is plain HTML, CSS and JavaScript modules, so there's no build step.

## Getting started

```bash
python -m http.server 8000   # serve the app at http://localhost:8000
npm test                     # run the unit tests (Node 18+)
```

## Adding a lesson

1. Write the algorithm in `js/algorithms/` using the tracing API (see `trace.js`), with a `*_PSEUDO` array of pseudocode lines. Pass `line` numbers so the visualiser can highlight them.
2. Add tests in `tests/` that check the result, and that every frame's `line` is valid.
3. Add the lesson content (explanation, complexity, code, quiz) in `js/content/lessons/` and register it in `js/content/lessons.js`.

## Adding a practice problem

Add an entry to `js/content/problems.js` with a starter, a reference `solution`, visible tests with `expected` values, and hidden tests. Hidden tests may omit `expected`, in which case it's generated from the reference solution. `npm test` checks the reference solution against every hand-written expectation.

## Style

- Format with Prettier (`.prettierrc.json`).
- Keep algorithm and maths code pure (no DOM), so it stays testable.
- Never insert user text with `innerHTML`; `h()` always inserts strings as text.
