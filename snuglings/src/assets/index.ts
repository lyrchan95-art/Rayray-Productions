import type { AssetKind } from '../types';

/**
 * Finds art by folder and file name. Drop `emberkit.png` next to `emberkit.svg` (or replace it)
 * and the PNG is used with no code change. Only the address is loaded here; the browser fetches
 * a picture when it is first shown, so zone backgrounds load on demand.
 */
const files = import.meta.glob<string>('./{companions,zones,home,items,ui,effects}/*.{svg,png,webp}', { eager: true, query: '?url', import: 'default' });

type Table = Record<string, string>;
const tables: Record<AssetKind, Table> = { companions: {}, zones: {}, home: {}, items: {}, ui: {}, effects: {} };
const isKind = (k: string): k is AssetKind => Object.hasOwn(tables, k);
// .svg first, so a .png or .webp of the same name wins
for (const [path, url] of Object.entries(files).sort(([a], [b]) => Number(b.endsWith('.svg')) - Number(a.endsWith('.svg')))) {
  const m = /^\.\/([a-z]+)\/(.+)\.(svg|png|webp)$/.exec(path);
  if (m?.[1] && m[2] && isKind(m[1])) tables[m[1]][m[2]] = url;
}

export const companionAssets: Table = tables.companions;
export const assetUrl = (kind: AssetKind, id: string): string | undefined => tables[kind][id];
