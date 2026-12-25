import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { ZONE_BY_ID } from '../data/zones';
import { sound } from '../systems/sound';
import type { ZoneId } from '../types';
import { AssetImage } from './AssetImage';
import { ClockFace } from './ClockFace';
import { Button } from './ui';

export type Beat = { kind: 'hour' | 'zone'; zoneId: ZoneId };

/** A lost hour or a new zone gets the whole screen to itself, before the reward card. */
export function Milestone({ beat, found, onDone }: { beat: Beat; found: readonly ZoneId[]; onDone: () => void }) {
  const z = ZONE_BY_ID[beat.zoneId];
  const hour = beat.kind === 'hour';
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { panel.current?.focus({ preventScroll: true }); const t = setTimeout(() => sound(hour ? 'success' : 'levelup'), hour ? 1300 : 350); return () => clearTimeout(t); }, [hour]);
  const title = hour ? 'You found a lost hour!' : `${z.name} is open!`;
  return (
    <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="scroll-soft absolute inset-0 z-40 flex flex-col overflow-x-hidden bg-[linear-gradient(#fff0c9,#ffd9d2)] px-6 py-6 text-center outline-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="m-auto flex w-full max-w-88 flex-col items-center gap-3">
        {hour ? <ClockFace found={found} arriving={beat.zoneId} className="w-[min(78%,38dvh)]" />
          : <motion.div className="w-[min(78%,38dvh)]" initial={{ scale: 0.2, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.5 }}><AssetImage kind="zones" id={z.badgeAssetId} className="w-full" eager /></motion.div>}
        <h2 className="mt-3 text-[32px]">{title}</h2>
        {hour ? <><p className="font-display text-xl font-bold leading-tight">{z.keepsake.name}</p><p className="font-semibold text-ink-soft">{z.keepsake.story}</p><p className="text-[15px] font-bold">{found.length} of 5 hours are home.</p></>
          : <><p className="font-display text-xl font-bold leading-tight">{z.era}, Lv {z.minLevel}-{z.maxLevel}</p><p className="font-semibold text-ink-soft">{z.tagline}</p></>}
        <Button tone={hour ? 'gold' : 'coral'} big className="mt-2 w-full" onClick={onDone}>{hour ? 'Tick, tock' : 'I will visit soon'}</Button>
      </div>
    </motion.div>
  );
}
