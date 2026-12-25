/** Draws the line icons and the battle effects. Everything else is rendered from art3d/. Run: npm run art */
import { mkdirSync, writeFileSync } from 'node:fs';

const root = new URL('../src/assets/', import.meta.url).pathname;
const save = (kind, id, size, body) => { mkdirSync(`${root}${kind}`, { recursive: true }); writeFileSync(`${root}${kind}/${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${body}</svg>\n`); };

// Line icons on a 24 grid. The interface tints them with the text colour.
const line = (id, d, extra = '') => save('ui', id, 24, `<g fill="none" stroke="#5b4470" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</g>${extra}`);
const p = (d) => `<path d="${d}"/>`;
line('home', p('M3.6 11 12 4l8.4 7') + p('M5.8 9.6V18a2 2 0 0 0 2 2h8.4a2 2 0 0 0 2-2V9.6') + p('M12 16.6c-1.9-1.2-2.7-2.2-2.7-3.2a1.4 1.4 0 0 1 2.7-.6 1.4 1.4 0 0 1 2.7.6c0 1-.8 2-2.7 3.2Z'));
line('map', p('M9 5.2 4.3 7a1 1 0 0 0-.6 1v10.2a.8.8 0 0 0 1.1.7L9 17.2l6 2 4.700-1.800a1 1 0 0 0 .6-1V6.200a.8.800 0 0 0-1.100-.700L15 7.200Z') + p('M9 5.200v12M15 7.200v12'));
line('party', p('M12 12.300c-2.700 0-5 2.500-5 4.700 0 1.500 1.100 2.300 2.400 2.300 1 0 1.700-.4 2.600-.4s1.600.4 2.600.4c1.300 0 2.400-.8 2.400-2.300 0-2.200-2.300-4.700-5-4.700Z') + '<ellipse cx="5" cy="11.200" rx="1.600" ry="2.100"/><ellipse cx="9.200" cy="6.700" rx="1.700" ry="2.300"/><ellipse cx="14.800" cy="6.700" rx="1.700" ry="2.300"/><ellipse cx="19" cy="11.200" rx="1.600" ry="2.100"/>');
line('collection', p('M12 7c-1.600-1.300-4-1.900-7-1.900a1 1 0 0 0-1 1v10.600a1 1 0 0 0 1 1c3 0 5.400.6 7 1.900 1.600-1.300 4-1.900 7-1.900a1 1 0 0 0 1-1V6.100a1 1 0 0 0-1-1c-3 0-5.400.6-7 1.900Z') + p('M12 7v12.600'));
line('shop', p('M6 8.500h12l1 9.600a1.800 1.800 0 0 1-1.800 2H6.800a1.800 1.800 0 0 1-1.800-2Z') + p('M8.800 11V7.200a3.200 3.200 0 0 1 6.400 0V11'));
line('close', p('M6.500 6.500l11 11M17.500 6.500l-11 11'));
line('back', p('M14.500 5.500 8 12l6.500 6.500'));
line('plus', p('M12 5.500v13M5.500 12h13'));
line('check', p('M5.500 12.600l4.300 4.300 8.700-9.300'));
line('evolution-arrow', p('M5 12h13.500M13 6.500l5.500 5.500-5.500 5.500'));
line('gear', '<circle cx="12" cy="12" r="3"/>' + p('M12 3.600v2.200M12 18.200v2.200M3.600 12h2.200M18.200 12h2.200M6.100 6.100l1.500 1.500M16.400 16.400l1.500 1.500M17.900 6.100l-1.500 1.500M7.600 16.400l-1.500 1.500') + '<circle cx="12" cy="12" r="6.200"/>');
line('sound-on', p('M4.500 9.800v4.400h3l4.300 3.600V6.200L7.500 9.800Z') + p('M15.300 9.300a4 4 0 0 1 0 5.400M17.900 6.900a7.400 7.400 0 0 1 0 10.200'));
line('sound-off', p('M4.500 9.800v4.400h3l4.300 3.600V6.200L7.500 9.800Z') + p('M15.500 9.700l4.600 4.600M20.100 9.700l-4.600 4.600'));
line('drill', p('M8.200 12h7.600M6.600 7.400v9.200M17.400 7.400v9.200M3.800 9.600v4.800M20.200 9.600v4.800'));
line('bout', p('M5 4.500 16.200 15.700M19 4.500 7.800 15.700M5 4.500l.4 3.200M5 4.500l3.200.4M19 4.500l-.4 3.200M19 4.500l-3.200.4M13.700 17.600l4.200-4.200M10.300 17.600l-4.200-4.200M16.300 16l3 3M7.700 16l-3 3'));
line('guard', p('M12 3.800 5.200 6.200v5.200c0 4.200 2.700 7.300 6.800 9 4.100-1.700 6.800-4.800 6.800-9V6.200Z'));
line('dash', p('M10.500 5.500 17 12l-6.500 6.500M4.500 7.500 9 12l-4.500 4.500M20 7v10'));
line('still', p('M3.400 12c2.300-3.900 5.200-5.800 8.600-5.800s6.300 1.900 8.600 5.800c-2.300 3.900-5.200 5.800-8.600 5.800S5.700 15.900 3.400 12Z') + '<circle cx="12" cy="12" r="2.700"/>');

// Effects: soft light, no outlines.
const glow = (id, a, b) => `<radialGradient id="${id}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const soft = '<filter id="s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>';
const heart = (x, y, s, f = 'h') => { const d = 'M0 16C-20 2-24-6-24-13A12 12 0 0 1 0-17 12 12 0 0 1 24-13C24-6 20 2 0 16Z'; return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${d}" fill="#ff6f86" opacity=".4" filter="url(#s)"/><path d="${d}" fill="url(#${f})"/><ellipse cx="-11" cy="-14" rx="5" ry="3.500" fill="#fff" opacity=".75" transform="rotate(-30 -11 -14)"/></g>`; };
const spark = (x, y, r, c, o = 1) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1C.1-.28.28-.1 1 0 .28.1.1.28 0 1-.1.28-.28.1-1 0-.28-.1-.1-.28 0-1Z" fill="${c}" opacity="${o}"/>`;
const E = (id, defs, body) => save('effects', id, 256, `<defs>${soft}${defs}</defs>${body}`);
E('heart-burst', glow('h', '#ffb3bf', '#f4506e'), heart(128, 74, 1.35) + heart(58, 112, 0.85) + heart(200, 108, 0.95) + heart(92, 178, 0.6) + heart(172, 186, 0.5) + spark(48, 52, 14, '#ffe3a3') + spark(212, 50, 11, '#ffe3a3') + spark(132, 146, 9, '#fff'));
E('hit-flash', '<radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff3c4"/><stop offset=".7" stop-color="#ffb35c" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a4a" stop-opacity="0"/></radialGradient>', '<circle cx="128" cy="128" r="104" fill="url(#g)"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path transform="rotate(${i * 45 + 8} 128 128)" d="M128 128l-9-26 9-${i % 2 ? 68 : 92} 9 ${i % 2 ? 68 : 92}Z" fill="#fff" opacity="${i % 2 ? 0.8 : 0.95}"/>`).join('') + '<circle cx="128" cy="128" r="30" fill="#fff"/>');
E('level-up-ring', '<linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#ffc24b"/><stop offset="1" stop-color="#b79cf5"/></linearGradient>', '<circle cx="128" cy="128" r="92" fill="none" stroke="#ffd36e" stroke-width="22" opacity=".45" filter="url(#s)"/><circle cx="128" cy="128" r="92" fill="none" stroke="url(#g)" stroke-width="7"/><circle cx="128" cy="128" r="78" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => spark(128 + 92 * Math.cos(i * 0.785), 128 + 92 * Math.sin(i * 0.785), i % 2 ? 13 : 22, i % 2 ? '#fff' : '#fff0bd')).join(''));
E('evolution-glow', '<radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff4d6" stop-opacity=".9"/><stop offset=".75" stop-color="#d9c5ff" stop-opacity=".4"/><stop offset="1" stop-color="#b79cf5" stop-opacity="0"/></radialGradient>', [...Array(14).keys()].map((i) => `<path transform="rotate(${i * 25.7} 128 128)" d="M124 128 116 ${i % 2 ? 8 : 26}h24L132 128Z" fill="#fff6dc" opacity="${i % 2 ? 0.3 : 0.5}"/>`).join('') + '<circle cx="128" cy="128" r="116" fill="url(#g)"/>');
E('catch-shake', '', [[128, 40, 26, '#ffd36e'], [52, 78, 20, '#ff9fb0'], [206, 80, 21, '#8ecdf0'], [70, 176, 18, '#8fe3c0'], [190, 180, 19, '#b8a9e8'], [128, 214, 14, '#ffe3a3'], [30, 130, 11, '#fff'], [226, 134, 11, '#fff']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r * 0.8}" fill="${c}" opacity=".35" filter="url(#s)"/>` + spark(x, y, r, c) + spark(x, y, r * 0.42, '#fff')).join(''));
const plus = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-7-22H7V-7H22V7H7V22H-7V7H-22V-7H-7Z" fill="#5fd8a4" opacity=".5" filter="url(#s)"/><path d="M-6-22a6 6 0 0 1 12 0V-6H22a6 6 0 0 1 0 12H6V22a6 6 0 0 1-12 0V6H-22a6 6 0 0 1 0-12H-6Z" fill="url(#m)"/></g>`;
E('heal-sparkle', glow('m', '#d9ffe9', '#45c892'), plus(132, 76, 1.2) + plus(62, 138, 0.8) + plus(200, 142, 0.9) + plus(124, 198, 0.62) + spark(74, 62, 14, '#fff') + spark(196, 66, 16, '#d9ffe9') + spark(160, 176, 9, '#fff'));
E('shiny-sparkle', '', [[62, 60, 20], [196, 48, 15], [214, 152, 20], [48, 176, 15], [140, 26, 10], [160, 222, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="#ffdf8a" opacity=".6" filter="url(#s)"/>` + spark(x, y, r, '#fff3cf') + spark(x, y, r * 0.45, '#fff')).join(''));
const z = (x, y, s, o) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-16-18H16L-16 18H16" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" opacity="${o * 0.8}"/><path transform="translate(${x} ${y}) scale(${s})" d="M-16-18H16L-16 18H16" fill="none" stroke="#9a82e0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
E('zzz-float', '', z(74, 194, 0.8, 0.7) + z(126, 128, 1.15, 0.85) + z(192, 58, 1.55, 1));
console.log('Icons and effects drawn. Companions, scenes and items come from art3d/ (see its README).');
