import { memo, type ReactNode, type Ref } from 'react'
import type { BoxStyle, Placement } from '../core/types'
import { SCENES, foodUrl, sceneUrl, type SceneId } from '../data'
import { sizeOf, useStore } from '../store'

export const imgOf = (sid: string, cut = false) =>
  sid.startsWith('c_') ? useStore.getState().custom.find(c => c.id === sid)?.img ?? '' : foodUrl(sid, cut)

/** Percent-based position inside a scene, so one placement works at any size. */
export function place(p: Pick<Placement, 'sid' | 'x' | 'y' | 'scale'>, scene: SceneId) {
  const s = SCENES[scene], [w, h] = sizeOf(p.sid)
  return {
    left: `${(s.ox + p.x * s.unit) * 100}%`, top: `${(s.oy + p.y * s.unit * s.aspect) * 100}%`,
    width: `${w * s.unit * p.scale * 100}%`, height: `${h * s.unit * s.aspect * p.scale * 100}%`,
  }
}

interface Props { items: Placement[]; scene?: SceneId; box?: BoxStyle; cut?: boolean; children?: ReactNode; className?: string; label?: string; ref?: Ref<HTMLDivElement> }
export const BoxView = memo(function BoxView({ items, scene = 'box', box, cut, children, className = '', label, ref }: Props) {
  return (
    <div ref={ref} role={label ? 'img' : undefined} aria-label={label} className={`relative w-full ${className}`} style={{ aspectRatio: SCENES[scene].aspect }}>
      <img src={sceneUrl(scene, box)} alt="" draggable={false} className="absolute inset-0 size-full select-none" />
      {items.map(p => (
        <div key={p.uid} className="absolute" style={{ ...place(p, scene), transform: `translate(-50%,-50%) rotate(${p.rot}deg)` }}>
          <img src={imgOf(p.sid, cut)} alt="" draggable={false} className="size-full select-none" />
        </div>
      ))}
      {children}
    </div>
  )
})
