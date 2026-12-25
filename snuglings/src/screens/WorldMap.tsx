import { motion } from 'framer-motion';
import { AssetImage, Icon, Tick } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Button, TopBar } from '../components/ui';
import { SPECIES } from '../data/companions';
import { MAP_ART, MAP_SPOTS } from '../data/ui';
import { KEEPSAKE_WINS, ZONE_BY_ID, ZONES } from '../data/zones';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { breezeFor, dayKey } from '../systems/daily';
import { topLevel } from '../systems/save';
import { sound } from '../systems/sound';
import type { ZoneId } from '../types';

export function WorldMap({ zoneId }: { zoneId: ZoneId }) {
  const s = useGame();
  const ui = useUi();
  const top = topLevel(s);
  const zone = ZONE_BY_ID[zoneId];
  const locked = top < zone.unlockLevel;
  const lead = s.companions[s.party[0] ?? ''];
  const breeze = breezeFor(dayKey(Date.now()), top);
  const wins = Math.min(KEEPSAKE_WINS, s.zoneWins[zoneId] ?? 0);
  const tough = lead !== undefined && !locked && zone.minLevel > lead.level + 2;
  const note = tough ? 'Older companions live here, and they are harder to win over.' : breeze.zoneId === zone.id && !locked ? `Today's breeze brings ${s.book[breeze.speciesId] ? `more ${SPECIES[breeze.speciesId].name}` : 'someone new'}.` : zone.tagline;

  return (
    <div className="scene-box relative min-h-0 flex-1 overflow-hidden bg-[#a9d6f3]">
      <div className="scene-art">
        <AssetImage kind="zones" id={MAP_ART} className="size-full" eager />
        {ZONES.map((z) => {
          const spot = MAP_SPOTS[z.id]; const shut = top < z.unlockLevel; const on = z.id === zoneId;
          return (
            <button key={z.id} type="button" aria-pressed={on} aria-label={`${z.name}, levels ${z.minLevel} to ${z.maxLevel}${shut ? `, opens at level ${z.unlockLevel}` : ''}`} onClick={() => { sound('tap'); ui.setZone(z.id); }} className={`absolute flex w-40 -translate-x-1/2 -translate-y-1/2 flex-col items-center py-1 ${on ? 'z-10' : ''}`} style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
              {on && <motion.span layoutId="pin" className="pointer-events-none absolute bottom-[calc(100%-6px)] block w-14 short:w-11" transition={{ type: 'spring', stiffness: 260, damping: 26 }}><span className="drift block drop-shadow-[0_6px_8px_rgb(35_20_50/0.35)]"><svg viewBox="0 0 56 68" className="block w-full" aria-hidden="true"><defs><linearGradient id="pin-gold" x2="1" y2="1"><stop stopColor="#ffe09a" /><stop offset="1" stopColor="#f0a42e" /></linearGradient></defs><path d="M28 67C24 57 3 45 3 27a25 25 0 0 1 50 0c0 18-21 30-25 40Z" fill="url(#pin-gold)" /><circle cx="28" cy="27" r="20" fill="#fffaf2" /></svg>{lead && <span className="absolute left-1/2 top-[7px] block size-10 short:top-[5px] short:size-8 -translate-x-1/2"><CompanionSprite speciesId={lead.speciesId} shiny={lead.shiny} plain /></span>}</span></motion.span>}
              <span className={`flex items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-1 font-display text-[15px] font-semibold leading-tight text-white shadow-[0_3px_10px_rgb(35_20_50/0.35)] ring-1 ring-white/25 transition-transform ${on ? 'scale-105' : ''}`} style={{ backgroundColor: shut ? 'rgb(74 58 92 / .82)' : `color-mix(in srgb, ${spot.ink} 90%, transparent)` }}>{shut && <Icon id="lock" className="size-4" />}{z.name}</span>
              <span className="mt-0.5 flex items-center gap-1 rounded-full px-2 py-px text-[12px] font-extrabold leading-snug text-white shadow-[0_2px_6px_rgb(35_20_50/0.3)]" style={{ backgroundColor: shut ? 'rgb(74 58 92 / .72)' : `color-mix(in srgb, ${spot.ink} 74%, white 8%)` }}>{shut ? `Opens at Lv ${z.unlockLevel}` : `Lv ${z.minLevel}-${z.maxLevel}`}{s.keepsakes.includes(z.id) && <Tick alt="Lost hour found" className="size-4 ring-1" />}</span>
              {breeze.zoneId === z.id && !shut && !on && <span title="Today's breeze" className="glass absolute -top-8 left-1/2 block size-9 -translate-x-1/2 rounded-full p-0.5"><span className="block" style={s.book[breeze.speciesId] ? undefined : { filter: 'brightness(0)', opacity: 0.35 }}><CompanionSprite speciesId={breeze.speciesId} plain /></span></span>}
            </button>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[linear-gradient(rgb(226_243_255/0.92),transparent)] short:h-24" />
      <div className="absolute inset-x-4 top-3"><TopBar /><div className="mt-3 flex items-start justify-between short:hidden"><div className="max-w-68"><h1 className="text-[26px]">Explore</h1><p className="text-[15px] font-bold text-ink">Meet companions. No fighting out here</p></div><Icon id="explore" className="size-12 drop-shadow-[0_4px_8px_rgb(35_20_50/0.25)]" /></div></div>

      <section aria-label={zone.name} className="absolute inset-x-3 bottom-3 z-20 rounded-card bg-white/96 p-3 shadow-lift">
        <div className="flex items-center gap-3">
          <AssetImage kind="zones" id={zone.badgeAssetId} className="size-13 shrink-0 max-[359px]:size-10" style={locked ? { filter: 'grayscale(.8) opacity(.7)' } : undefined} eager />
          <div className="min-w-0 flex-1"><h2 className="text-lg leading-tight">{zone.name}</h2><p className="text-[13px] font-bold leading-tight text-ink-soft">{zone.era}<span className="whitespace-nowrap max-[359px]:hidden"> · Lv {zone.minLevel}-{zone.maxLevel}</span></p></div>
          {locked ? <Button icon="lock" aria-disabled className="shrink-0 px-3.5" onClick={() => ui.toast(`Reach Lv ${zone.unlockLevel} with any companion. Your best is Lv ${top}.`)}>Opens at Lv {zone.unlockLevel}</Button>
            : <Button tone="plum" className="min-h-12 shrink-0 px-5 max-[359px]:px-3.5" onClick={() => ui.explore(zone.id)}>Explore<Icon id="evolution-arrow" className="size-5 max-[359px]:hidden" /></Button>}
        </div>
        <div className="mt-2.5 flex items-center gap-2 border-t border-ink/8 pt-2.5">
          {zone.wild.map((w) => { const e = s.book[w.species]; const today = breeze.zoneId === zone.id && breeze.speciesId === w.species; return (
            <span key={w.species} className={`relative size-11 rounded-full ${today ? 'bg-gold-soft ring-2 ring-gold' : 'bg-lavender-soft'}`} title={e ? SPECIES[w.species].name : 'Not met yet'}><span className="block" style={e ? undefined : { filter: 'brightness(0) opacity(.26)' }}><CompanionSprite speciesId={w.species} name={e ? SPECIES[w.species].name : 'Not met yet'} plain /></span>{(e?.caught ?? 0) > 0 && <Tick alt="Befriended" className="absolute -bottom-0.5 -right-0.5 size-4 ring-1" />}</span>); })}
          <button type="button" onClick={() => { ui.setZone(zone.id); ui.setTab('fight'); }} aria-label={`Ring: ${wins} of ${KEEPSAKE_WINS} rivals beaten`} className="ml-auto flex min-h-11 flex-col items-end justify-center text-[12px] font-bold leading-tight text-ink-soft"><span className="flex items-center gap-1"><Icon id="bout" className="size-4" />Ring</span><span aria-hidden="true" className="mt-1 flex gap-1">{Array.from({ length: KEEPSAKE_WINS }, (_, i) => <span key={i} className={`size-2.5 rounded-full ${i < wins ? 'bg-[linear-gradient(135deg,#ffd27a,#e59a2c)]' : 'bg-ink/12'}`} />)}</span></button>
        </div>
        <p className="mt-2 text-[13px] font-semibold leading-snug text-ink-soft short:hidden">{note}</p>
      </section>
    </div>
  );
}
