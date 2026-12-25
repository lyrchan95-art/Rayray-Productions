import { useState } from 'react';
import { AssetImage, Icon } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Button, Meter, Sheet, Tabs, TypeBadge, Presence } from '../components/ui';
import { SPECIES, SPECIES_LIST } from '../data/companions';
import { TYPE_INFO } from '../data/ui';
import { ZONES, STARLING } from '../data/zones';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { speciesCaught, topLevel } from '../systems/save';
import { sound } from '../systems/sound';
import { strongAgainst, TYPES, weakAgainst } from '../systems/typeChart';
import type { SpeciesId } from '../types';

const NOTES = [[0, 'Every sofa starts with one cushion.'], [4, 'The kettle is on more often now.'], [8, 'Somebody has started a queue for the brush.'], [14, 'You need more mugs.'], [20, 'The house hums when they all sleep at once.'], [24, 'Everyone is here. Listen: the clock is ticking.']] as const;

export function Book() {
  const g = useGame();
  const ui = useUi();
  const [tab, setTab] = useState<'friends' | 'types'>('friends');
  const [open, setOpen] = useState<SpeciesId | null>(null);
  const n = speciesCaught(g);
  const pct = Math.round((n / SPECIES_LIST.length) * 100);
  const note = [...NOTES].reverse().find(([min]) => n >= min)?.[1];
  const sp = open ? SPECIES[open] : null;
  const entry = open ? g.book[open] : undefined;
  const homes = open ? ZONES.filter((z) => z.wild.some((w) => w.species === open)) : [];
  const parent = open ? SPECIES_LIST.find((x) => x.evolvesTo?.species === open) : undefined;
  const home = homes[0];
  return (
    <div className="quilt scroll-soft min-h-0 flex-1 px-4 pb-6 pt-4">
      <h1 className="text-[28px]">Collection book</h1>
      <div className="mt-2 rounded-card bg-white p-3.5 shadow-soft"><div className="mb-1.5 flex items-baseline justify-between"><b className="font-display text-xl">{n} of {SPECIES_LIST.length} friends</b><b>{pct}%</b></div><Meter value={n} max={SPECIES_LIST.length} tone="var(--color-coral)" label="Collection" /><p className="mt-1.5 text-[15px] font-semibold text-ink-soft">{note}</p></div>
      <div className="mt-3"><Tabs label="Book pages" value={tab} onChange={setTab} options={[{ id: 'friends', label: 'Friends' }, { id: 'types', label: 'Type guide' }]} /></div>
      {tab === 'friends' ? <ul className="mt-3 grid grid-cols-3 gap-2.5">{SPECIES_LIST.map((s) => { const e = g.book[s.id]; const got = (e?.caught ?? 0) > 0; return (
        <li key={s.id}><button type="button" onClick={() => { sound('tap'); setOpen(s.id); }} aria-label={got ? s.name : e ? `${s.name}, seen` : 'Not met yet'} className={`relative flex w-full flex-col items-center rounded-card p-2 ${got ? 'press' : 'border-2 border-dashed border-ink/15'}`} style={{ backgroundColor: got ? TYPE_INFO[s.types[0]].tint : 'rgb(255 255 255 / .6)' }}>
          <span className="block w-full max-w-24" style={got ? undefined : { filter: 'brightness(0)', opacity: e ? 0.32 : 0.12 }}><CompanionSprite speciesId={s.id} /></span><b className="w-full truncate text-center font-display leading-tight">{e ? s.name : '???'}</b>
          {e?.shiny && <Icon id="sparkle" alt="Sparkling one found" className="absolute right-1.5 top-1.5 size-5" />}</button></li>); })}</ul>
        : <div className="mt-3 space-y-2.5"><p className="text-[15px] font-semibold text-ink-soft">Strong moves hit 20% harder. Moves that match their owner's type get a 15% bonus.</p>
          {TYPES.map((t) => <div key={t} className="rounded-card bg-white p-3"><TypeBadge type={t} /><div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-sm font-bold"><span>Strong on</span><span className="flex flex-wrap gap-1">{strongAgainst(t).map((x) => <TypeBadge key={x} type={x} small />)}</span><span>Shrugged off by</span><span className="flex flex-wrap gap-1">{weakAgainst(t).map((x) => <TypeBadge key={x} type={x} small />)}</span></div></div>)}</div>}
      <Presence>{sp && <Sheet key="entry" title={entry ? sp.name : '???'} onClose={() => setOpen(null)}>
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-48 rounded-sheet p-3" style={{ backgroundColor: entry ? TYPE_INFO[sp.types[0]].tint : 'rgb(74 53 90 / .08)' }}><div style={(entry?.caught ?? 0) > 0 ? undefined : { filter: 'brightness(0)', opacity: entry ? 0.4 : 0.15 }}><CompanionSprite speciesId={sp.id} idle /></div></div>
          {entry && <div className="flex gap-1.5">{sp.types.map((t) => <TypeBadge key={t} type={t} />)}</div>}
          <p className="text-[17px] font-semibold">{(entry?.caught ?? 0) > 0 ? sp.description : entry ? 'You have met, but you are not friends yet.' : 'Someone you have not met.'}</p>
          <p className="flex items-center gap-2 rounded-card bg-white px-4 py-2.5 text-[15px] font-bold">{home && <AssetImage kind="zones" id={home.badgeAssetId} className="size-9" eager />}{sp.id === STARLING ? 'Turns up anywhere, once in a while. The longer you look, the likelier it gets.' : home ? `Lives in ${home.name}, Lv ${home.minLevel}-${home.maxLevel}${sp.rarity === 'rare' ? '. A rare sight.' : ''}` : parent?.evolvesTo ? `Raise ${g.book[parent.id] ? parent.name : 'someone small'} to Lv ${parent.evolvesTo.level}` : sp.habitat}</p>
          {(entry?.caught ?? 0) > 0 && <p className="text-sm font-bold text-ink-soft">Welcomed {entry?.caught} time{entry?.caught === 1 ? '' : 's'}</p>}
          {home && home.unlockLevel <= topLevel(g) && <Button tone="coral" big icon="map" className="w-full" onClick={() => { ui.setZone(home.id); ui.setTab('map'); }}>Show on map</Button>}
        </div></Sheet>}</Presence>
    </div>
  );
}
