import { describe, expect, it } from 'vitest'
import { MAX_SCALE, autoPlace, extents, snap, wellAt } from '../src/core/geometry'
import { allowed, prepMinutes, tips, totals, verdict } from '../src/core/nutrition'
import { PACKS, daysToFriday, dropFriday, liveStreak, nextStreak, peel, weeksSince } from '../src/core/packs'
import { autoName, groceries, qtyLabel, recipe } from '../src/core/recipe'
import { adapt } from '../src/core/ready'
import { colorGap, swaps } from '../src/core/swaps'
import type { Placement, Prefs } from '../src/core/types'
import { STYLES, refit } from '../src/core/boxes'
import { BY_ID, FEED, LAYOUT, layoutOf, READY, STARTER_BOX, STICKERS, baseSize } from '../src/data'

const get = (id: string) => BY_ID.get(id)
const put = (...ids: string[]): Placement[] => ids.map((sid, i) => ({ uid: `u${i}`, sid, x: 0, y: 0, rot: 0, scale: 1, well: 0 }))
const prefs: Prefs = { name: '', diet: 'any', allergies: [], budget: 8, goal: 'balanced', kitchen: 'full', plus: true }
const box = STARTER_BOX

describe('sticker data', () => {
  it('has calories that agree with its macros', () => {
    for (const s of STICKERS.filter(s => s.kcal > 25)) {
      const est = s.protein * 4 + s.carbs * 4 + s.fat * 9
      expect(Math.abs(est - s.kcal) / s.kcal, `${s.id}: ${s.kcal} vs ${est}`).toBeLessThan(0.15)
    }
  })
  it('has art for every sticker', () => { for (const s of STICKERS) expect(baseSize(s.id), s.id).not.toEqual([2.3, 2.3]) })
  it('only uses known stickers in the feed, inside their compartments', () => {
    for (const p of FEED) for (const i of p.items) {
      expect(get(i.sid), i.sid).toBeTruthy()
      expect(wellAt(i.x, i.y, LAYOUT), `${p.id} ${i.sid}`).toBe(i.well)
    }
  })
  it('never calls something vegan when it lists animal allergens', () => {
    for (const s of STICKERS.filter(s => s.diet === 'vegan')) expect(s.allergens.filter(a => ['egg', 'dairy', 'fish', 'shellfish'].includes(a)), s.id).toEqual([])
  })
})

it('flags allergens and diets that the ingredients give away', () => {
  const clue: [RegExp, string][] = [[/soy sauce|bread|panko|(?<!potato )noodle|spaghetti|gochujang|furikake|oats|multigrain|sausage|miso|fish cake|narutomaki/i, 'gluten'], [/\begg|mayo/i, 'egg'], [/cheese|(?<!plant |nut )butter|whey|yogh?urt|\bmilk/i, 'dairy'], [/soy sauce|tofu|miso|edamame|gochujang/i, 'soy'], [/salmon|tuna|cod fillet|fish cake|dashi|narutomaki|kimchi|furikake/i, 'fish'], [/shrimp|prawn|kimchi/i, 'shellfish'], [/sesame|tahini|hummus|furikake/i, 'sesame'], [/almond|peanut|walnut|cashew|nut butter/i, 'nuts']]
  for (const s of STICKERS) {
    const text = [s.name, s.title, s.how, s.micro, ...s.buy.map(b => b.item)].join(' ')
    for (const [re, a] of clue) if (re.test(text)) expect(s.allergens, `${s.id}: ${re.exec(text)![0]}`).toContain(a)
    if (s.allergens.some(a => a === 'fish' || a === 'shellfish')) expect(['pesc', 'meat'], s.id).toContain(s.diet)
  }
})
it('gives every diet a starter main and protein', () => {
  for (const diet of ['any', 'pesc', 'veg', 'vegan'] as const) for (const cat of ['mains', 'protein', 'sides', 'fruits', 'sauces'])
    expect(STICKERS.some(s => s.pack === 'starter' && s.cat === cat && allowed(s, { diet, allergies: [] })), `${diet} ${cat}`).toBe(true)
})

describe('geometry', () => {
  it('misses when dropped away from the box', () => expect(snap({ x: 9, y: 0, rot: 0, scale: 1 }, [2, 2], LAYOUT)).toBeNull())
  it('keeps every sticker inside every compartment at any rotation', () => {
    for (const s of STICKERS) LAYOUT.wells.forEach(([x0, y0, x1, y1], w) => {
      for (const rot of [0, 45, 90, 200]) {
        const p = snap({ x: x0 + 0.1, y: y1 - 0.1, rot, scale: 1.7 }, baseSize(s.id), LAYOUT)!
        expect(p.well).toBe(w)
        const [hw, hh] = extents(baseSize(s.id), p.scale, rot, LAYOUT.pad)
        if (p.scale > 0.451) {
          expect(p.x - hw).toBeGreaterThan(x0 - 0.13); expect(p.x + hw).toBeLessThan(x1 + 0.13)
          expect(p.y - hh).toBeGreaterThan(y0 - 0.36); expect(p.y + hh).toBeLessThan(y1 + 0.11)
        }
      }
    })
  })
  it('snapping twice changes nothing', () => {
    const a = snap({ x: -4.9, y: -2.9, rot: 30, scale: 1.2 }, baseSize('salmon'), LAYOUT)!
    const b = snap(a, baseSize('salmon'), LAYOUT)!
    expect(b.x).toBeCloseTo(a.x); expect(b.y).toBeCloseTo(a.y); expect(b.scale).toBeCloseTo(a.scale)
  })
  it('tap-to-add spreads five foods over five compartments', () => {
    const items: Placement[] = []
    for (const id of ['salmon', 'rice', 'egg', 'broccoli', 'tomato']) items.push({ ...autoPlace(id, get(id)!.cat, items, LAYOUT, baseSize), uid: id })
    expect(new Set(items.map(i => i.well)).size).toBe(5)
  })
  it('lets small stickers be enlarged, up to the cap', () => expect(snap({ x: 0, y: 1.5, rot: 0, scale: 9 }, [1, 1], LAYOUT)!.scale).toBe(MAX_SCALE))
})

describe('nutrition', () => {
  it('adds up the starter box', () => {
    const t = totals(box, get)
    expect(t.kcal).toBeGreaterThan(480); expect(t.kcal).toBeLessThan(620); expect(t.protein).toBeGreaterThan(28)
    expect(verdict(box, get)).toBe('Balanced')
  })
  it('is zero for an empty box', () => { expect(totals([], get).kcal).toBe(0); expect(prepMinutes([], get)).toBe(0); expect(verdict([], get)).toBe('Empty box') })
  it('does not charge prep time twice for duplicates', () => expect(prepMinutes(put('egg', 'egg'), get)).toBe(prepMinutes(put('egg'), get)))
  it('respects diet and allergies', () => {
    expect(allowed(get('salmon')!, { diet: 'veg', allergies: [] })).toBe(false)
    expect(allowed(get('kimchi')!, { diet: 'veg', allergies: [] })).toBe(false)
    expect(allowed(get('tofu')!, { diet: 'vegan', allergies: ['soy'] })).toBe(false)
    expect(allowed(get('avocado')!, { diet: 'vegan', allergies: ['soy'] })).toBe(true)
  })
  it('warns about allergens first', () => expect(tips(box, get, { ...prefs, allergies: ['egg'] })[0]).toMatchObject({ tone: 'warn' }))
})

describe('recipe', () => {
  it('ends with one no-cook step', () => {
    const r = recipe(box, get)
    expect(r.at(-1)!.id).toBe('raw'); expect(r.filter(s => s.tag === 'No cook')).toHaveLength(1)
  })
  it('adapts to a microwave-only kitchen', () => expect(recipe(put('salmon', 'broccoli'), get, 'microwave').every(s => s.tag === 'Microwave')).toBe(true))
  it('merges groceries and knows what is in the fridge', () => {
    const g = groceries([put('egg', 'salmon'), put('egg')], get, ['salmon'])
    expect(g.find(x => x.item === 'Egg')).toMatchObject({ qty: 2, have: false })
    expect(g.find(x => x.item === 'Salmon fillet')!.have).toBe(true)
  })
  it('writes quantities people read', () => {
    expect(qtyLabel({ item: '', qty: 1.5, unit: 'pc' })).toBe('1½'); expect(qtyLabel({ item: '', qty: 0.25, unit: 'pc' })).toBe('¼')
    expect(qtyLabel({ item: '', qty: 170, unit: 'g' })).toBe('170 g'); expect(qtyLabel({ item: '', qty: 0.1, unit: 'pc' })).toBe('a bit'); expect(qtyLabel({ item: '', qty: 0.95, unit: 'pc' })).toBe('1')
    expect(qtyLabel({ item: '', qty: 2, unit: 'tbsp' })).toBe('2 tbsp')
  })
  it('names boxes', () => { expect(autoName(box, get)).toBe('Salmon Rice Bento'); expect(autoName([], get)).toBe('Untitled bento') })
})

describe('swaps', () => {
  it('always improve the metric, stay in role and avoid allergens', () => {
    for (const g of ['protein', 'sugar', 'sodium', 'cost', 'time'] as const) for (const s of swaps(box, get, STICKERS, g, { diet: 'any', allergies: ['egg'] })) {
      expect(s.delta).toBeGreaterThan(0); expect(s.to.cat).toBe(s.from.cat); expect(s.to.allergens).not.toContain('egg')
    }
  })
  it('finds a cheaper main than salmon', () => expect(swaps(box, get, STICKERS, 'cost', prefs).some(s => s.from.id === 'salmon')).toBe(true))
  it('measures colour distance', () => { expect(colorGap('#000000', '#ffffff')).toBeCloseTo(1, 2); expect(colorGap('#abcdef', '#abcdef')).toBe(0) })
})

describe('drops', () => {
  const thu = new Date(2026, 11, 24, 12), fri = new Date(2026, 11, 25, 9), sat = new Date(2026, 11, 26, 9)
  it('rolls over on Friday', () => {
    expect(dropFriday(thu).getDate()).toBe(18); expect(dropFriday(fri).getDate()).toBe(25); expect(dropFriday(sat).getDate()).toBe(25)
    expect(weeksSince(+thu, fri)).toBe(1); expect(weeksSince(+fri, sat)).toBe(0)
    expect([thu, fri, sat].map(daysToFriday)).toEqual([1, 7, 6])
  })
  it('peels a full pack without doubles', () => {
    for (const p of PACKS) {
      const own: string[] = []
      for (let s = peel(p.id, own, STICKERS); s; s = peel(p.id, own, STICKERS)) { expect(own).not.toContain(s.id); own.push(s.id) }
      expect(own.length, p.id).toBeGreaterThanOrEqual(4)
    }
  })
  it('counts streaks by day', () => {
    let s = nextStreak({ last: '', count: 0 }, thu); expect(s.count).toBe(1)
    s = nextStreak(s, thu); expect(s.count).toBe(1)
    s = nextStreak(s, fri); expect(s.count).toBe(2); expect(liveStreak(s, sat)).toBe(2)
    expect(liveStreak(s, new Date(2026, 11, 28))).toBe(0)
  })
})

describe('ready-made boxes', () => {
  const fit = (diet: Prefs['diet'], allergies: string[] = []) => READY.map(b => adapt(b.items, get, STICKERS, [], { diet, allergies }, baseSize, layoutOf(b.style)))
  it('sit inside their compartments and stay under 1000 kcal', () => {
    for (const b of READY) {
      for (const i of b.items) { expect(get(i.sid), i.sid).toBeTruthy(); expect(wellAt(i.x, i.y, layoutOf(b.style), 0), `${b.id} ${i.sid}`).toBe(i.well) }
      const k = totals(b.items, get).kcal
      expect(k, b.name).toBeLessThan(1000); expect(k, b.name).toBeGreaterThan(350)
    }
  })
  it('keep the promises in their notes', () => {
    const by = (id: string) => READY.find(b => b.id === id)!.items.map(i => get(i.sid)!)
    expect(by('r7').every(s => s.diet === 'vegan')).toBe(true)
    expect(by('r5').reduce((n, s) => n + s.cost, 0)).toBeLessThan(4)
    expect(by('r8').every(s => s.method === 'raw')).toBe(true)
    expect(by('r1').filter(s => s.method === 'pan').length).toBeLessThanOrEqual(2)
  })
  it('fit any diet and allergy without emptying the box', () => {
    for (const [d, a] of [['vegan', []], ['veg', ['egg']], ['pesc', ['gluten']], ['any', ['soy', 'sesame']]] as const) for (const { items } of fit(d, [...a])) {
      expect(items.length).toBeGreaterThanOrEqual(5)
      for (const i of items) expect(allowed(get(i.sid)!, { diet: d, allergies: [...a] }), `${d} ${i.sid}`).toBe(true)
    }
  })
  it('leave a box alone when it already fits', () => expect(fit('any').every(f => f.changed === 0)).toBe(true))
})

describe('box styles', () => {
  const inside = (i: Placement, s: Parameters<typeof layoutOf>[0]) => {
    const l = layoutOf(s), [x0, y0, x1, y1] = l.wells[i.well], [w, h] = extents(baseSize(i.sid), i.scale, i.rot, l.pad)
    return i.x - w > x0 - 0.2 && i.x + w < x1 + 0.2 && i.y - h > y0 - 0.45 && i.y + h < y1 + 0.2
  }
  it('repacks every box into every style without losing, hiding or shrinking food away', () => {
    for (const b of [{ name: 'starter', items: STARTER_BOX }, ...FEED]) for (const { id } of STYLES.slice(1)) {
      const out = refit(b.items, LAYOUT, layoutOf(id), baseSize)
      expect(out.map(i => i.uid)).toEqual(b.items.map(i => i.uid))
      out.forEach((i, n) => {
        expect(inside(i, id), `${b.name} ${id} ${i.sid}`).toBe(true)
        expect(i.scale / b.items[n].scale, `${b.name} ${id} ${i.sid} size`).toBeGreaterThan(0.45)
      })
    }
  })
  it('keeps food that shared a compartment together', () => {
    const lac = refit(STARTER_BOX, LAYOUT, layoutOf('lacquer'), baseSize), well = (s: string) => lac.find(i => i.sid === s)!.well
    expect(well('bear')).toBe(well('rice')); expect(well('lemon')).toBe(well('salmon')); expect(well('rice')).not.toBe(well('salmon'))
  })
  it('copes with an empty box', () => expect(refit([], LAYOUT, layoutOf('kitty'), baseSize)).toEqual([]))
})
