import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CustomSticker, Placement, Prefs, SavedBox, Sticker } from '../core/types'
import { autoPlace, snap } from '../core/geometry'
import { autoName } from '../core/recipe'
import { dayKey, nextStreak, peel, weeksSince, type Pack } from '../core/packs'
import { BY_ID, CUSTOM_SIZE, LAYOUT, STARTER_BOX, STICKERS, baseSize } from '../data'
import { storage } from '../services'

const uid = () => Math.random().toString(36).slice(2, 10)
const DAY7 = 7 * 864e5

interface State {
  items: Placement[]; boxId: string | null; remixOf?: string; name: string
  past: Placement[][]; future: Placement[][]
  saved: SavedBox[]; plan: Record<string, string>; basket: string[]; checked: Record<string, boolean>
  custom: CustomSticker[]; fridge: string[]; owned: string[]
  peels: number; installed: number; skipWeeks: number
  streak: { last: string; count: number }; votes: Record<string, string>; likes: string[]
  prefs: Prefs
}
interface Actions {
  add(sid: string, at?: { x: number; y: number }): string | null
  change(id: string, patch: Partial<Placement>, top?: boolean): boolean
  remove(id: string): void; duplicate(id: string): string | null; swap(id: string, sid: string): void
  undo(): void; redo(): void; clear(): void; rename(n: string): void
  load(b: SavedBox, remix?: boolean): void; save(): SavedBox | null; removeBox(id: string): void
  openPack(p: Pack): Sticker | null; pack(): void; vote(id: string): void
  set(p: Partial<State>): void; pref(p: Partial<Prefs>): void; addCustom(c: Omit<CustomSticker, 'id'>): void
}

const initial = (): State => ({
  items: STARTER_BOX, boxId: null, name: '', past: [], future: [],
  saved: [], plan: {}, basket: [], checked: {}, custom: [], fridge: [],
  owned: [...STICKERS.filter(s => s.pack === 'starter').map(s => s.id), 'octopus'],
  peels: 3, installed: Date.now(), skipWeeks: 0, streak: { last: '', count: 0 }, votes: {}, likes: [],
  prefs: { name: '', diet: 'any', allergies: [], budget: 8, goal: 'balanced', kitchen: 'full', plus: true },
})

export const useStore = create<State & Actions>()(persist((set, get) => {
  const commit = (items: Placement[]) => set(s => ({ items, past: [...s.past.slice(-39), s.items], future: [] }))
  return {
    ...initial(),
    add(sid, at) {
      const s = sticker(sid)
      if (!s) return null
      const p = at ? snap({ ...at, sid, rot: 0, scale: 1 }, sizeOf(sid), LAYOUT) : autoPlace(sid, s.cat, get().items, LAYOUT, sizeOf)
      if (!p) return null
      const id = uid()
      commit([...get().items, { ...p, uid: id }])
      return id
    },
    change(id, patch, top) {
      const cur = get().items.find(i => i.uid === id)
      if (!cur) return false
      const next = snap({ ...cur, ...patch }, sizeOf(cur.sid), LAYOUT)
      if (!next) return false
      commit(top ? [...get().items.filter(i => i.uid !== id), next] : get().items.map(i => (i.uid === id ? next : i)))
      return true
    },
    remove: id => commit(get().items.filter(i => i.uid !== id)),
    duplicate(id) {
      const c = get().items.find(i => i.uid === id)
      if (!c) return null
      const p = snap({ ...c, x: c.x + 0.45, y: c.y + 0.35 }, sizeOf(c.sid), LAYOUT)
      if (!p) return null
      const n = uid(); commit([...get().items, { ...p, uid: n }]); return n
    },
    swap(id, sid) {
      commit(get().items.map(i => (i.uid === id ? { ...(snap({ ...i, sid, scale: 1 }, sizeOf(sid), LAYOUT) ?? i), sid } : i)))
    },
    undo: () => set(s => (s.past.length ? { items: s.past.at(-1)!, past: s.past.slice(0, -1), future: [s.items, ...s.future] } : s)),
    redo: () => set(s => (s.future.length ? { items: s.future[0], future: s.future.slice(1), past: [...s.past, s.items] } : s)),
    clear() { commit([]); set({ boxId: null, name: '', remixOf: undefined }) },
    rename: name => set({ name }),
    load(b, remix) {
      commit(b.items.map(i => ({ ...i, uid: uid() })))
      set({ boxId: remix ? null : b.id, name: remix ? '' : b.name, remixOf: remix ? b.id : b.remixOf })
    },
    save() {
      const s = get()
      if (!s.items.length) return null
      const old = s.saved.find(b => b.id === s.boxId)
      const box: SavedBox = { id: old?.id ?? uid(), name: s.name || autoName(s.items, sticker), items: s.items, createdAt: old?.createdAt ?? Date.now(), remixOf: s.remixOf }
      set({ saved: [box, ...s.saved.filter(b => b.id !== box.id)], boxId: box.id, peels: s.peels + (old ? 0 : 1) })
      return box
    },
    removeBox: id => set(s => ({
      saved: s.saved.filter(b => b.id !== id), basket: s.basket.filter(b => b !== id), boxId: s.boxId === id ? null : s.boxId,
      plan: Object.fromEntries(Object.entries(s.plan).filter(([, v]) => v !== id)),
    })),
    openPack(p) {
      const s = get()
      if (s.peels < 1 || (p.id === 'secret' ? !s.prefs.plus : week(s) < p.week)) return null
      const got = peel(p.id, s.owned, STICKERS)
      if (got) set({ owned: [...s.owned, got.id], peels: s.peels - 1 })
      return got
    },
    pack: () => set(s => ({ streak: nextStreak(s.streak, new Date()) })),
    vote: id => set(s => (s.votes[dayKey(new Date())] ? s : { votes: { ...s.votes, [dayKey(new Date())]: id }, peels: s.peels + 1 })),
    set: p => set(p),
    pref: p => set(s => ({ prefs: { ...s.prefs, ...p } })),
    addCustom: c => set(s => ({ custom: [{ ...c, id: `c_${uid()}` }, ...s.custom], fridge: [...new Set([...s.fridge, c.base])], owned: [...new Set([...s.owned, c.base])] })),
  }
}, {
  name: 'state', version: 1,
  storage: createJSONStorage(() => ({ getItem: storage.get, setItem: storage.set, removeItem: storage.remove })),
  // starter stickers added in later releases reach people who already have a saved library
  merge: (saved, fresh) => {
    const s = saved as Partial<State> | undefined
    return { ...fresh, ...s, owned: [...new Set([...fresh.owned, ...(s?.owned ?? [])])] }
  },
  partialize: ({ past: _p, future: _f, ...s }) => s as never,
}))

export const week = (s: Pick<State, 'installed' | 'skipWeeks'>) => weeksSince(s.installed, new Date(Date.now() + s.skipWeeks * DAY7)) 
/** Resolve a sticker id, including stickers cut from the user's own photos. */
export function sticker(sid: string): Sticker | undefined {
  const b = BY_ID.get(sid)
  if (b) return b
  const c = useStore.getState().custom.find(x => x.id === sid), base = c && BY_ID.get(c.base)
  return base ? { ...base, name: c.name } : undefined
}
export const sizeOf = (sid: string): [number, number] => (sid.startsWith('c_') ? CUSTOM_SIZE : baseSize(sid))
