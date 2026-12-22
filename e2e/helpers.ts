import { expect, type Page } from '@playwright/test'
import { inflateSync } from 'node:zlib'

declare global { interface Window { __game: any } }

export function watch(page: Page) {
  const errors: string[] = []
  page.on('console', m => { if (m.type() === 'error' || /shader|WebGL: INVALID/i.test(m.text())) errors.push(m.text()) }); page.on('pageerror', e => errors.push(String(e)))
  return errors
}
export async function ride(page: Page, url = '/?ride') { await page.goto(url); await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60_000 }) }

/** Mean and standard deviation of brightness in a screenshot. */
export async function brightness(page: Page, clip?: { x: number; y: number; width: number; height: number }) {
  const png = await page.screenshot({ clip }); let at = 8, w = 0, h = 0, ch = 3; const parts: Buffer[] = []
  while (at < png.length) { const n = png.readUInt32BE(at), t = png.toString('latin1', at + 4, at + 8), d = png.subarray(at + 8, at + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = d[9] === 6 ? 4 : 3 } else if (t === 'IDAT') parts.push(d); at += n + 12 }
  const raw = inflateSync(Buffer.concat(parts)), s = w * ch, px = Buffer.alloc(s * h); let sum = 0, sq = 0, n = 0
  for (let y = 0; y < h; y++) {
    const f = raw[y * (s + 1)]
    for (let x = 0; x < s; x++) {
      const a = x >= ch ? px[y * s + x - ch] : 0, b = y ? px[(y - 1) * s + x] : 0, c = x >= ch && y ? px[(y - 1) * s + x - ch] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
      px[y * s + x] = raw[y * (s + 1) + 1 + x] + (f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0)
    }
  }
  for (let i = 0; i < px.length; i += ch * 7) { const v = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; sum += v; sq += v * v; n++ }
  const mean = sum / n; return { mean, sd: Math.sqrt(sq / n - mean * mean) }
}
export { expect }
/** Waits until the cutscene that runs now, or is about to, is over. */
export async function ended(page: Page) { await page.waitForFunction(() => !window.__game.drama.stage.on, null, { timeout: 90_000 }) }
/** Escape: enough of this scene. */
export async function skip(page: Page) { await page.waitForFunction(() => window.__game.drama.stage.on, null, { timeout: 20_000 }); await page.waitForTimeout(500); for (let k = 0; k < 40 && (await page.evaluate(() => window.__game.drama.stage.on)); k++) { await page.evaluate(() => { if (window.__game.drama.stage.on) for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })) }); await page.waitForTimeout(250) }   // only while the scene is on: a moment later the same key opens the pause screen
  await ended(page); await expect(page.locator('#pause')).toBeHidden()
}
