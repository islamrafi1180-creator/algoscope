// A small JavaScript syntax highlighter, used by the code editor and by code
// blocks in lessons. It is a single-pass tokenizer, not a parser, which is
// plenty for colouring code and keeps it fast enough to run on every keystroke.

const KEYWORDS = new Set(
  (
    'break case catch class const continue debugger default delete do else export extends ' +
    'finally for function if import in instanceof let new of return static super switch ' +
    'this throw try typeof var void while yield async await'
  ).split(' '),
);

const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity']);

const BUILTINS = new Set('Math Array Object String Number Map Set JSON console Infinity BigInt Symbol Date Promise'.split(' '));

/**
 * Split source into tokens: { type, text }.
 * Types: keyword, literal, builtin, string, number, comment, function, punct, plain.
 */
export function tokenize(src) {
  const tokens = [];
  let i = 0;

  const push = (type, text) => {
    const last = tokens[tokens.length - 1];
    // Merge runs of plain text to keep the output small.
    if (type === 'plain' && last?.type === 'plain') last.text += text;
    else tokens.push({ type, text });
  };

  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];

    // Comments
    if (ch === '/' && next === '/') {
      const end = src.indexOf('\n', i);
      const stop = end === -1 ? src.length : end;
      push('comment', src.slice(i, stop));
      i = stop;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? src.length : end + 2;
      push('comment', src.slice(i, stop));
      i = stop;
      continue;
    }

    // Strings, including template literals (no nested highlighting inside ${}).
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== ch) {
        if (src[j] === '\\') j++;
        if (src[j] === '\n' && ch !== '`') break;
        j++;
      }
      push('string', src.slice(i, j + 1));
      i = j + 1;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(next || ''))) {
      const m = src.slice(i).match(/^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?n?|\.\d+)/);
      push('number', m[0]);
      i += m[0].length;
      continue;
    }

    // Identifiers and keywords
    if (/[A-Za-z_$]/.test(ch)) {
      const m = src.slice(i).match(/^[A-Za-z_$][\w$]*/);
      const word = m[0];
      const after = src.slice(i + word.length).match(/^\s*\(/);
      let type = 'plain';
      if (KEYWORDS.has(word)) type = 'keyword';
      else if (LITERALS.has(word)) type = 'literal';
      else if (BUILTINS.has(word)) type = 'builtin';
      else if (after) type = 'function';
      push(type, word);
      i += word.length;
      continue;
    }

    if (/[{}()[\];,.:?=+\-*/%<>!&|^~]/.test(ch)) {
      push('punct', ch);
      i++;
      continue;
    }

    push('plain', ch);
    i++;
  }
  return tokens;
}

export function escapeHTML(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Highlighted, HTML-escaped markup for a block of JavaScript. */
export function highlightJS(src) {
  return tokenize(src)
    .map(({ type, text }) => (type === 'plain' ? escapeHTML(text) : `<span class="tok-${type}">${escapeHTML(text)}</span>`))
    .join('');
}
