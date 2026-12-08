// Deciding whether an answer is right. Pure functions, unit tested.

export function deepEqual(a, b) {
  if (a === b) return true; // also treats 0 and -0 as equal, which is what we want
  if (typeof a === 'number' && typeof b === 'number') return Number.isNaN(a) && Number.isNaN(b);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => deepEqual(a[k], b[k]));
  }
  return false;
}

/**
 * compare(actual, expected, mode)
 *   'exact'     – deep equality (default)
 *   'unordered' – arrays may be in any order (e.g. a pair of indices)
 */
export function isCorrect(actual, expected, mode = 'exact') {
  if (mode === 'unordered' && Array.isArray(actual) && Array.isArray(expected)) {
    const key = (x) => JSON.stringify(x);
    return deepEqual(actual.map(key).sort(), expected.map(key).sort());
  }
  return deepEqual(actual, expected);
}

/** Compact, readable rendering of a value for the results panel. */
export function show(value, max = 160) {
  let text;
  if (value === undefined) text = 'undefined';
  else if (typeof value === 'string') text = JSON.stringify(value);
  else if (typeof value === 'number' && !Number.isFinite(value)) text = String(value);
  else {
    try {
      text = JSON.stringify(value, (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v));
    } catch {
      text = String(value);
    }
  }
  if (text === undefined) text = String(value);
  if (text.length > max) {
    const size = Array.isArray(value) ? ` (${value.length} items)` : '';
    text = `${text.slice(0, max - 1)}…${size}`;
  }
  return text;
}

/** Remove comments and string contents so checks like "no .sort(" can't be fooled or misfire. */
export function stripCode(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
    .replace(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g, '""');
}

export function checkForbidden(code, rules = []) {
  const clean = stripCode(code);
  for (const rule of rules) {
    if (rule.pattern.test(clean)) return rule.message;
  }
  return null;
}

/** Summary of a full run, used for the verdict banner. */
export function verdict(results, total) {
  const passed = results.filter((r) => r.pass).length;
  const firstFail = results.find((r) => !r.pass);
  if (results.length < total) return { status: 'timeout', passed, total, first: firstFail };
  if (passed === total) return { status: 'accepted', passed, total };
  if (firstFail?.error) return { status: 'error', passed, total, first: firstFail };
  return { status: 'wrong', passed, total, first: firstFail };
}
