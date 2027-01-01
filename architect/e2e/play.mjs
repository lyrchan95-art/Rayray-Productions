// Plays the real game through its real inputs: node e2e/play.mjs [mirror|stair|fold|late|early|powers|touch]
import { boot } from './boot.mjs'
const which = process.argv.slice(2).length ? process.argv.slice(2) : ['mirror', 'stair', 'fold', 'late', 'early', 'powers']
const g = await boot({ q: 'low' }); let bad = 0
await g.page.evaluate(() => {
  const a = window.__ARCHITECT__, { sim, input, director: d, game } = a, P = d.player; a.gl.render = () => {} // simulation only
  const S = () => game.getState(), step = s => a.advance(s), key = k => { input.queue.push(k); step(1 / 60) }
  const local = (x, y, z) => { const v = P.pos.clone().set(x - P.pos.x, y - P.pos.y, z - P.pos.z).applyQuaternion(P.q.clone().invert()); return v }
  const go = (x, z, { y = null, run = true, near = .5, max = 30 } = {}) => { input.keys.add('KeyW'); if (run) input.keys.add('ShiftLeft'); let t = 0, ok = false, last = 1e9, still = 0, dodge = 0, side = 1; while (t < max) { const v = local(x, y ?? P.pos.y, z); if (Math.hypot(v.x, v.z) < near) { ok = true; break } const D = Math.hypot(v.x, v.z); if (D > last - .03) still += .05; else still = 0; last = D; if (still > .35) { dodge = .7; side = -side; still = 0 } dodge -= .05; sim.cam.yaw = Math.atan2(-v.x, -v.z) + (dodge > 0 ? side * 1.25 : 0); if (sim.held) input.queue.push('jump'); a.advance(.05, 1 / 60); t += .05; // walk round cars, shake off grabs as a player would
 if (S().fade) { ok = true; break } } input.keys.clear(); if (!ok) throw Error(`stuck going to ${x},${z} at ${P.pos.toArray().map(n => n.toFixed(1))} ${P.frame} ${S().place} ${S().phase}`); step(.1) }
  const expect = (c, m) => { if (!c) throw Error(`${m} | phase=${S().phase} place=${S().place} prompt=${S().prompt} pos=${P.pos.toArray().map(n => n.toFixed(1))} frame=${P.frame} clock=${sim.clock.toFixed(1)} failure=${S().failure}`) }
  const begin = () => { d.toArchitect(); step(.2); d.dive(); step(5.5); expect(S().phase === 'street', 'dive lands in the street') }
  const act = (re, m) => { step(.1); expect(re.test(S().prompt ?? ''), m); key('interact'); step(1) }
  const archive = () => { expect(S().place === 'archive', 'reached the archive'); sim.cam.yaw = -Math.PI / 2; key('gravity'); step(2); expect(P.frame === 'wall' && P.grounded, 'standing on the east wall'); go(546.8, 0, { y: 7.2, near: 1.5 }); act(/Take the ticket/, 'ticket in reach'); expect(S().ticket && S().phase === 'collapse', 'collapse begins'); step(1.4); go(543, 7.1, { near: .6 }); act(/Out to the street/, 'street door'); expect(S().place === 'city', 'outside again') }
  const escape = (wait = true) => { const bx = S().plan.bridge.x, sx = Math.sign(P.pos.x); go(sx * 6, P.pos.z); go(bx, 1.5); go(bx, -14, { near: .8 }); if (wait) while (d.bells < 11 && S().phase === 'collapse') { const r = Math.sin(sim.clock * 1.1) * 3; go(bx + r, -15 + Math.cos(sim.clock * 1.1) * 3, { near: .9, max: 3 }) } expect(S().phase === 'collapse', 'alive on the bridge'); sim.cam.yaw = -Math.PI / 2; input.keys.add('KeyW'); input.keys.add('ShiftLeft'); for (let t = 0; t < 4 && S().phase === 'collapse' && !S().fade; t += .1) { sim.cam.yaw = -Math.PI / 2; if (P.pos.x > bx + 3.1 && P.grounded) input.queue.push('jump'); a.advance(.1) } input.keys.clear(); step(1.2) }
  const won = r => { expect(S().phase === 'report', 'escaped'); expect(S().route === r, 'route recorded'); return { route: r, ...S().report } }
  const T = {
    mirror() { begin(); go(-3, 47); go(32.5, 47); go(32.5, 24); go(30.6, 22); key('mirror'); step(2.6); go(28.4, 22, { near: .2, max: 6 }); step(1); expect(S().place === 'passage', 'through the glass'); go(470, -21.3); act(/Open the Archive/, 'passage door'); archive(); escape(); return won('mirror') },
    stair() { begin(); go(-3, 47); go(5, 40); go(9.9, 36.6); go(10.3, 34.2); act(/stairwell/, 'porch'); expect(S().place === 'stair', 'inside'); const C = [[-4.1, 4.1], [4.1, 4.1], [4.1, -4.1], [-4.1, -4.1]]; for (const i of [3, 0, 1, 2, 3, 0]) go(400 + C[i][0], C[i][1], { near: .35 }); expect(sim.laps >= 2, 'lapped twice'); expect(Math.abs(P.pos.y - .83) < .3, 'yet back at the first landing'); input.vision = true; step(.4); act(/was not there/, 'the seam door appears'); input.vision = false; archive(); escape(); return won('stair') },
    fold() { begin(); key('fold'); step(7.5); expect(S().folded && sim.fold === 1, 'city folded'); go(-3, 47); go(0, 40); go(0, 1); go(0, -27); go(5, -44); go(5, -58.2, { near: .3, max: 5 }); }, 
    late() { begin(); d.crowd.near.length = 0; d.takeTicket(); step(60); expect(S().phase === 'margin', 'the sheet closes'); return S().failure },
    early() { begin(); d.takeTicket(); go(-3, 47); escape(false); expect(S().phase === 'margin' && /eleventh/.test(S().failure), 'early jump drowns'); return S().failure },
    powers() {
      begin(); go(-3, 47); go(0, 30); sim.cam.yaw = Math.PI / 2; key('gravity'); step(3); expect(P.frame === 'wall' && P.grounded, 'stands on a façade'); const moved = d.terrace.all.filter(o => { const t = o.b.translation(); return Math.hypot(t.x - o.home.x, t.y - o.home.y, t.z - o.home.z) > .4 }).length; expect(moved > 5, 'café things fall sideways'); key('gravity'); step(3); expect(P.frame === 'near' && P.grounded, 'down returns')
      sim.suspicion = 95; sim.peak = 95; step(4); const h = d.crowd.counts; expect(h.hostile > 20, 'the street turns hostile'); step(25); const hurt = sim.composure; expect(hurt < 100 || S().phase === 'margin', 'witnesses reach her'); return { moved, ...h, composure: Math.round(hurt) }
    },
  }
  T.fold2 = T.fold; T.fold = () => { T.fold2(); let t = 0; while (P.frame !== 'far' && t < 3) { sim.cam.yaw = 0; input.keys.add('KeyW'); a.advance(.1); t += .1 } input.keys.clear(); expect(P.frame === 'far', 'stepped onto the vertical street'); step(.6); const Y = z => ({ y: -z - 58 * 0, near: .6 }); go(5, P.pos.z, { y: 30 }); go(9, P.pos.z, { y: 41.4 }); go(10.2, P.pos.z, { y: 44 }); void Y; act(/1900/, 'the 1900 door'); archive(); escape(); return won('fold') }
  window.__T__ = n => { try { return { ok: true, v: T[n]() } } catch (e) { return { ok: false, v: e.message } } }
})
for (const n of which) { const t = Date.now(), r = await g.page.evaluate(n => window.__T__(n), n); if (!r.ok) bad++; console.log(r.ok ? 'PASS' : 'FAIL', n, `${Date.now() - t}ms`, JSON.stringify(r.v)) }
if (g.errors.length) { bad++; console.log('errors', g.errors.slice(0, 5)) }
await g.b.close(); process.exit(bad ? 1 : 0)
