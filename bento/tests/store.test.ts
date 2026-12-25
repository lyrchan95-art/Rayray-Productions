import { beforeEach, describe, expect, it } from 'vitest'
import { FEED } from '../src/data'
import { useStore } from '../src/store'

const s = () => useStore.getState()
const sids = () => s().items.map(i => i.sid)
beforeEach(() => useStore.setState(useStore.getInitialState(), true))

describe('undo keeps food and box together', () => {
  it('never files the previous food under a saved box you opened', () => {
    const a = s().save()!; s().clear(); s().add('corn'); s().load(a); s().undo()
    expect(sids()).toEqual(['corn']); expect(s().boxId).toBeNull()
    s().save()
    expect(s().saved).toHaveLength(2); expect(s().saved.find(b => b.id === a.id)!.items).toHaveLength(a.items.length)
  })
  it('brings the name and identity back after clearing', () => {
    const a = s().save()!; s().load(a); s().clear(); s().undo()
    expect(s().boxId).toBe(a.id); expect(s().name).toBe(a.name)
    s().redo(); expect(s().items).toEqual([]); expect(s().boxId).toBeNull()
  })
  it('shuffles in one step', () => {
    const before = sids(); s().fill(['salmon', 'rice', 'egg']); expect(sids()).toHaveLength(3); s().undo(); expect(sids()).toEqual(before)
  })
})
it('fits borrowed boxes to the diet but opens your own untouched', () => {
  const mine = s().save()!; s().pref({ diet: 'vegan' })
  expect(s().load(FEED[0], true)).toBeGreaterThan(0)
  expect(s().load(mine, true)).toBe(0); expect(sids()).toEqual(mine.items.map(i => i.sid))
})
