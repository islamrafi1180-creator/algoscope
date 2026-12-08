// A lightweight code editor: a transparent <textarea> on top of a
// syntax-highlighted <pre>. The textarea handles typing, selection, IME and
// accessibility; the <pre> underneath just shows the colours.
//
// Edits go through document.execCommand('insertText') where available, so the
// browser's own undo/redo (Ctrl+Z / Ctrl+Y) keeps working.

import { h } from '../core/dom.js';
import { highlightJS } from '../core/highlight.js';

const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
const CLOSERS = new Set([')', ']', '}']);

export class CodeEditor {
  constructor({ value = '', tabSize = 2, autoClose = true, onChange, onRun, label = 'Code editor' } = {}) {
    this.tabSize = tabSize;
    this.indentUnit = ' '.repeat(tabSize);
    this.autoClose = autoClose;
    this.onChange = onChange;
    this.onRun = onRun;

    this.gutter = h('div', { class: 'ed-gutter', 'aria-hidden': 'true' });
    this.code = h('code');
    this.pre = h('pre', { class: 'ed-highlight', 'aria-hidden': 'true' }, this.code);
    this.input = h('textarea', {
      class: 'ed-input',
      spellcheck: 'false',
      autocapitalize: 'off',
      autocomplete: 'off',
      autocorrect: 'off',
      wrap: 'off',
      'aria-label': label,
    });
    this.input.value = value;
    this.input.style.tabSize = tabSize;
    this.pre.style.tabSize = tabSize;

    this.el = h('div', { class: 'editor' }, this.gutter, h('div', { class: 'ed-body' }, this.pre, this.input));

    this.input.addEventListener('input', () => this.#refresh(true));
    this.input.addEventListener('scroll', () => this.#syncScroll());
    this.input.addEventListener('keydown', (e) => this.#onKey(e));
    this.#refresh(false);
  }

  get value() {
    return this.input.value;
  }

  set value(v) {
    this.input.value = v;
    this.#refresh(false);
  }

  focus() {
    this.input.focus();
  }

  /** Highlight a line (1-based) as having an error, or clear with null. */
  markError(line) {
    this.errorLine = line;
    this.#renderGutter();
  }

  #refresh(fromUser) {
    // The trailing newline keeps the <pre> as tall as the textarea when the last line is empty.
    this.code.innerHTML = `${highlightJS(this.input.value)}\n`;
    this.#renderGutter();
    this.#syncScroll();
    if (fromUser) {
      this.errorLine = null;
      this.onChange?.(this.input.value);
    }
  }

  #renderGutter() {
    const lines = this.input.value.split('\n').length;
    if (this.gutter.childElementCount !== lines || this.renderedError !== this.errorLine) {
      this.gutter.replaceChildren(...Array.from({ length: lines }, (_, i) => h('span', { class: this.errorLine === i + 1 ? 'err' : null }, i + 1)));
      this.renderedError = this.errorLine;
    }
  }

  #syncScroll() {
    this.pre.scrollTop = this.input.scrollTop;
    this.pre.scrollLeft = this.input.scrollLeft;
    this.gutter.scrollTop = this.input.scrollTop;
  }

  #insert(text, selectStart, selectEnd) {
    const ta = this.input;
    ta.focus();
    const ok = document.execCommand?.('insertText', false, text);
    if (!ok) {
      ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
      this.#refresh(true);
    }
    if (selectStart != null) ta.setSelectionRange(selectStart, selectEnd ?? selectStart);
  }

  #lineBounds(pos) {
    const v = this.input.value;
    const start = v.lastIndexOf('\n', pos - 1) + 1;
    let end = v.indexOf('\n', pos);
    if (end === -1) end = v.length;
    return { start, end };
  }

  #onKey(e) {
    const ta = this.input;
    const { selectionStart: s, selectionEnd: end, value: v } = ta;
    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key === 'Enter') {
      e.preventDefault();
      this.onRun?.(e.shiftKey ? 'submit' : 'run');
      return;
    }
    if (mod && e.key.toLowerCase() === 's') {
      e.preventDefault(); // code is saved automatically
      this.onRun?.('save');
      return;
    }
    if (mod && e.key === '/') {
      e.preventDefault();
      this.#toggleComment();
      return;
    }

    if (e.key === 'Tab') {
      // Escape then Tab lets keyboard users leave the editor.
      if (this.escaped) {
        this.escaped = false;
        return;
      }
      e.preventDefault();
      if (s !== end && v.slice(s, end).includes('\n')) this.#indentLines(e.shiftKey ? -1 : 1);
      else if (e.shiftKey) this.#indentLines(-1);
      else this.#insert(this.indentUnit);
      return;
    }
    this.escaped = e.key === 'Escape';

    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      const { start } = this.#lineBounds(s);
      const line = v.slice(start, s);
      const indent = line.match(/^\s*/)[0];
      const before = v[s - 1];
      const after = v[s];
      const opens = before && '([{'.includes(before);
      if (opens && after === PAIRS[before]) {
        // Cursor between a pair: put the closer on its own line.
        const inner = `\n${indent}${this.indentUnit}`;
        this.#insert(`${inner}\n${indent}`, s + inner.length);
      } else {
        this.#insert(`\n${indent}${opens ? this.indentUnit : ''}`);
      }
      return;
    }

    if (e.key === 'Backspace' && s === end && s > 0) {
      const prev = v[s - 1];
      if (PAIRS[prev] && v[s] === PAIRS[prev] && this.autoClose) {
        e.preventDefault();
        ta.setSelectionRange(s - 1, s + 1);
        this.#insert('');
        return;
      }
      // Delete a whole indent unit when only whitespace is to the left.
      const { start } = this.#lineBounds(s);
      const left = v.slice(start, s);
      if (left.length && /^ +$/.test(left) && left.length % this.tabSize === 0) {
        e.preventDefault();
        ta.setSelectionRange(s - this.tabSize, s);
        this.#insert('');
      }
      return;
    }

    if (!this.autoClose || e.ctrlKey || e.metaKey || e.altKey) return;

    // Typing a closer that is already there just steps over it.
    if ((CLOSERS.has(e.key) || e.key === '"' || e.key === "'" || e.key === '`') && s === end && v[s] === e.key) {
      e.preventDefault();
      ta.setSelectionRange(s + 1, s + 1);
      return;
    }

    if (PAIRS[e.key]) {
      const isQuote = e.key === '"' || e.key === "'" || e.key === '`';
      // Don't auto-pair a quote right after a word character (e.g. don't).
      if (isQuote && s === end && /\w/.test(v[s - 1] || '')) return;
      e.preventDefault();
      const selected = v.slice(s, end);
      this.#insert(`${e.key}${selected}${PAIRS[e.key]}`, s + 1, s + 1 + selected.length);
    }
  }

  #indentLines(dir) {
    const ta = this.input;
    const v = ta.value;
    const from = this.#lineBounds(ta.selectionStart).start;
    const to = this.#lineBounds(
      Math.max(ta.selectionStart, ta.selectionEnd - (ta.selectionEnd > ta.selectionStart && v[ta.selectionEnd - 1] === '\n' ? 1 : 0)),
    ).end;
    const lines = v.slice(from, to).split('\n');
    const changed = lines.map((l) => (dir > 0 ? this.indentUnit + l : l.replace(new RegExp(`^ {1,${this.tabSize}}`), '')));
    const text = changed.join('\n');
    ta.setSelectionRange(from, to);
    this.#insert(text, from, from + text.length);
  }

  #toggleComment() {
    const ta = this.input;
    const v = ta.value;
    const from = this.#lineBounds(ta.selectionStart).start;
    const to = this.#lineBounds(ta.selectionEnd).end;
    const lines = v.slice(from, to).split('\n');
    const allCommented = lines.filter((l) => l.trim()).every((l) => /^\s*\/\//.test(l));
    const changed = lines.map((l) => {
      if (!l.trim()) return l;
      return allCommented ? l.replace(/^(\s*)\/\/ ?/, '$1') : l.replace(/^(\s*)/, '$1// ');
    });
    const text = changed.join('\n');
    ta.setSelectionRange(from, to);
    this.#insert(text, from, from + text.length);
  }
}
