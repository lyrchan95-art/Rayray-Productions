import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
let pw; try { pw = require('playwright') } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright') }
export const URL_ = process.env.URL ?? 'http://localhost:4173/'
export async function boot({ q = 'medium', w = 1280, h = 720, touch = false, hold = true } = {}) {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), page = await c.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 900)) })
  await page.addInitScript(h => { window.__HOLD__ = h }, hold); const t = Date.now(); await page.goto(`${URL_}?q=${q}`)
  try { await page.waitForFunction(() => window.__ARCHITECT__, null, { timeout: 90000 }) } catch (e) { console.log('BOOT FAILED', errors, await page.evaluate(() => document.body.innerText)); await b.close(); throw e }
  console.log(`[${q}] booted in ${Date.now() - t} ms`)
  return { b, page, errors, adv: s => page.evaluate(s => window.__ARCHITECT__.advance(s), s), shot: async n => { await page.waitForTimeout(900); await page.screenshot({ path: `shots/${n}.png`, timeout: 60000 }) } }
}
