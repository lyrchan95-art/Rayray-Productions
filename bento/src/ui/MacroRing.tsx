import { motion } from 'framer-motion'
import type { Macros } from '../core/types'
import { macroColor } from '../design/tokens'

/** Share of energy from protein, carbs and fat. */
export function MacroRing({ m, size = 76 }: { m: Macros; size?: number }) {
  const v = [['protein', m.protein * 4], ['carbs', m.carbs * 4], ['fat', m.fat * 9]] as const, sum = v.reduce((n, x) => n + x[1], 0) || 1, C = 2 * Math.PI * 38
  let at = 0
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={v.map(([k, x]) => `${k} ${Math.round((x / sum) * 100)}%`).join(', ')} className="shrink-0 -rotate-90">
      {v.map(([k, x]) => { const len = (x / sum) * C, o = at; at += len; return <motion.circle key={k} cx="50" cy="50" r="38" fill="none" stroke={macroColor[k]} strokeWidth="17" initial={{ strokeDasharray: `0 ${C}` }} animate={{ strokeDasharray: `${Math.max(0, len - 2.5)} ${C}` }} transition={{ duration: 0.6, delay: 0.2 }} strokeDashoffset={-o} /> })}
    </svg>
  )
}
