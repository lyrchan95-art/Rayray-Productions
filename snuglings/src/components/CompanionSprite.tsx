import { motion } from 'framer-motion';
import { SPECIES } from '../data/companions';
import { EFFECTS, type EffectId } from '../data/ui';
import { faceId } from '../assets';
import type { Face, SpeciesId } from '../types';
import { AssetImage } from './AssetImage';

export function CompanionSprite({ speciesId, shiny = false, className = '', idle = false, napping = false, flip = false, face = null, name, plain = false }: { plain?: boolean; face?: Face | null; speciesId: SpeciesId; shiny?: boolean; className?: string; idle?: boolean; napping?: boolean; flip?: boolean; name?: string }) {
  const sp = SPECIES[speciesId];
  return (
    <div className={`relative aspect-square ${className}`} style={flip || sp.size !== 1 ? { transform: `scale(${flip ? -sp.size : sp.size}, ${sp.size})`, transformOrigin: '50% 92%' } : undefined}>
      <motion.div className="size-full origin-bottom" animate={napping ? { scaleY: [0.93, 0.96, 0.93], rotate: 0 } : idle ? { scaleY: [1, 1.018, 1], scaleX: [1, 0.992, 1] } : { scaleY: 1 }} transition={idle || napping ? { duration: napping ? 4 : 3.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}>
        <AssetImage kind="companions" id={faceId(speciesId, napping ? 'asleep' : face)} alt={name ?? sp.name} shiny={shiny} className="size-full object-contain" eager />
      </motion.div>
      {shiny && !plain && <motion.div className="pointer-events-none absolute inset-0" animate={{ rotate: [0, 8, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: EFFECTS.shiny.ms / 1000, repeat: Infinity }}><AssetImage kind="effects" id={EFFECTS.shiny.assetId} className="size-full" eager /></motion.div>}
    </div>
  );
}

const MOTION: Record<EffectId, { from: Record<string, number>; to: Record<string, number | number[]> }> = {
  heartBurst: { from: { y: 30, scale: 0.4, opacity: 0 }, to: { y: -50, scale: 1, opacity: [0, 1, 1, 0] } },
  zzz: { from: { y: 20, x: -10, opacity: 0 }, to: { y: -40, x: 14, opacity: [0, 1, 1, 0] } },
  levelUp: { from: { scale: 0.3, opacity: 0, rotate: 0 }, to: { scale: 1.25, opacity: [0, 1, 1, 0], rotate: 40 } },
  evolution: { from: { scale: 0.6, opacity: 0 }, to: { scale: [0.6, 1.3, 1, 1.6], opacity: [0, 1, 0.8, 1], rotate: 60 } },
  catchShake: { from: { scale: 0.3, opacity: 0 }, to: { scale: 1.25, opacity: [0, 1, 1, 0] } },
  hitFlash: { from: { scale: 0.6, opacity: 1 }, to: { scale: 1.05, opacity: [1, 1, 0] } },
  heal: { from: { y: 30, opacity: 0 }, to: { y: -40, opacity: [0, 1, 1, 0] } },
  shiny: { from: { opacity: 0, rotate: 0 }, to: { opacity: [0, 1, 0], rotate: 20 } },
};
/** Plays one effect once. Give it a new `key` to play it again. */
export function Effect({ id, className = 'inset-0' }: { id: EffectId; className?: string }) {
  const m = MOTION[id];
  return <motion.div aria-hidden="true" className={`pointer-events-none absolute z-20 ${className}`} initial={m.from} animate={m.to} transition={{ duration: Math.max(0.28, EFFECTS[id].ms / 1000), ease: 'easeOut' }}><AssetImage kind="effects" id={EFFECTS[id].assetId} className="size-full object-contain" eager /></motion.div>;
}
