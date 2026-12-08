// Minimal markdown renderer for lesson and revision content.
//
// Supported: ## headings, paragraphs, - and 1. lists, tables, ``` code fences
// (JavaScript fences are syntax highlighted), > callouts with an optional
// [!tip] / [!note] / [!warn] marker, **bold**, *italic*, `code` and [links](url).
//
// All text is escaped before any markup is added, so content can never inject
// HTML. Content is written by us, but it is a good habit and it is tested.

import { escapeHTML, highlightJS } from './highlight.js';

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[`*]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function inline(text) {
  const codes = [];
  let out = escapeHTML(text).replace(/`([^`]+)`/g, (_, code) => {
    codes.push(code);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const safe = /^(https?:\/\/|#|\.\/|\/)/.test(url) ? url : '#';
      const external = safe.startsWith('http');
      return `<a href="${safe}"${external ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
    });
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}

/** Pull out ## and ### headings, for a table of contents. */
export function headings(md) {
  const list = [];
  let inFence = false;
  for (const line of md.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (inFence) continue;
    const m = line.match(/^(#{2,3})\s+(.*)$/);
    if (m) list.push({ level: m[1].length, text: m[2].replace(/[`*]/g, ''), id: slugify(m[2]) });
  }
  return list;
}

export function markdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;

  const isBlank = (l) => l.trim() === '';
  const startsBlock = (l) => /^(#{1,4}\s|```|>|\s*[-*]\s|\s*\d+\.\s|\|)/.test(l);

  while (i < lines.length) {
    const line = lines[i];

    if (isBlank(line)) {
      i++;
      continue;
    }

    // Code fence
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const lang = fence[1];
      const body = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++]);
      i++; // closing fence
      const code = body.join('\n');
      const inner = lang === 'js' || lang === 'javascript' ? highlightJS(code) : escapeHTML(code);
      html.push(`<pre class="code-block" data-lang="${escapeHTML(lang || 'text')}"><code>${inner}</code></pre>`);
      continue;
    }

    // Headings
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level} id="${slugify(heading[2])}">${inline(heading[2])}</h${level}>`);
      i++;
      continue;
    }

    // Callouts / blockquotes
    if (line.startsWith('>')) {
      const body = [];
      while (i < lines.length && lines[i].startsWith('>')) body.push(lines[i++].replace(/^>\s?/, ''));
      let kind = 'note';
      const marker = body[0]?.match(/^\[!(tip|note|warn)\]\s*(.*)$/i);
      let title = '';
      if (marker) {
        kind = marker[1].toLowerCase();
        title = marker[2];
        body.shift();
      }
      html.push(
        `<aside class="callout callout-${kind}">${title ? `<strong class="callout-title">${inline(title)}</strong>` : ''}${markdown(body.join('\n'))}</aside>`,
      );
      continue;
    }

    // Tables
    if (line.startsWith('|') && lines[i + 1]?.match(/^\|\s*:?-/)) {
      const row = (l) =>
        l
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
      const head = row(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(row(lines[i++]));
      html.push(
        `<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`,
      );
      continue;
    }

    // Lists
    const bullet = /^\s*[-*]\s+/;
    const numbered = /^\s*\d+\.\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const pattern = ordered ? numbered : bullet;
      const items = [];
      while (i < lines.length && pattern.test(lines[i])) {
        let item = lines[i++].replace(pattern, '');
        // Indented continuation lines belong to the same item.
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !pattern.test(lines[i])) item += ` ${lines[i++].trim()}`;
        items.push(`<li>${inline(item)}</li>`);
      }
      const tag = ordered ? 'ol' : 'ul';
      html.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }

    // Paragraph: gather lines until a blank line or another block starts.
    const para = [line];
    i++;
    while (i < lines.length && !isBlank(lines[i]) && !startsBlock(lines[i])) para.push(lines[i++]);
    html.push(`<p>${inline(para.join(' '))}</p>`);
  }

  return html.join('\n');
}
