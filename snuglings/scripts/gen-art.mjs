/** Draws every SVG in src/assets. Run with: npm run art */
import { mkdirSync, writeFileSync } from 'node:fs';
import { setFace, start, svg, setStroke } from './art-lib.mjs';
import { companions, wrapCompanion } from './art-companions.mjs';
const out = (kind, id, raw) => { const text = raw.replace(/(\d+\.\d{2})\d+/g, "$1"); const dir = new URL(`../src/assets/${kind}/`, import.meta.url); mkdirSync(dir, { recursive: true }); writeFileSync(new URL(`${id}.svg`, dir), text); };
const draw = (kind, id, w, h, fn, stroke = 11) => { start(); setStroke(stroke); const body = fn(); out(kind, id, svg(w, h, body)); };
for (const id of Object.keys(companions)) draw('companions', id, 512, 512, () => wrapCompanion(id));
for (const face of ['happy', 'asleep', 'hurt']) { setFace(face); for (const id of Object.keys(companions)) draw('companions', `${id}-${face}`, 512, 512, () => wrapCompanion(id)); }
setFace(null);
const more = await import('./art-world.mjs').catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; });
if (more) more.drawAll(draw);
console.log('Art drawn.');
