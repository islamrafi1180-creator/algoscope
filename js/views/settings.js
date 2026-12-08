import { h, icon, downloadFile, pickFile, readFile } from '../core/dom.js';
import { toast, confirmDialog } from '../core/ui.js';
import { applyAppearance } from '../core/appearance.js';
import { DEFAULT_SETTINGS } from '../core/store.js';
import { pageHead } from './common.js';

const ACCENTS = [
  ['teal', 'Teal'],
  ['violet', 'Violet'],
  ['blue', 'Blue'],
  ['amber', 'Amber'],
  ['rose', 'Rose'],
];

const SHORTCUTS = [
  [['Ctrl', 'K'], 'Search lessons, problems and topics'],
  [['Space'], 'Play / pause a visualisation'],
  [['←', '→'], 'Step backwards / forwards'],
  [['Home', 'End'], 'Jump to the first / last step'],
  [['Ctrl', 'Enter'], 'Run your code'],
  [['Ctrl', 'Shift', 'Enter'], 'Submit your code'],
  [['Ctrl', '/'], 'Comment / uncomment lines'],
  [['Tab', 'Shift+Tab'], 'Indent / outdent'],
  [['Esc', 'Tab'], 'Leave the code editor with the keyboard'],
  [['G', 'then L / P / N / R'], 'Go to Learn, Practice, Network lab, Revise'],
];

export default {
  title: 'Settings',
  render({ store }) {
    const set = (key, value, message) => {
      store.setSetting(key, value);
      applyAppearance(store.settings);
      if (message) toast(message, { icon: 'check' });
    };

    const segmented = (key, options, label) =>
      h(
        'div',
        { class: 'segmented', role: 'radiogroup', 'aria-label': label },
        options.map(([value, text, ic]) =>
          h(
            'button',
            {
              class: ['seg', store.settings[key] === value && 'active'],
              role: 'radio',
              'aria-checked': String(store.settings[key] === value),
              onclick: (e) => {
                set(key, value);
                e.currentTarget.parentElement.querySelectorAll('.seg').forEach((b) => {
                  const on = b === e.currentTarget;
                  b.classList.toggle('active', on);
                  b.setAttribute('aria-checked', String(on));
                });
              },
            },
            ic && icon(ic, 15),
            text,
          ),
        ),
      );

    const toggle = (key, label) =>
      h(
        'label',
        { class: 'switch' },
        h('input', { type: 'checkbox', role: 'switch', checked: store.settings[key], 'aria-label': label, onchange: (e) => set(key, e.target.checked) }),
        h('span', { class: 'track', 'aria-hidden': 'true' }),
      );

    const range = (key, min, max, step, format) => {
      const out = h('output', { class: 'mono small' }, format(store.settings[key]));
      return h(
        'div',
        { class: 'range-row' },
        h('input', {
          type: 'range',
          min,
          max,
          step,
          value: store.settings[key],
          'aria-label': key,
          oninput: (e) => {
            const v = Number(e.target.value);
            out.textContent = format(v);
            set(key, v);
          },
        }),
        out,
      );
    };

    const accentPicker = h(
      'div',
      { class: 'accent-picker', role: 'radiogroup', 'aria-label': 'Accent colour' },
      ACCENTS.map(([id, label]) =>
        h(
          'button',
          {
            class: ['accent-dot', store.settings.accent === id && 'active'],
            role: 'radio',
            'aria-checked': String(store.settings.accent === id),
            'aria-label': label,
            title: label,
            dataset: { accent: id },
            onclick: (e) => {
              set('accent', id);
              accentPicker.querySelectorAll('.accent-dot').forEach((b) => {
                const on = b === e.currentTarget;
                b.classList.toggle('active', on);
                b.setAttribute('aria-checked', String(on));
              });
            },
          },
          icon('check', 14),
        ),
      ),
    );

    const row = (title, help, control) =>
      h('div', { class: 'setting-row' }, h('div', {}, h('strong', {}, title), help && h('p', { class: 'muted small' }, help)), control);
    const section = (title, iconName, ...rows) =>
      h('section', { class: 'panel settings-section' }, h('h2', { class: 'panel-title' }, icon(iconName, 16), title), rows);

    return h(
      'div',
      { class: 'page narrow' },
      pageHead('Settings', 'Make AlgoScope comfortable for you. Changes apply instantly and are remembered on this device.'),
      section(
        'Appearance',
        'sun',
        row(
          'Theme',
          "System follows your device's light or dark mode.",
          segmented(
            'theme',
            [
              ['system', 'System', 'settings'],
              ['light', 'Light', 'sun'],
              ['dark', 'Dark', 'moon'],
            ],
            'Theme',
          ),
        ),
        row('Accent colour', null, accentPicker),
        row(
          'Text size',
          'Scales all text and controls.',
          range('fontScale', 0.9, 1.25, 0.05, (v) => `${Math.round(v * 100)}%`),
        ),
        row(
          'Readable font',
          'Switches to a wider typeface with extra letter spacing, which some readers with dyslexia find easier.',
          toggle('readableFont', 'Readable font'),
        ),
        row('High contrast', 'Stronger text and borders, and no subtle greys.', toggle('highContrast', 'High contrast')),
      ),
      section(
        'Motion & visualisations',
        'play',
        row(
          'Animations',
          'System respects your device\'s "reduce motion" setting.',
          segmented(
            'motion',
            [
              ['system', 'System'],
              ['full', 'Full'],
              ['reduce', 'Reduced'],
            ],
            'Animations',
          ),
        ),
        row(
          'Colour-blind friendly palette',
          'Uses the Okabe–Ito palette, which stays distinct for all common types of colour blindness. States are also labelled in the legend.',
          h(
            'label',
            { class: 'switch' },
            h('input', {
              type: 'checkbox',
              role: 'switch',
              checked: store.settings.palette === 'colourblind',
              'aria-label': 'Colour-blind friendly palette',
              onchange: (e) => set('palette', e.target.checked ? 'colourblind' : 'default'),
            }),
            h('span', { class: 'track', 'aria-hidden': 'true' }),
          ),
        ),
        row(
          'Default playback speed',
          'You can still change it on each visualisation.',
          range('speed', 1, 10, 1, (v) => `${v}/10`),
        ),
        row('Show values on bars', 'Hide them for a cleaner look on large arrays.', toggle('showValues', 'Show values on bars')),
      ),
      section(
        'Code editor',
        'code',
        row(
          'Font size',
          null,
          range('editorFontSize', 12, 20, 1, (v) => `${v}px`),
        ),
        row(
          'Indent size',
          null,
          segmented(
            'tabSize',
            [
              [2, '2 spaces'],
              [4, '4 spaces'],
            ],
            'Indent size',
          ),
        ),
        row('Auto-close brackets and quotes', null, toggle('autoClose', 'Auto-close brackets')),
      ),
      section(
        'Your data',
        'database',
        h(
          'p',
          { class: 'muted small' },
          "AlgoScope has no accounts and no server: your progress, code and settings live in this browser's local storage. Nothing is sent anywhere.",
        ),
        row(
          'Back up',
          'Download everything as a JSON file.',
          h(
            'button',
            {
              class: 'btn',
              onclick: () => {
                downloadFile(`algoscope-backup-${new Date().toISOString().slice(0, 10)}.json`, store.exportData());
                toast('Backup downloaded', { icon: 'download' });
              },
            },
            icon('download', 16),
            'Export',
          ),
        ),
        row(
          'Restore',
          'Load a backup. This replaces your current progress.',
          h(
            'button',
            {
              class: 'btn',
              onclick: async () => {
                const file = await pickFile('.json,application/json');
                if (!file) return;
                try {
                  const text = await readFile(file);
                  if (!(await confirmDialog('Replace your current progress with this backup?', { confirm: 'Restore' }))) return;
                  store.importData(text);
                  applyAppearance(store.settings);
                  toast('Backup restored', { icon: 'check', tone: 'good' });
                  location.reload();
                } catch (err) {
                  toast(err instanceof SyntaxError ? "That file isn't valid JSON." : err.message, { tone: 'warn', icon: 'info' });
                }
              },
            },
            icon('upload', 16),
            'Import',
          ),
        ),
        row(
          'Reset progress',
          'Clears lessons, problems, quizzes, achievements and XP. Settings are kept.',
          h(
            'button',
            {
              class: 'btn btn-danger-outline',
              onclick: async () => {
                if (await confirmDialog('This permanently deletes all your progress and saved code.', { confirm: 'Reset everything', danger: true })) {
                  store.resetProgress();
                  toast('Progress reset');
                  location.hash = '#/';
                }
              },
            },
            icon('trash', 16),
            'Reset',
          ),
        ),
        row(
          'Restore default settings',
          null,
          h(
            'button',
            {
              class: 'btn btn-ghost',
              onclick: () => {
                for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) store.setSetting(k, v);
                applyAppearance(store.settings);
                location.reload();
              },
            },
            icon('refresh', 16),
            'Defaults',
          ),
        ),
      ),
      section(
        'Keyboard shortcuts',
        'keyboard',
        h(
          'dl',
          { class: 'shortcuts' },
          SHORTCUTS.map(([keys, what]) => [
            h(
              'dt',
              {},
              keys.map((k) => h('kbd', {}, k)),
            ),
            h('dd', {}, what),
          ]),
        ),
      ),
      section(
        'About',
        'info',
        h(
          'p',
          { class: 'muted' },
          'AlgoScope is an open-source learning project built with plain HTML, CSS and JavaScript modules: no frameworks, no build step and no tracking. Every algorithm records its steps as frames, so visualisations can be played, paused and rewound. Code you write in Practice runs in a sandboxed Web Worker with a time limit.',
        ),
      ),
    );
  },
};
