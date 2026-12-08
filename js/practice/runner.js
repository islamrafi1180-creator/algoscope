// Runs user code in a Web Worker so that an infinite loop or a crash can't
// freeze the page. The worker is killed if it runs past the time limit.

const WORKER_SOURCE = `
const MAX_LOGS = 200;
let logs = [];
const fmt = (v) => {
  if (typeof v === 'string') return v;
  try { return JSON.stringify(v); } catch { return String(v); }
};
const capture = (kind) => (...args) => {
  if (logs.length < MAX_LOGS) logs.push({ kind, text: args.map(fmt).join(' ') });
  else if (logs.length === MAX_LOGS) logs.push({ kind: 'warn', text: '…more output was cut off' });
};
self.console = { log: capture('log'), info: capture('log'), warn: capture('warn'), error: capture('error'), table: capture('log'), debug: capture('log') };

function lineOf(err) {
  // new Function adds two lines before the user's code.
  const m = String(err && err.stack).match(/<anonymous>:(\\d+):(\\d+)/);
  return m ? Math.max(1, Number(m[1]) - 2) : null;
}

self.onmessage = (e) => {
  const { code, fn, tests } = e.data;
  let f;
  try {
    f = new Function(code + '\\n;return typeof ' + fn + ' === "function" ? ' + fn + ' : undefined;')();
  } catch (err) {
    self.postMessage({ type: 'compile', message: err.name + ': ' + err.message, line: lineOf(err) });
    return;
  }
  if (!f) {
    self.postMessage({ type: 'compile', message: 'Could not find a function called "' + fn + '". Did you rename it?' });
    return;
  }
  for (const t of tests) {
    logs = [];
    const started = performance.now();
    try {
      const output = f(...t.args);
      let safe;
      try { safe = structuredClone(output); } catch { safe = String(output); }
      self.postMessage({ type: 'result', index: t.index, ok: true, output: safe, ms: performance.now() - started, logs });
    } catch (err) {
      self.postMessage({ type: 'result', index: t.index, ok: false, error: (err && err.name ? err.name + ': ' + err.message : String(err)), line: lineOf(err), ms: performance.now() - started, logs });
    }
  }
  self.postMessage({ type: 'done' });
};
`;

let workerUrl;

/**
 * Run `code` against `tests`. Calls onResult for each finished test.
 * Resolves with { compileError?, timedOut, results }.
 */
export function runTests({ code, fn, tests, timeLimit = 4000, onResult }) {
  workerUrl ||= URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
  const worker = new Worker(workerUrl);
  const results = [];

  return new Promise((resolve) => {
    let finished = false;
    const finish = (extra = {}) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      worker.terminate();
      resolve({ results, timedOut: false, ...extra });
    };

    const timer = setTimeout(() => finish({ timedOut: true }), timeLimit);

    worker.onmessage = (e) => {
      const msg = e.data;
      if (msg.type === 'compile') finish({ compileError: msg });
      else if (msg.type === 'result') {
        results.push(msg);
        onResult?.(msg);
      } else if (msg.type === 'done') finish();
    };
    worker.onerror = (e) => {
      e.preventDefault();
      finish({ compileError: { message: e.message || 'Your code could not be run.' } });
    };

    worker.postMessage({ code, fn, tests: tests.map(({ index, args }) => ({ index, args })) });
  });
}
