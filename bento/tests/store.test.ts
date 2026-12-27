import { beforeEach, describe, expect, it } from 'vitest'
import { FEED } from '../src/data'
import { useStore } from '../src/store'

const s = () => useStore.getState()
const sids = () => s().items.map(i => i.sid)
beforeEach(() => useStore.setState(useStore.getInitialState(), true))

describe('undo keeps food and box together', () => {
  it('never files the previous food under a saved box you opened', () => {
    const a = s().save()!.box; s().clear(); s().add('corn'); s().load(a); s().undo()
    expect(sids()).toEqual(['corn']); expect(s().boxId).toBeNull()
    s().save()
    expect(s().saved).toHaveLength(2); expect(s().saved.find(b => b.id === a.id)!.items).toHaveLength(a.items.length)
  })
  it('brings the name and identity back after clearing', () => {
    const a = s().save()!.box; s().load(a); s().clear(); s().undo()
    expect(s().boxId).toBe(a.id); expect(s().name).toBe(a.name)
    s().redo(); expect(s().items).toEqual([]); expect(s().boxId).toBeNull()
  })
  it('shuffles in one step', () => {
    const before = sids(); s().fill(['salmon', 'rice', 'egg']); expect(sids()).toHaveLength(3); s().undo(); expect(sids()).toEqual(before)
  })
})
it('fits borrowed boxes to the diet but opens your own untouched', () => {
  const mine = s().save()!.box; s().pref({ diet: 'vegan' })
  expect(s().load(FEED[0], true)).toBeGreaterThan(0)
  expect(s().load(mine, true)).toBe(0); expect(sids()).toEqual(mine.items.map(i => i.sid))
})

describe('saving', () => {
  it('keeps the old box when a new lunch replaces everything in it', () => {
    const a = s().save()!.box
    for (const i of [...s().items]) s().remove(i.uid)
    s().add('avocado'); const r = s().save()!
    expect(r.was).toBeUndefined(); expect(r.box.id).not.toBe(a.id); expect(r.box.name).toBe('Avocado Bento'); expect(s().saved).toHaveLength(2)
  })
  it('updates on small edits, renames to match, and can keep both', () => {
    const a = s().save()!.box; s().remove(s().items.find(i => i.sid === 'salmon')!.uid)
    const r = s().save()!
    expect(r.was!.id).toBe(a.id); expect(r.box.name).not.toContain('Salmon'); expect(s().saved).toHaveLength(1)
    const id = s().keepBoth(r.was!)
    expect(s().saved.map(b => b.id)).toEqual([id, a.id]); expect(s().boxId).toBe(id); expect(s().saved[1].items).toEqual(a.items)
  })
  it('respects a typed name and never repeats an automatic one', () => {
    const a = s().save()!.box
    useStore.setState(x => ({ saved: x.saved.map(b => ({ ...b, name: 'Monday fuel' })), name: 'Monday fuel' }))
    s().remove(s().items[0].uid); expect(s().save()!.box.name).toBe('Monday fuel')
    s().load(a, true); expect(s().save()!.box.name).toBe('Salmon Rice Bento')
    s().load(a, true); expect(s().save()!.box.name).toBe('Salmon Rice Bento 2')
  })
  it('does nothing when nothing changed', () => { const a = s().save()!.box; expect(s().save()).toEqual({ box: a }); expect(s().peels).toBe(4) })
})
describe('stickers', () => {
  it('get their size back after a stop in a small compartment', () => {
    const i = s().items.find(x => x.sid === 'salmon')!
    s().change(i.uid, { x: 0, y: 1.7 }); expect(s().items.find(x => x.uid === i.uid)!.scale).toBeLessThan(i.scale)
    s().change(i.uid, { x: i.x, y: i.y }); expect(s().items.find(x => x.uid === i.uid)!.scale).toBeCloseTo(i.scale)
  })
  it('taps replace starter food first, then add', () => {
    const n = s().items.length
    expect(s().place('teriyaki')!.over).toBe('Salmon fillet'); expect(s().place('soba')!.over).toBeTruthy(); expect(s().items).toHaveLength(n)
    expect(s().place('shrimp')!.over).toBeUndefined(); expect(s().items).toHaveLength(n + 1)
  })
})

it('drops a deleted sticker of your own from every undo step, and can bring it all back', () => {
  s().addCustom({ base: 'avocado', name: 'My avocado', img: 'x' }); const id = s().custom[0].id
  s().add(id); s().add('cucumber'); const back = s().removeCustom(id); s().undo()
  expect(sids()).not.toContain(id); back(); expect(sids()).toContain(id)
})
it('records no undo step when a sticker cannot move', () => {
  const i = s().items.at(-1)!; for (let k = 0; k < 40; k++) s().change(i.uid, { x: s().items.at(-1)!.x + 0.25 })
  expect(s().past.length).toBeLessThan(15)
})

it('undoing past the first save still edits the same box', () => {
  const lemon = s().items.find(i => i.sid === 'lemon')!.uid
  s().remove(lemon); const a = s().save()!.box; s().undo()
  expect(s().boxId).toBe(a.id); const r = s().save()!
  expect(r.box.id).toBe(a.id); expect(s().saved).toHaveLength(1); expect(s().peels).toBe(4)
})
it('does not link unrelated earlier boxes to a first save', () => {
  s().clear(); s().add('corn'); const a = s().save()!.box; s().undo(); expect(s().items).toEqual([]); s().undo()
  expect(sids()).toContain('salmon'); expect(s().boxId).not.toBe(a.id)
})
it('tapping a food the starter box already has adds it and removes nothing', () => {
  const n = s().items.length; expect(s().place('salmon')!.over).toBeUndefined(); expect(s().items).toHaveLength(n + 1)
})
it('keeps the name of a ready-made box unless it had to change', () => {
  s().load(FEED[0], true); expect(s().save()!.box.name).toBe(FEED[0].name)
  s().pref({ diet: 'vegan' }); s().load(FEED[0], true); expect(s().name).toBe('')
})

describe('changing lunchbox', () => {
  it('trying on every box and coming back leaves the lunch exactly as it was', () => {
    const before = s().items
    for (const b of ['cedar', 'kitty', 'lacquer', 'classic'] as const) s().setStyle(b)
    expect(s().items).toEqual(before); expect(s().style).toBe('classic')
  })
  it('undo brings back the box and the food together', () => {
    const before = s().items; s().setStyle('tin'); s().undo(); expect(s().style).toBe('classic'); expect(s().items).toEqual(before)
    s().redo(); expect(s().style).toBe('tin')
  })
  it('saves the style, updates the same box when only the style changes, and reopens in it', () => {
    const a = s().save()!.box; s().setStyle('kitty'); const r = s().save()!
    expect(r.was?.id).toBe(a.id); expect(r.box.style).toBe('kitty'); expect(s().saved).toHaveLength(1)
    s().clear(); s().setStyle('tin'); s().load(r.box); expect(s().style).toBe('kitty'); expect(s().items).toEqual(r.box.items)
  })
  it('opens boxes saved before styles existed in the classic box', () => {
    const { style: _, ...old } = s().save()!.box; s().setStyle('cedar'); s().load(old); expect(s().style).toBe('classic')
  })
})
