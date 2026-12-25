import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { SPECIES } from '../data/companions';
import { EFFECTS } from '../data/ui';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { sound } from '../systems/sound';
import { statsAt } from '../systems/stats';
import type { SpeciesId } from '../types';
import { AssetImage, Icon } from './AssetImage';
import { CompanionSprite, Effect } from './CompanionSprite';
import { Button, TypeBadge } from './ui';

const CONFETTI = ['#FF8A7A', '#8FE3C0', '#8ECDF0', '#B8A9E8', '#FFD36E'];

export function Evolution({ uid }: { uid: string }) {
  const c = useGame((s) => s.companions[uid]);
  const evolve = useGame((s) => s.evolve);
  const end = useUi((s) => s.endEvolution);
  const [from] = useState<SpeciesId | null>(c?.speciesId ?? null);
  const [name] = useState(c?.nickname ?? '');
  const [phase, setPhase] = useState<'ready' | 'glow' | 'done' | 'hug'>('ready');
  const [to, setTo] = useState<SpeciesId | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { panel.current?.focus({ preventScroll: true }); return () => { if (timer.current) clearTimeout(timer.current); }; }, []);
  if (!c || !from) return null;
  const go = () => {
    setPhase('glow'); sound('success');
    // The change is saved now, so closing the page mid-glow cannot lose it.
    const next = evolve(uid);
    setTo(next);
    timer.current = setTimeout(() => { setPhase('done'); sound('levelup'); }, 2500);
  };
  const hug = () => { if (phase === 'hug') return; setPhase('hug'); sound('success'); timer.current = setTimeout(end, 1300); };
  const grown = phase === 'done' || phase === 'hug';
  const a = statsAt(from, c.level);
  const b = to ? statsAt(to, c.level) : a;
  const rows = [['Health', a.hp, b.hp], ['Attack', a.atk, b.atk], ['Defense', a.def, b.def], ['Speed', a.spd, b.spd]] as const;

  return (
    <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${name} is evolving`} className="scroll-soft absolute inset-0 z-50 flex flex-col items-center overflow-x-hidden bg-[linear-gradient(#b8a9e8,#ffd9d2_55%,#fff0c9)] px-5 py-6 text-center outline-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h1 className="relative z-10 min-h-20 text-[32px]" aria-live="polite">{phase === 'hug' ? 'Best hug yet!' : phase === 'done' && to ? `${name === SPECIES[from].name ? 'Hello' : name}, ${name === SPECIES[from].name ? SPECIES[to].name : `the ${SPECIES[to].name}`}!` : phase === 'glow' ? 'Hold on tight...' : `${name} is glowing!`}</h1>
      <div className="relative my-auto w-[min(78%,20rem)]">
        <motion.div className="absolute -inset-[34%] [mask-image:radial-gradient(closest-side,#000_45%,transparent)]" animate={{ rotate: 360, scale: phase === 'glow' ? [1, 1.35, 1.1, 1.7] : 1, opacity: phase === 'ready' ? 0.6 : 0.95 }} transition={{ rotate: { duration: 30, repeat: Infinity, ease: 'linear' }, scale: { duration: 2.5 } }}><AssetImage kind="effects" id={EFFECTS.evolution.assetId} className="size-full" eager /></motion.div>
        <motion.div className="relative" animate={phase === 'glow' ? { scale: [1, 1.08, 0.94, 1.12, 0.9, 1.16, 0.5] } : phase === 'hug' ? { scale: [1, 1.3, 1.24, 1.3], rotate: [0, -5, 5, 0] } : phase === 'done' ? { scale: [0.5, 1.12, 1] } : { scale: 1 }} transition={{ duration: phase === 'glow' ? 2.5 : 0.6 }}
          style={{ filter: phase === 'glow' ? 'brightness(0) invert(1)' : 'none', transition: 'filter 500ms' }}><CompanionSprite speciesId={grown && to ? to : from} face={grown ? 'happy' : null} shiny={c.shiny && phase !== 'glow'} idle={phase !== 'glow'} /></motion.div>
        {phase === 'hug' && <Effect id="heartBurst" className="-inset-[18%]" />}
        {phase === 'done' && <><Effect id="levelUp" className="-inset-[12%]" />{Array.from({ length: 18 }, (_, i) => <motion.span key={i} className="pointer-events-none absolute left-1/2 top-1/2 size-3.5 rounded-full" style={{ backgroundColor: CONFETTI[i % 5] }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(i * 2.4) * (120 + (i % 4) * 26), y: Math.sin(i * 2.4) * 130 + 90, opacity: 0, rotate: 200 }} transition={{ duration: 1.5, ease: 'easeOut' }} />)}</>}
      </div>
      <div className="relative z-10 mt-4 min-h-52 w-full max-w-88">
        {phase === 'ready' && <><p className="mb-4 font-bold">All that care is turning into something.</p><Button tone="gold" big icon="sparkle" className="w-full" onClick={go}>Hold their paw</Button><button type="button" onClick={end} className="mt-2 min-h-11 px-4 font-bold underline underline-offset-4">Not yet</button></>}
        {phase === 'done' && to && <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }}>
          <div className="mb-3 flex justify-center gap-2">{SPECIES[to].types.map((t) => <TypeBadge key={t} type={t} />)}</div>
          <dl className="grid grid-cols-4 gap-2 rounded-card bg-white/85 p-3">{rows.map(([l, x, y]) => <div key={l}><dt className="text-[13px] font-bold">{l}</dt><dd className="m-0 font-display text-xl font-bold leading-tight">{Math.round(y)}<span className="block text-[13px]">+{Math.max(1, Math.round(y - x))}</span></dd></div>)}</dl>
          <Button tone="coral" big icon="heart" className="mt-3 w-full" onClick={hug}>Give a big hug</Button></motion.div>}
        {phase === 'glow' && <p className="font-bold"><Icon id="sparkle" className="mr-1 inline" />You can feel it humming.</p>}
      </div>
    </motion.div>
  );
}
