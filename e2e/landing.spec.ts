import { test } from '@playwright/test'
import { brightness, expect, ride, watch } from './helpers'

const go = (page: any) => page.getByRole('button', { name: 'Ride' })

test('choosing blue and Ride gives a blue bike, and it is remembered', async ({ page }) => {
  const errors = watch(page); await page.goto('/'); await expect(page.locator('#credits')).toContainText('OpenStreetMap', { timeout: 60_000 }); await expect(page.locator('#credits')).toContainText('GUGiK')
  await page.getByRole('radio', { name: 'Blue' }).check({ force: true }); await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await go(page).click()
  await expect(page.locator('#landing')).toBeHidden(); expect(await page.evaluate(() => window.__game.model.colour)).toBe('#1d4ed8'); await expect(page.locator('#map')).toBeVisible()
  await page.reload(); await expect(page.getByRole('radio', { name: 'Blue' })).toBeChecked(); expect(errors).toEqual([])
})
test('the throttle works while the camera is still flying', async ({ page }) => {
  await page.goto('/'); await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await go(page).click(); await page.waitForTimeout(200)
  const at = () => page.evaluate(() => [window.__game.bike.x, window.__game.bike.y, window.__game.flying]); const [x, y, flying] = await at(); expect(flying).toBe(true)
  await page.keyboard.down('KeyW'); await page.waitForTimeout(600); const [u, v] = await at(); await page.keyboard.up('KeyW'); expect(Math.hypot(u - x, v - y)).toBeGreaterThan(0.5)
})
test('a file that does not load is named, and Retry works', async ({ page }) => {
  await page.route('**/trees.bin.gz', r => r.abort()); await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Could not load trees.bin.gz', { timeout: 30_000 }); await page.unroute('**/trees.bin.gz'); await page.getByRole('button', { name: 'Retry' }).click()
  await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await expect(page.getByRole('alert')).toBeHidden()
})
test('a phone without a keyboard gets a message and no download', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(), asked: string[] = []; page.on('request', r => { if (r.url().includes('/world/')) asked.push(r.url()) })
  await page.goto('/'); await expect(page.getByRole('alert')).toContainText('This game needs a keyboard'); expect(asked).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
test('N turns the morning into night', async ({ page }) => {
  await ride(page); await page.waitForTimeout(500); const sky = { x: 240, y: 0, width: 520, height: 90 }, day = (await brightness(page, sky)).mean;   // the start is right under a street lamp
  await page.keyboard.press('KeyN'); await page.waitForTimeout(2200); expect((await brightness(page, sky)).mean).toBeLessThan(day / 2)
})
test('V silences the landing screen and stays off', async ({ page }) => {
  await page.goto('/'); await expect(go(page)).toBeEnabled({ timeout: 60_000 }); await page.keyboard.press('KeyV')
  await expect(page.locator('#sound')).toHaveText('sound is off'); expect(await page.evaluate(() => window.__game.sound.muted)).toBe(true)
  await page.reload(); await expect(page.locator('#sound')).toHaveText('sound is off'); await page.keyboard.press('KeyV'); await expect(page.locator('#sound')).toHaveText('sound')
})
