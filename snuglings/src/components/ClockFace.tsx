import { motion } from 'framer-motion';
import { ZONES } from '../data/zones';
import type { ZoneId } from '../types';
import { AssetImage } from './AssetImage';

/** The old clock's dial. Five hours, one from each age. `arriving` flies into its place. */
export function ClockFace({ found, arriving = null, className = '' }: { found: readonly ZoneId[]; arriving?: ZoneId | null; className?: string }) {
  const n = found.length;
  return (
    <div role="img" aria-label={`${n} of ${ZONES.length} hours found`} className={`relative aspect-square rounded-full border-6 border-[#c99070] bg-[#fff9f0] shadow-soft ${className}`}>
      {ZONES.map((z, i) => {
        const a = ((i * 72 - 90) * Math.PI) / 180;
        const isNew = z.id === arriving;
        const here = found.includes(z.id);
        return (
          <span key={z.id} className="absolute w-[27%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${50 + Math.cos(a) * 32}%`, top: `${50 + Math.sin(a) * 32}%` }}>
            <span className="block aspect-square rounded-full border-3 border-dashed border-ink/20" />
            {here && <motion.span className="absolute inset-0 block" initial={isNew ? { scale: 3.4, y: 260, rotate: -200, opacity: 0 } : false} animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }} transition={isNew ? { duration: 1.1, delay: 0.35, ease: [0.3, 1.3, 0.5, 1] } : { duration: 0 }}><AssetImage kind="zones" id={z.badgeAssetId} className="size-full" eager /></motion.span>}
          </span>);
      })}
      <motion.span className="absolute bottom-1/2 left-1/2 h-[20%] w-1.5 -translate-x-1/2 rounded-full bg-ink" style={{ originY: 1 }} initial={false} animate={{ rotate: n * 72 - 36 }} transition={{ delay: arriving ? 1.3 : 0, type: 'spring', bounce: 0.6 }} />
      <span className="absolute left-1/2 top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-deep" />
    </div>
  );
}
