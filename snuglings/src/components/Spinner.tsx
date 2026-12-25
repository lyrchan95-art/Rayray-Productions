import { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../assets';
import { SPIN } from '../data/ui';
import type { SpeciesId } from '../types';
import { CompanionSprite } from './CompanionSprite';

const STEP = 360 / SPIN.frames;
/** Pixels of drag for one full turn. */
const TURN = 300;
const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A companion you can turn all the way round: drag it, flick it, or use the arrow keys. */
export function Spinner({ speciesId, shiny, name, className = '' }: { speciesId: SpeciesId; shiny: boolean; name: string; className?: string }) {
  const url = assetUrl('spins', speciesId);
  const [ready, setReady] = useState(false);
  const [angle, setAngle] = useState(0);
  const at = useRef(0);
  const speed = useRef(0);
  const drag = useRef<{ x: number; t: number } | null>(null);
  const frame = useRef(0);

  const turnTo = (deg: number) => { at.current = deg; setAngle(deg); };
  const stop = () => cancelAnimationFrame(frame.current);
  /** Lets go of a flick and slows down on its own. */
  const coast = () => {
    stop();
    if (calm()) return;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(40, t - last); last = t;
      turnTo(at.current + speed.current * dt);
      speed.current *= 0.996 ** dt;
      if (Math.abs(speed.current) > 0.012) frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    at.current = 0; setAngle(0); setReady(false);
    if (!url) return;
    let live = true;
    const img = new Image();
    img.src = url;
    // One slow turn on arrival shows that it can be turned.
    img.decode().then(() => {
      if (!live) return;
      setReady(true);
      if (calm()) return;
      const start = performance.now();
      const intro = (t: number) => { const p = Math.min(1, (t - start) / 2600); turnTo(360 * (1 - (1 - p) ** 3)); if (p < 1) frame.current = requestAnimationFrame(intro); else turnTo(0); };
      frame.current = requestAnimationFrame(intro);
    }, () => undefined);
    return () => { live = false; stop(); };
  }, [url]);

  if (!url) return <CompanionSprite speciesId={speciesId} shiny={shiny} name={name} idle className={className} />;
  const deg = ((Math.round(angle) % 360) + 360) % 360;
  const n = Math.round(deg / STEP) % SPIN.frames;
  const side = deg < 45 || deg >= 315 ? 'front' : deg < 135 ? 'left side' : deg < 225 ? 'back' : 'right side';
  return (
    <div
      role="slider" tabIndex={0} aria-label={`Turn ${name}`} aria-valuemin={0} aria-valuemax={359} aria-valuenow={deg} aria-valuetext={`${deg} degrees, ${side}`}
      className={`relative aspect-square cursor-grab touch-pan-y select-none rounded-card active:cursor-grabbing ${className}`}
      onKeyDown={(e) => { const by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? STEP : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -STEP : 0; if (by !== 0) { e.preventDefault(); stop(); turnTo(at.current + by); } else if (e.key === 'Home') { e.preventDefault(); stop(); turnTo(0); } }}
      onPointerDown={(e) => { stop(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, t: performance.now() }; speed.current = 0; }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; const t = performance.now(); const by = ((e.clientX - d.x) * 360) / TURN; speed.current = by / Math.max(8, t - d.t); drag.current = { x: e.clientX, t }; turnTo(at.current + by); }}
      onPointerUp={() => { if (drag.current && performance.now() - drag.current.t < 80) coast(); drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      {ready ? <div aria-hidden="true" className="size-full" style={{ backgroundImage: `url("${url}")`, backgroundSize: `${SPIN.across * 100}% ${SPIN.down * 100}%`, backgroundPosition: `${((n % SPIN.across) / (SPIN.across - 1)) * 100}% ${(Math.floor(n / SPIN.across) / (SPIN.down - 1)) * 100}%`, filter: shiny ? 'hue-rotate(45deg) saturate(1.4)' : undefined }} />
        : <CompanionSprite speciesId={speciesId} shiny={shiny} plain />}
    </div>
  );
}
