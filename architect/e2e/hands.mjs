// Real mouse, keyboard and touch events; the clock is stepped by hand because software rendering is too slow to play live: node e2e/hands.mjs desktop | touch | load
import { boot } from './boot.mjs'
const mode = process.argv[2] ?? 'desktop', touch = mode === 'touch'; let bad = 0
const ok = (c, m, x = '') => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', m, x) }
if (mode === 'load') { // draw calls and triangles for one whole frame, all passes
  const g = await boot({ q: process.env.Q ?? 'high' })
  const r = await g.page.evaluate(async () => { const a = window.__ARCHITECT__, d = a.director, i = a.gl.info, o = {}; i.autoReset = false; const raf = () => new Promise(requestAnimationFrame), m = async n => { a.advance(.1); await raf(); await raf(); i.reset(); await raf(); o[n] = [i.render.calls, +(i.render.triangles / 1e6).toFixed(2) + 'M'] }; d.toArchitect(); await m('plan'); d.dive(); a.advance(5.5); await m('street'); d.player.place(32.2, 1, 22.6, 1.15); await m('mirrors'); d.player.place(-9, 1, 0, -.7); await m('bridge'); d.fold(); a.advance(7.5); d.player.place(0, 1, -40, 0); await m('folded'); o.textures = i.memory.textures; return o })
  console.log(JSON.stringify(r)); await g.b.close(); process.exit(0)
}
const g = await boot({ q: 'low', w: touch ? 390 : 800, h: touch ? 700 : 500, touch}), p = g.page, st = () => p.evaluate(() => { const a = window.__ARCHITECT__, s = a.game.getState(); return { phase: s.phase, plan: s.plan, folded: s.folded, preview: s.preview, vision: s.vision, x: a.director.player.pos.x, y: a.director.player.pos.y, z: a.director.player.pos.z, yaw: a.sim.cam.yaw, oy: a.director.orbit.yaw, oz: a.director.orbit.dist } })
const shot = async n => { await p.evaluate(() => { const a = window.__ARCHITECT__; a.gl.render = a.render }); await p.waitForTimeout(700); await p.screenshot({ path: `shots/h_${mode}_${n}.png` }); await p.evaluate(() => { window.__ARCHITECT__.gl.render = () => {} }) }
const step = s => p.evaluate(s => window.__ARCHITECT__.advance(s), s)
const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await st(); if (f(s)) return s; await step(.1) } return st() }
const cdp = await p.context().newCDPSession(p), T = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) })
const press = t => touch ? p.getByRole('button', { name: t }).tap() : p.getByRole('button', { name: t }).click()
const drag = async (a, b) => { if (touch) { await T('touchStart', a); for (let i = 1; i <= 6; i++) await T('touchMove', a.map((v, k) => v + (b[k] - v) * i / 6)); await T('touchEnd') } else { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps: 6 }); await p.mouse.up() } }
await press('Open the drafting table'); let a = await until(s => s.phase === 'architect'); ok(a.phase === 'architect', 'title opens the table'); await step(2.5); await p.evaluate(() => { const a = window.__ARCHITECT__; a.render = a.gl.render; a.gl.render = () => {} })
const b = await p.locator('.tag.on i').boundingBox(), c = [b.x + b.width / 2, b.y + b.height / 2]; await drag(c, [c[0] - 50, c[1] - 20]); let n = await until(s => s.plan.bridge.x !== a.plan.bridge.x, 3000); ok(n.plan.bridge.x < a.plan.bridge.x, 'dragging moves the bridge', `${a.plan.bridge.x} -> ${n.plan.bridge.x}`)
if (touch) { await p.locator('aside li').nth(2).scrollIntoViewIfNeeded(); await p.waitForTimeout(500) } await press(/^Facing mirrors/); await press(/^Rotate/); n = await st(); ok(n.plan.mirrors.rot !== a.plan.mirrors.rot, 'rotate turns the mirrors')
await drag([60, touch ? 420 : 300], [20, touch ? 420 : 300]); const o = await until(s => s.oy !== n.oy, 3000); ok(o.oy !== n.oy, 'dragging paper turns it')
if (touch) { await T('touchStart', [150, 480], [200, 480]); for (let i = 1; i < 6; i++) { await T('touchMove', [150 - i * 12, 480], [200 + i * 12, 480]); await p.waitForTimeout(60) } await T('touchEnd'); const z = await until(s => s.oz !== o.oz, 3000); ok(z.oz < o.oz, 'pinch zooms in', `${o.oz.toFixed(0)} -> ${z.oz.toFixed(0)}`) }
await p.locator('input[type=range]').fill('0.5'); ok((await st()).preview === .5, 'fold preview slider'); await shot('table')
await press('Enter the drawing'); a = await until(s => s.phase === 'street', 40000); ok(a.phase === 'street', 'dive reaches the street')
if (touch) { const s = await p.locator('.stick').boundingBox(), m = [s.x + s.width / 2, s.y + s.height / 2]; await T('touchStart', m); await T('touchMove', [m[0], m[1] - 45]); n = await until(q => Math.hypot(q.x - a.x, q.z - a.z) > 1); ok(Math.hypot(n.x - a.x, n.z - a.z) > 1, 'joystick walks'); await T('touchEnd'); await shot('walk'); await p.locator('.jump').tap(); const y = n.y; n = await until(q => q.y > y + .15, 4000); ok(n.y > y + .15, 'jump button') }
else { await p.keyboard.down('KeyW'); n = await until(q => Math.hypot(q.x - a.x, q.z - a.z) > 1); ok(Math.hypot(n.x - a.x, n.z - a.z) > 1, 'W walks'); await p.keyboard.up('KeyW'); await p.keyboard.down('Tab'); n = await until(q => q.vision, 4000); ok(n.vision, 'Tab opens Architect Vision'); await p.keyboard.up('Tab') }
n = await st(); await drag([200, 250], [290, 250]); const w = await until(q => Math.abs(q.yaw - n.yaw) > .1, 4000); ok(Math.abs(w.yaw - n.yaw) > .1, 'drag looks round')
if (touch) await p.getByRole('button', { name: 'Fold City' }).tap(); else await p.keyboard.press('KeyF'); n = await until(q => q.folded, 30000); ok(n.folded, 'city folds')
ok(!g.errors.length, 'no console errors', g.errors.slice(0, 3).join(' | ')); await g.b.close(); process.exit(bad ? 1 : 0)
