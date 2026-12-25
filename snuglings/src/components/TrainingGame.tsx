import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useGame, type XpGain } from '../store/gameStore';
import { isNapping, TRAIN_ENERGY } from '../systems/care';
import { sound } from '../systems/sound';
import type { Companion } from '../types';
import { MOVES } from '../data/moves';
import { Icon } from './AssetImage';
import { CompanionSprite, Effect } from './CompanionSprite';
import { Button, Sheet } from './ui';

const ROUNDS = 3;
/** Stop the star in the middle, three times. Any result earns XP. */
export function TrainingGame({ companion, onClose }: { companion: Companion; onClose: () => void }) {
  const train = useGame((s) => s.train);
  const rest = useGame((s) => s.restParty);
  const [scores, setScores] = useState<number[]>([]);
  const [result, setResult] = useState<XpGain | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (hold.current) clearTimeout(hold.current); }, []);
  const marker = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const live = useGame((s) => s.companions[companion.uid]) ?? companion;
  const tired = result === null && (isNapping(live) || live.energy < TRAIN_ENERGY);

  useEffect(() => {
    if (result || tired || held) return;
    let frame = 0;
    const started = performance.now();
    const speed = 2300 - scores.length * 300;
    const loop = (t: number) => {
      const p = ((t - started) % speed) / speed;
      pos.current = p < 0.5 ? p * 2 : 2 - p * 2;
      if (marker.current) marker.current.style.left = `${pos.current * 100}%`;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [scores.length, result, tired, held]);

  const tap = () => {
    if (held) return;
    const score = Math.max(0, 1 - Math.abs(pos.current - 0.5) * 2.6);
    sound(score > 0.7 ? 'success' : 'thud');
    const next = [...scores, score];
    setScores(next);
    // The star stops where you tapped, so the word under it is easy to believe.
    setHeld(true);
    hold.current = setTimeout(() => { setHeld(false); if (next.length === ROUNDS) finish(next); }, 650);
  };
  const finish = (next: number[]) => {
    const r = train(companion.uid, next.reduce((a, b) => a + b, 0) / ROUNDS);
    if (r.ok) { setResult(r.gain); if (r.gain.toLevel > r.gain.fromLevel) sound('levelup'); } else setError(r.reason);
  };
  const again = () => { setScores([]); setResult(null); setError(null); };
  const word = (s: number) => (s > 0.8 ? 'Perfect!' : s > 0.5 ? 'Nice!' : 'Wobbly');
  const last = scores[scores.length - 1];

  return (
    <Sheet title="Training" onClose={onClose}>
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="relative mt-5 w-40"><motion.div key={scores.length} animate={scores.length ? { y: [0, -26, 0] } : {}} transition={{ duration: 0.4 }}><CompanionSprite speciesId={live.speciesId} shiny={live.shiny} idle face={(last ?? 0) > 0.5 ? 'happy' : null} /></motion.div>{result && result.toLevel > result.fromLevel && <Effect id="levelUp" className="-inset-4" />}</div>
        {tired ? (
          <><p className="font-bold">{live.nickname} is too sleepy to train.</p><Button tone="sky" big icon="rest" className="w-full" onClick={rest}>Rest together (free)</Button></>
        ) : result ? (
          <><p className="font-display text-2xl font-bold">+{result.gained} XP{result.toLevel > result.fromLevel ? `, now Lv ${result.toLevel}!` : ''}</p>
            {result.learned.map((m) => <p key={m} className="rounded-full bg-gold-soft px-4 py-1.5 font-bold">Learned {MOVES[m].name}{live.moves.includes(m) ? '!' : '. Choose moves in Party.'}</p>)}
            <div className="grid w-full grid-cols-2 gap-3"><Button big onClick={onClose}>Done</Button><Button tone="lavender" big icon="train" onClick={again}>Again</Button></div></>
        ) : (
          <><p className="font-bold" aria-live="polite">{error ?? (last === undefined ? 'Tap when the star is in the middle' : word(last))}</p>
            <div className="relative h-12 w-full rounded-full bg-lavender-soft"><div className="absolute inset-y-0 left-1/2 w-[24%] -translate-x-1/2 rounded-full bg-mint" /><div className="absolute inset-y-0 left-1/2 w-[8%] -translate-x-1/2 rounded-full bg-gold" /><div ref={marker} className="absolute top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 "><Icon id="star" className="size-full drop-shadow-[0_2px_0_rgb(74_53_90/0.5)]" /></div></div>
            <div className="flex gap-2" aria-label={`Round ${scores.length + 1} of ${ROUNDS}`}>{Array.from({ length: ROUNDS }, (_, i) => <span key={i} className={`size-4 rounded-full ${(scores[i] ?? 0) > 0.5 ? 'bg-mint-deep' : scores[i] !== undefined ? 'bg-coral' : 'bg-ink/15'}`} />)}</div>
            <Button tone="coral" big quiet className="w-full" onClick={tap}>Now!</Button></>
        )}
      </div>
    </Sheet>
  );
}
