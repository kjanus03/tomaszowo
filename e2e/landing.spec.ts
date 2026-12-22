import { test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { brightness, expect, ride, watch } from './helpers'

const go = (page: any) => page.getByRole('button', { name: 'Jedź' })

test('choosing blue and Ride gives a blue bike, and it is remembered', async ({ page }) => {
  const errors = watch(page); await page.goto('/'); await expect(page.locator('#credits')).toContainText('OpenStreetMap', { timeout: 60_000 }); await expect(page.locator('#credits')).toContainText('GUGiK')
  await page.getByRole('radio', { name: 'Niebieski' }).check({ force: true }); await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await go(page).click()
  await expect(page.locator('#landing')).toBeHidden(); expect(await page.evaluate(() => window.__game.model.colour)).toBe('#1d4ed8'); await expect(page.locator('#map')).toBeVisible()
  await page.reload(); await expect(page.getByRole('radio', { name: 'Niebieski' })).toBeChecked(); expect(errors).toEqual([])
})
test('the throttle works while the camera is still flying', async ({ page }) => {
  await page.goto('/'); await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await go(page).click(); await page.waitForTimeout(200)
  const at = () => page.evaluate(() => [window.__game.bike.x, window.__game.bike.y, window.__game.flying]); const [x, y, flying] = await at(); expect(flying).toBe(true)
  await page.keyboard.down('KeyW'); await page.waitForTimeout(600); const [u, v] = await at(); await page.keyboard.up('KeyW'); expect(Math.hypot(u - x, v - y)).toBeGreaterThan(0.5)
})
test('a file that does not load is named, and Retry works', async ({ page }) => {
  await page.route('**/trees.bin.gz', r => r.abort()); await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Nie udało się wczytać: trees.bin.gz', { timeout: 30_000 }); await page.unroute('**/trees.bin.gz'); await page.getByRole('button', { name: 'Jeszcze raz' }).click()
  await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await expect(page.getByRole('alert')).toBeHidden()
})
test('a phone without a keyboard gets a message and no download', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(), asked: string[] = []; page.on('request', r => { if (r.url().includes('/world/')) asked.push(r.url()) })
  await page.goto('/'); await expect(page.getByRole('alert')).toContainText('Do tej gry trzeba mieć klawiaturę'); expect(asked).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('N turns the morning into night', async ({ page }) => {
  await ride(page); await page.waitForTimeout(500); const sky = { x: 240, y: 0, width: 520, height: 90 }, day = (await brightness(page, sky)).mean;   // the start is right under a street lamp
  await page.keyboard.press('KeyN'); await page.waitForTimeout(2200); expect((await brightness(page, sky)).mean).toBeLessThan(day / 2)
})
test('V silences the landing screen and stays off', async ({ page }) => {
  await page.goto('/'); await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await page.keyboard.press('KeyV')
  await expect(page.locator('#sound')).toHaveText('dźwięk wyłączony'); expect(await page.evaluate(() => window.__game.sound.muted)).toBe(true)
  await page.reload(); await expect(page.locator('#sound')).toHaveText('dźwięk wyłączony'); await page.keyboard.press('KeyV'); await expect(page.locator('#sound')).toHaveText('dźwięk')
})
test('the main theme plays on the first screen, then the songs take over quietly when the ride starts', async ({ page }) => {
  const errors = watch(page); await page.goto('/'); await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await page.locator('#tag').click()
  const juke = () => page.evaluate(() => [window.__game.jukebox.now, window.__game.jukebox.playing]); await expect.poll(juke, { timeout: 10_000 }).toEqual(['theme', true])
  await go(page).click(); await expect.poll(juke, { timeout: 10_000 }).toEqual([expect.stringMatching(/^song[1-4]$/), true]); expect(errors).toEqual([])
})
test('Escape pauses the ride and shows the controls over the main theme; Escape again goes back', async ({ page }) => {
  const errors = watch(page); await ride(page); await page.locator('#view').click({ position: { x: 5, y: 5 }, button: 'right' }); const pause = page.locator('#pause'), juke = () => page.evaluate(() => window.__game.jukebox.now)
  await expect.poll(juke, { timeout: 10_000 }).toMatch(/^song[1-4]$/); const song = await juke()
  await page.keyboard.press('Escape'); await expect(pause).toBeVisible(); await expect(pause).toContainText('rzuć butelką'); await expect(pause.locator('kbd', { hasText: /^W$/ })).toBeVisible(); await expect.poll(juke).toBe('theme')
  const at = () => page.evaluate(() => [window.__game.bike.x, window.__game.bike.y]), a = await at(); await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyW'); expect(await at()).toEqual(a)
  await page.keyboard.press('Escape'); await expect(pause).toBeHidden(); await expect.poll(juke).toBe(song)
  await page.keyboard.press('KeyM'); await expect(page.locator('#map')).toHaveAttribute('aria-expanded', 'true'); await page.keyboard.press('Escape'); await expect(page.locator('#map')).toHaveAttribute('aria-expanded', 'false'); await page.waitForTimeout(300); await expect(pause).toBeHidden()
  await page.keyboard.press('Escape'); await expect(pause).toBeVisible(); await pause.getByRole('button', { name: /Wracaj do jazdy/ }).click(); await expect(pause).toBeHidden(); expect(errors).toEqual([])
})
test('the page itself starts the world download, and every file is asked for only once', async ({ page }) => {
  const asked: string[] = []; page.on('request', r => { if (r.url().includes('/world/')) asked.push(r.url().split('/world/')[1]) })
  await page.goto('/'); await expect(go(page)).toBeEnabled({ timeout: 60_000 })
  const files = ['manifest.json', ...Object.keys(JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).files)]
  for (const f of files) expect(asked.filter(a => a === f), f).toHaveLength(1)
  expect(await page.evaluate(() => (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).find(e => e.name.endsWith('/world/landmarks.bin.gz'))!.initiatorType)).toBe('link')
})
