import type { Camera, Haptics, Sharing, Storage } from './types'

/* ---------- storage: IndexedDB, falling back to localStorage, then memory ---------- */
const mem = new Map<string, string>()
let dbp: Promise<IDBDatabase> | null = null
const db = () => (dbp ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('bento', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('kv')
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
}))
const tx = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const s = (await db()).transaction('kv', mode).objectStore('kv')
  return new Promise((ok, no) => { const r = f(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
}
export const storage: Storage = {
  async get(k) {
    try { return (await tx('readonly', s => s.get(k))) ?? null } catch { /* private mode */ }
    try { return localStorage.getItem(`bento:${k}`) } catch { return mem.get(k) ?? null }
  },
  async set(k, v) {
    try { await tx('readwrite', s => s.put(v, k)); return } catch { /* private mode */ }
    try { localStorage.setItem(`bento:${k}`, v) } catch { mem.set(k, v) }
  },
  async remove(k) {
    try { await tx('readwrite', s => s.delete(k)); return } catch { /* private mode */ }
    try { localStorage.removeItem(`bento:${k}`) } catch { mem.delete(k) }
  },
}

/* ---------- camera: file input, downscaled so photos stay small on device ---------- */
export const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = src
})
export const camera: Camera = {
  pick: source => new Promise(ok => {
    const i = document.createElement('input')
    i.type = 'file'; i.accept = 'image/*'
    if (source === 'camera') i.capture = 'environment'
    i.oncancel = () => ok(null)
    i.onchange = async () => {
      const f = i.files?.[0]
      if (!f) return ok(null)
      const url = URL.createObjectURL(f)
      try {
        const im = await loadImage(url), k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas')
        c.width = im.width * k; c.height = im.height * k
        c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height)
        ok(c.toDataURL('image/jpeg', 0.82))
      } catch { ok(null) } finally { URL.revokeObjectURL(url) }
    }
    i.click()
  }),
}

/* ---------- sharing ---------- */
export const sharing: Sharing = {
  async share({ title, text, image, filename }) {
    const file = new File([image], filename, { type: image.type })
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ title, text, files: [file] }); return 'shared' }
    } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled' }
    if (window.self !== window.top) return 'unavailable' // embedded previews block downloads
    const a = document.createElement('a')
    a.href = URL.createObjectURL(image); a.download = filename; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
    return 'saved'
  },
}

const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* unsupported */ } }
export const haptics: Haptics = { tap: () => buzz(6), snap: () => buzz([8, 24, 14]), success: () => buzz([12, 40, 12, 40, 24]) }
