const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, text) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
};
const usd = (v, d = 2) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d });
const when = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: '2-digit' });
const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short' });
const LEFT = 52;

function ticks(lo, hi) {
  const raw = (hi - lo) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return { out, digits: step < 1 ? 2 : 0 };
}

/** The whole week is on the axis from day one; nights and weekends take no room. */
export function drawChart(box, { curve, sessions, base, log = false, stamp = (t) => `${when.format(t)} ET`, names = ['You', 'SPY'] }) {
  const W = box.clientWidth;
  const H = matchMedia('(max-width: 860px)').matches ? 220 : 280;
  const col = (W - LEFT) / sessions.length;
  const x = (t) => {
    let i = sessions.findIndex((s) => t <= s.close);
    if (i < 0) i = sessions.length - 1;
    const s = sessions[i];
    return LEFT + col * (i + Math.min(1, Math.max(0, (t - s.open) / (s.close - s.open))));
  };
  const all = curve.flatMap((p) => [p.value, p.spy ?? base]).concat(base);
  const pad = Math.max(4, (Math.max(...all) - Math.min(...all)) * 0.15);
  const lo = log ? Math.min(...all) * 0.8 : Math.min(...all) - pad;
  const hi = log ? Math.max(...all) * 1.15 : Math.max(...all) + pad;
  const scale = log ? Math.log : (v) => v;
  const y = (v) => 8 + (H - 16) * (1 - (scale(v) - scale(lo)) / (scale(hi) - scale(lo)));

  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, tabindex: 0, role: 'img' });
  const last = curve.at(-1);
  root.setAttribute('aria-label', `Value over time. ${names[0]}: ${usd(last.value)}.${last.spy ? ` SPY: ${usd(last.spy)}.` : ''} Figures follow in tables.`);
  const { out, digits } = log ? { out: [1, 2, 4, 8, 16].map((m) => m * base).filter((v) => v < hi), digits: 0 } : ticks(lo, hi);
  for (const v of out) {
    root.append(svg('line', { class: 'grid', x1: LEFT, x2: W, y1: y(v), y2: y(v) }),
      svg('text', { x: 0, y: y(v) + 4 }, usd(v, digits)));
  }
  for (let i = 1; i < sessions.length; i++) {
    root.append(svg('line', { class: 'rule', x1: LEFT + col * i, x2: LEFT + col * i, y1: 0, y2: H }));
  }
  // Phones list the daily figures below the chart, so the columns need their own names.
  if (W < 480 || log) {
    sessions.forEach((s, i) => root.append(svg('text', { x: LEFT + col * i + 6, y: H - 4 }, s.name ?? weekday.format(s.open))));
  }
  root.append(svg('line', { class: 'base', x1: LEFT, x2: W, y1: y(base), y2: y(base) }));
  const path = (key) => curve.filter((p) => p[key] != null).map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p[key]).toFixed(1)}`).join('');
  root.append(svg('path', { class: 'line spy', d: path('spy') }), svg('path', { class: 'line you', d: path('value') }));
  root.append(svg('circle', { class: 'dot', r: 5, cx: x(last.t), cy: y(last.value) }));

  const cross = svg('line', { class: 'cross', y1: 0, y2: H });
  const dots = { value: svg('circle', { class: 'dot', r: 5 }), spy: svg('circle', { class: 'dot spy', r: 5 }) };
  const hover = svg('g');
  hover.append(cross, dots.spy, dots.value);
  const tip = document.createElement('div');
  tip.className = 'tip';
  let at = curve.length - 1;
  const show = (i) => {
    at = Math.max(0, Math.min(curve.length - 1, i));
    const p = curve[at];
    const px = x(p.t);
    cross.setAttribute('x1', px); cross.setAttribute('x2', px);
    for (const k of ['value', 'spy']) {
      dots[k].toggleAttribute('hidden', p[k] == null);
      dots[k].setAttribute('cx', px); dots[k].setAttribute('cy', y(p[k] ?? base));
    }
    const rows = [['you', p.value, names[0]], ['spy', p.spy, names[1]]].filter((r) => r[1] != null).map(([cls, v, name]) => {
      const row = document.createElement('div');
      const key = document.createElement('i');
      const val = document.createElement('b');
      key.className = `key ${cls}`; val.textContent = usd(v);
      row.append(key, val, ` ${name}`);
      return row;
    });
    const time = document.createElement('div');
    time.className = 'muted';
    time.textContent = stamp(p.t);
    tip.replaceChildren(time, ...rows);
    if (!hover.isConnected) { root.append(hover); box.append(tip); }
    tip.style.left = `${px + 12 + tip.offsetWidth > W ? px - 12 - tip.offsetWidth : px + 12}px`;
  };
  const hide = () => { hover.remove(); tip.remove(); };
  root.addEventListener('pointermove', (e) => {
    const px = e.clientX - root.getBoundingClientRect().left;
    let best = 0;
    curve.forEach((p, i) => { if (Math.abs(x(p.t) - px) < Math.abs(x(curve[best].t) - px)) best = i; });
    show(best);
  });
  root.addEventListener('pointerleave', hide);
  root.addEventListener('focus', () => { if (root.matches(':focus-visible')) show(at); });
  root.addEventListener('blur', hide);
  root.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); show(at + step); }
  });
  box.replaceChildren(root);
}
