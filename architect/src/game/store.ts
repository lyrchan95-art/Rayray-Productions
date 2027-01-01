import { create } from 'zustand'
import { DEFAULT_PLAN, snap, type Plan, type PieceId } from './layout'
import type { Report, Route } from './rules'

export type Phase = 'loading' | 'title' | 'architect' | 'dive' | 'street' | 'collapse' | 'report' | 'margin'
export type Place = 'city' | 'passage' | 'stair' | 'archive' | 'margin'
export type Quality = 'high' | 'medium' | 'low'

interface S {
  phase: Phase; place: Place; progress: number; quality: Quality
  plan: Plan; selected: PieceId | null; preview: number
  prompt: string | null; line: string | null; objective: string
  folded: boolean; gravity: boolean; vision: boolean
  /** HUD copies of the sim, refreshed a few times a second, never per frame. */
  suspicion: number; instability: number; composure: number; bells: number; left: number
  ticket: boolean; route: Route | null; report: Report | null; failure: string; muted: boolean; paused: boolean; fade: boolean
  set: (p: Partial<S>) => void
  movePiece: (id: PieceId, x: number, z: number) => void
  rotatePiece: (id: PieceId) => void
}
const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
const saved = () => { try { return localStorage.getItem('architect-detail') } catch { return null } }
const asked = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('q') ?? saved() : null
const q = asked === 'low' || asked === 'medium' || asked === 'high' ? asked : null
/** Textures and shadow maps are sized at load, so a new level of detail needs a fresh sheet. */
export function setDetail(v: Quality) { try { localStorage.setItem('architect-detail', v); if (!new URLSearchParams(location.search).has('q')) { location.reload(); return } } catch { /* private window */ } const u = new URL(location.href); u.searchParams.set('q', v); location.replace(u) }

export const useGame = create<S>((set, get) => ({
  phase: 'loading', place: 'city', progress: 0, quality: q ?? (touch ? 'low' : 'medium'),
  plan: structuredClone(DEFAULT_PLAN), selected: null, preview: 0,
  prompt: null, line: null, objective: '', folded: false, gravity: false, vision: false,
  suspicion: 0, instability: 0, composure: 100, bells: 0, left: 0,
  ticket: false, route: null, report: null, failure: '', muted: false, paused: false, fade: false,
  set: p => set(p),
  movePiece: (id, x, z) => {
    const plan = { ...get().plan }
    plan[id] = snap(id, x, z, plan[id].rot, plan)
    // The stair gives way if the Archive takes its address.
    if (id === 'vault') plan.stair = snap('stair', plan.stair.x, plan.stair.z, 0, plan)
    set({ plan })
  },
  rotatePiece: id => {
    const plan = { ...get().plan }, p = plan[id]
    // Pieces that live in a façade turn to face the other side of the avenue.
    if (id === 'shortcut') plan[id] = snap(id, -p.x, p.z, 0, plan)
    else if (id === 'stair' || id === 'vault') plan[id] = snap(id, -p.x, p.z, 0, plan)
    else if (id === 'bridge') plan[id] = snap(id, -p.x, p.z, 0, plan)
    else plan[id] = { ...p, rot: (p.rot + 1) % 2 }
    if (id === 'vault') plan.stair = snap('stair', plan.stair.x, plan.stair.z, 0, plan)
    set({ plan })
  },
}))
export const isTouch = touch
