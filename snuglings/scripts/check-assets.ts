/** Fails the build if any id in the data files has no art, or if art breaks the rules. Run with: npm run check:assets */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SPECIES_LIST } from '../src/data/companions';
import { DECOR } from '../src/data/decor';
import { ITEM_LIST } from '../src/data/items';
import { EFFECTS, HOME_ART, MAP_ART, UI_ICONS } from '../src/data/ui';
import { ZONES } from '../src/data/zones';

const root = new URL('../src/assets', import.meta.url).pathname;
const wanted: Record<string, string[]> = {
  // Expressions are drawn with the vector art. A species repainted as PNG or WebP may go without them.
  companions: SPECIES_LIST.flatMap((s) => [s.assetId, ...(['png', 'webp'].some((x) => existsSync(join(root, 'companions', `${s.assetId}.${x}`))) ? [] : ['happy', 'asleep', 'hurt'].map((f) => `${s.assetId}-${f}`))]),
  spins: SPECIES_LIST.map((s) => s.assetId),
  zones: [MAP_ART, ...ZONES.flatMap((z) => [z.assetId, z.badgeAssetId])],
  home: [...Object.values(HOME_ART), ...DECOR.map((d) => d.id)],
  items: ITEM_LIST.map((i) => i.assetId),
  ui: [...UI_ICONS],
  effects: Object.values(EFFECTS).map((e) => e.assetId),
};
const problems: string[] = [];
let count = 0;
for (const [kind, ids] of Object.entries(wanted)) {
  for (const id of ids) { count++; if (!['svg', 'png', 'webp'].some((x) => existsSync(join(root, kind, `${id}.${x}`)))) problems.push(`missing: ${kind}/${id}`); }
  for (const f of readdirSync(join(root, kind))) {
    const id = f.replace(/\.\w+$/, '');
    if (!ids.includes(id) && !/-(happy|asleep|hurt)$/.test(id)) problems.push(`unused: ${kind}/${f}`);
    const file = join(root, kind, f);
    if (/\.(png|webp)$/.test(f) && statSync(file).size > 500 * 1024) problems.push(`over 500 KB: ${kind}/${f}`);
    if (!f.endsWith('.svg')) continue;
    if (statSync(file).size > 50 * 1024) problems.push(`over 50 KB: ${kind}/${f}`);
    if (/(href|src)\s*=\s*"(https?:)?\/\//.test(readFileSync(file, 'utf8'))) problems.push(`external link: ${kind}/${f}`);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Assets ok: ${count} ids, every one has art.`);
