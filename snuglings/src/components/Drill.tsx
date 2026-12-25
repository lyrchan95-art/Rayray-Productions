import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { DRILLS } from '../data/drills';
import { MOVES } from '../data/moves';
import { useGame, type TrainResult } from '../store/gameStore';
import { useUi } from '../store/uiStore';
import { isNapping, TRAIN_ENERGY } from '../systems/care';
import { sound } from '../systems/sound';
import { statsOf } from '../systems/training';
import type { Companion, StatId } from '../types';
import { Icon } from './AssetImage';
import { CompanionSprite, Effect } from './CompanionSprite';
import { Button, Sheet } from './ui';

interface GameProps { onHit: (good: boolean) => void; onDone: (score: number) => void }
const average = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const Pips = ({ total, done }: { total: number; done: readonly number[] }) => <div className="flex justify-center gap-1.5" role="img" aria-label={`${done.length} of ${total} done`}>{Array.from({ length: total }, (_, i) => { const v = done[i]; return <span key={i} className={`h-2 w-6 rounded-full ${v === undefined ? 'bg-ink/12' : v > 0.5 ? 'bg-mint-deep' : 'bg-coral-deep'}`} />; })}</div>;

/** Attack: stop the marker on the gold. */
function Strike({ onHit, onDone }: GameProps) {
  const ROUNDS = 3;
  const [scores, setScores] = useState<number[]>([]);
  const [held, setHeld] = useState(false);
  const marker = useRef<HTMLSpanElement>(null);
  const pos = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (held || scores.length >= ROUNDS) return;
    let frame = 0;
    const started = performance.now();
    const sweep = 2200 - scores.length * 350;
    const loop = (t: number) => { const p = ((t - started) % sweep) / sweep; pos.current = p < 0.5 ? p * 2 : 2 - p * 2; if (marker.current) marker.current.style.left = `${pos.current * 100}%`; frame = requestAnimationFrame(loop); };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [scores.length, held]);
  const swing = () => {
    if (held || scores.length >= ROUNDS) return;
    const score = Math.max(0, 1 - Math.abs(pos.current - 0.5) * 2.6);
    const all = [...scores, score];
    onHit(score > 0.5); setScores(all); setHeld(true);
    // The marker stays where it stopped, so the result is easy to believe.
    timer.current = setTimeout(() => { setHeld(false); if (all.length === ROUNDS) onDone(average(all)); }, 620);
  };
  return (
    <div className="space-y-4"><Pips total={ROUNDS} done={scores} />
      <div className="relative h-14 rounded-pill bg-lavender-soft"><span className="absolute inset-y-0 left-1/2 w-[30%] -translate-x-1/2 rounded-pill bg-coral-soft" /><span className="absolute inset-y-0 left-1/2 w-[11%] -translate-x-1/2 rounded-xl g-gold" /><span ref={marker} className="absolute -inset-y-1.5 w-2 -translate-x-1/2 rounded-full bg-ink shadow-lift" /></div>
      <Button tone="coral" big quiet icon="bout" className="min-h-16 w-full" onClick={swing}>Strike</Button></div>
  );
}

const SIDES = [{ id: 'left', label: 'Left', from: { x: -150, y: 0 }, turn: 0 }, { id: 'high', label: 'High', from: { x: 0, y: -120 }, turn: 90 }, { id: 'right', label: 'Right', from: { x: 150, y: 0 }, turn: 180 }] as const;
/** Defense: block the side the blow comes from. */
function Guard({ onHit, onDone }: GameProps) {
  const ROUNDS = 6;
  const [scores, setScores] = useState<number[]>([]);
  const [side, setSide] = useState<0 | 1 | 2 | null>(null);
  const [blocked, setBlocked] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef<number[]>([]);
  const open = useRef(false);
  const ms = (n: number) => 1250 - n * 90;
  const settle = (good: boolean) => {
    if (!open.current) return;
    open.current = false;
    if (timer.current) clearTimeout(timer.current);
    done.current = [...done.current, good ? 1 : 0];
    onHit(good); setBlocked(good); setScores(done.current);
    timer.current = setTimeout(() => { setSide(null); setBlocked(null); if (done.current.length === ROUNDS) onDone(average(done.current)); else ready.current(); }, 520);
  };
  const ready = useRef<() => void>(() => undefined);
  ready.current = () => { timer.current = setTimeout(() => { const pickSide = Math.floor(Math.random() * 3); setSide(pickSide === 0 ? 0 : pickSide === 1 ? 1 : 2); open.current = true; timer.current = setTimeout(() => settle(false), ms(done.current.length)); }, 420 + Math.random() * 500); };
  useEffect(() => { done.current = []; ready.current(); return () => { open.current = false; if (timer.current) clearTimeout(timer.current); }; }, []);
  const s = side === null ? null : SIDES[side];
  return (
    <div className="space-y-4"><Pips total={ROUNDS} done={scores} />
      <div className="relative grid h-32 place-items-center overflow-hidden rounded-card bg-mint-soft">
        <motion.span className="grid size-16 place-items-center rounded-full bg-white shadow-soft" animate={blocked === null ? { scale: 1 } : blocked ? { scale: [1, 1.2, 1] } : { x: [0, -7, 7, 0] }} transition={{ duration: 0.3 }}><Icon id="guard" className={`size-10 ${blocked === false ? 'text-coral-deep' : 'text-mint-deep'}`} /></motion.span>
        {s && blocked === null && <motion.span key={scores.length} className="absolute text-coral-deep" initial={{ ...s.from, opacity: 0.4 }} animate={{ x: s.from.x * 0.32, y: s.from.y * 0.42, opacity: 1 }} transition={{ duration: ms(scores.length) / 1000, ease: 'linear' }}><span className="block" style={{ rotate: `${s.turn}deg` }}><Icon id="evolution-arrow" className="size-12" /></span></motion.span>}
        <p className="sr-only" aria-live="assertive">{s && blocked === null ? s.label : ''}</p>
      </div>
      <div className="grid grid-cols-3 gap-2.5">{SIDES.map((x, i) => <Button key={x.id} tone="mint" big quiet className="min-h-16 px-2" onClick={() => { if (open.current) settle(side === i); }}>{x.label}</Button>)}</div></div>
  );
}

/** Speed: step on each lit stone. */
function Footwork({ onHit, onDone }: GameProps) {
  const STEPS = 10;
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState(4);
  const [wrong, setWrong] = useState<number | null>(null);
  const started = useRef(0);
  const slips = useRef(0);
  const tap = (i: number) => {
    if (step >= STEPS) return;
    if (i !== lit) { slips.current += 1; setWrong(i); onHit(false); return; }
    // The clock starts with your first step, so there is no rush to begin.
    if (step === 0) started.current = performance.now();
    setWrong(null);
    onHit(true);
    if (step + 1 === STEPS) { setStep(STEPS); const each = (performance.now() - started.current) / (STEPS - 1); onDone(Math.max(0, Math.min(1, 1.45 - each / 1000 - slips.current * 0.1))); return; }
    let next = Math.floor(Math.random() * 8);
    if (next >= i) next += 1;
    setLit(next); setStep(step + 1);
  };
  return (
    <div className="space-y-4"><div className="flex items-center gap-3 text-[14px] font-bold"><span className="tabular-nums">{step} of {STEPS}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10"><span className="block h-full rounded-full bg-sky-deep transition-[width] duration-100" style={{ width: `${(step / STEPS) * 100}%` }} /></span></div>
      <div className="mx-auto grid max-w-72 grid-cols-3 gap-2.5 short:max-w-56">{Array.from({ length: 9 }, (_, i) => { const on = i === lit && step < STEPS; return <button key={i} type="button" aria-label={on ? 'Lit stone' : `Stone ${i + 1}`} onPointerDown={(e) => { e.preventDefault(); tap(i); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } }} className={`grid aspect-[1.25] place-items-center rounded-pill transition-colors duration-75 ${on ? 'g-gold ring-2 ring-gold-deep' : wrong === i ? 'bg-coral-soft' : 'bg-sky-soft'}`}>{on && <Icon id="dash" className="size-8" />}</button>; })}</div></div>
  );
}

const GAMES: Record<StatId, (p: GameProps) => React.JSX.Element> = { atk: Strike, def: Guard, spd: Footwork };

export function Drill({ stat, companion, onClose }: { stat: StatId; companion: Companion; onClose: () => void }) {
  const g = useGame();
  const ui = useUi();
  const d = DRILLS[stat];
  const Game = GAMES[stat];
  const live = g.companions[companion.uid] ?? companion;
  const [phase, setPhase] = useState<'ready' | 'go'>('ready');
  const [before] = useState(() => ({ at: statsOf(live)[stat] }));
  const [from, setFrom] = useState(before.at);
  const [result, setResult] = useState<TrainResult | null>(null);
  const [good, setGood] = useState<{ n: number; ok: boolean } | null>(null);
  const tired = isNapping(live) || live.energy < TRAIN_ENERGY;
  const finish = (score: number) => {
    setFrom(statsOf(live)[stat]);
    const r = g.train(companion.uid, stat, score);
    if (!r.ok) { ui.toast(r.reason, 'oops'); onClose(); return; }
    setResult(r.result); sound(r.result.gain.toLevel > r.result.gain.fromLevel || r.result.gained > 0 ? 'levelup' : 'success');
  };
  const now = statsOf(live)[stat];
  return (
    <Sheet title={d.name} onClose={onClose}>
      <div className="flex flex-col gap-4 text-center">
        <div className="relative mx-auto w-36 short:w-24"><motion.div key={good?.n ?? 0} animate={good ? (good.ok ? { y: [0, -16, 0], scale: [1, 1.05, 1] } : { x: [0, -8, 8, 0] }) : {}} transition={{ duration: 0.28 }}><CompanionSprite speciesId={live.speciesId} shiny={live.shiny} idle face={good && !good.ok && !result ? 'hurt' : result ? 'happy' : null} /></motion.div>{result && result.gained > 0 && <Effect id="levelUp" className="-inset-4" />}</div>
        {result ? <>
          <div className="rounded-card bg-white p-4 shadow-soft">
            {result.gained > 0 ? <><p className="text-[15px] font-bold text-ink-soft">{d.stat}, for good</p><p className="flex items-center justify-center gap-3 font-display text-4xl font-bold"><span className="text-ink-soft">{from.toFixed(1)}</span><Icon id="evolution-arrow" className="size-7" />{now.toFixed(1)}</p><p className="mt-1 text-[14px] font-bold">{result.gained === 2 ? 'Clean work. 2 training points.' : 'Solid work. 1 training point.'}</p></>
              : <p className="text-[15px] font-bold leading-snug">{live.nickname} has no room for more {d.stat.toLowerCase()} right now, but still learned something.</p>}
            <p className="mt-1 text-[14px] font-semibold text-ink-soft">+{result.gain.gained} XP{result.gain.toLevel > result.gain.fromLevel ? `, now Lv ${result.gain.toLevel}` : ''}</p>
            {result.gain.learned.map((m) => <p key={m} className="mt-2 rounded-full bg-gold-soft px-4 py-1.5 text-[14px] font-bold">New move: {MOVES[m].name}</p>)}
          </div>
          <div className="grid grid-cols-2 gap-2.5"><Button big onClick={onClose}>Done</Button>{tired ? <Button tone="sky" big icon="rest" onClick={() => { g.restParty(); setResult(null); setGood(null); setPhase('ready'); }}>Rest, again</Button> : <Button tone="plum" big onClick={() => { setResult(null); setGood(null); setPhase('ready'); }}>Again</Button>}</div>
        </> : phase === 'ready' ? <><p className="text-balance text-[16px] font-semibold leading-snug">{d.how}</p><p className="text-[14px] font-bold text-ink-soft">Uses {TRAIN_ENERGY} energy. A clean run earns 2 points.</p><Button tone="plum" big className="w-full" onClick={() => setPhase('go')}>Start</Button></>
          : <Game onHit={(ok) => { sound(ok ? 'success' : 'thud'); setGood((x) => ({ n: (x?.n ?? 0) + 1, ok })); }} onDone={finish} />}
      </div>
    </Sheet>
  );
}
