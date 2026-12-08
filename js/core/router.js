// Hash router: '#/learn/bubble-sort?tab=quiz'. Hash URLs mean GitHub Pages
// never needs to know about our routes, so deep links and refreshes just work.

export function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  return { path: path || '/', query: Object.fromEntries(new URLSearchParams(query)) };
}

export function createRouter(routes, onMatch) {
  const table = routes.map((route) => {
    if (route.path === '*') return { ...route, keys: [], regex: null };
    const keys = [];
    const pattern = route.path.replace(/:(\w+)/g, (_, k) => {
      keys.push(k);
      return '([^/]+)';
    });
    return { ...route, keys, regex: new RegExp(`^${pattern}/?$`) };
  });

  function resolve() {
    const { path, query } = parseHash();
    for (const route of table) {
      if (!route.regex) continue;
      const m = path.match(route.regex);
      if (!m) continue;
      const params = {};
      route.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      onMatch(route, params, query, path);
      return;
    }
    const fallback = table.find((r) => r.path === '*');
    if (fallback) onMatch(fallback, {}, query, path);
  }

  window.addEventListener('hashchange', resolve);
  return { start: resolve, resolve };
}

export function go(path) {
  location.hash = path;
}

/** Change the query string without adding a history entry or re-rendering. */
export function setQuery(params) {
  const { path, query } = parseHash();
  const next = new URLSearchParams({ ...query, ...params });
  for (const [k, v] of [...next]) if (v === '' || v == null) next.delete(k);
  const qs = next.toString();
  history.replaceState(null, '', `#${path}${qs ? `?${qs}` : ''}`);
}
