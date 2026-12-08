// Command palette (Ctrl/⌘ + K): jump to any lesson, problem, topic or page.

import { h, icon } from './dom.js';
import { go } from './router.js';

/**
 * Score how well `query` fuzzy-matches `text`. Characters must appear in
 * order; consecutive matches and matches at word starts score higher.
 * Returns -1 for no match.
 */
export function fuzzyScore(query, text) {
  const q = query.toLowerCase().replace(/\s+/g, '');
  const t = text.toLowerCase();
  if (!q) return 0;
  let score = 0;
  let ti = 0;
  let streak = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found === -1) return -1;
    const wordStart = found === 0 || /[\s\-:/(]/.test(t[found - 1]);
    streak = found === ti ? streak + 1 : 0;
    score += 1 + streak * 2 + (wordStart ? 3 : 0) - Math.min(3, (found - ti) * 0.1);
    ti = found + 1;
  }
  if (t.startsWith(query.toLowerCase())) score += 10;
  return score;
}

export function search(items, query, limit = 8) {
  if (!query.trim()) return items.slice(0, limit);
  return items
    .map((item) => ({ item, score: Math.max(fuzzyScore(query, item.title), fuzzyScore(query, item.keywords || '') - 4) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.item);
}

export function openPalette(items) {
  if (document.querySelector('.palette')) return;
  let results = items.slice(0, 8);
  let active = 0;

  const list = h('ul', { class: 'palette-list', role: 'listbox', id: 'palette-list' });
  const input = h('input', {
    type: 'text',
    placeholder: 'Search lessons, problems, topics…',
    'aria-label': 'Search',
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': 'palette-list',
    autocomplete: 'off',
    spellcheck: 'false',
  });

  const dialog = h(
    'dialog',
    { class: 'palette', 'aria-label': 'Command palette' },
    h('div', { class: 'palette-search' }, icon('search', 18), input, h('kbd', {}, 'Esc')),
    list,
    h(
      'footer',
      { class: 'palette-foot muted small' },
      h('span', {}, h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' to move'),
      h('span', {}, h('kbd', {}, 'Enter'), ' to open'),
    ),
  );

  const choose = (item) => {
    dialog.close();
    if (item.action) item.action();
    else go(item.href);
  };

  const render = () => {
    list.replaceChildren(
      ...(results.length
        ? results.map((item, i) =>
            h(
              'li',
              {
                role: 'option',
                id: `pal-${i}`,
                'aria-selected': String(i === active),
                class: i === active && 'active',
                onclick: () => choose(item),
                onmousemove: () => {
                  if (active !== i) {
                    active = i;
                    render();
                  }
                },
              },
              h('span', { class: 'pal-icon' }, icon(item.icon || 'arrow', 16)),
              h('span', { class: 'pal-title' }, item.title),
              h('span', { class: 'pal-kind muted small' }, item.kind),
            ),
          )
        : [h('li', { class: 'pal-empty muted' }, 'Nothing matches that. Try "sort", "graph" or "dp".')]),
    );
    input.setAttribute('aria-activedescendant', results.length ? `pal-${active}` : '');
    list.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
  };

  input.addEventListener('input', () => {
    results = search(items, input.value);
    active = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      active = Math.min(results.length - 1, active + 1);
      render();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = Math.max(0, active - 1);
      render();
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      choose(results[active]);
    }
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
  dialog.addEventListener('close', () => dialog.remove());

  document.body.append(dialog);
  dialog.showModal();
  render();
  input.focus();
}
