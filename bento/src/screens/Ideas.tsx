import { ChevronLeft } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { adapt } from '../core/ready'
import { list, prepMinutes, totals } from '../core/nutrition'
import { PACKS } from '../core/packs'
import { READY, STICKERS, layoutOf } from '../data'
import { haptics } from '../services'
import { sizeOf, sticker, useStore } from '../store'
import { BoxView } from '../ui/BoxView'
import { Header, IconButton, money, toast } from '../ui/kit'

/** Ready-made boxes. Each card already shows the version this person would get. */
export default function Ideas() {
  const nav = useNavigate(), { prefs, owned } = useStore(), { load, undo } = useStore.getState()
  const boxes = useMemo(() => READY.map(b => {
    const fit = adapt(b.items, sticker, STICKERS, owned, prefs, sizeOf, layoutOf(b.style))
    const fresh = [...new Set(fit.items.map(i => i.sid))].filter(s => !owned.includes(s))
    const packs = list(fresh.map(s => PACKS.find(p => p.id === sticker(s)!.pack)?.name ?? 'Secret recipes'))
    return { ...b, items: fit.items, changed: fit.changed, fresh, packs }
  }).filter(b => !b.raw || b.items.every(i => sticker(i.sid)!.method === 'raw')).sort((a, b) => a.changed - b.changed), [prefs, owned])
  return (
    <div className="flex h-full flex-col">
      <Header title="Ready-made boxes" left={<IconButton aria-label="Back to builder" onClick={() => nav('/')}><ChevronLeft size={22} /></IconButton>} />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <p className="px-1 pb-3 text-[15px] text-soft">Tap one to open it in your builder. Stickers you haven't collected are yours to try inside the box.</p>
        <ul className="space-y-4">
          {boxes.map(b => (
            <li key={b.id}>
              <button onClick={() => { haptics.tap(); load(b, true); nav('/'); toast('Opened. Change anything', ['Undo', undo]) }} className="press block w-full overflow-hidden rounded-3xl bg-paper text-left shadow-soft">
                <BoxView items={b.items} box={b.style} scene="table" />
                <span className="block p-4 pt-3">
                  <b className="block text-[18px] leading-tight">{b.name}</b>
                  {!b.changed && <span className="block pt-0.5 text-[15px]">{b.note}</span>}
                  <span className="block pt-1.5 text-[14px] text-soft">{money(totals(b.items, sticker).cost)}, {prepMinutes(b.items, sticker)} min{prefs.plus && `, ${Math.round(totals(b.items, sticker).kcal)} kcal`}</span>
                  {b.changed > 0 && <span className="block pt-0.5 text-[14px] font-semibold">Fitted to how you eat</span>}
                  {b.fresh.length > 0 && <span className="block pt-0.5 text-[14px] text-soft">{b.fresh.length} to try from {b.packs}</span>}
                </span>
              </button>
            </li>))}
        </ul>
      </div>
    </div>
  )
}
