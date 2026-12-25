/** Tiny drawing kit. Every asset shares one ink line, one light direction and one set of eyes. */
export const C = { coral: '#FF8A7A', mint: '#8FE3C0', sky: '#8ECDF0', lav: '#B8A9E8', cream: '#FFF6E9', ink: '#4A355A', gold: '#FFD36E', pink: '#FFB3C1', white: '#FFFFFF' };
let defs = []; let n = 0;
export const start = () => { defs = []; n = 0; };
const hex = (h0) => { const h = h0.length === 4 ? '#' + [...h0.slice(1)].map((c) => c + c).join('') : h0; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
export const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
/** soft top-lit gradient of one colour */
export function g(c, c2) { const id = `g${n++}`; defs.push(`<linearGradient id="${id}" x1=".3" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${mix(c, '#ffffff', 0.28)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${c2 ?? mix(c, '#7a4a8c', 0.16)}"/></linearGradient>`); return `url(#${id})`; }
export function vg(stops) { const id = `g${n++}`; defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`); return `url(#${id})`; }
export function rg(stops) { const id = `g${n++}`; defs.push(`<radialGradient id="${id}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a ?? 1}"/>`).join('')}</radialGradient>`); return `url(#${id})`; }
let SW = 11;
export const setStroke = (w) => { SW = w; };
const line = (w = SW) => `stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
/** outlined, shaded shapes */
export const P = (d, c, o = '') => `<path d="${d}" fill="${c.startsWith('url') ? c : g(c)}" ${line()} ${o}/>`;
export const E = (cx, cy, rx, ry, c, o = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c.startsWith('url') ? c : g(c)}" ${line()} ${o}/>`;
export const R = (x, y, w, h, r, c, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c.startsWith('url') ? c : g(c)}" ${line()} ${o}/>`;
/** flat shapes without an outline */
export const p = (d, c, o = '') => `<path d="${d}" fill="${c}" ${o}/>`;
export const e = (cx, cy, rx, ry, c, o = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" ${o}/>`;
export const r = (x, y, w, h, rad, c, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${c}" ${o}/>`;
export const L = (d, c = C.ink, w = SW, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
export const G = (inner, t) => `<g transform="${t}">${inner}</g>`;
export const flip = (inner, cx) => G(inner, `translate(${cx * 2} 0) scale(-1 1)`);

/** Draws the same companion with another expression: 'happy', 'asleep' or 'hurt'. null is the everyday face. */
let FACE = null;
export const setFace = (f) => { FACE = f; };
/** The house eyes: tall, dark, two catch-lights and a warm lower glow. Faces look slightly to the right. */
export function eyes(cx, cy, gap, s = 1, { style = 'open', iris = '#8a6bb0', lash = false } = {}) {
  if (FACE === 'happy') { style = 'happy'; } else if (FACE === 'asleep') { style = 'sleepy'; } else if (FACE === 'hurt') { style = 'hurt'; }
  const one = (x, far) => {
    const k = far ? 0.94 : 1; const rx = 21 * s * k; const ry = 27 * s * k;
    if (style === 'sleepy') return L(`M${x - rx} ${cy} Q${x} ${cy + ry * 0.8} ${x + rx} ${cy}`, C.ink, 10 * s);
    if (style === 'happy') return L(`M${x - rx} ${cy + 6} Q${x} ${cy - ry * 0.9} ${x + rx} ${cy + 6}`, C.ink, 10 * s);
    if (style === 'hurt') { const d = far ? -1 : 1; return L(`M${x - d * rx * 0.8} ${cy - ry * 0.55} L${x + d * rx * 0.7} ${cy} L${x - d * rx * 0.8} ${cy + ry * 0.55}`, C.ink, 10 * s); }
    let o = e(x, cy, rx, ry, C.ink) + e(x + 1, cy + ry * 0.42, rx * 0.68, ry * 0.42, iris) + e(x + rx * 0.3, cy - ry * 0.36, rx * 0.4, ry * 0.36, '#fff') + e(x - rx * 0.36, cy + ry * 0.34, rx * 0.19, ry * 0.17, '#fff');
    if (style === 'half') o += p(`M${x - rx - 5} ${cy - ry - 5} H${x + rx + 5} V${cy - ry * 0.18} Q${x} ${cy - ry * 0.02} ${x - rx - 5} ${cy - ry * 0.18} Z`, 'LID') + L(`M${x - rx - 2} ${cy - ry * 0.16} Q${x} ${cy} ${x + rx + 2} ${cy - ry * 0.16}`, C.ink, 9 * s);
    if (lash) o += L(`M${x + (far ? rx : -rx)} ${cy - ry * 0.45} q${far ? 9 : -9} -4 ${far ? 14 : -14} -13`, C.ink, 7 * s);
    return o;
  };
  return one(cx - gap, false) + one(cx + gap, true);
}
export const blush = (cx, cy, gap, s = 1, c = '#FF8FA0') => e(cx - gap, cy, 20 * s, 12 * s, c, 'opacity=".55"') + e(cx + gap * 0.84, cy, 17 * s, 12 * s, c, 'opacity=".55"');
export function mouth(x, y, s = 1, style = 'cat') {
  if (FACE === 'happy') style = 'open'; else if (FACE === 'asleep') style = 'smile'; else if (FACE === 'hurt') style = 'wavy';
  if (style === 'wavy') return L(`M${x - 18 * s} ${y + 8 * s} q${6 * s} ${-11 * s} ${12 * s} 0 q${6 * s} ${11 * s} ${12 * s} 0 q${6 * s} ${-11 * s} ${12 * s} 0`, C.ink, 7 * s);
  if (style === 'cat') return L(`M${x - 17 * s} ${y} q${8 * s} ${12 * s} ${17 * s} 0 q${9 * s} ${12 * s} ${17 * s} 0`, C.ink, 7 * s);
  if (style === 'open') return `<path d="M${x - 17 * s} ${y} Q${x} ${y + 34 * s} ${x + 17 * s} ${y} Z" fill="#c4506a" stroke="${C.ink}" stroke-width="${7 * s}" stroke-linejoin="round"/>` + e(x, y + 12 * s, 7 * s, 4 * s, '#ff9db0');
  if (style === 'grin') return L(`M${x - 24 * s} ${y - 2} Q${x} ${y + 24 * s} ${x + 28 * s} ${y - 8}`, C.ink, 7 * s) + p(`M${x + 6 * s} ${y + 10 * s} l${6 * s} ${12 * s} l${7 * s} ${-14 * s} Z`, '#fff', `stroke="${C.ink}" stroke-width="${4 * s}" stroke-linejoin="round"`);
  if (style === 'o') return e(x, y + 6 * s, 8 * s, 10 * s, '#c4506a', `stroke="${C.ink}" stroke-width="${6 * s}"`);
  return L(`M${x - 13 * s} ${y} Q${x} ${y + 13 * s} ${x + 13 * s} ${y}`, C.ink, 7 * s);
}
export const shine = (cx, cy, rx, ry, rot = -20) => e(cx, cy, rx, ry, '#fff', `opacity=".45" transform="rotate(${rot} ${cx} ${cy})"`);
export const flame = (x, y, s = 1, rot = 0) => G(P('M0 0 C-34 -6 -40 -44 -20 -66 C-18 -50 -8 -48 -6 -60 C-4 -80 6 -92 16 -100 C14 -80 40 -62 38 -34 C36 -12 22 0 0 0 Z', '#FF9A5C') + p('M2 -8 C-16 -12 -16 -32 -4 -42 C0 -34 8 -40 10 -50 C22 -36 24 -12 2 -8 Z', '#FFE08A'), `translate(${x} ${y}) rotate(${rot}) scale(${s})`);
export const star4 = (x, y, s, c = '#fff') => p(`M${x} ${y - s} Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y} Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s} Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y} Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s} Z`, c);
export function star5(x, y, s, c, outline = true, rot = 0, w = 0) {
  const pts = []; for (let i = 0; i < 10; i++) { const a = ((i * 36 - 90 + rot) * Math.PI) / 180; const q = i % 2 ? s * 0.55 : s; pts.push(`${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`); }
  const d = `M${pts.join(' L')} Z`;
  if (w) return `<path d="${d}" fill="${c}" stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round"/>`;
  return outline ? P(d, c) : p(d, c, `stroke="${c}" stroke-width="${s * 0.25}" stroke-linejoin="round"`);
}
export const flower = (x, y, s, petal, mid = C.gold, w = 6) => { let o = ''; for (let i = 0; i < 5; i++) { const a = ((i * 72 - 90) * Math.PI) / 180; o += `<circle cx="${(x + Math.cos(a) * s * 0.72).toFixed(1)}" cy="${(y + Math.sin(a) * s * 0.72).toFixed(1)}" r="${(s * 0.52).toFixed(1)}" fill="${petal}" stroke="${C.ink}" stroke-width="${w}"/>`; } return o + `<circle cx="${x}" cy="${y}" r="${s * 0.45}" fill="${mid}" stroke="${C.ink}" stroke-width="${w * 0.8}"/>`; };
export const leaf = (x, y, s, rot, c = '#7FD9A8', vein = true) => G(P('M0 0 C-30 -20 -30 -66 0 -94 C30 -66 30 -20 0 0 Z', c) + (vein ? L('M0 -8 V-60', C.ink, 5, 'opacity=".45"') : ''), `translate(${x} ${y}) rotate(${rot}) scale(${s})`);
export const svg = (w, h, body, opts = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" ${opts}>${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${body}</svg>\n`;
