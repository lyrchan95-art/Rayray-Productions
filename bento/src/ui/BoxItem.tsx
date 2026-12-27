import { animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { MAX_SCALE, MIN_SCALE, snap, wellAt } from '../core/geometry'
import type { Placement } from '../core/types'
import { SCENES, layoutOf } from '../data'
import { spring } from '../design/tokens'
import { haptics } from '../services'
import { sizeOf, sticker, useStore } from '../store'
import { imgOf, place } from './BoxView'

/** Screen offset a new sticker should fly in from, keyed by placement uid. */
export const flights = new Map<string, { x: number; y: number }>()
const S = SCENES.box

interface Props { item: Placement; selected: boolean; box: React.RefObject<HTMLDivElement | null>; onSelect: (id: string | null) => void; onDragging: (d: 'in' | 'out' | null) => void }

export function BoxItem({ item, selected, box, onSelect, onDragging }: Props) {
  const x = useMotionValue(0), y = useMotionValue(0), lift = useMotionValue(0), turn = useMotionValue(0), size = useMotionValue(1)
  const scale = useTransform([lift, size], ([l, s]: number[]) => (1 + l * 0.1) * s)
  const lean = useMotionValue(0)
  const rotate = useTransform([turn, lean], ([t, l]: number[]) => item.rot + t + l)
  const [held, setHeld] = useState(false)
  const g = useRef<{ px: number; py: number; moved: boolean; id: number; lastX: number } | null>(null)
  const change = useStore(s => s.change), remove = useStore(s => s.remove)
  const unit = () => box.current!.clientWidth * S.unit

  const settle = () => {
    animate(x, 0, spring.settle); animate(y, 0, spring.settle); animate(lean, 0, spring.settle)
    animate(lift, [null, -0.6, 0], { duration: 0.32, times: [0, 0.55, 1] })
  }
  useEffect(() => {
    const f = flights.get(item.uid)
    if (!f) return
    flights.delete(item.uid); x.set(f.x); y.set(f.y); lift.set(1); setHeld(true)
    settle(); const t = setTimeout(() => { setHeld(false); haptics.snap() }, 190)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line

  const down = (e: React.PointerEvent) => {
    if (e.button || g.current) return
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId)
    g.current = { px: e.clientX, py: e.clientY, moved: false, id: e.pointerId, lastX: e.clientX }
  }
  const outside = () => {
    const u = unit(), nx = item.x + x.get() / u, ny = item.y + y.get() / u
    return Math.abs(nx) > 6 || ny < -4.4 || ny > 4.6
  }
  const move = (e: React.PointerEvent) => {
    const d = g.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.px, dy = e.clientY - d.py
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    if (!d.moved) { d.moved = true; setHeld(true); onSelect(null); animate(lift, 1, spring.settle); haptics.tap() }
    x.set(dx); y.set(dy)
    lean.set(Math.max(-9, Math.min(9, lean.get() * 0.8 + (e.clientX - d.lastX) * 0.5))); d.lastX = e.clientX
    onDragging(outside() ? 'out' : 'in')
  }
  const up = (e: React.PointerEvent) => {
    const d = g.current
    if (!d || d.id !== e.pointerId) return
    g.current = null; onDragging(null)
    if (!d.moved) { haptics.tap(); onSelect(selected ? null : item.uid); return }
    if (e.type !== 'pointercancel' && outside()) { remove(item.uid); haptics.success(); return }
    const u = unit(), before = { x: item.x, y: item.y }
    if (e.type !== 'pointercancel' && change(item.uid, { x: item.x + x.get() / u, y: item.y + y.get() / u }, true)) {
      const now = useStore.getState().items.find(i => i.uid === item.uid)!
      x.set(x.get() - (now.x - before.x) * u); y.set(y.get() - (now.y - before.y) * u)
      haptics.snap()
    }
    if (e.type !== 'pointercancel') useStore.getState().learn('move')
    settle(); setTimeout(() => setHeld(false), 140)
  }

  /* corner handle: twist and resize in one gesture */
  const h = useRef<{ cx: number; cy: number; a: number; r: number } | null>(null)
  const hDown = (e: React.PointerEvent) => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId)
    const b = box.current!.getBoundingClientRect(), cx = b.left + (S.ox + item.x * S.unit) * b.width, cy = b.top + S.oy * b.height + item.y * S.unit * b.width
    h.current = { cx, cy, a: Math.atan2(e.clientY - cy, e.clientX - cx), r: Math.hypot(e.clientX - cx, e.clientY - cy) }
  }
  const hMove = (e: React.PointerEvent) => {
    const s = h.current
    if (!s) return
    let t = ((Math.atan2(e.clientY - s.cy, e.clientX - s.cx) - s.a) * 180) / Math.PI
    const near = Math.round((item.rot + t) / 45) * 45
    if (Math.abs(item.rot + t - near) < 5) t = near - item.rot // soft detent every 45°
    turn.set(t); size.set(Math.max(MIN_SCALE / item.scale, Math.min(MAX_SCALE / item.scale, Math.hypot(e.clientX - s.cx, e.clientY - s.cy) / s.r)))
  }
  const hUp = () => {
    if (!h.current) return
    h.current = null; useStore.getState().learn('twist')
    const u = unit(), b = item, rot = (item.rot + turn.get()) % 360
    change(item.uid, { rot, scale: item.scale * size.get() })
    const now = useStore.getState().items.find(i => i.uid === item.uid)!
    x.set((b.x - now.x) * u); y.set((b.y - now.y) * u); size.set((b.scale * size.get()) / now.scale); turn.set(0)
    animate(x, 0, spring.settle); animate(y, 0, spring.settle); animate(size, 1, spring.settle); haptics.snap()
  }

  const key = (e: React.KeyboardEvent) => {
    const layout = layoutOf(useStore.getState().style)
    const step = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.25], ArrowDown: [0, 0.25] }[e.key]
    if (step) {
      e.preventDefault()
      const to = (n: number) => ({ x: item.x + step[0] * n, y: item.y + step[1] * n }), near = snap({ ...item, ...to(1) }, sizeOf(item.sid), layout)
      let n = 1
      // against a wall: hop to the next compartment that way
      if (!near || Math.hypot(near.x - item.x, near.y - item.y) < 0.02) while (n < 40 && [item.well, -1].includes(wellAt(to(n).x, to(n).y, layout, 0.01))) n++
      if (n < 40) change(item.uid, to(n))
    }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(item.uid); onSelect(null) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(selected ? null : item.uid) }
  }
  const [w, hgt] = sizeOf(item.sid), custom = item.sid.startsWith('c_')

  return (
    <motion.div role="button" tabIndex={0} aria-label={`${sticker(item.sid)?.name ?? 'Sticker'}${selected ? ', selected' : ''}`} aria-pressed={selected}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      className="absolute cursor-grab touch-none rounded-lg active:cursor-grabbing" style={{ ...place(item, 'box'), x, y, rotate, scale, translateX: '-50%', translateY: '-50%', zIndex: held ? 30 : selected ? 20 : undefined }}
      transformTemplate={(_, t) => `translate(-50%,-50%) ${t.replace(/translate[XY]\(-50%\)\s?/g, '')}`}>
      <img src={imgOf(item.sid)} alt="" draggable={false} className="pointer-events-none size-full select-none" />
      {!custom && <img src={imgOf(item.sid, true)} alt="" draggable={false} className={`pointer-events-none absolute inset-0 size-full select-none transition-opacity duration-200 ${held ? 'opacity-100' : 'opacity-0'}`} />}
      {selected && !held && (
        <div className="pointer-events-none absolute border-2 border-dashed border-white [filter:drop-shadow(0_0_1.5px_rgba(31,29,27,.75))]" style={{ inset: `${(0.1 / hgt) * 100}% ${(0.1 / w) * 100}%` }}>
          {['-left-1.5 -top-1.5', '-right-1.5 -top-1.5', '-left-1.5 -bottom-1.5'].map(c => <i key={c} className={`absolute size-2.5 rounded-[3px] bg-paper ${c}`} />)}
          <span onPointerDown={hDown} onPointerMove={hMove} onPointerUp={hUp} onPointerCancel={hUp} className="pointer-events-auto absolute -bottom-[22px] -right-[22px] grid size-11 cursor-nwse-resize touch-none place-items-center">
            <i className="size-[18px] rounded-full border-[3px] border-coral bg-paper" />
          </span>
        </div>
      )}
    </motion.div>
  )
}
