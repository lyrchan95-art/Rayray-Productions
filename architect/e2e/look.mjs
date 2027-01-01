// Screenshots of each phase: node e2e/look.mjs <name>...
import { boot } from './boot.mjs'
import { mkdirSync } from 'node:fs'
mkdirSync('shots', { recursive: true })
const A = 'window.__ARCHITECT__', views = {
  title: async g => { await g.adv(3) },
  plan: async g => { await g.page.evaluate(() => window.__ARCHITECT__.director.toArchitect()); await g.adv(2) },
  planfold: async g => { await g.page.evaluate(() => { const a = window.__ARCHITECT__; a.director.toArchitect(); a.game.getState().set({ preview: .6 }) }); await g.adv(3) },
  street: async g => { await enter(g); await g.adv(1) },
  cafe: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__; a.director.player.place(-5, 1, 37, .9) }); await g.adv(1) },
  fold: async g => { await enter(g); await g.page.evaluate(() => window.__ARCHITECT__.director.fold()); await g.adv(7.5) },
  far: async g => { await enter(g); await g.page.evaluate(() => window.__ARCHITECT__.director.fold()); await g.adv(7.5); await g.page.evaluate(() => window.__ARCHITECT__.director.player.place(2, 26, -57, 0, 'far')); await g.adv(1) },
  mirror: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__; a.director.player.place(32.2, 1, 22.6, 1.15) }); await g.adv(1) },
  bridge: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__; a.director.player.place(-9, 1, -1, -.7) }); await g.adv(1) },
  stair: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__, d = a.director; d.visit('stair'); d.player.place(404.1, 4.9, -4.1, 1.57) }); await g.adv(1) },
  archive: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__, d = a.director; d.visit('archive'); d.player.place(537, .9, 4.4, -1.2) }); await g.adv(1) },
  passage: async g => { await enter(g); await g.page.evaluate(() => { const d = window.__ARCHITECT__.director; d.visit('passage'); d.player.place(470, .9, -2, 0) }); await g.adv(1) },
  margin: async g => { await enter(g); await g.page.evaluate(() => window.__ARCHITECT__.director.fail('Test.')); await g.adv(2) },
  vision: async g => { await enter(g); await g.page.evaluate(() => { window.__ARCHITECT__.input.vision = true }); await g.adv(1) },
  collapse: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__; a.director.takeTicket(); a.director.crowd.near.length = 0; a.director.player.place(-3, 1, 24, 0) }); await g.adv(38) },
  report: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__; a.game.getState().set({ route: 'mirror' }); a.director.finish() }); await g.adv(4) },
  odile: async g => { await enter(g); await g.page.evaluate(() => { const a = window.__ARCHITECT__; a.director.player.place(-3, 1, 46, 2.5); a.director.player.heading = 2.2; a.sim.cam.dist = 2.3; a.sim.cam.pitch = -.02 }); await g.adv(1) },
}
async function enter(g) { await g.page.evaluate(() => window.__ARCHITECT__.director.toArchitect()); await g.adv(0.3); await g.page.evaluate(() => window.__ARCHITECT__.director.dive()); await g.adv(6.5) }
const g = await boot({ q: process.env.Q ?? 'medium', w: +(process.env.W ?? 1280), h: +(process.env.H ?? 720), touch: !!process.env.TOUCH })
for (const n of process.argv.slice(2)) { const t = Date.now(); await views[n](g); await g.shot((process.env.PRE ?? '') + n); const i = await g.page.evaluate(`({calls:${A}.gl.info.render.calls,tris:${A}.gl.info.render.triangles})`); console.log(n, Date.now() - t, 'ms', JSON.stringify(i)) }
console.log('errors', g.errors.slice(0, 4)); await g.b.close()
