import { useGame } from './store'
/** Keyboard, mouse and touch all write into this one object. */
export const input = { x: 0, y: 0, run: false, jump: false, dx: 0, dy: 0, zoom: 0, vision: false, keys: new Set<string>(), queue: [] as string[], stick: { x: 0, y: 0 } }
export const press = (k: string) => { input.queue.push(k) }
export function poll() {
  const k = input.keys, ax = (a: string[], b: string[]) => +a.some(v => k.has(v)) - +b.some(v => k.has(v))
  input.x = ax(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']) + input.stick.x; input.y = ax(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']) + input.stick.y
  const l = Math.hypot(input.x, input.y); if (l > 1) { input.x /= l; input.y /= l }
  input.run = k.has('ShiftLeft') || k.has('ShiftRight') || Math.hypot(input.stick.x, input.stick.y) > 0.92
}
export function bindInput(el: HTMLElement) {
  const inGame = () => ['street', 'collapse'].includes(useGame.getState().phase)
  const down = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && inGame()) e.preventDefault()
    if (!e.repeat) { input.keys.add(e.code); const m: Record<string, string> = { KeyE: 'interact', KeyF: 'fold', KeyG: 'gravity', KeyM: 'mirror', Space: 'jump', Escape: 'pause', KeyP: 'pause', KeyR: 'rotate' }; if (m[e.code]) press(m[e.code]) }
    if (e.code === 'Tab') input.vision = true
  }
  const up = (e: KeyboardEvent) => { input.keys.delete(e.code); if (e.code === 'Tab') input.vision = false }
  const blur = () => { input.keys.clear(); input.vision = false; input.stick.x = input.stick.y = 0 }
  const ptr = new Map<number, { x: number; y: number }>(); let pinch = 0, hold = 0
  const pd = (e: PointerEvent) => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture?.(e.pointerId); if (e.pointerType === 'touch' && ptr.size === 1 && inGame()) hold = window.setTimeout(() => { input.vision = true }, 520) }
  const pm = (e: PointerEvent) => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (Math.abs(dx) + Math.abs(dy) > 4 && !input.vision) clearTimeout(hold)
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) input.zoom += (pinch - d) * 0.012; pinch = d } else { input.dx += dx; input.dy += dy }
  }
  const pu = (e: PointerEvent) => { ptr.delete(e.pointerId); pinch = 0; clearTimeout(hold); if (e.pointerType === 'touch') input.vision = false }
  const wh = (e: WheelEvent) => { input.zoom += e.deltaY * 0.0022 }
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur); el.addEventListener('pointerdown', pd); el.addEventListener('pointermove', pm); el.addEventListener('pointerup', pu); el.addEventListener('pointercancel', pu); el.addEventListener('wheel', wh, { passive: true })
  return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); el.removeEventListener('pointerdown', pd); el.removeEventListener('pointermove', pm); el.removeEventListener('pointerup', pu); el.removeEventListener('pointercancel', pu); el.removeEventListener('wheel', wh) }
}
