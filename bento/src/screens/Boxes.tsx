import { Check, Copy, Plus, Repeat2, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { prepMinutes, totals } from '../core/nutrition'
import { DAYS } from '../core/packs'
import { groceries, qtyLabel } from '../core/recipe'
import type { SavedBox } from '../core/types'
import { sticker, useStore } from '../store'
import { BoxView } from '../ui/BoxView'
import { Button, Header, IconButton, Sheet, Squiggle, Tabs, cx, money, toast } from '../ui/kit'

type Tab = 'boxes' | 'week' | 'shop'

export default function Boxes() {
  const [q, setQ] = useSearchParams(), tab = (q.get('tab') as Tab) || 'boxes'
  return (
    <div className="flex h-full flex-col">
      <Header title="My Boxes" />
      <div className="px-4 pb-3"><Tabs<Tab> value={tab} onChange={t => setQ({ tab: t }, { replace: true })} tabs={[['boxes', 'Saved'], ['week', 'My week'], ['shop', 'Groceries']]} /></div>
      <div className="flex-1 overflow-y-auto px-4 pb-6">{tab === 'boxes' ? <Saved /> : tab === 'week' ? <Week /> : <Shop />}</div>
    </div>
  )
}

const line = (b: SavedBox, plus: boolean) => { const t = totals(b.items, sticker); return `${money(t.cost)}, ${prepMinutes(b.items, sticker)} min${plus ? `, ${Math.round(t.kcal)} kcal` : ''}` }

function Empty({ title, text, cta, onClick }: { title: string; text: string; cta: string; onClick: () => void }) {
  return <div className="flex flex-col items-center px-6 pt-8 text-center"><div className="w-3/4 -rotate-3"><BoxView items={[]} /></div><h2 className="mt-3 text-xl font-bold">{title}</h2><p className="mb-5 mt-1 text-soft">{text}</p><Button tone="coral" onClick={onClick}>{cta}</Button></div>
}

function Saved() {
  const nav = useNavigate(), { saved, prefs, removeBox, load, set } = useStore()
  if (!saved.length) return <Empty title="No boxes yet" text="Every box you make real gets kept here." cta="Design a box" onClick={() => nav('/')} />
  return (
    <ul className="space-y-4">
      {saved.map((b, i) => (
        <li key={b.id} className="rounded-3xl bg-paper p-2 pb-3 shadow-soft">
          <button onClick={() => nav(`/real/${b.id}`)} className="press block w-full text-left">
            <div className={cx('mx-auto w-[88%]', i % 2 ? 'rotate-1' : '-rotate-1')}><BoxView items={b.items} box={b.style} label={b.name} /></div>
            <span className="block px-3"><b className="text-[18px]">{b.name}</b><span className="block text-[15px] text-soft">{line(b, prefs.plus)}</span></span>
          </button>
          <div className="flex justify-end gap-2 px-3 pt-1">
            <IconButton aria-label={`Make a copy of ${b.name}`} className="!bg-oat !shadow-none" onClick={() => { load(b, true); nav('/'); toast('Copied to the builder') }}><Copy size={18} /></IconButton>
            <IconButton aria-label={`Delete ${b.name}`} className="!bg-oat !shadow-none" onClick={() => { const { saved: s, plan, basket, boxId } = useStore.getState(); removeBox(b.id); toast('Box deleted', ['Undo', () => set({ saved: s, plan, basket, boxId })]) }}><Trash2 size={18} /></IconButton>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Week() {
  const nav = useNavigate(), { saved, plan, prefs, set } = useStore(), [day, setDay] = useState<string | null>(null)
  const picks = DAYS.map(d => saved.find(b => b.id === plan[d])), n = picks.filter(Boolean).length
  const cost = picks.reduce((s, b) => s + (b ? totals(b.items, sticker).cost : 0), 0), today = (new Date().getDay() + 6) % 7
  if (!saved.length) return <Empty title="Plan starts with one box" text="Make a box real, then drop it on any day." cta="Design a box" onClick={() => nav('/')} />
  return (
    <>
      <p className="pb-1 text-[22px] font-bold leading-tight">{n ? `${n} lunch${n > 1 ? 'es' : ''} for ${money(cost)}` : 'Nothing planned yet'}</p><Squiggle className="h-3 w-32 text-coral" />
      <ul className="mt-3 divide-y divide-line">
        {DAYS.map((d, i) => { const b = picks[i]; return (
          <li key={d} className="flex items-center gap-3 py-2">
            <button onClick={() => (b ? nav(`/real/${b.id}`) : setDay(d))} className="press flex min-h-[72px] min-w-0 flex-1 items-center gap-3 text-left">
              {b ? <span className="w-[92px] shrink-0"><BoxView items={b.items} box={b.style} /></span> : <span className="grid h-[68px] w-[92px] shrink-0 place-items-center rounded-2xl border-2 border-dashed border-line text-soft"><Plus size={20} /></span>}
              <span className="min-w-0"><b className={cx(i === today && 'text-coral-ink')}>{d}{i === today && ', today'}</b><span className="block truncate text-[15px]">{b?.name}</span><span className="block truncate text-[14px] text-soft">{b ? line(b, prefs.plus) : 'Pick a box'}</span></span>
            </button>
            {b && <button aria-label={`Change ${d}`} className="press -mr-2 grid size-11 place-items-center text-soft" onClick={() => setDay(d)}><Repeat2 size={19} /></button>}
            {b && <button aria-label={`Clear ${d}`} className="press grid size-11 place-items-center text-soft" onClick={() => { const { [d]: _, ...rest } = plan; set({ plan: rest }) }}><X size={19} /></button>}
          </li>) })}
      </ul>
      <Sheet open={!!day} onClose={() => setDay(null)} title={`${day ?? ''}'s lunch`}>
        <ul className="grid grid-cols-2 gap-3">{saved.map(b => <li key={b.id}><button onClick={() => { set({ plan: { ...plan, [day!]: b.id } }); setDay(null) }} className="press w-full rounded-2xl bg-paper p-2 pb-3 text-left"><BoxView items={b.items} box={b.style} /><b className="block truncate px-1 text-[15px]">{b.name}</b></button></li>)}</ul>
      </Sheet>
    </>
  )
}

function Shop() {
  const nav = useNavigate(), { saved, plan, basket, fridge, checked, set } = useStore()
  const planned = Object.values(plan), ids = [...basket.filter(b => !planned.includes(b)), ...planned], boxes = ids.map(i => saved.find(b => b.id === i)).filter((b): b is SavedBox => !!b)
  const all = groceries(boxes.map(b => b.items), sticker, fridge)
  if (!all.length) return <Empty title="Your list is empty" text="Plan a week or turn on groceries for a box, and it fills itself in." cta="Plan my week" onClick={() => nav('/boxes?tab=week')} />
  const key = (g: { item: string; unit: string }) => `${g.item}|${g.unit}`, ticked = (g: { item: string; unit: string; qty: number }) => (checked[key(g)] ?? 0) >= g.qty, left = all.filter(g => !g.have && !ticked(g))
  return (
    <>
      <p className="text-[22px] font-bold leading-tight">{left.length ? `${left.length} things to get, about ${money(left.reduce((n, g) => n + g.cost, 0))}` : 'All done. Go cook.'}</p>
      <p className="pb-2 text-[15px] text-soft">For {boxes.length} box{boxes.length > 1 ? 'es' : ''}. Prices are estimates.</p>
      <ul className="divide-y divide-line">
        {all.map(g => { const on = g.have || ticked(g); return (
          <li key={key(g)}><button role="checkbox" aria-checked={on} disabled={g.have} onClick={() => set({ checked: { ...checked, [key(g)]: on ? 0 : g.qty } })} className="flex min-h-13 w-full items-center gap-3 text-left">
            <span className={cx('grid size-6 shrink-0 place-items-center rounded-lg border-2', on ? 'border-leaf bg-leaf text-white' : 'border-soft')}>{on && <Check size={16} strokeWidth={3} />}</span>
            <span className={cx('flex-1 font-semibold', on && 'text-soft line-through')}>{g.item}</span><span className="text-[15px] text-soft">{g.have ? 'In your fridge' : qtyLabel(g)}</span>
          </button></li>) })}
      </ul>
      {Object.values(checked).some(Boolean) && <Button tone="ghost" className="mt-4 w-full" onClick={() => set({ checked: {} })}>Untick everything</Button>}
    </>
  )
}
