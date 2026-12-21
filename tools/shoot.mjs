// node tools/shoot.mjs out-prefix 'js to run in the page' [ms to wait]  ...   Needs the built page on port 4199 (python3 -m http.server 4199 -d dist).
import { chromium } from '@playwright/test'
const [out, ...steps] = process.argv.slice(2)
const b = await chromium.launch({ args: ['--use-angle=gl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'], env: { ...process.env, GALLIUM_DRIVER: 'd3d12' } }), p = await b.newPage({ viewport: { width: +(process.env.W ?? 1280), height: +(process.env.H ?? 720) } })
p.on('console', m => m.type() !== 'log' && console.log(m.type(), m.text().slice(0, 1500))); p.on('pageerror', e => console.log(String(e)))
if (process.env.DONE) await p.addInitScript(([k, d, b]) => localStorage.setItem(k, JSON.stringify({ done: d, told: true, crossed: [], branch: b })), ['tomaszowo.story', process.env.DONE, process.env.BRANCH ?? null])   // DONE=garage: the story after that step
await p.goto('http://localhost:4199' + (process.env.URLQ ?? '/?ride'), { timeout: 120000 }); await p.waitForFunction(() => window.__game?.ready, null, { timeout: 90000 })
for (let k = 0; k < steps.length; k += 2) { for (const a of steps[k].split(';;')) { if (a.startsWith('+')) await p.keyboard.down(a.slice(1)); else if (a.startsWith('-')) await p.keyboard.up(a.slice(1)); else if (a.startsWith('~')) await p.waitForTimeout(+a.slice(1)); else { const r = await p.evaluate(a); if (r !== undefined && typeof r !== 'object') console.log(r) } } await p.waitForTimeout(+(steps[k + 1] ?? 300)); await p.screenshot({ path: `${out}${k / 2}.png` }) }
await b.close()
