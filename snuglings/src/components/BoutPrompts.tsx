import { motion } from 'framer-motion';
import { useEffect, useRef, type CSSProperties } from 'react';
import { REACTIONS } from '../data/tells';
import type { Manner, Talk } from '../data/rivals';
import { SIGNATURES } from '../data/signatures';
import { EFFECTS, TYPE_INFO } from '../data/ui';
import { FULL_SPARK, type Fighter, type Reaction, type Timing } from '../systems/battleEngine';
import { AssetImage, Icon } from './AssetImage';
import { CompanionSprite } from './CompanionSprite';

/** The moving ring meets the gold one this far through. */
const MEET = 0.74;
/** Taps before this are left over from choosing the move. */
const TOO_SOON = 0.22;
export function timingAt(p: number): Timing { const off = Math.abs(p - MEET); return off <= 0.075 ? 'perfect' : off <= 0.19 ? 'good' : 'plain'; }

/** Tap as the rings meet. Tapping anywhere on the scene works. */
export function StrikeRing({ ms, onStrike }: { ms: number; onStrike: (t: Timing) => void }) {
  const started = useRef(0);
  const done = useRef(false);
  const btn = useRef<HTMLButtonElement>(null);
  const settle = (t: Timing) => { if (done.current) return; done.current = true; onStrike(t); };
  const last = useRef(settle); last.current = settle;
  useEffect(() => {
    started.current = performance.now(); done.current = false; btn.current?.focus({ preventScroll: true });
    const t = setTimeout(() => last.current('plain'), ms);
    return () => clearTimeout(t);
  }, [ms]);
  const tap = () => { const p = (performance.now() - started.current) / ms; if (p >= TOO_SOON) settle(timingAt(p)); };
  return (
    <button ref={btn} type="button" aria-label="Strike" onPointerDown={(e) => { e.preventDefault(); tap(); }} onKeyDown={(e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(); } }} className="absolute inset-0 z-40 touch-manipulation outline-none focus-visible:outline-none" />
  );
}
/** What the strike looks like in the panel. The whole screen takes the tap. */
export const StrikePanel = () => (
  <div aria-hidden="true" className="absolute inset-0 z-20 rounded-t-sheet bg-cream p-4"><div className="g-coral grid h-full place-items-center rounded-card font-display text-ink shadow-soft"><span className="text-center"><span className="block text-[40px] font-extrabold leading-none short:text-[34px]">Strike</span><span className="mt-2 block font-body text-[15px] font-bold">Tap as the rings meet</span></span></div></div>
);
/** The gold ring stays still. The white one closes on it. */
export const RingMarks = ({ ms }: { ms: number }) => (
  <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 grid place-items-center">
    <span className="absolute size-[56%] rounded-full border-[7px] border-gold shadow-[0_0_0_2px_rgb(35_20_50/0.55),0_0_24px_rgb(255_210_122/0.9)]" />
    <span className="strike-ring absolute size-[56%] rounded-full border-[5px] border-white shadow-[0_0_0_2px_rgb(35_20_50/0.45)]" style={{ animationDuration: `${ms}ms` }} />
  </span>
);

/** Three ways to meet a blow. The words under each never change, so the reading is the skill, not remembering. */
export function AnswerPanel({ tell, ms, hint, onAnswer }: { tell: string; ms: number | null; hint: Reaction | null; onAnswer: (r: Reaction) => void }) {
  // A tap meant for the last button must not count as an answer, here or right after a bluff.
  const since = useRef(0);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { since.current = performance.now(); }, [tell]);
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, []);
  const answer = (r: Reaction) => { if (performance.now() - since.current > 280) onAnswer(r); };
  return (
    <div className="absolute inset-0 z-20 flex flex-col rounded-t-sheet bg-cream px-4 pb-4 pt-3" role="group" aria-label="Answer the blow">
      <p aria-live="assertive" className="flex min-h-12 items-center justify-center text-balance text-center font-display text-[19px] font-semibold leading-tight short:min-h-9 short:text-[17px]">{tell}</p>
      <div className="mx-auto mt-1 h-2 w-full overflow-hidden rounded-full bg-ink/10">{ms !== null && <span key={tell} className="countdown block h-full rounded-full bg-coral-deep" style={{ animationDuration: `${ms}ms` }} />}</div>
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-3 gap-2.5">
        {REACTIONS.map((r, i) => <button key={r.id} ref={i === 0 ? first : undefined} type="button" onPointerDown={(e) => { e.preventDefault(); answer(r.id); }} onClick={(e) => { if (e.detail === 0) answer(r.id); }} className={`press flex touch-manipulation flex-col items-center justify-center gap-1 rounded-card font-display ${r.tone} ${hint === r.id ? 'nudge ring-2 ring-ink' : ''}`}><Icon id={r.icon} className="size-9 short:size-7" /><span className="text-[19px] font-bold leading-none">{r.label}</span><span className="font-body text-[13px] font-bold leading-tight">{r.note}</span></button>)}
      </div>
    </div>
  );
}

/** A rival speaks up. What works depends on who they are. */
export function TalkPanel({ talk, onSay }: { talk: Talk; onSay: (m: Manner) => void }) {
  const lines: { id: Manner; text: string; quiet?: true }[] = [{ id: 'needle', text: talk.needle }, { id: 'charm', text: talk.charm }, { id: 'quiet', text: 'Say nothing', quiet: true }];
  const opened = useRef(0);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { opened.current = performance.now(); first.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="absolute inset-0 z-20 flex flex-col gap-2 rounded-t-sheet bg-cream px-4 pb-4 pt-3" role="group" aria-label="Your answer">
      <p className="text-center text-[14px] font-bold text-ink-soft">Say the right thing and they lose their nerve</p>
      {lines.map((l, i) => <button key={l.id} ref={i === 0 ? first : undefined} type="button" onClick={() => { if (performance.now() - opened.current > 350) onSay(l.id); }} className={`press flex min-h-0 flex-1 items-center rounded-pill px-4 text-left font-display text-[17px] font-semibold leading-tight short:text-[15px] ${l.quiet ? 'bg-lavender-soft' : 'bg-white shadow-soft'}`}>{l.quiet ? l.text : `“${l.text}”`}</button>)}
    </div>
  );
}

/** Fills as you fight well. Full, it becomes the button for the big one. */
export function SparkBar({ spark, fighter, disabled, onUse }: { spark: number; fighter: Fighter; disabled: boolean; onUse: () => void }) {
  const type = fighter.types[0] ?? 'light';
  if (spark >= FULL_SPARK) return (
    <button type="button" disabled={disabled} onClick={onUse} className="press nudge g-gold mb-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-pill font-display text-[17px] font-bold text-ink disabled:pointer-events-none short:mb-2 short:h-9 short:text-[15px]"><Icon id={TYPE_INFO[type].assetId} className="size-6" />Spark full. Use {SIGNATURES[type].name}</button>);
  return (
    <div className="mb-2.5 flex h-11 items-center gap-2.5 px-1 short:mb-2 short:h-9" role="meter" aria-label="Spark" aria-valuenow={spark} aria-valuemin={0} aria-valuemax={FULL_SPARK}>
      <Icon id="sparkle" className="size-6" /><span className="font-display text-[15px] font-semibold">Spark</span>
      <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink/10"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#ffd27a,#f0a42e)] transition-[width] duration-500" style={{ width: `${spark}%` }} /></span>
    </div>
  );
}

/** The lights go down, and it steps forward. */
export function CutIn({ fighter }: { fighter: Fighter }) {
  const type = fighter.types[0] ?? 'light';
  const tint = TYPE_INFO[type].tint;
  const vars: CSSProperties = { background: `linear-gradient(100deg, #1c1030 8%, color-mix(in srgb, ${tint} 55%, #4b2f7d) 55%, #1c1030)` };
  return (
    <motion.div className="pointer-events-none absolute inset-0 z-40 overflow-hidden bg-[#160c26]/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
      <motion.div className="absolute inset-x-[-10%] top-[20%] h-[58%] -rotate-6 overflow-hidden border-y-4 border-white/90" style={vars} initial={{ x: '-110%' }} animate={{ x: 0 }} transition={{ duration: 0.26, ease: 'easeOut' }}>
        <motion.div className="absolute -left-[4%] top-[-24%] aspect-square w-[78%] rotate-6" initial={{ x: -50, scale: 1.05 }} animate={{ x: 16, scale: 1.16 }} transition={{ duration: 1.6, ease: 'linear' }}><CompanionSprite speciesId={fighter.speciesId} shiny={fighter.shiny} plain /></motion.div>
        <div className="absolute right-[13%] top-1/2 w-[48%] -translate-y-1/2 rotate-6 text-right text-white [text-shadow:0_2px_10px_rgb(20_8_34/0.9)]"><p className="font-display text-[30px] font-extrabold leading-none short:text-[24px]">{SIGNATURES[type].name}</p><p className="mt-2 text-balance text-[15px] font-semibold leading-snug short:text-[13px]">{SIGNATURES[type].line}</p></div>
      </motion.div>
    </motion.div>
  );
}

export const Burst = () => <motion.div aria-hidden="true" className="pointer-events-none absolute -inset-[30%] z-10" initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }}><AssetImage kind="effects" id={EFFECTS.evolution.assetId} className="size-full" eager /></motion.div>;
