import type { flairOf } from '../systems/bout';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { SPECIES } from '../data/companions';
import { ITEMS } from '../data/items';
import { RIVALS } from '../data/rivals';
import { MOVES } from '../data/moves';
import { TYPE_INFO } from '../data/ui';
import { ZONE_BY_ID } from '../data/zones';
import { rungOf, useGame, type BattleSummary, type BoutReport, type MeetingReport, type XpGain } from '../store/gameStore';
import { useUi, type Bout } from '../store/uiStore';
import { EXPLORE_ENERGY, isNapping, isWornOut } from '../systems/care';
import { nextForm, partnersFor } from '../systems/combine';
import { sound } from '../systems/sound';
import { maxHp, statsAt } from '../systems/stats';
import { xpToNext } from '../systems/xpCurve';
import { AssetImage, Icon } from './AssetImage';
import { CompanionSprite, Effect } from './CompanionSprite';
import { Milestone, type Beat } from './Milestone';
import { Button, hpTone, Meter } from './ui';

/** What growing actually gave, in words. */
function gains(x: XpGain): string {
  const a = statsAt(x.speciesId, x.fromLevel); const b = statsAt(x.speciesId, x.toLevel);
  return `+${b.hp - a.hp} health, +${Math.max(1, Math.round(b.atk - a.atk))} attack, +${Math.max(1, Math.round(b.def - a.def))} defense`;
}

export type End = { kind: 'bout'; bout: Bout; report: BoutReport; summary: BattleSummary; flair: ReturnType<typeof flairOf> } | { kind: 'meeting'; report: MeetingReport; summary: BattleSummary };

/** What a meeting or a bout came to, and the sensible next step. */
export function BattleResult({ end }: { end: End }) {
  const { report, summary } = end;
  const g = useGame();
  const ui = useUi();
  const [beats, setBeats] = useState<Beat[]>(() => [...(summary.keepsake ? [{ kind: 'hour' as const, zoneId: summary.keepsake }] : []), ...(summary.unlocked ? [{ kind: 'zone' as const, zoneId: summary.unlocked }] : [])]);
  const beat = beats[0];
  const waiting = beat !== undefined;
  const met = end.kind === 'meeting' ? end.report : null;
  const lost = report.outcome === 'lost';
  const caught = report.outcome === 'caught';
  const parted = report.outcome === 'parted';
  const grew = summary.xp.some((x) => x.toLevel > x.fromLevel);
  const glowing = summary.xp.find((x) => x.canEvolve);
  const active = summary.xp.find((x) => end.kind === 'bout' && x.uid === end.report.activeUid) ?? summary.xp[0];
  useEffect(() => {
    if (lost || parted || waiting) return;
    if (!caught) sound('coin');
    if (!grew) return;
    const t = setTimeout(() => sound('levelup'), 450);
    return () => clearTimeout(t);
  }, [lost, parted, caught, grew, waiting]);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { panel.current?.focus({ preventScroll: true }); }, [waiting]);
  const lead = g.party.map((u) => g.companions[u]).find((c) => c !== undefined && !isNapping(c));
  const napping = g.party.some((u) => { const c = g.companions[u]; return c !== undefined && isNapping(c); });
  const tired = !lead || napping || lead.energy < EXPLORE_ENERGY || isWornOut(lead);
  const heroId = met?.speciesId ?? active?.speciesId ?? 'emberkit';
  const heroShiny = met ? met.shiny : active !== undefined && (g.companions[active.uid]?.shiny ?? false);
  const name = met ? SPECIES[met.speciesId].name : '';
  const title = caught ? (summary.isNew ? `${name} is with you` : `Another ${name}`) : parted ? `${name} wandered off` : lost ? 'Beaten, this time' : 'Bout won';
  const newcomer = summary.caughtUid;
  // The one you already had keeps its name and place.
  const twin = newcomer ? partnersFor(g.companions, newcomer).at(-1) : undefined;
  const bigger = twin ? nextForm(twin.speciesId) : null;
  const beaten = rungOf(g, report.zoneId);
  const rival = RIVALS[report.zoneId][beaten];
  const note = caught && bigger ? `${summary.wentToDen ? 'It is waiting in the den, since your party is full.' : 'That makes two.'} Combine them and they become ${g.book[bigger] ? SPECIES[bigger].name : 'something bigger and stronger'}.` : caught ? (summary.wentToDen ? 'Your party is full, so it is waiting in the den. Swap any time in Party.' : 'It joined your party and can step into the ring.')
    : parted ? 'No hard feelings. Match its mood three times and it will hear you out.'
    : end.kind === 'bout' && lost ? `${end.bout.name} nods and sweeps the ring. Rest, then come back.`
    : end.kind === 'bout' && end.report.rung !== null ? `${end.bout.beaten ? `“${end.bout.beaten}”` : `${end.bout.name} steps aside.`} ${beaten} of 5 beaten in ${ZONE_BY_ID[report.zoneId].name}.` : 'Good practice, and the coins are real.';

  // A zone that just opened is where the player wants to go next
  const next = summary.unlocked ?? report.zoneId;
  if (beat) return <Milestone key={`${beat.kind}${beat.zoneId}`} beat={beat} found={g.keepsakes} onDone={() => setBeats((b) => b.slice(1))} />;
  return (
    <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="scroll-soft absolute inset-0 z-40 flex flex-col bg-ink/60 px-4 pb-5 pt-20 outline-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div className="relative m-auto w-full max-w-96 rounded-sheet bg-cream p-5 pt-3 text-center shadow-lift" initial={{ scale: 0.85, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.45 }}>
        <div className="relative mx-auto -mt-16 w-40"><CompanionSprite speciesId={heroId} shiny={heroShiny} idle={!lost} napping={lost} face={lost || parted ? null : 'happy'} />{grew ? <Effect id="levelUp" className="-inset-3" /> : caught ? <Effect id="catchShake" className="-inset-6" />   : lost || parted ? null : <Effect id="heartBurst" className="-top-8 inset-x-4 aspect-square" />}</div>
        <h2 className="text-3xl">{title}</h2>
        <p className="mt-1 text-balance text-[15px] font-semibold text-ink-soft">{note}</p>
        {!lost && !parted && <div className="mt-3 flex flex-wrap items-center justify-center gap-2 font-display text-lg font-bold">
          <span className="flex items-center gap-1 rounded-full bg-gold-soft py-1 pl-2 pr-3"><Icon id="coin" />+{summary.coins}</span>
          {summary.gems > 0 && <span className="flex items-center gap-1 rounded-full bg-sky-soft py-1 pl-2 pr-3"><Icon id="gem" />+{summary.gems}</span>}
          {summary.drop && <span className="flex items-center gap-1 rounded-full bg-coral-soft py-1 pl-2 pr-3"><AssetImage kind="items" id={ITEMS[summary.drop].assetId} className="size-6" eager />+1 {ITEMS[summary.drop].name}</span>}
        </div>}
        {end.kind === 'bout' && !lost && <ul aria-label="Fought well" className="mt-3 grid grid-cols-3 gap-1.5">{end.flair.map((f, i) => <motion.li key={f.id} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.25 + i * 0.14, type: 'spring', bounce: 0.5 }} className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[13px] font-bold leading-tight ${f.done ? 'bg-gold-soft' : 'bg-ink/5 text-ink-soft'}`}><Icon id="star" className={`size-6 ${f.done ? '' : 'opacity-30 grayscale'}`} />{f.label}<span className="sr-only">{f.done ? ', done' : ', not this time'}</span></motion.li>)}</ul>}
        <ul className="mt-3 space-y-2 text-left">
          {summary.xp.map((x) => { const c = g.companions[x.uid]; if (!c) return null; const up = x.toLevel > x.fromLevel; return (
            <li key={x.uid} className="flex items-center gap-2.5 rounded-pill bg-white p-2 pr-3.5"><CompanionSprite speciesId={x.speciesId} shiny={c.shiny} className="w-11 shrink-0" />
              <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2 text-[15px] font-extrabold"><span className="truncate">{x.name}</span><motion.span animate={up ? { scale: [1, 1.45, 1] } : { scale: 1 }} transition={{ delay: 0.45, duration: 0.5 }} className={`shrink-0 ${up ? 'rounded-full bg-gold px-2.5 text-lg' : ''}`}>{up ? `Lv ${x.toLevel}!` : `+${x.gained} XP`}</motion.span></div>
                <div className="flex items-center gap-3"><Meter slim icon="heart" value={c.hp} max={maxHp(c)} tone={hpTone(c.hp, maxHp(c))} label="Health" /><Meter slim icon="star" value={c.xp} max={xpToNext(c.level)} tone="var(--color-lavender)" label="Experience" /></div>
                {up && <motion.p className="text-[13px] font-extrabold" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, type: 'spring', bounce: 0.6 }}>{gains(x)}</motion.p>}
                {x.learned.map((m) => <motion.p key={m} initial={{ x: -14, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.75 }} className="mt-1 flex items-center gap-1.5 rounded-xl bg-gold-soft px-2 py-1 text-[15px] font-bold leading-tight"><Icon id={MOVES[m].type ? TYPE_INFO[MOVES[m].type].assetId : 'heart'} className="size-5" /><span>New move: {MOVES[m].name}{c.moves.includes(m) ? '' : '. Choose moves on its profile'}</span></motion.p>)}</div></li>); })}
        </ul>
        <div className="sticky -bottom-5 z-10 -mx-2 -mb-5 mt-2 space-y-2.5 rounded-b-sheet bg-cream px-2 pb-5 pt-2">
          {glowing ? <Button tone="gold" big icon="sparkle" className="w-full" onClick={() => { ui.leave('home'); ui.startEvolution(glowing.uid); }}>{glowing.name} is ready to evolve</Button>
            : twin ? <Button tone="gold" big icon="sparkle" className="w-full" onClick={() => { ui.leave('party'); ui.startCombine(twin.uid); }}>Combine the two</Button>
            : met ? <Button tone="plum" big icon={tired ? 'rest' : 'explore'} className="w-full" onClick={() => (tired ? ui.restThen({ kind: 'explore', zoneId: next }) : ui.explore(next))}>{tired ? 'Rest, then explore' : next === report.zoneId ? 'Explore more' : `Explore ${ZONE_BY_ID[next].name}`}</Button>
            : lost ? <Button tone="plum" big icon="rest" className="w-full" onClick={() => { g.restParty(); ui.leave('fight'); ui.toast('Everyone is rested and ready.', 'good'); }}>Rest and regroup</Button>
            : <Button tone="plum" big icon="bout" className="w-full" onClick={() => ui.restThen({ kind: 'fight', zoneId: report.zoneId, rung: rival ? beaten : null })}>{rival ? `Rest, then face ${rival.name}` : 'Rest, then another bout'}</Button>}
          <div className="grid grid-cols-2 gap-2.5"><Button icon="home" onClick={() => ui.leave('home')}>Home</Button>{met ? <Button icon="map" onClick={() => ui.leave('map')}>Map</Button> : lost ? <Button icon="map" onClick={() => ui.leave('map')}>Explore</Button> : <Button icon="bout" onClick={() => ui.leave('fight')}>Ring</Button>}</div>
        </div>
      </motion.div>
    </motion.div>
  );
}
