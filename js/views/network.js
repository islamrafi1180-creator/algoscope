import { h, svg, icon, prefersReducedMotion, debounce } from '../core/dom.js';
import { tabs } from '../core/ui.js';
import { inline } from '../core/md.js';
import { quiz } from '../core/quiz.js';
import { setQuery } from '../core/router.js';
import { Player } from '../viz/player.js';
import { NODES, KINDS, STEPS, LAYERS, NETWORK_QUIZ } from '../content/network.js';
import { parseCIDR, subnet, toIPv4, toBinary, split } from '../tools/subnet.js';
import { pageHead } from './common.js';

// Slow delays: each journey step needs reading time.
const STORY_DELAYS = [9000, 7000, 5500, 4500, 3600, 3000, 2400, 1900, 1400, 900];

export default {
  title: 'Network lab',
  render(ctx) {
    const { store, query } = ctx;
    const players = [];
    ctx.onCleanup(() => players.forEach((p) => p.destroy()));
    let activePlayer = null;
    ctx.onKey((e) => activePlayer?.handleKey(e));

    const t = tabs(
      [
        {
          id: 'journey',
          label: 'Journey of a request',
          icon: 'path',
          render: () => {
            const j = journey(store, ctx);
            players.push(j.player);
            activePlayer = j.player;
            return j.el;
          },
        },
        {
          id: 'layers',
          label: 'Encapsulation',
          icon: 'layers',
          render: () => {
            const e = encapsulation(store);
            players.push(e.player);
            return e.el;
          },
        },
        { id: 'subnet', label: 'Subnet calculator', icon: 'grid', render: () => subnetTool() },
        {
          id: 'quiz',
          label: 'Quiz',
          icon: 'help',
          render: () =>
            quiz(NETWORK_QUIZ, {
              title: 'Networking quiz',
              best: store.state.quizzes['network']?.best,
              onFinish: (score, total) => store.saveQuiz('network', score, total),
            }),
        },
      ],
      {
        active: query.tab || 'journey',
        onChange: (id) => {
          setQuery({ tab: id === 'journey' ? '' : id });
          activePlayer = id === 'journey' ? players[0] : id === 'layers' ? players.find((p) => p.kind === 'layers') : null;
        },
      },
    );

    return h(
      'div',
      { class: 'page network' },
      pageHead('Network lab', 'What really happens between pressing Enter and seeing a page? Step through it packet by packet, then practise subnetting.'),
      t.el,
    );
  },
};

// ---- Journey ------------------------------------------------------------------------------

function journey(store, ctx) {
  const W = 820;
  const H = 390;
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'net-svg', role: 'img', 'aria-label': 'Network diagram' });
  const linkLayer = svg('g', { class: 'links' });
  const activeLayer = svg('g', { class: 'active-links' });
  const nodeLayer = svg('g', { class: 'nodes' });
  const packet = svg('g', { class: 'packet' }, svg('rect', { rx: 8, ry: 8 }), svg('text', { 'text-anchor': 'middle', dy: '0.35em' }));
  root.append(linkLayer, activeLayer, nodeLayer, packet);

  // Static links
  const links = [
    ['browser', 'router'],
    ['router', 'resolver'],
    ['resolver', 'root'],
    ['resolver', 'tld'],
    ['resolver', 'auth'],
    ['router', 'server'],
  ];
  for (const [a, b] of links) linkLayer.append(svg('line', { x1: NODES[a].x, y1: NODES[a].y, x2: NODES[b].x, y2: NODES[b].y }));

  const nodeEls = {};
  for (const [id, n] of Object.entries(NODES)) {
    const ic = icon(n.icon, 22);
    ic.setAttribute('x', -11);
    ic.setAttribute('y', -11);
    const g = svg(
      'g',
      { class: 'net-node', transform: `translate(${n.x} ${n.y})` },
      svg('circle', { r: 26 }),
      ic,
      svg('text', { class: 'node-label', y: 44, 'text-anchor': 'middle' }, n.label),
      svg('text', { class: 'node-sub', y: 59, 'text-anchor': 'middle' }, n.sub),
    );
    nodeEls[id] = g;
    nodeLayer.append(g);
  }

  const title = h('h3', { class: 'journey-title' });
  const chips = h('div', { class: 'chips' });
  const text = h('p', { class: 'journey-text' });
  const inspector = h('pre', { class: 'inspector mono' });
  const progress = h('ol', { class: 'journey-steps' });
  STEPS.forEach((s, i) =>
    progress.append(
      h(
        'li',
        { style: { '--c': KINDS[s.kind].color } },
        h('button', { onclick: () => (player.pause(), player.seek(i)), 'aria-label': `Step ${i + 1}: ${s.title}` }),
      ),
    ),
  );

  let raf;
  const animatePacket = (step) => {
    cancelAnimationFrame(raf);
    if (!step.from) {
      packet.style.opacity = 0;
      return;
    }
    const pts = [step.from, step.via, step.to].filter(Boolean).map((id) => NODES[id]);
    // If the route goes through the router but starts at the far side, reverse the via order.
    const label = step.label;
    const txt = packet.querySelector('text');
    txt.textContent = label;
    const width = Math.max(56, label.length * 7.2 + 18);
    const rect = packet.querySelector('rect');
    rect.setAttribute('width', width);
    rect.setAttribute('height', 24);
    rect.setAttribute('x', -width / 2);
    rect.setAttribute('y', -12);
    rect.style.fill = KINDS[step.kind].color;
    packet.style.opacity = 1;

    const segLens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
    const total = segLens.reduce((a, b) => a + b, 0);
    const at = (t) => {
      let d = t * total;
      for (let i = 0; i < segLens.length; i++) {
        if (d <= segLens[i] || i === segLens.length - 1) {
          const f = segLens[i] ? Math.min(1, d / segLens[i]) : 1;
          return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
        }
        d -= segLens[i];
      }
      return pts[pts.length - 1];
    };
    if (prefersReducedMotion()) {
      const p = at(1);
      packet.setAttribute('transform', `translate(${p.x} ${p.y - 34})`);
      return;
    }
    const start = performance.now();
    const dur = 1100;
    const frame = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const p = at(e);
      packet.setAttribute('transform', `translate(${p.x} ${p.y - (t < 1 ? 0 : 34)})`);
      if (t < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  };

  const render = (step, index) => {
    // Highlight involved nodes and the route.
    for (const [id, g] of Object.entries(nodeEls)) {
      const involved = id === step.at || id === step.from || id === step.to || id === step.via;
      g.classList.toggle('involved', involved);
      g.classList.toggle('dim', !involved);
    }
    activeLayer.replaceChildren();
    if (step.from) {
      const route = [step.from, step.via, step.to].filter(Boolean);
      for (let i = 1; i < route.length; i++) {
        const a = NODES[route[i - 1]];
        const b = NODES[route[i]];
        activeLayer.append(svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, style: `stroke: ${KINDS[step.kind].color}` }));
      }
    }
    animatePacket(step);

    title.textContent = `${index + 1}. ${step.title}`;
    chips.replaceChildren(
      h(
        'span',
        { class: 'chip', style: { '--chip': KINDS[step.kind].color } },
        h('i', { class: 'kind-dot', style: { background: KINDS[step.kind].color } }),
        KINDS[step.kind].label,
      ),
      h('span', { class: 'chip chip-soft' }, step.layer),
    );
    text.innerHTML = inline(step.text);
    inspector.textContent = step.inspect;
    [...progress.children].forEach((li, i) => {
      li.classList.toggle('done', i < index);
      li.classList.toggle('current', i === index);
    });
    if (index === STEPS.length - 1 && store.unlock('packet-tracer')) ctx.announceAchievement('packet-tracer');
  };

  const player = new Player({
    render,
    delays: STORY_DELAYS,
    speed: 4,
  });
  player.load(STEPS);

  const el = h(
    'div',
    { class: 'journey' },
    h(
      'div',
      { class: 'journey-grid' },
      h(
        'div',
        { class: 'panel journey-diagram' },
        root,
        h(
          'div',
          { class: 'kind-legend small' },
          Object.values(KINDS).map((k) => h('span', {}, h('i', { class: 'kind-dot', style: { background: k.color } }), k.label)),
        ),
        progress,
        player.el,
      ),
      h('div', { class: 'panel journey-info' }, title, chips, text, h('h4', { class: 'panel-title' }, icon('eye', 15), 'Packet inspector'), inspector),
    ),
  );
  return { el, player };
}

// ---- Encapsulation ---------------------------------------------------------------------------

function encapsulation() {
  const stack = h('div', { class: 'encap-stack' });
  const caption = h('div', { class: 'encap-caption' });
  const render = (frame) => {
    const k = frame.index;
    // Build nested boxes from the inside (application data) out to the current layer.
    let inner = null;
    for (let i = 0; i <= k; i++) {
      const L = LAYERS[i];
      const box = h(
        'div',
        { class: ['encap-box', i === k && 'newest'], style: { '--c': L.color } },
        h('div', { class: 'encap-head' }, h('strong', {}, L.name), h('span', { class: 'muted small' }, `${L.adds} → ${L.pdu}`)),
        h('div', { class: 'encap-fields mono small' }, L.fields),
        inner,
      );
      inner = box;
    }
    stack.replaceChildren(inner);
    const L = LAYERS[k];
    caption.replaceChildren(
      h('h3', {}, `${k + 1}. ${L.name} layer adds: ${L.adds}`),
      h('p', { html: inline(L.text) }),
      h('p', { class: 'muted small' }, `Protocol data unit at this layer: `, h('strong', {}, L.pdu)),
    );
  };
  const player = new Player({ render, delays: STORY_DELAYS, speed: 3 });
  player.kind = 'layers';
  player.load(LAYERS.map((_, index) => ({ index })));
  return {
    el: h(
      'div',
      { class: 'encap' },
      h(
        'p',
        { class: 'muted' },
        'Data travels down the stack on the sender and up the stack on the receiver. Each layer wraps what it was given in its own header, like putting a letter in an envelope, inside a parcel, inside a lorry. Step through to see it build.',
      ),
      h('div', { class: 'encap-grid' }, h('div', { class: 'panel' }, stack), h('div', { class: 'panel' }, caption)),
      player.el,
    ),
    player,
  };
}

// ---- Subnet calculator -------------------------------------------------------------------------

function subnetTool() {
  const input = h('input', { type: 'text', value: '192.168.10.77/26', class: 'mono', 'aria-label': 'Address in CIDR notation', spellcheck: 'false' });
  const out = h('div', { class: 'subnet-out' });
  const splitSel = h(
    'select',
    { 'aria-label': 'Split into', onchange: () => draw() },
    [
      ['0', "Don't split"],
      ['1', '2 subnets'],
      ['2', '4 subnets'],
      ['3', '8 subnets'],
      ['4', '16 subnets'],
    ].map(([v, l]) => h('option', { value: v }, l)),
  );

  const draw = () => {
    const parsed = parseCIDR(input.value);
    input.classList.toggle('invalid', !parsed);
    if (!parsed) {
      out.replaceChildren(
        h('p', { class: 'muted' }, 'Enter an address like ', h('code', {}, '10.0.0.5/24'), ' (four numbers 0–255, then / and a prefix 0–32).'),
      );
      return;
    }
    const s = subnet(parsed.ip, parsed.prefix);
    const row = (k, v, extra) => h('tr', {}, h('th', {}, k), h('td', { class: 'mono' }, v), h('td', { class: 'muted small' }, extra || ''));
    const bits = toBinary(s.ip).replace(/\./g, '');
    const binary = h(
      'div',
      { class: 'bits mono', 'aria-label': `${s.prefix} network bits, ${32 - s.prefix} host bits` },
      [...bits].map((b, i) => [i > 0 && i % 8 === 0 && h('span', { class: 'dot-sep' }, '.'), h('span', { class: i < s.prefix ? 'net-bit' : 'host-bit' }, b)]),
    );
    const parts = Number(splitSel.value) ? split(s.network, s.prefix, Number(splitSel.value)) : [];
    out.replaceChildren(
      h(
        'div',
        { class: 'bits-wrap' },
        h(
          'div',
          { class: 'bits-legend small' },
          h('span', {}, h('i', { class: 'sw net' }), `Network bits (${s.prefix})`),
          h('span', {}, h('i', { class: 'sw host' }), `Host bits (${32 - s.prefix})`),
        ),
        binary,
      ),
      h(
        'table',
        { class: 'kv' },
        h(
          'tbody',
          {},
          row('Address', toIPv4(s.ip), `${s.scope} · class ${s.ipClass}`),
          row('Subnet mask', toIPv4(s.mask), `/${s.prefix}`),
          row('Wildcard mask', toIPv4(s.wildcard), 'Inverse of the mask (used in ACLs)'),
          row('Network address', toIPv4(s.network), 'Host bits all 0'),
          row('Broadcast address', toIPv4(s.broadcast), 'Host bits all 1'),
          row('Usable hosts', `${toIPv4(s.first)} – ${toIPv4(s.last)}`, ''),
          row(
            'Host count',
            s.usable.toLocaleString(),
            s.prefix < 31
              ? `2^${32 - s.prefix} − 2 (network and broadcast are reserved)`
              : s.prefix === 31
                ? 'Point-to-point link (RFC 3021)'
                : 'A single host',
          ),
        ),
      ),
      parts.length === 0
        ? ''
        : h(
            'div',
            { class: 'table-wrap' },
            h(
              'table',
              { class: 'data' },
              h('thead', {}, h('tr', {}, h('th', {}, 'Subnet'), h('th', {}, 'Usable range'), h('th', {}, 'Broadcast'), h('th', {}, 'Hosts'))),
              h(
                'tbody',
                {},
                parts.map((p) =>
                  h(
                    'tr',
                    {},
                    h('td', { class: 'mono' }, `${toIPv4(p.network)}/${p.prefix}`),
                    h('td', { class: 'mono' }, `${toIPv4(p.first)} – ${toIPv4(p.last)}`),
                    h('td', { class: 'mono' }, toIPv4(p.broadcast)),
                    h('td', { class: 'mono num' }, p.usable.toLocaleString()),
                  ),
                ),
              ),
            ),
          ),
    );
  };
  input.addEventListener('input', debounce(draw, 120));

  const preset = (v) => h('button', { class: 'btn btn-sm', onclick: () => ((input.value = v), draw()) }, v);
  draw();
  return h(
    'div',
    { class: 'subnet' },
    h(
      'div',
      { class: 'viz-controls' },
      h('label', { class: 'viz-field grow' }, h('span', {}, 'CIDR'), input),
      h('label', { class: 'viz-field' }, h('span', {}, 'Split'), splitSel),
    ),
    h(
      'div',
      { class: 'presets' },
      h('span', { class: 'muted small' }, 'Try:'),
      preset('10.0.0.77/27'),
      preset('172.16.5.4/20'),
      preset('192.168.1.1/30'),
      preset('8.8.8.8/32'),
    ),
    h('div', { class: 'panel' }, out),
    h(
      'details',
      { class: 'panel how' },
      h('summary', {}, icon('help', 15), 'How to work it out by hand'),
      h(
        'ol',
        {},
        h('li', {}, 'The prefix (/26) is how many leading bits belong to the network. 32 − 26 = 6 host bits.'),
        h('li', {}, 'Block size = 2^(host bits) = 64. Networks start at multiples of 64 in the last octet: 0, 64, 128, 192.'),
        h('li', {}, '77 falls in the 64 block, so the network is .64 and the broadcast is .127 (next block − 1).'),
        h('li', {}, 'Usable hosts are everything in between: .65 to .126, which is 64 − 2 = 62 hosts.'),
      ),
    ),
  );
}
