import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ChevronRight, Clock3, Copy, Eraser, Flame, Heart, LayoutTemplate, Lock, Redo2, Refrigerator, RotateCw, SendToBack, ShoppingCart, Sparkles, Trash2, Undo2, WandSparkles } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Category } from '../core/types'
import { allowed, prepMinutes, tips, totals, verdict } from '../core/nutrition'
import { liveStreak, weekday } from '../core/packs'
import { SCENES, STICKERS, sceneUrl } from '../data'
import { spring } from '../design/tokens'
import { haptics } from '../services'
import { sizeOf, sticker, useStore, type Gesture } from '../store'
import { BoxItem, flights } from '../ui/BoxItem'
import { BoxView, imgOf, place } from '../ui/BoxView'
import { IconButton, Logo, Squiggle, cx, money, toast } from '../ui/kit'
import { PlusSheet } from '../ui/PlusSheet'
import { StyleSheet } from '../ui/StyleSheet'
import { SwapSheet } from '../ui/SwapSheet'
import { useFit } from '../ui/useFit'

const CATS: [Category, string, string][] = [['mains', 'Mains', 'salmon'], ['protein', 'Protein', 'egg'], ['sides', 'Sides', 'broccoli'], ['fruits', 'Fruits', 'strawberry'], ['extras', 'Extras', 'bear'], ['sauces', 'Sauces', 'chili']]
const S = SCENES.box
const HINTS: [Gesture, string][] = [['add', 'Tap a sticker, or drag it up into the box'], ['move', 'Drag any food to move it, or out to remove it'], ['twist', 'Tap a food to twist or resize it']]

export default function Builder() {
  const nav = useNavigate()
  const { items, style, prefs, owned, custom, fridge, streak, past, future, name, saved, plan, learned } = useStore()
  const { add, place: place_, toBack, change, remove, duplicate, undo, redo, clear, save, keepBoth } = useStore.getState()
  const [cat, setCat] = useState<Category>('mains'), [sel, setSel] = useState<string | null>(null)
  const [drag, setDrag] = useState<'in' | 'out' | null>(null), [ghost, setGhost] = useState<{ sid: string; x: number; y: number } | null>(null)
  const [sheet, setSheet] = useState<'swap' | 'plus' | 'style' | null>(null), [fridgeOnly, setFridgeOnly] = useState(false)
  const box = useRef<HTMLDivElement>(null), [fitRef, width] = useFit(S.aspect)
  const t = totals(items, sticker), mood = verdict(items, sticker), days = liveStreak(streak, new Date())
  const today = saved.find(b => b.id === plan[weekday(new Date())])
  const hint = saved.length < 2 && items.length > 0 && HINTS.find(([g]) => !learned.includes(g))
  const chosen = items.find(i => i.uid === sel)
  const warn = tips(items, sticker, prefs).find(x => x.tone === 'warn')

  const tray = useMemo(() => {
    const mine = custom.filter(c => sticker(c.base)?.cat === cat).map(c => c.id)
    const lib = STICKERS.filter(s => s.cat === cat && owned.includes(s.id) && allowed(s, prefs) && (!fridgeOnly || fridge.includes(s.id))).map(s => s.id)
    return [...mine, ...lib]
  }, [cat, owned, custom, prefs, fridge, fridgeOnly])

  const missing = fridgeOnly ? [] : STICKERS.filter(s => s.cat === cat && s.pack !== 'secret' && !owned.includes(s.id) && allowed(s, prefs)).map(s => s.id)

  useEffect(() => { if (sel && !items.some(i => i.uid === sel)) setSel(null) }, [items, sel])

  /** Convert a screen point to box units. */
  const toBox = (cx_: number, cy: number) => {
    const b = box.current!.getBoundingClientRect(), u = b.width * S.unit
    return { x: (cx_ - b.left - S.ox * b.width) / u, y: (cy - b.top - S.oy * b.height) / u, u }
  }
  const drop = (sid: string, cx_: number, cy: number, tap: boolean) => {
    const p = toBox(cx_, cy), put = tap ? place_(sid) : null, id = tap ? put?.id : add(sid, p)
    if (!id) { if (!tap) toast('Drop it inside a compartment'); return }
    const now = useStore.getState().items.find(i => i.uid === id)!
    flights.set(id, { x: (p.x - now.x) * p.u, y: (p.y - now.y) * p.u })
    haptics.tap(); useStore.getState().learn('add')
    if (put?.over) toast(`Swapped out ${put.over.toLowerCase()}`, ['Undo', undo])
  }
  const makeReal = () => {
    toast('')
    const r = save()
    if (!r) return
    haptics.success(); nav(`/real/${r.box.id}`, { state: { reveal: true } })
    const was = r.was
    if (was) toast(`Updated ${r.box.name}`, ['Keep both', () => nav(`/real/${keepBoth(was)}`, { replace: true })])
  }

  return (
    <div className="flex h-full flex-col" onPointerDown={() => setSel(null)}>
      <header className="flex items-center gap-3 px-5 pt-3 short:pt-1.5">
        <div className="min-w-0 flex-1">
          <Logo className="text-[26px] leading-none" />
          {saved.length
            ? <button onClick={() => nav(today ? `/real/${today.id}` : '/boxes?tab=week')} className={`press -my-3 flex min-h-11 max-w-full items-center gap-1 text-[14px] text-soft ${today ? '' : 'short:hidden'}`}><span className="truncate">{today ? <>Today: <b className="text-ink">{today.name}</b></> : 'Nothing planned for today'}</span><ChevronRight size={15} className="shrink-0" /></button>
            : <p className="truncate text-[14px] text-soft short:hidden">{prefs.name ? `Hey ${prefs.name}, let's pack lunch` : "Let's pack today's lunch"}</p>}
        </div>
        <button onClick={() => nav('/profile')} aria-label={`${days} day packing streak`} className="press flex h-11 items-center gap-1.5 rounded-full bg-paper px-4 font-bold text-coral-ink shadow-soft"><Flame size={19} className="fill-coral text-coral" />{days}</button>
      </header>

      <div className="flex items-end justify-between gap-2 px-5 pt-2 short:pt-0.5">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[clamp(20px,6.4vw,25px)] font-bold leading-tight min-[480px]:text-[25px]">{name || 'Design your bento'}</h1>
          <Squiggle className="-mt-0.5 h-3 w-44 text-coral" />
        </div>
        <button onClick={() => setSheet(prefs.plus ? 'swap' : 'plus')} className="press min-h-[52px] shrink-0 whitespace-nowrap rounded-2xl bg-paper short:min-h-11 short:py-0.5 px-3.5 py-1.5 text-right shadow-soft">
          {prefs.plus
            ? <><b className="text-[19px] tabular-nums">{Math.round(t.kcal)}</b> <span className="text-[14px]">kcal</span><span className="flex items-center justify-end gap-1.5 text-[13px] text-soft"><i className="size-2 rounded-full bg-leaf" />{Math.round(t.protein)}g protein</span></>
            : <span className="flex items-center gap-2 text-[15px] font-semibold"><Lock size={16} />Calories</span>}
        </button>
      </div>

      <div ref={fitRef} className="relative mt-1 flex min-h-[120px] flex-1 items-center justify-center">
        <div ref={box} className="relative" style={{ width }}>
          <motion.div key={style} initial={{ scale: 0.95 }} animate={{ scale: 1 }} transition={spring.settle}><BoxView items={[]} box={style} /></motion.div>
          {items.map(i => <BoxItem key={i.uid} item={i} selected={sel === i.uid} box={box} onSelect={setSel} onDragging={setDrag} />)}
          {!items.length && <><p className="pointer-events-none absolute left-[24%] top-[24%] w-[25%] -rotate-3 rounded-lg bg-paper py-1 text-center font-hand text-[21px] leading-[22px] text-soft shadow-soft">Drag a sticker up here</p>
            <button onClick={() => { toast(''); nav('/ideas') }} className="press absolute left-1/2 top-[68%] flex h-11 -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-paper px-4 text-[15px] font-bold shadow-lift"><LayoutTemplate size={18} />Start from a ready-made box</button></>}
          <AnimatePresence>
            {chosen && !drag && (() => {
              const pos = place(chosen, 'box'), up = parseFloat(pos.top) - parseFloat(pos.height) / 2
              return (
                <motion.div key="bar" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.13 }} onPointerDown={e => e.stopPropagation()}
                  className="absolute z-40 flex rounded-2xl bg-paper px-1 shadow-lift" style={{ left: `clamp(4px, calc(${pos.left} - 114px), calc(100% - 232px))`, top: up > 16 ? `calc(${up}% - 46px)` : `calc(${parseFloat(pos.top) + parseFloat(pos.height) / 2}% + 14px)` }}>
                  {([['Rotate', RotateCw, () => change(chosen.uid, { rot: (chosen.rot + 45) % 360 })], ['Duplicate', Copy, () => setSel(duplicate(chosen.uid))], ['Send to back', SendToBack, () => { toBack(chosen.uid); setSel(null) }], ['Smart swap', WandSparkles, () => setSheet(prefs.plus ? 'swap' : 'plus')], ['Delete', Trash2, () => { remove(chosen.uid); toast('Sticker removed', ['Undo', undo]) }]] as const).map(([l, I, f]) =>
                    <button key={l} aria-label={l} onClick={() => { haptics.tap(); f() }} className="press grid size-11 place-items-center"><I size={20} /></button>)}
                </motion.div>)
            })()}
          </AnimatePresence>
        </div>
        <div role="status" className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-4">
          <AnimatePresence mode="wait">{hint && !drag && !ghost && <motion.p key={hint[0] + !!chosen} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.25 }} className="whitespace-nowrap rounded-full bg-butter px-4 py-1.5 text-center text-[14px] font-semibold shadow-soft">{hint[0] === 'twist' && chosen ? 'Pull the red dot' : hint[1]}</motion.p>}</AnimatePresence>
        </div>
        <AnimatePresence>{drag === 'out' && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute bottom-1 z-10 flex items-center gap-2 rounded-full bg-coral-ink px-4 py-2 text-[15px] font-bold text-white"><Trash2 size={17} />Let go to remove</motion.div>}</AnimatePresence>
      </div>

      <div className="flex items-center gap-1.5 px-4 pb-2">
        <IconButton aria-label="Undo" disabled={!past.length} onClick={undo}><Undo2 size={19} /></IconButton>
        <IconButton aria-label="Redo" disabled={!future.length} onClick={redo}><Redo2 size={19} /></IconButton>
        <IconButton aria-label="Empty the box" disabled={!items.length} onClick={() => { clear(); toast('Fresh box', ['Undo', undo]) }}><Eraser size={19} /></IconButton>
        <IconButton aria-label="Change lunchbox" onClick={() => setSheet('style')}><img src={sceneUrl('box', style)} alt="" className="w-8 max-w-none" /></IconButton>
        <span className="flex-1" />
        {prefs.plus && fridge.length > 0 && <button aria-pressed={fridgeOnly} aria-label="Only what's in my fridge" onClick={() => setFridgeOnly(!fridgeOnly)} className={cx('press grid size-11 place-items-center rounded-full shadow-soft', fridgeOnly ? 'bg-ink text-paper' : 'bg-paper')}><Refrigerator size={19} /></button>}
        <button onClick={() => setSheet(prefs.plus ? 'swap' : 'plus')} aria-label="Smart swaps" className="press flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-lilac px-4 text-[15px] font-bold"><WandSparkles size={18} className="max-[375px]:hidden" /><span className="min-[480px]:hidden">Swaps</span><span className="hidden min-[480px]:inline">Smart swaps</span></button>
      </div>

      <section aria-label="Sticker tray" className="rounded-t-[26px] bg-paper pt-2 shadow-tray" onPointerDown={e => e.stopPropagation()}>
        <div role="tablist" className="no-bar flex gap-1 overflow-x-auto px-3 pb-2">
          {CATS.map(([id, label, icon]) => (
            <button key={id} role="tab" aria-selected={cat === id} onClick={() => { haptics.tap(); setCat(id) }} className={cx('press flex h-[60px] short:h-[50px] min-w-[54px] flex-1 flex-col items-center justify-center rounded-2xl text-[13px] font-semibold transition-colors', cat === id ? 'bg-ink text-paper' : 'bg-oat')}>
              <img src={imgOf(icon, true)} alt="" className="h-8 w-11 object-contain short:h-6" />{label}
            </button>
          ))}
        </div>
        <Tray key={cat} sids={tray} missing={missing} onMissing={sid => nav(`/stickers?find=${sid}`)} onDrop={drop} onGhost={setGhost} empty={fridgeOnly ? "Nothing here from your fridge. Tap the fridge to see everything." : 'No stickers here fit the way you eat. Check your goals.'} />
        <div className="flex items-center gap-4 px-5 pb-2 text-[15px]">
          <span className="flex items-center gap-1.5"><Clock3 size={17} />{prepMinutes(items, sticker)} min prep</span>
          <span className="flex items-center gap-1.5"><ShoppingCart size={17} />{money(t.cost)}</span>
          <span className={cx('ml-auto flex items-center gap-1.5 truncate', warn && 'font-semibold text-coral-ink')}><Heart size={17} className={mood === 'Balanced' && !warn ? 'fill-coral text-coral' : ''} />{warn ? (warn.text.includes('allerg') ? 'Has allergens' : 'Not your diet') : mood}</span>
        </div>
        <div className="px-4 pb-2">
          <button onClick={makeReal} disabled={!items.length} className="press flex h-14 w-full short:h-12 items-center justify-center gap-2.5 rounded-2xl bg-coral text-[19px] font-bold text-white disabled:opacity-40"><Sparkles size={21} />Make it Real<ArrowRight size={21} /></button>
        </div>
      </section>

      {ghost && <img src={imgOf(ghost.sid, true)} alt="" className="pointer-events-none fixed z-[70]" style={{ width: sizeOf(ghost.sid)[0] * S.unit * width * 1.1, left: ghost.x, top: ghost.y, transform: 'translate(-50%,-50%) rotate(-4deg)' }} />}
      <SwapSheet open={sheet === 'swap'} onClose={() => setSheet(null)} />
      <StyleSheet open={sheet === 'style'} onClose={() => setSheet(null)} />
      <PlusSheet open={sheet === 'plus'} onClose={() => setSheet(null)} />
    </div>
  )
}

/** Sideways swipes scroll the tray; an upward pull peels a sticker off. */
function Tray({ sids, missing, onMissing, onDrop, onGhost, empty }: { sids: string[]; missing: string[]; onMissing: (sid: string) => void; empty: string; onDrop: (sid: string, x: number, y: number, tap: boolean) => void; onGhost: (g: { sid: string; x: number; y: number } | null) => void }) {
  const g = useRef<{ id: number; sid: string; x: number; y: number; on: boolean } | null>(null)
  if (!sids.length && !missing.length) return <p className="grid h-[158px] place-items-center px-10 text-center text-soft short:h-[78px]">{empty}</p>
  const tap = (sid: string, el: HTMLElement) => { const b = el.getBoundingClientRect(); onDrop(sid, b.left + b.width / 2, b.top + b.height / 2, true) }
  const LIFT = 34 // keep the sticker visible above the thumb
  return (
    <div className="no-bar grid auto-cols-[74px] grid-flow-col grid-rows-2 gap-2 overflow-x-auto px-3 pb-2.5 short:grid-rows-1">
      {sids.map(sid => (
        <motion.button key={sid} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} aria-label={`Add ${sticker(sid)?.name}`}
          onPointerDown={e => { if (!e.button && !g.current) g.current = { id: e.pointerId, sid, x: e.clientX, y: e.clientY, on: false } }}
          onPointerMove={e => {
            const d = g.current
            if (d?.id !== e.pointerId) return
            const dx = e.clientX - d.x, dy = e.clientY - d.y
            if (!d.on && (e.pointerType === 'mouse' ? Math.hypot(dx, dy) > 6 : -dy > 8 && -dy > Math.abs(dx) * 0.8)) { d.on = true; e.currentTarget.setPointerCapture(e.pointerId); haptics.tap() }
            if (d.on) onGhost({ sid, x: e.clientX, y: e.clientY - (e.pointerType === 'mouse' ? 0 : LIFT) })
          }}
          onPointerUp={e => {
            const d = g.current
            if (d?.id !== e.pointerId) return
            g.current = null
            if (d.on) { onDrop(sid, e.clientX, e.clientY - (e.pointerType === 'mouse' ? 0 : LIFT), false); onGhost(null) } else tap(sid, e.currentTarget)
          }}
          onPointerCancel={e => { if (g.current?.id !== e.pointerId) return; g.current = null; onGhost(null) }}
          onClick={e => { if (e.detail === 0) tap(sid, e.currentTarget) }} // keyboard only: browsers can drop the click that follows a touch drag
          className="press relative grid h-[70px] grid-cols-[100%] grid-rows-[100%] touch-pan-x select-none place-items-center rounded-2xl bg-cream p-1.5">
          <img src={imgOf(sid, true)} alt="" draggable={false} className="pointer-events-none size-full object-contain" />
        </motion.button>
      ))}
      {missing.map(sid => (
        <button key={sid} aria-label={`${sticker(sid)?.name}, find it in Sticker Packs`} onClick={() => onMissing(sid)} className="press relative grid h-[70px] grid-cols-[100%] grid-rows-[100%] place-items-center rounded-2xl border-2 border-dashed border-line p-1.5">
          <img src={imgOf(sid, true)} alt="" draggable={false} className="pointer-events-none size-full object-contain opacity-40 grayscale-[.8]" />
          <Lock size={13} className="absolute bottom-1.5 right-1.5 text-soft" />
        </button>
      ))}
    </div>
  )
}
