import { ArrowRight, Check, Lightbulb, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { swaps } from '../core/swaps'
import { tips, totals } from '../core/nutrition'
import type { Goal } from '../core/types'
import { STICKERS } from '../data'
import { sticker, useStore } from '../store'
import { BoxView, imgOf } from './BoxView'
import { Chip, Sheet, money, toast } from './kit'

const GOALS: [Exclude<Goal, 'balanced'>, string][] = [['protein', 'More protein'], ['sugar', 'Less sugar'], ['sodium', 'Lower sodium'], ['cost', 'Cheaper'], ['time', 'Faster']]
const ICON = { warn: TriangleAlert, good: Check, idea: Lightbulb }

export function SwapSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, style, owned, prefs, swap, undo } = useStore()
  const [goal, setGoal] = useState<Exclude<Goal, 'balanced'>>(prefs.goal === 'balanced' ? 'protein' : prefs.goal)
  const found = open ? swaps(items, sticker, STICKERS.filter(s => owned.includes(s.id)), goal, prefs) : []
  const t = totals(items, sticker)
  return (
    <Sheet open={open} onClose={onClose} title="Smart swaps">
      <div className="mx-auto w-3/5"><BoxView items={items} box={style} label="Your box right now" /></div>
      <p className="-mt-1 pb-3 text-center text-[15px] font-semibold tabular-nums">{Math.round(t.kcal)} kcal, {Math.round(t.protein)}g protein, {money(t.cost)}</p>
      <div className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 pb-3">{GOALS.map(([g, l]) => <Chip key={g} on={goal === g} onClick={() => setGoal(g)}>{l}</Chip>)}</div>
      <ul className="space-y-2">
        {found.map(s => (
          <li key={s.uid + s.to.id}>
            <button aria-label={`Swap ${s.from.name} for ${s.to.name}, ${s.label}`} onClick={() => { swap(s.uid, s.to.id); toast(`${s.to.name} is in`, ['Undo', undo]) }} className="press flex w-full items-center gap-2 rounded-2xl bg-paper p-2.5 pr-4 text-left shadow-soft">
              <img src={imgOf(s.from.id, true)} alt="" className="size-13 object-contain opacity-60" /><ArrowRight size={16} className="shrink-0 text-soft" /><img src={imgOf(s.to.id, true)} alt="" className="size-13 object-contain" />
              <span className="min-w-0 flex-1 pl-1"><b className="block truncate">{s.to.name}</b><span className="block truncate text-[15px] font-semibold text-leaf">{s.label}</span></span>
              <span className="shrink-0 text-[15px] font-bold">Swap</span>
            </button>
          </li>
        ))}
        {!found.length && <li className="rounded-2xl bg-oat p-4 text-soft">{items.length ? 'This box is already as good as your sticker library gets here. New packs open up more swaps.' : 'Add a few stickers first.'}</li>}
      </ul>
      {items.length > 0 && <>
        <h3 className="pb-2 pt-5 font-bold">Tips for you</h3>
        <ul className="space-y-2.5">{tips(items, sticker, prefs).map(x => { const I = ICON[x.tone]; return <li key={x.text} className="flex gap-3 text-[15px]"><I size={19} className={x.tone === 'warn' ? 'shrink-0 text-coral-ink' : x.tone === 'good' ? 'shrink-0 text-leaf' : 'shrink-0 text-soft'} />{x.text}</li> })}</ul>
      </>}
    </Sheet>
  )
}
