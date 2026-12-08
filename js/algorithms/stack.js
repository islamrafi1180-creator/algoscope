// Bracket matching with a stack: the classic first use of a stack.

export const BRACKETS_PSEUDO = [
  'procedure isBalanced(s)',
  '  stack ← empty',
  '  for each character c in s',
  '    if c is an opening bracket',
  '      push c',
  '    else if c is a closing bracket',
  "      if stack is empty or top doesn't match c",
  '        return false',
  '      pop',
  '  return stack is empty',
];

const PAIRS = { ')': '(', ']': '[', '}': '{' };
const OPENERS = new Set(['(', '[', '{']);

export function bracketFrames(input) {
  const s = String(input).slice(0, 40);
  const frames = [];
  const stack = [];
  const snap = (i, line, message, status = null, extra = {}) =>
    frames.push({ chars: [...s], index: i, stack: stack.map((x) => x.char), stackFrom: stack.map((x) => x.at), line, message, status, ...extra });

  snap(-1, 1, 'Start with an empty stack.');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (OPENERS.has(c)) {
      stack.push({ char: c, at: i });
      snap(i, 4, `"${c}" opens a bracket: push it.`, null, { op: 'push' });
    } else if (PAIRS[c]) {
      const top = stack[stack.length - 1];
      if (!top) {
        snap(i, 7, `"${c}" closes a bracket, but the stack is empty: nothing to match. Not balanced.`, 'fail');
        return frames;
      }
      if (top.char !== PAIRS[c]) {
        snap(i, 7, `"${c}" should match "${PAIRS[c]}", but the top of the stack is "${top.char}". Not balanced.`, 'fail');
        return frames;
      }
      snap(i, 6, `"${c}" matches the "${top.char}" on top of the stack.`, null, { match: top.at });
      stack.pop();
      snap(i, 8, `Pop it.`, null, { op: 'pop', match: top.at });
    } else {
      snap(i, 2, `"${c}" isn't a bracket, so skip it.`);
    }
  }
  if (stack.length) snap(s.length, 9, `Reached the end, but ${stack.length} bracket${stack.length > 1 ? 's are' : ' is'} still open. Not balanced.`, 'fail');
  else snap(s.length, 9, 'Reached the end and the stack is empty. Balanced!', 'ok');
  return frames;
}

export function isBalanced(s) {
  const frames = bracketFrames(s);
  return frames[frames.length - 1].status === 'ok';
}
