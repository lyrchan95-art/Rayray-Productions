import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { BoxStyle, CustomSticker, Placement, Prefs, SavedBox, Sticker } from '../core/types'
import { adapt } from '../core/ready'
import { refit } from '../core/boxes'
import { autoPlace, snap } from '../core/geometry'
import { autoName } from '../core/recipe'
import { dayKey, nextStreak, peel, weeksSince, type Pack } from '../core/packs'
import { BY_ID, CUSTOM_SIZE, STARTER_BOX, STICKERS, baseSize, layoutOf } from '../data'
import { storage } from '../services'

const uid = () => Math.random().toString(36).slice(2, 10)
const DAY7 = 7 * 864e5
/** What undo restores. It carries the box's identity, so stepping back never leaves old food filed under another saved box. */
type Draft = Pick<State, 'items' | 'style' | 'boxId' | 'name' | 'remixOf'>
const draft = ({ items, style, boxId, name, remixOf }: State): Draft => ({ items, style, boxId, name, remixOf })

interface State {
  items: Placement[]; /** Which lunchbox is on the bench. */ style: BoxStyle; boxId: string | null; remixOf?: string; name: string
  past: Draft[]; future: Draft[]
  saved: SavedBox[]; plan: Record<string, string>; basket: string[]; /** Ticked groceries and the amount that was needed at the time; needing more unticks them. */ checked: Record<string, number>
  custom: CustomSticker[]; fridge: string[]; owned: string[]
  peels: number; installed: number; skipWeeks: number
  streak: { last: string; count: number }; votes: Record<string, string>; likes: string[]
  prefs: Prefs
  /** Gestures this person has already used, so each hint retires once it has done its job. */
  learned: Gesture[]
}
export type Gesture = 'add' | 'move' | 'twist'
/** `was` is the earlier version, present only when saving changed a box that already existed. */
interface Saved { box: SavedBox; was?: SavedBox }
interface Actions {
  learn(g: Gesture): void
  /** Move the lunch into another box, keeping all of it. */
  setStyle(to: BoxStyle): void
  add(sid: string, at?: { x: number; y: number }): string | null; place(sid: string): { id: string; over?: string } | null; toBack(id: string): void
  change(id: string, patch: Partial<Placement>, top?: boolean): boolean
  remove(id: string): void; duplicate(id: string): string | null; swap(id: string, sid: string): void
  undo(): void; redo(): void; clear(): void; rename(n: string): void
  fill(sids: string[]): void; load(b: SavedBox, remix?: boolean): number; save(): Saved | null; keepBoth(old: SavedBox): string; removeBox(id: string): void
  openPack(p: Pack): Sticker | null; pack(): void; vote(id: string): void
  set(p: Partial<State>): void; pref(p: Partial<Prefs>): void; addCustom(c: Omit<CustomSticker, 'id'>): void; removeCustom(id: string): () => void
}

const initial = (): State => ({
  items: STARTER_BOX, style: 'classic', boxId: null, name: '', past: [], future: [],
  saved: [], plan: {}, basket: [], checked: {}, custom: [], fridge: [],
  owned: [...STICKERS.filter(s => s.pack === 'starter').map(s => s.id), 'octopus'],
  peels: 3, installed: Date.now(), skipWeeks: 0, streak: { last: '', count: 0 }, votes: {}, likes: [], learned: [],
  prefs: { name: '', diet: 'any', allergies: [], budget: 8, goal: 'balanced', kitchen: 'full', plus: true },
})

const STARTER_IDS = new Set(STARTER_BOX.map(i => i.uid))
const sameFood = (a: Placement[], b: Placement[]) => a.length === b.length && a.every((i, n) => (['uid', 'sid', 'x', 'y', 'rot', 'scale'] as const).every(k => i[k] === b[n][k]))
/** "Salmon Rice Bento", then "Salmon Rice Bento 2". */
const freeName = (n: string, saved: SavedBox[], self?: string) => {
  const taken = new Set(saved.filter(b => b.id !== self).map(b => b.name))
  let out = n
  for (let k = 2; taken.has(out); k++) out = `${n} ${k}`
  return out
}

export const useStore = create<State & Actions>()(persist((set, get) => {
  const commit = (items: Placement[], id?: Partial<Omit<Draft, 'items'>>) => set(s => ({ ...id, items, past: [...s.past.slice(-39), draft(s)], future: [] }))
  const layout = () => layoutOf(get().style)
  /** The lunch as it was before trying on boxes, so browsing styles never wears it down. */
  let tried: { items: Placement[]; style: BoxStyle; shown: Placement[] } | null = null
  const blank = { boxId: null, name: '', remixOf: undefined }
  return {
    ...initial(),
    add(sid, at) {
      const s = sticker(sid)
      if (!s) return null
      const p = at ? snap({ ...at, sid, rot: 0, scale: 1 }, sizeOf(sid), layout()) : autoPlace(sid, s.cat, get().items, layout(), sizeOf)
      if (!p) return null
      const id = uid()
      commit([...get().items, { ...p, uid: id }])
      return id
    },
    /** Tap to add. Until a box is saved, the food it opened with is a placeholder: a tap replaces it instead of piling on top. */
    place(sid) {
      const s = sticker(sid), { items, boxId } = get()
      const old = s && !boxId && !items.some(i => STARTER_IDS.has(i.uid) && i.sid === sid) && items.find(i => STARTER_IDS.has(i.uid) && sticker(i.sid)?.cat === s.cat)
      const p = old && snap({ x: old.x, y: old.y, sid, rot: 0, scale: 1 }, sizeOf(sid), layout())
      if (!old || !p) { const id = get().add(sid); return id ? { id } : null }
      const id = uid()
      commit(items.map(i => (i === old ? { ...p, uid: id } : i)))
      return { id, over: sticker(old.sid)!.name }
    },
    toBack: id => commit([...get().items.filter(i => i.uid === id), ...get().items.filter(i => i.uid !== id)]),
    change(id, patch, top) {
      const cur = get().items.find(i => i.uid === id)
      if (!cur) return false
      const next = snap({ ...cur, ...patch, want: patch.scale == null ? cur.want : undefined }, sizeOf(cur.sid), layout())
      if (!next) return false
      const list = get().items
      if (sameFood([cur], [next as Placement]) && (!top || list.at(-1)!.uid === id)) return true // nothing moved, so nothing to undo
      commit(top ? [...get().items.filter(i => i.uid !== id), next] : get().items.map(i => (i.uid === id ? next : i)))
      return true
    },
    remove: id => commit(get().items.filter(i => i.uid !== id)),
    duplicate(id) {
      const c = get().items.find(i => i.uid === id)
      if (!c) return null
      const p = snap({ ...c, x: c.x + 0.45, y: c.y + 0.35 }, sizeOf(c.sid), layout())
      if (!p) return null
      const n = uid(); commit([...get().items, { ...p, uid: n }]); return n
    },
    swap(id, sid) {
      commit(get().items.map(i => (i.uid === id ? { ...(snap({ ...i, sid, scale: 1 }, sizeOf(sid), layout()) ?? i), sid } : i)))
    },
    undo: () => set(s => (s.past.length ? { ...s.past.at(-1)!, past: s.past.slice(0, -1), future: [draft(s), ...s.future] } : s)),
    redo: () => set(s => (s.future.length ? { ...s.future[0], future: s.future.slice(1), past: [...s.past, draft(s)] } : s)),
    learn: g => { if (!get().learned.includes(g)) set(s => ({ learned: [...s.learned, g] })) },
    setStyle(to) {
      const { items, style } = get()
      if (to === style) return
      const src = tried?.shown === items ? tried : { items, style }
      const shown = src.style === to ? src.items : refit(src.items, layoutOf(src.style), layoutOf(to), sizeOf)
      commit(shown, { style: to })
      tried = { items: src.items, style: src.style, shown }
    },
    clear: () => commit([], blank),
    fill(sids) {
      const items: Placement[] = []
      for (const sid of sids) { const s = sticker(sid); if (s) items.push({ ...autoPlace(sid, s.cat, items, layout(), sizeOf), uid: uid() }) }
      commit(items, blank)
    },
    rename: name => set({ name }),
    load(b, remix) {
      // your own saved box opens as you left it; anything borrowed is fitted to how you eat
      const { owned, prefs } = get(), fit = remix && !get().saved.some(x => x.id === b.id) ? adapt(b.items, sticker, STICKERS, owned, prefs, sizeOf, layoutOf(b.style)) : { items: b.items, changed: 0 }
      commit(remix ? fit.items.map(i => ({ ...i, uid: uid() })) : b.items, { style: b.style ?? 'classic', boxId: remix ? null : b.id, name: fit.changed ? '' : b.name, remixOf: remix ? b.id : b.remixOf })
      return fit.changed
    },
    save() {
      const s = get()
      if (!s.items.length) return null
      const open = s.saved.find(b => b.id === s.boxId)
      if (open && (open.style ?? 'classic') === s.style && sameFood(open.items, s.items)) return { box: open }
      // nothing left of the saved box means this is a new lunch, not an edit of the old one
      const old = open && open.items.some(i => s.items.some(j => j.uid === i.uid)) ? open : undefined
      const typed = old && old.name !== freeName(autoName(old.items, sticker), s.saved, old.id)
      const name = typed ? old.name : freeName((!open && s.name) || autoName(s.items, sticker), s.saved, old?.id)
      const box: SavedBox = { id: old?.id ?? uid(), name, items: s.items, style: s.style, createdAt: old?.createdAt ?? Date.now(), remixOf: open && !old ? undefined : s.remixOf }
      // the steps that led to a first save belong to that box too, so undoing past it still edits the same box
      const link = (ds: Draft[]) => { const stop = ds.findIndex(d => d.boxId || !d.items.some(i => box.items.some(j => j.uid === i.uid))); return ds.map((d, n) => (stop < 0 || n < stop ? { ...d, boxId: box.id, name } : d)) }
      const steps = old ? {} : { past: link([...s.past].reverse()).reverse(), future: link(s.future) }
      set({ ...steps, saved: [box, ...s.saved.filter(b => b.id !== box.id)], boxId: box.id, name, peels: s.peels + (old ? 0 : 1) })
      return { box, was: old }
    },
    keepBoth(old) {
      const id = uid()
      set(s => {
        const name = (n: string) => freeName(n, s.saved.filter(b => b.id !== old.id).concat(old), id)
        return { saved: s.saved.flatMap(b => (b.id === old.id ? [{ ...b, id, name: name(b.name), createdAt: Date.now() }, old] : [b])), boxId: id, name: name(s.name) }
      })
      return id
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
    /** Takes it out of every box and every undo step. Returns a function that puts it all back. */
    removeCustom(id) {
      const { custom, items, saved, past, future } = get(), not = (x: Placement[]) => x.filter(i => i.sid !== id)
      set({ custom: custom.filter(c => c.id !== id), items: not(items), saved: saved.map(b => ({ ...b, items: not(b.items) })), past: past.map(d => ({ ...d, items: not(d.items) })), future: future.map(d => ({ ...d, items: not(d.items) })) })
      return () => set({ custom, items, saved, past, future })
    },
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
