import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { AssetImage, Icon } from '../components/AssetImage';
import { CompanionSprite } from '../components/CompanionSprite';
import { Button } from '../components/ui';
import { SPECIES } from '../data/companions';
import { KEEPSAKE_WINS, ZONE_BY_ID, ZONES } from '../data/zones';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { breezeFor, dayKey } from '../systems/daily';
import { topLevel } from '../systems/save';
import { sound } from '../systems/sound';
import type { ZoneId } from '../types';

const SPOTS = [[26, 88], [70, 70], [30, 51], [72, 32], [38, 13]] as const;

export function WorldMap({ zoneId }: { zoneId: ZoneId }) {
  const s = useGame();
  const ui = useUi();
  const top = topLevel(s);
  const zone = ZONE_BY_ID[zoneId];
  const locked = top < zone.unlockLevel;
  const lead = s.companions[s.party[0] ?? ''];
  const breeze = breezeFor(dayKey(Date.now()), top);
  const wins = Math.min(KEEPSAKE_WINS, s.zoneWins[zoneId] ?? 0);
  const scroller = useRef<HTMLDivElement>(null);
  const node = useRef<HTMLButtonElement>(null);
  useEffect(() => { const b = scroller.current; const n = node.current; if (b && n) b.scrollTop += n.getBoundingClientRect().top - b.getBoundingClientRect().top - b.clientHeight / 2 + n.clientHeight / 2; }, []);
  const tough = lead !== undefined && !locked && zone.minLevel > lead.level + 2;

  return (
    <div className="quilt flex min-h-0 flex-1 flex-col">
      <header className="px-5 pb-1 pt-4"><h1 className="text-[28px]">The Patchwork</h1><p className="text-[15px] font-semibold text-ink-soft">Each patch is stitched from a different old age.</p></header>
      <div ref={scroller} className="scroll-soft relative min-h-0 flex-1">
        <div className="relative mx-auto h-155 w-full max-w-105">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true"><path d="M26 88 C40 80 60 82 70 70 S24 62 30 51 S70 46 72 32 S34 26 38 13" fill="none" stroke="#fff" strokeWidth="20" vectorEffect="non-scaling-stroke" strokeLinecap="round" /><path d="M26 88 C40 80 60 82 70 70 S24 62 30 51 S70 46 72 32 S34 26 38 13" fill="none" stroke="#B8A9E8" strokeWidth="5" strokeDasharray="12 13" vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>
          {ZONES.map((z, i) => {
            const [x, y] = SPOTS[i] ?? [50, 50];
            const shut = top < z.unlockLevel; const on = z.id === zoneId;
            return (
              <div key={z.id} className="absolute w-34 -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                <button ref={on ? node : undefined} type="button" aria-pressed={on} aria-label={`${z.name}, levels ${z.minLevel} to ${z.maxLevel}${shut ? `, opens at level ${z.unlockLevel}` : ''}`} onClick={() => { sound('tap'); ui.setZone(z.id); }} className="group relative flex w-full flex-col items-center rounded-card">
                  <motion.span animate={{ scale: on ? 1.08 : 0.92 }} className={`relative block size-24 rounded-full bg-cream ${on ? 'ring-6 ring-coral' : ''}`}><AssetImage kind="zones" id={z.badgeAssetId} className="size-full" style={shut ? { filter: 'grayscale(.75) opacity(.55)' } : undefined} eager />
                    {shut && <Icon id="lock" className="absolute inset-0 m-auto size-10" />}
                    {breeze.zoneId === z.id && <span className="absolute -right-2 -top-1 size-12 rounded-full border-3 border-gold bg-white"><span className="block" style={s.book[breeze.speciesId] ? undefined : { filter: 'brightness(0)', opacity: 0.35 }}><CompanionSprite speciesId={breeze.speciesId} /></span></span>}
                    {s.keepsakes.includes(z.id) && <Icon id="check" alt="Lost hour found" className="absolute -left-1 bottom-0 size-8" />}</motion.span>
                  <span className="mt-1 rounded-full bg-white px-2.5 py-0.5 font-display text-[15px] font-bold leading-tight shadow-soft">{shut ? `Lv ${z.unlockLevel}` : z.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <section aria-label={zone.name} className="relative z-10 rounded-t-sheet bg-white px-5 pb-4 pt-4 shadow-[0_-6px_18px_rgb(74_53_90/0.12)]">
        <div className="flex items-baseline justify-between gap-2"><h2 className="text-2xl">{zone.name}</h2><span className="shrink-0 rounded-full bg-lavender-soft px-2.5 py-0.5 text-sm font-extrabold">Lv {zone.minLevel}-{zone.maxLevel}</span></div>
        <p className="mt-0.5 text-[15px] text-ink-soft"><b className="text-ink">{zone.era}.</b> {zone.tagline}</p>
        <div className="mt-3 flex items-center gap-2">
          {zone.wild.map((w) => { const e = s.book[w.species]; const today = breeze.zoneId === zone.id && breeze.speciesId === w.species; return (
            <span key={w.species} className={`relative size-13 rounded-2xl p-0.5 ${today ? 'bg-gold-soft ring-3 ring-gold' : 'bg-cream'}`} title={e ? SPECIES[w.species].name : 'Not met yet'}><span className="block" style={e ? undefined : { filter: 'brightness(0) opacity(.28)' }}><CompanionSprite speciesId={w.species} name={e ? SPECIES[w.species].name : 'Not met yet'} /></span>{(e?.caught ?? 0) > 0 && <Icon id="check" alt="Befriended" className="absolute -bottom-1 -right-1 size-5" />}</span>); })}
          <span className="ml-auto flex flex-col items-end text-[13px] font-bold leading-tight text-ink-soft"><span>Lost hour</span><span className="mt-1 flex gap-1" role="img" aria-label={`${wins} of ${KEEPSAKE_WINS}`}>{Array.from({ length: KEEPSAKE_WINS }, (_, i) => <span key={i} className={`size-3 rounded-full ${i < wins ? 'bg-gold-deep' : 'bg-ink/15'}`} />)}</span></span>
        </div>
        {breeze.zoneId === zone.id && !locked && <p className="mt-2 text-sm font-bold">Today's breeze: more {s.book[breeze.speciesId] ? SPECIES[breeze.speciesId].name : 'of someone new'} than usual.</p>}
        {tough && <p className="mt-2 text-sm font-bold">Bigger companions live here. You can always walk away.</p>}
        {locked ? <Button big icon="lock" aria-disabled className="mt-3 w-full" onClick={() => ui.toast(`Reach Lv ${zone.unlockLevel} with any companion. Your best is Lv ${top}.`)}>Opens at Lv {zone.unlockLevel}</Button>
          : <Button tone="coral" big icon="explore" className="mt-3 w-full" onClick={() => ui.explore(zone.id)}>Explore</Button>}
      </section>
    </div>
  );
}
