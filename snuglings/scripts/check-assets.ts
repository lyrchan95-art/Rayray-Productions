/** Fails the build if any id in the data files has no art, or if art breaks the rules. Run with: npm run check:assets */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SPECIES_LIST } from '../src/data/companions';
import { ITEM_LIST } from '../src/data/items';
import { EFFECTS, HOME_ART, UI_ICONS } from '../src/data/ui';
import { ZONES } from '../src/data/zones';

const root = new URL('../src/assets', import.meta.url).pathname;
const wanted: Record<string, string[]> = {
  companions: SPECIES_LIST.map((s) => s.assetId),
  zones: ZONES.flatMap((z) => [z.assetId, z.badgeAssetId]),
  home: Object.values(HOME_ART),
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
    if (!ids.includes(id)) problems.push(`unused: ${kind}/${f}`);
    if (!f.endsWith('.svg')) continue;
    const file = join(root, kind, f);
    if (statSync(file).size > 50 * 1024) problems.push(`over 50 KB: ${kind}/${f}`);
    if (/(href|src)\s*=\s*"(https?:)?\/\//.test(readFileSync(file, 'utf8'))) problems.push(`external link: ${kind}/${f}`);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Assets ok: ${count} ids, every one has art.`);
