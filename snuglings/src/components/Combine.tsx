import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { SPECIES } from '../data/companions';
import { EFFECTS, TYPE_INFO } from '../data/ui';
import { useGame } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { combined, partnersFor, powerOf } from '../systems/combine';
import { sound } from '../systems/sound';
import { statsOf, trainedPoints } from '../systems/training';
import type { Companion } from '../types';
import { AssetImage, Tick } from './AssetImage';
import { CompanionSprite, Effect } from './CompanionSprite';
import { Button, TypeBadge } from './ui';

const about = (c: Companion): string => [`Lv ${c.level}`, ...(trainedPoints(c.training) > 0 ? [`${trainedPoints(c.training)} earlier drill points`] : []), ...(c.shiny ? ['sparkling'] : [])].join(', ');

/** Two of the same companion become one bigger one. Nothing is spent until the button says so. */
export function Combine({ uid }: { uid: string }) {
  const g = useGame();
  const end = useUi((s) => s.endEvolution);
  const [phase, setPhase] = useState<'choose' | 'glow' | 'done'>('choose');
  const [picked, setPicked] = useState<string | null>(null);
  /** the two as they were, kept for the picture once the store has moved on */
  const [pair, setPair] = useState<{ a: Companion; b: Companion; next: Companion } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { panel.current?.focus({ preventScroll: true }); return () => { if (timer.current) clearTimeout(timer.current); }; }, []);

  const partners = partnersFor(g.companions, uid);
  const me = g.companions[uid];
  const other = partners.find((p) => p.uid === picked) ?? partners[0];
  const preview = me && other ? combined(me, other) : null;
  const now = pair ?? (me && other && preview ? { a: me, b: other, next: preview } : null);
  if (!now) return null;
  const { a, b, next } = now;
  const to = SPECIES[next.speciesId];
  const met = g.book[to.id] !== undefined;
  const from = powerOf(a); const gain = powerOf(next) - from;
  const before = statsOf(a); const after = statsOf(next);
  const rows = [['Health', before.hp, after.hp], ['Attack', before.atk, after.atk], ['Defense', before.def, after.def], ['Speed', before.spd, after.spd]] as const;

  const go = (): void => {
    setPair(now); setPhase('glow'); sound('success');
    // Saved now, so closing the page mid-glow cannot lose anyone.
    g.combine(a.uid, b.uid);
    timer.current = setTimeout(() => { setPhase('done'); sound('levelup'); }, 2300);
  };
  const title = phase === 'done' ? (next.nickname === to.name ? to.name : `${next.nickname}, now ${to.name}`) : phase === 'glow' ? 'Catching up with itself' : `Combine two ${SPECIES[a.speciesId].name}`;

  return (
    <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => { if (e.key === 'Escape' && phase === 'choose') end(); }}
      className="absolute inset-0 z-50 flex flex-col text-center text-white outline-none" style={{ background: `radial-gradient(80% 46% at 50% 34%, color-mix(in srgb, ${TYPE_INFO[to.types[0]].tint} 62%, #5b3f8c), #3a2559 72%, #24163b)` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="scroll-soft flex min-h-0 flex-1 flex-col items-center overflow-x-hidden px-5 pb-3 pt-6 short:pt-3">
      <h1 aria-live="polite" className="relative z-10 text-balance text-[28px] leading-tight short:text-[23px]">{title}</h1>
      <p className="relative z-10 mt-1.5 max-w-80 text-balance text-[15px] font-semibold text-white/85 short:text-[13px]">{phase === 'done' ? to.description : phase === 'glow' ? 'Two hours, one creature.' : 'It was the same one all along, met at two different hours. Put them together and it grows.'}</p>

      <div className="relative my-auto w-[min(100%,36dvh)] shrink-0 py-2 short:w-[min(80%,30dvh)]">
        <motion.div aria-hidden="true" className="absolute -inset-[16%] [mask-image:radial-gradient(closest-side,#000_40%,transparent)]" animate={{ rotate: 360, scale: phase === 'glow' ? [1, 1.3, 1.05, 1.6] : 1, opacity: phase === 'choose' ? 0.35 : 0.9 }} transition={{ rotate: { duration: 40, repeat: Infinity, ease: 'linear' }, scale: { duration: 2.3 } }}><AssetImage kind="effects" id={EFFECTS.evolution.assetId} className="size-full" eager /></motion.div>
        <div className="relative aspect-square">
          {phase !== 'done' && [a, b].map((c, i) => (
            <motion.div key={c.uid} className="absolute bottom-[4%] w-[54%]" style={{ [i === 0 ? 'left' : 'right']: 0, filter: phase === 'glow' ? 'brightness(0) invert(1)' : 'none', transition: 'filter 600ms' }}
              animate={phase === 'glow' ? { x: i === 0 ? ['0%', '-8%', '43%'] : ['0%', '8%', '-43%'], scale: [1, 0.94, 1.12], opacity: [1, 1, 0] } : { x: '0%', scale: 1, opacity: 1 }} transition={{ duration: 2.2, times: [0, 0.35, 1], ease: 'easeInOut' }}>
              <CompanionSprite speciesId={c.speciesId} shiny={c.shiny} idle={phase === 'choose'} flip={i === 1} name={c.nickname} />
            </motion.div>))}
          {phase === 'choose' && <div className="absolute inset-x-[22%] top-0" style={met ? undefined : { filter: 'brightness(0) invert(.9)', opacity: 0.5 }}><CompanionSprite speciesId={to.id} plain name={met ? to.name : 'What they become'} /></div>}
          {phase !== 'choose' && <motion.div className="absolute inset-0" initial={{ scale: 0.3, opacity: 0 }} animate={phase === 'done' ? { scale: [0.72, 1.1, 1], opacity: 1 } : { scale: 0.7, opacity: [0, 0, 1] }} transition={{ duration: phase === 'done' ? 0.6 : 2.3, times: [0, 0.6, 1] }} style={{ filter: phase === 'glow' ? 'brightness(0) invert(1)' : 'none', transition: 'filter 400ms' }}><CompanionSprite speciesId={to.id} shiny={next.shiny && phase === 'done'} idle={phase === 'done'} /></motion.div>}
          {phase === 'done' && <Effect id="levelUp" className="-inset-[10%]" />}
        </div>
      </div>

      <div className="relative z-10 min-h-52 w-full max-w-92 short:min-h-40">
        {phase === 'glow' && <p className="pt-8 font-display text-lg">Hold steady.</p>}
        {phase !== 'glow' && <motion.div key={phase} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-card bg-cream p-3.5 text-ink shadow-lift">
          {phase === 'done' && <div className="mb-2.5 flex justify-center gap-2">{to.types.map((t) => <TypeBadge key={t} type={t} small />)}</div>}
          <p className="flex items-baseline justify-center gap-2 font-display text-[17px] font-bold">Power <span className="text-ink-soft">{from}</span><span className="text-3xl leading-none">{from + gain}</span><span className="text-mint-deep">+{Math.round((gain / from) * 100)}%</span></p>
          <dl className="mt-2.5 grid grid-cols-4 gap-1 border-t border-ink/10 pt-2.5">{rows.map(([l, x, y]) => <div key={l}><dt className="text-[13px] font-bold text-ink-soft">{l}</dt><dd className="m-0 font-display text-lg font-bold leading-tight">{Math.round(y)}<span className="block text-[13px] text-mint-deep">+{Math.max(0, Math.round(y) - Math.round(x))}</span></dd></div>)}</dl>
          {phase === 'choose' && partners.length > 1 && <div className="mt-3 border-t border-ink/10 pt-2.5 text-left"><p className="text-[14px] font-bold">Combine {a.nickname} with</p>
            <div role="radiogroup" aria-label={`Combine ${a.nickname} with`} className="no-bar -mx-1 mt-1.5 flex gap-2 overflow-x-auto p-1">{partners.map((p) => <button key={p.uid} type="button" role="radio" aria-checked={p.uid === b.uid} onClick={() => { sound('tap'); setPicked(p.uid); }} className={`relative flex min-h-12 shrink-0 items-center gap-2 rounded-pill bg-white py-1 pl-1.5 pr-3 text-left ${p.uid === b.uid ? 'ring-2 ring-plum' : 'ring-1 ring-ink/10'}`}><CompanionSprite speciesId={p.speciesId} shiny={p.shiny} plain className="w-10" /><span><b className="block text-[14px] leading-tight">{p.nickname}</b><span className="block text-[12px] font-semibold text-ink-soft">{about(p)}</span></span>{p.uid === b.uid && <Tick className="size-5" />}</button>)}</div></div>}
          {phase === 'choose' && <p className="mt-2.5 text-balance text-[13px] font-semibold text-ink-soft">{b.nickname} ({about(b)}) joins {a.nickname} for good. The higher level and the best stats are kept{a.shiny || b.shiny ? ', and so is the sparkle' : ''}.</p>}
        </motion.div>}
      </div>
      </div>
      <div className="mx-auto min-h-18 w-full max-w-102 px-5 pb-5 short:min-h-15 short:pb-2">
        {phase === 'choose' && <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2.5"><Button big onClick={end} className="whitespace-nowrap px-2 text-ink">Keep both</Button><Button tone="gold" big icon="sparkle" className="text-ink" onClick={go}>Combine</Button></div>}
        {phase === 'done' && <Button tone="gold" big className="w-full text-ink" onClick={end}>Welcome, {next.nickname}</Button>}
      </div>
    </motion.div>
  );
}
