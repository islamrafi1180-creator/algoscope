// Turns settings into attributes on <html>, which the CSS reads.

const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
let current = null;

export function applyAppearance(settings) {
  current = settings;
  const root = document.documentElement;
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && darkQuery.matches);
  const reduce = settings.motion === 'reduce' || (settings.motion === 'system' && motionQuery.matches);

  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.accent = settings.accent;
  root.dataset.palette = settings.palette;
  root.dataset.motion = reduce ? 'reduce' : 'full';
  root.toggleAttribute('data-contrast', settings.highContrast);
  root.toggleAttribute('data-readable', settings.readableFont);
  root.style.setProperty('--font-scale', settings.fontScale);
  root.style.setProperty('--editor-font-size', `${settings.editorFontSize}px`);

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d1117' : '#f7f8fa');
}

export function isDark() {
  return document.documentElement.dataset.theme === 'dark';
}

// Follow OS changes while the relevant setting is on "system".
darkQuery.addEventListener('change', () => current && applyAppearance(current));
motionQuery.addEventListener('change', () => current && applyAppearance(current));
