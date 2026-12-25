import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { SPECIES } from '../data/companions';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import { ZONE_BY_ID } from '../data/zones';
import { useGame, type BattleReport, type BattleSummary } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { EXPLORE_ENERGY, isNapping } from '../systems/care';
import { sound } from '../systems/sound';
import { xpToNext } from '../systems/xpCurve';
import { AssetImage, Icon } from './AssetImage';
import { CompanionSprite, Effect } from './CompanionSprite';
import { Button, Meter } from './ui';

export function BattleResult({ report, summary }: { report: BattleReport; summary: BattleSummary }) {
  const g = useGame();
  const ui = useUi();
  const lost = report.outcome === 'lost';
  const caught = report.outcome === 'caught';
  const grew = summary.xp.some((x) => x.toLevel > x.fromLevel);
  const glowing = summary.xp.find((x) => x.canEvolve);
  const active = summary.xp.find((x) => x.uid === report.activeUid);
  useEffect(() => {
    if (lost) return;
    if (!caught) sound('coin');
    if (!grew) return;
    const t = setTimeout(() => sound('levelup'), 450);
    return () => clearTimeout(t);
  }, [lost, caught, grew]);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, []);
  const lead = g.party.map((u) => g.companions[u]).find((c) => c !== undefined && !isNapping(c));
  const tired = !lead || lead.energy < EXPLORE_ENERGY;
  const heroId = caught ? report.speciesId : active?.speciesId ?? report.speciesId;
  const title = caught ? (summary.isNew ? `${SPECIES[report.speciesId].name} is your friend!` : `Another ${SPECIES[report.speciesId].name}!`) : lost ? 'Time for a cuddle' : 'You won!';

  return (
    <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="scroll-soft absolute inset-0 z-40 flex flex-col bg-ink/50 px-4 py-5 outline-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div className="relative m-auto w-full max-w-96 rounded-sheet bg-cream p-5 pt-3 text-center shadow-lift" initial={{ scale: 0.85, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.45 }}>
        <div className="relative mx-auto -mt-16 w-40"><CompanionSprite speciesId={heroId} shiny={caught ? report.shiny : (g.companions[report.activeUid]?.shiny ?? false)} idle={!lost} napping={lost} />{grew ? <Effect id="levelUp" className="-inset-3" /> : caught ? <Effect id="catchShake" className="-inset-6" /> : lost ? <Effect id="zzz" /> : <Effect id="heartBurst" className="-top-8 inset-x-4 aspect-square" />}</div>
        <h2 className="text-3xl">{title}</h2>
        {lost && <p className="mt-1 text-[15px] font-semibold text-ink-soft">No harm done. {active?.name} learned a little, and a rest at home is free.</p>}
        {caught && <p className="mt-1 text-[15px] font-semibold text-ink-soft">{summary.wentToDen ? 'Your party is full, so it is waiting in the den. Swap any time in Party.' : 'It joined your party and can take a turn in battle.'}</p>}
        {!lost && <div className="mt-3 flex flex-wrap items-center justify-center gap-2 font-display text-lg font-bold">
          <span className="flex items-center gap-1 rounded-full bg-gold-soft py-1 pl-2 pr-3"><Icon id="coin" />+{summary.coins}</span>
          {summary.gems > 0 && <span className="flex items-center gap-1 rounded-full bg-sky-soft py-1 pl-2 pr-3"><Icon id="gem" />+{summary.gems}</span>}
          {summary.drop && <span className="flex items-center gap-1 rounded-full bg-coral-soft py-1 pl-2 pr-3"><AssetImage kind="items" id={ITEMS[summary.drop].assetId} className="size-6" eager />+1 {ITEMS[summary.drop].name}</span>}
        </div>}
        <ul className="mt-3 space-y-2 text-left">
          {summary.xp.map((x) => { const c = g.companions[x.uid]; if (!c) return null; const up = x.toLevel > x.fromLevel; return (
            <li key={x.uid} className="flex items-center gap-2.5 rounded-pill bg-white p-2 pr-3.5"><CompanionSprite speciesId={x.speciesId} shiny={c.shiny} className="w-11 shrink-0" />
              <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2 text-[15px] font-extrabold"><span className="truncate">{x.name}</span><span className={`shrink-0 ${up ? 'rounded-full bg-gold px-2' : ''}`}>{up ? `Lv ${x.toLevel}!` : `+${x.gained} XP`}</span></div>
                <div className="flex"><Meter slim value={c.xp} max={xpToNext(c.level)} tone="var(--color-lavender)" label="Experience" /></div>
                {x.learned.map((m) => <p key={m} className="mt-1 text-[13px] font-bold">Learned {MOVES[m].name}{c.moves.includes(m) ? '!' : '. Choose moves in Party.'}</p>)}</div></li>); })}
        </ul>
        {summary.keepsake && <div className="mt-3 flex items-center gap-3 rounded-card bg-gold-soft p-3 text-left"><AssetImage kind="zones" id={ZONE_BY_ID[summary.keepsake].badgeAssetId} className="size-14 shrink-0" eager /><p className="text-[15px]"><b className="font-display text-lg leading-tight">You found a lost hour</b><br />{ZONE_BY_ID[summary.keepsake].keepsake.name}. Tap the old clock at home.</p></div>}
        {summary.unlocked && <div className="mt-3 flex items-center gap-3 rounded-card bg-mint-soft p-3 text-left"><AssetImage kind="zones" id={ZONE_BY_ID[summary.unlocked].badgeAssetId} className="size-14 shrink-0" eager /><p className="text-[15px]"><b className="font-display text-lg leading-tight">{ZONE_BY_ID[summary.unlocked].name} is open</b><br />A new patch on the map.</p></div>}
        <div className="mt-4 space-y-2.5">
          {glowing ? <Button tone="gold" big icon="sparkle" className="w-full" onClick={() => { ui.leaveBattle('home'); ui.startEvolution(glowing.uid); }}>{glowing.name} is glowing!</Button>
            : lost ? <Button tone="sky" big icon="rest" className="w-full" onClick={() => { g.restParty(); ui.leaveBattle('home'); ui.toast('Everyone had a good nap.', 'good'); }}>Go home and rest</Button>
            : tired ? <Button tone="coral" big icon="rest" className="w-full" onClick={() => ui.restThenExplore(report.zoneId)}>Quick nap, then explore</Button>
            : <Button tone="coral" big icon="explore" className="w-full" onClick={() => ui.explore(report.zoneId)}>Explore more</Button>}
          {!lost && <div className="grid grid-cols-2 gap-2.5"><Button icon="home" onClick={() => ui.leaveBattle('home')}>Home</Button><Button icon="map" onClick={() => ui.leaveBattle('map')}>Map</Button></div>}
        </div>
      </motion.div>
    </motion.div>
  );
}
