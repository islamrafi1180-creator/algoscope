// Shared UI building blocks: toasts, modal dialogs, tabs, chips.

import { h, icon } from './dom.js';

// ---- toasts -------------------------------------------------------------------

let region;

export function toast(message, { icon: iconName, tone = 'default', duration = 3500, action, onAction } = {}) {
  if (!region) {
    region = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.append(region);
  }
  const el = h(
    'div',
    { class: ['toast', `toast-${tone}`] },
    iconName && icon(iconName, 18),
    h('span', {}, message),
    action &&
      h(
        'button',
        {
          class: 'toast-action',
          onclick: () => {
            onAction?.();
            dismiss();
          },
        },
        action,
      ),
  );
  region.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  const timer = setTimeout(dismiss, duration);
  function dismiss() {
    clearTimeout(timer);
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }
}

// ---- modal --------------------------------------------------------------------

export function modal(title, build, { className = '' } = {}) {
  return new Promise((resolve) => {
    let result;
    const close = (value) => {
      result = value;
      dialog.close();
    };
    const dialog = h(
      'dialog',
      { class: ['modal', className], 'aria-label': title },
      h('header', { class: 'modal-head' }, h('h2', {}, title), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: () => close() }, icon('x'))),
      h('div', { class: 'modal-body' }, build(close)),
    );
    dialog.addEventListener('click', (e) => e.target === dialog && close());
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(result);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

export function confirmDialog(message, { confirm = 'Confirm', danger = false } = {}) {
  return modal('Are you sure?', (close) =>
    h(
      'div',
      {},
      h('p', { class: 'muted' }, message),
      h(
        'div',
        { class: 'modal-actions' },
        h('button', { class: 'btn btn-ghost', onclick: () => close(false) }, 'Cancel'),
        h('button', { class: ['btn', danger ? 'btn-danger' : 'btn-primary'], onclick: () => close(true) }, confirm),
      ),
    ),
  ).then(Boolean);
}

// ---- tabs ---------------------------------------------------------------------

/**
 * Accessible tabs. `tabs` is [{ id, label, icon?, render: () => Node }].
 * Panels are rendered lazily the first time they are shown.
 */
export function tabs(list, { active = list[0].id, onChange, className = '' } = {}) {
  const bar = h('div', { class: 'tabs', role: 'tablist' });
  const panels = h('div', { class: 'tab-panels' });
  const rendered = new Map();

  function select(id, focus = false) {
    for (const btn of bar.children) {
      const on = btn.dataset.id === id;
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
      if (on && focus) btn.focus();
    }
    for (const t of list) {
      if (t.id === id && !rendered.has(id)) {
        const panel = h('div', { class: 'tab-panel', role: 'tabpanel', id: `panel-${t.id}`, 'aria-labelledby': `tab-${t.id}` }, t.render());
        rendered.set(id, panel);
        panels.append(panel);
      }
      rendered.get(t.id)?.toggleAttribute('hidden', t.id !== id);
    }
    onChange?.(id);
  }

  list.forEach((t, index) => {
    bar.append(
      h(
        'button',
        {
          class: 'tab',
          role: 'tab',
          id: `tab-${t.id}`,
          'aria-controls': `panel-${t.id}`,
          dataset: { id: t.id },
          onclick: () => select(t.id),
          onkeydown: (e) => {
            const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!dir) return;
            const nextTab = list[(index + dir + list.length) % list.length];
            select(nextTab.id, true);
          },
        },
        t.icon && icon(t.icon, 16),
        t.label,
        t.badge != null && h('span', { class: 'tab-badge' }, t.badge),
      ),
    );
  });

  const el = h('div', { class: ['tabs-wrap', className] }, bar, panels);
  select(list.some((t) => t.id === active) ? active : list[0].id);
  return { el, select };
}

// ---- small pieces -----------------------------------------------------------------

export function chip(text, tone = '') {
  return h('span', { class: ['chip', tone && `chip-${tone}`] }, text);
}

export function difficultyChip(level) {
  const tone = { Beginner: 'easy', Easy: 'easy', Intermediate: 'medium', Medium: 'medium', Advanced: 'hard', Hard: 'hard' }[level];
  return chip(level, tone);
}

export function progressBar(ratio, label) {
  const pct = Math.round(ratio * 100);
  return h(
    'div',
    { class: 'progress', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label },
    h('span', { style: { width: `${pct}%` } }),
  );
}

export function empty(title, text, action) {
  return h('div', { class: 'empty-state' }, h('h3', {}, title), text && h('p', { class: 'muted' }, text), action);
}

// ---- celebration --------------------------------------------------------------------

/** A short burst of confetti. Skipped entirely when reduced motion is on. */
export function confetti(origin = { x: window.innerWidth / 2, y: window.innerHeight / 3 }) {
  if (document.documentElement.dataset.motion === 'reduce') return;
  const layer = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  const colours = ['var(--accent)', 'var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-5)'];
  for (let i = 0; i < 60; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 220;
    layer.append(
      h('i', {
        style: {
          left: `${origin.x}px`,
          top: `${origin.y}px`,
          background: colours[i % colours.length],
          '--dx': `${Math.cos(angle) * dist}px`,
          '--dy': `${Math.sin(angle) * dist - 120}px`,
          '--r': `${Math.random() * 720 - 360}deg`,
          animationDelay: `${Math.random() * 80}ms`,
        },
      }),
    );
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 1400);
}
