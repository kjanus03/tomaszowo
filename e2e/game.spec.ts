import { test } from '@playwright/test'
import { brightness, ended, expect, ride, skip, watch } from './helpers'

test('loads the village and rides forward on W', async ({ page }) => {
  const errors = watch(page)
  await ride(page)
  const pos = () => page.evaluate(() => ({ x: window.__game.bike.x, y: window.__game.bike.y }))
  // the view starts right behind the bike
  const off = await page.evaluate(() => { const { bike: b, camera: c } = window.__game; return Math.abs((c.position.x - b.x) * Math.cos(b.heading) + (c.position.y - b.y) * Math.sin(b.heading)) }); expect(off).toBeLessThan(0.1)
  const a = await pos(); await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await page.keyboard.up('KeyW'); const b = await pos()
  expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(10)
  expect((await brightness(page)).sd).toBeGreaterThan(10)
  expect(errors).toEqual([])
})

test('riding into a bin sends it flying', async ({ page }) => {
  const errors = watch(page); await ride(page)
  const far = await page.evaluate(() => { const g = window.__game, i = g.loose.items.filter((q: any) => q.kind === 'bin').sort((a: any, b: any) => Math.hypot(a.x - 27.4, a.y + 38.6) - Math.hypot(b.x - 27.4, b.y + 38.6))[0]; (window as any).bin = { i, x: i.x, y: i.y }; const free = [0, 1, 2, 3, 4, 5, 6, 7].map(k => k * Math.PI / 4).find(a => [2, 4, 6, 8, 10, 12, 14].every(r => !g.world.blocked(i.x + Math.sin(a) * r, i.y - Math.cos(a) * r, 0.6)))!; Object.assign(g.bike, { x: i.x + Math.sin(free) * 14, y: i.y - Math.cos(free) * 14, heading: free, vf: 0, vs: 0 }); g.bike.z = g.world.floor(g.bike.x, g.bike.y); return Math.hypot(i.x - 27.4, i.y + 38.6) })
  expect(far).toBeLessThan(3)
  await page.keyboard.down('KeyW'); await page.waitForFunction(() => { const { i, x, y } = (window as any).bin; return Math.hypot(i.x - x, i.y - y) > 2 }, null, { timeout: 15_000 }); await page.keyboard.up('KeyW'); expect(errors).toEqual([])
})

const place = (page: any, x: number, y: number, heading = 0) => page.evaluate(([x, y, heading]: number[]) => { const g = window.__game; Object.assign(g.bike, { x, y, heading, vf: 0, vs: 0, z: g.world.floor(x, y) }) }, [x, y, heading])

test('E throws a bottle at the bin on Brzozowa', async ({ page }) => {
  const errors = watch(page); await ride(page); await place(page, 28.6, -36.8)
  await expect(page.locator('#prompt')).toHaveClass(/on/); await expect(page.locator('#prompt')).toHaveText('Naciśnij E, aby rzucić butelką')
  await page.keyboard.press('KeyE'); await page.waitForFunction(() => window.__game.bottles.list.length === 1, null, { timeout: 2000 })
  await page.waitForFunction(() => window.__game.bottles.list.length === 0 && window.__game.loose.items.some((i: any) => i.kind === 'bin' && !i.resting), null, { timeout: 3000 }); expect(errors).toEqual([])
})
test('Q and a click throw bottles anywhere', async ({ page }) => {
  await ride(page); await page.keyboard.press('KeyQ'); await page.waitForFunction(() => window.__game.bottles.list.length === 1, null, { timeout: 2000 })
  await page.waitForFunction(() => window.__game.bottles.list.length === 0, null, { timeout: 4000 }); await page.mouse.click(640, 420); await page.waitForFunction(() => window.__game.bottles.list.length === 1, null, { timeout: 1000 })
})
test('villagers walk nearby and one gets angry at a bottle', async ({ page }) => {
  const errors = watch(page); await ride(page, '/?ride&seed=3')
  const near = await page.evaluate(() => { const g = window.__game; return g.people.list.filter((q: any) => Math.hypot(q.x - g.bike.x, q.y - g.bike.y) < 145).length }); expect(near).toBeGreaterThanOrEqual(10)
  await page.evaluate(() => { const g = window.__game, q = g.people.list[0], s = Math.sin(g.bike.heading), c = Math.cos(g.bike.heading); Object.assign(q, { x: g.bike.x - s * 9, y: g.bike.y + c * 9, state: 'stand', timer: 60 }); g.bottles.throwAt(g.bike, { x: q.x, y: q.y, z: g.bike.z + 1 }, 0.6) })
  await page.waitForFunction(() => window.__game.people.list[0].state === 'angry', null, { timeout: 3000 }); expect(errors).toEqual([])
})
test('somebody stands by the cross and cannot be touched', async ({ page }) => {
  const errors = watch(page); await ride(page)
  const go = (d: number) => page.evaluate(d => { const g = window.__game, a = g.dark.at, s = Math.sin(a.heading), c = Math.cos(a.heading), x = a.x - s * d, y = a.y + c * d; Object.assign(g.bike, { x, y, z: g.world.floor(x, y), vf: 0, vs: 0, heading: a.heading + Math.PI }) }, d)
  await go(8); await page.waitForFunction(() => window.__game.dark.aura > 0.8, null, { timeout: 8000 }); expect(await page.evaluate(() => window.__game.dark.here)).toBe(true)
  await go(2); await page.waitForFunction(() => !window.__game.dark.here, null, { timeout: 3000 }); await page.waitForTimeout(500); expect(errors).toEqual([])
})
test('the minimap sits bottom right and opens by click and by M', async ({ page }) => {
  const errors = watch(page); await ride(page); const map = page.locator('#map'); await page.waitForTimeout(400); const small = (await map.boundingBox())!, view = page.viewportSize()!
  expect(small.x + small.width).toBeCloseTo(view.width - 24, -1); expect(small.y + small.height).toBeCloseTo(view.height - 24, -1); expect(small.width).toBeCloseTo(190, -1)
  const bottles = () => page.evaluate(() => window.__game.bottles.list.length), open = (yes: boolean) => expect(map).toHaveAttribute('aria-expanded', String(yes))
  await map.click(); await open(true); expect(await bottles()).toBe(0); await page.waitForTimeout(350); expect((await map.boundingBox())!.width).toBeCloseTo(view.width, -1)
  const at = () => page.evaluate(() => [window.__game.bike.x, window.__game.bike.y]); const a = await at(); await page.keyboard.down('KeyW'); await page.waitForTimeout(700); await page.keyboard.up('KeyW'); expect(await at()).toEqual(a)
  await map.click(); await open(false); await page.keyboard.press('Space'); await page.waitForTimeout(100); await open(false)
  await page.keyboard.press('KeyM'); await open(true); await page.keyboard.press('KeyM'); await open(false); await page.keyboard.press('KeyM'); await open(true); await page.keyboard.press('Escape'); await open(false); expect(errors).toEqual([])
})
test('a right click neither throws nor opens the browser menu', async ({ page }) => {
  await ride(page); await page.evaluate(() => { (window as any).menu = null; addEventListener('contextmenu', e => { (window as any).menu = e.defaultPrevented }) })
  await page.mouse.click(640, 420, { button: 'right' }); await page.waitForTimeout(200)
  expect(await page.evaluate(() => [window.__game.bottles.list.length, (window as any).menu])).toEqual([0, true])
})
test('the ride is silent while the map is open', async ({ page }) => {
  await ride(page); await page.keyboard.down('KeyW'); await page.waitForTimeout(2000); const level = () => page.evaluate(() => { const s = window.__game.sound; return s.engine.gain.gain.value + s.wind.gain.value + s.squeal.gain.value })
  expect(await level()).toBeGreaterThan(0.05); await page.keyboard.press('KeyM'); await page.waitForTimeout(900); expect(await level()).toBeLessThan(0.01); await page.keyboard.up('KeyW')
})
test('somebody asks about Kamil or complains about Domel, over a head when a villager is near', async ({ page }) => {
  const errors = watch(page); await ride(page, '/?ride&seed=3')
  await page.evaluate(() => { const g = window.__game, q = g.people.list[0], s = Math.sin(g.bike.heading), c = Math.cos(g.bike.heading); Object.assign(q, { x: g.bike.x - s * 9 + c * 2, y: g.bike.y + c * 9 + s * 2, state: 'stand', timer: 60 }) })
  await expect(page.locator('#bubble')).toContainText(/^[^:]+: .*(Kamil|Domel)/, { timeout: 15_000 }); await expect(page.locator('#bubble')).toHaveClass(/on/)
  const box = (await page.locator('#bubble').boundingBox())!, view = page.viewportSize()!; expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(view.width); expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThan(view.height * 0.8); expect(errors).toEqual([])
})
test('seven people sit round the campfire, and they shout at a fast pass', async ({ page }) => {
  const errors = watch(page); await ride(page); const at = await page.evaluate(() => window.__game.camp.at)
  await place(page, at.x + 9, at.y, Math.PI / 2); await page.waitForTimeout(800); expect(await page.evaluate(() => [window.__game.camp.seats.length, window.__game.camp.near > 0.8])).toEqual([7, true])
  await page.evaluate(() => { const g = window.__game; Object.assign(g.bike, { x: g.camp.at.x + 8, y: g.camp.at.y + 4.2, heading: Math.PI / 2, vf: 11 }) });
  await expect(page.locator('#bubble, #caption').filter({ hasText: /gitarę|Spokojnie|las/ })).toHaveCount(1); expect(errors).toEqual([])
})
for (const [id, text] of [['school', 'Nikt nie wychodzi'], ['garage', 'pies cię usłyszał'], ['sun', 'Złota godzina'], ['swing', 'siedział całą noc'], ['fort', 'Idź stąd']]) test(`E does something at the ${id}`, async ({ page }) => {
  const errors = watch(page); await ride(page); const p = await page.evaluate(id => fetch('world/manifest.json').then(r => r.json()).then(m => m.points.find((p: any) => p.id === id)), id); await place(page, p.x, p.y)
  await expect(page.locator('#prompt')).toHaveText(p.prompt); await page.keyboard.press('KeyE'); await expect(page.locator('#bubble, #caption').filter({ hasText: text })).toHaveCount(1, { timeout: 3000 })
  if (id === 'sun') expect(await page.evaluate(() => window.__game.village.light)).toBe('sunset'); expect(errors).toEqual([])
})
test('the story: ask at the campfire, find the jacket, try the key; a reload keeps the progress', async ({ page }) => {
  const errors = watch(page); await ride(page); const go = async (id: string) => { const p = await page.evaluate(id => fetch('world/manifest.json').then(r => r.json()).then(m => m.story.spots[id]), id); await place(page, p.x + (id === 'campfire' ? 5 : 2), p.y, Math.PI / 2) }, goal = page.locator('#goal')
  await expect(goal).toHaveText('Znajdź ognisko'); await go('campfire'); await expect(page.locator('#prompt')).toHaveText('Naciśnij E, aby zapytać o Kamila', { timeout: 15_000 }); await page.keyboard.press('KeyE')
  const sub = page.locator('#subtitle'); await expect(sub).toContainText('DOMEL: Gdzie jest Kamil?', { timeout: 15_000 }); await expect(sub).toContainText('ty serio nic nie pamiętasz?', { timeout: 20_000 })
  await expect(sub).toHaveText('DOMEL: Mnie chujem??', { timeout: 20_000 }); expect(await page.evaluate(() => [window.__game.drama.stage.kamil.here, window.__game.village.light])).toEqual([true, 'dream']); await page.waitForFunction(() => window.__game.drama.stage.watch.where === 'air', null, { timeout: 15_000 })
  await expect(sub).toContainText('ŁYSY: Pewnie jest już w Bukowinie...', { timeout: 30_000 }); expect(await page.evaluate(() => [window.__game.drama.stage.kamil.here, window.__game.village.light])).toEqual([false, 'morning']); await ended(page); await expect(goal).toHaveText('Jedź drogą do Bukowiny')
  await page.evaluate(() => { const g = window.__game; g.story.use('story:harnas'); localStorage.setItem('tomaszowo.story', JSON.stringify({ done: 'beers', told: true, crossed: [] })) }); await ride(page); await expect(goal).toHaveText('Zobacz, co leży na drodze')   // the beer truck has a test of its own
  expect(await page.evaluate(() => window.__game.jacket.visible)).toBe(true); await go('jacket'); await expect(page.locator('#prompt')).toHaveText('Naciśnij E, aby podnieść kurtkę', { timeout: 15_000 }); await page.keyboard.press('KeyE'); await skip(page); await expect(goal).toHaveText('Znajdź garaż 14'); expect(await page.evaluate(() => [window.__game.jacket.visible, window.__game.village.light])).toEqual([false, 'morning'])
  await ride(page); await expect(goal).toHaveText('Znajdź garaż 14'); await go('garage'); await expect(page.locator('#prompt')).toHaveText('Naciśnij E, aby spróbować klucza', { timeout: 15_000 }); await page.keyboard.press('KeyE'); await expect(sub).toHaveText('DOMEL: A drzwi ani drgną. Rygiel. Od środka!', { timeout: 20_000 }); await skip(page); await expect(goal).toHaveText('Przeczytaj list w garażu 14'); expect(await page.evaluate(() => window.__game.garage.open)).toBe(true); expect(errors).toEqual([])   // the key and the boot are one press
})
test('Harnaś on the beer truck: he throws, Domel catches ten on the move and hears who gets them; crates stand at the doors afterwards', async ({ page }) => {
  test.setTimeout(200_000); const errors = watch(page); await page.addInitScript(() => { if (!localStorage.getItem('tomaszowo.story')) localStorage.setItem('tomaszowo.story', JSON.stringify({ done: 'campfire', told: true, crossed: [] })) }); await ride(page); const goal = page.locator('#goal'), sub = page.locator('#subtitle')
  await expect(goal).toHaveText('Jedź drogą do Bukowiny'); await place(page, 105, -126, -1.24); await expect(page.locator('#prompt')).toHaveText('Naciśnij E, aby zagadać do typa na skrzynkach', { timeout: 30_000 }); await expect(page.locator('#prompt')).toHaveClass(/on/, { timeout: 30_000 }); await page.keyboard.press('KeyE'); await expect(sub).toContainText('HARNAŚ: Cicho!', { timeout: 30_000 }); await skip(page)
  await expect(goal).toContainText('Łap piwo'); await page.evaluate(() => { const g = window.__game, H = g.drama.robber.heist; let side = 0; const id = setInterval(() => { if (!H.on) { if (g.story.passed('beers')) clearInterval(id); return } const q = H.beers.find((q: any) => !q.yellow); side += Math.max(-0.08, Math.min(0.08, (q ? q.side : 2) - side)); const p = H.way.at(Math.max(0, H.s - 14), side); Object.assign(g.bike, { x: p.x, y: p.y, heading: p.heading, vf: H.v, vs: 0 }) }, 16) })
  await expect(goal).toHaveText('Łap piwo: 3/10', { timeout: 60_000 }); await expect(sub).toHaveText('DOMEL: Co zrobicie z tymi piwami?', { timeout: 90_000 }); await expect(sub).toHaveText('HARNAŚ: Jak to co? Rozdamy!', { timeout: 15_000 }); await skip(page); await expect(goal).toHaveText('Zobacz, co leży na drodze')
  expect(await page.evaluate(() => { const g = window.__game, R = g.drama.robber; return [R.gifts.length > 8 && R.gifts.every((m: any) => m.visible), R.aboard, Math.hypot(g.bike.x - g.jacket.position.x, g.bike.y - g.jacket.position.y) < 110] })).toEqual([true, false, true]); await ride(page); await expect(goal).toHaveText('Zobacz, co leży na drodze'); expect(errors).toEqual([])
})
test('the story goes on: kick the door, read the letter, talk to the man with the cameras, drive the blue car', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page); await page.addInitScript(() => { if (!localStorage.getItem('tomaszowo.story')) localStorage.setItem('tomaszowo.story', JSON.stringify({ done: 'garage', told: true, crossed: [] })) }); await ride(page)
  const goal = page.locator('#goal'), prompt = page.locator('#prompt'), press = async (text: string) => { await expect(prompt).toHaveText(text, { timeout: 30_000 }); await expect(prompt).toHaveClass(/on/, { timeout: 30_000 }); await page.keyboard.press('KeyE') }, car = () => page.evaluate(() => [!!window.__game.bike.car, window.__game.model.group.visible, window.__game.car.group.visible])
  await place(page, 135, -261.2, 1.9); await expect(page.locator('#swap')).toHaveAttribute('hidden'); await press('Naciśnij E, aby wykopać drzwi'); await skip(page); await expect(goal).toHaveText('Przeczytaj list w garażu 14'); expect(await page.evaluate(() => window.__game.garage.open)).toBe(true)
  await press('Naciśnij E, aby przeczytać list'); const letter = page.locator('#letter'); await expect(letter).toBeVisible(); await expect(letter).toContainText('Boję się Kamila'); await page.keyboard.press('KeyM'); await expect(page.locator('#map')).toHaveAttribute('aria-expanded', 'false'); await page.waitForTimeout(600); await page.keyboard.press('Escape'); await expect(letter).toBeHidden()
  await expect(goal).toHaveText('Znajdź podwórko z kamerami'); await place(page, 253.3, -255.5, 0.33); expect(await page.evaluate(() => window.__game.fort.opened)).toBe(false); await press('Naciśnij E, aby zadzwonić')
  const choice = page.locator('#choice'), sub = page.locator('#subtitle'), quiz = async (ask: string, key: string) => { await expect(choice).toContainText(ask, { timeout: 45_000 }); await expect(choice).toBeVisible(); await page.keyboard.press(key); await expect(choice).toBeHidden() }
  await quiz('Ile gołębi jest prawdziwych?', 'Digit3'); await expect(sub).toContainText('CO ZE STEFANEM?', { timeout: 15_000 }); await quiz('Ile gołębi jest prawdziwych?', 'Digit2'); await expect(sub).toContainText('Stefan jest czysty', { timeout: 15_000 })
  await page.keyboard.press('Escape'); await quiz('Kto rano wyłącza Księżyc', 'Digit3'); await page.waitForTimeout(600); await page.keyboard.press('Escape'); await quiz('Gdzie byłeś zeszłej nocy?', 'Digit1'); await skip(page); await expect(goal).toHaveText('Strąć trzy puszki z jego płotu')
  await ride(page); await expect(goal).toHaveText('Strąć trzy puszki z jego płotu'); await place(page, 247.4, -259.9, 0.41); for (let k = 0; k < 20 && (await page.evaluate(() => window.__game.drama.tins.left)); k++) { await page.keyboard.press('KeyQ'); await page.waitForTimeout(1200) }
  await skip(page); await expect(goal).toHaveText('Zabierz niebieskie auto'); await page.waitForFunction(() => window.__game.fort.opened, null, { timeout: 45_000 })
  await page.keyboard.press('KeyC'); expect(await car()).toEqual([false, true, true]); await place(page, 249.1, -244.8, 0.2); await press('Naciśnij E, aby zabrać niebieskie auto'); await skip(page); await page.waitForFunction(() => window.__game.bike.car, null, { timeout: 5000 }); await expect(goal).toHaveText('Znajdź żółtego busa przy placu zabaw'); expect(await car()).toEqual([true, false, true]); await expect.poll(() => page.evaluate(() => window.__game.jukebox.now), { timeout: 10_000 }).toBe('radio1'); await expect(page.locator('#swap')).not.toHaveAttribute('hidden')
  const a = await page.evaluate(() => [window.__game.bike.x, window.__game.bike.y]); await page.waitForTimeout(800); await page.keyboard.down('KeyW'); await page.waitForTimeout(1800); await page.keyboard.up('KeyW'); const b = await page.evaluate(() => [window.__game.bike.x, window.__game.bike.y]); expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThan(5)
  await page.keyboard.press('KeyC'); await expect.poll(car).toEqual([false, true, false]); await ride(page); await expect(goal).toHaveText('Znajdź żółtego busa przy placu zabaw'); await page.keyboard.press('KeyC'); await expect.poll(car).toEqual([true, false, true]); expect(errors).toEqual([])
})
test('the couriers by the yellow van: they talk of Skinder and the Prezes, send Domel up a tree, then reach for their guns', async ({ page }) => {
  test.setTimeout(120_000); const errors = watch(page); await page.addInitScript(() => { if (!localStorage.getItem('tomaszowo.story')) localStorage.setItem('tomaszowo.story', JSON.stringify({ done: 'car', told: true, crossed: [] })) }); await ride(page)
  const goal = page.locator('#goal'), said = page.locator('#subtitle'); await expect(goal).toHaveText('Znajdź żółtego busa przy placu zabaw'); expect(await page.evaluate(() => window.__game.couriers.vans.length)).toBe(2)
  await place(page, -20.5, 24, 0); await expect(page.locator('#prompt')).toHaveText('Naciśnij E, aby zagadać do kurierów', { timeout: 30_000 }); await expect(page.locator('#prompt')).toHaveClass(/on/, { timeout: 30_000 }); await page.keyboard.press('KeyE')
  await expect(said).toHaveText(/^PAT: My w nocy byliśmy u Skindera/, { timeout: 60_000 }); expect(await page.evaluate(() => window.__game.couriers.fighting)).toBe(false); await expect(said).toContainText('wleź na drzewo', { timeout: 60_000 }); await ended(page); await expect(goal).toHaveText('Znokautuj kurierów')
  await page.waitForFunction(() => window.__game.couriers.fighting, null, { timeout: 60_000 }); await expect(page.locator('#gun')).toBeVisible(); await expect(page.locator('#shoot')).not.toHaveAttribute('hidden'); expect(errors).toEqual([])
})
test('F knocks the three out; a paper from a pocket leads to Szelma in a hedge and the board of plot 3', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page); await page.addInitScript(() => { if (!localStorage.getItem('tomaszowo.story')) localStorage.setItem('tomaszowo.story', JSON.stringify({ done: 'couriers', told: true, crossed: [] })) }); await ride(page)
  const goal = page.locator('#goal'), prompt = page.locator('#prompt'), letter = page.locator('#letter'), press = async (text: string, timeout = 30_000) => { await expect(prompt).toHaveText(text, { timeout }); await expect(prompt).toHaveClass(/on/, { timeout }); await page.keyboard.press('KeyE') }
  await expect(goal).toHaveText('Znokautuj kurierów'); await place(page, -20.5, 17, 0); await page.waitForFunction(() => window.__game.couriers.fighting, null, { timeout: 30_000 })
  for (let k = 0; k < 120 && !(await page.evaluate(() => window.__game.story.passed('shootout'))); k++) { await page.evaluate(() => { window.__game.life.hearts = 3 }); await page.keyboard.press('KeyF'); await page.waitForTimeout(300) }
  await expect(goal).toHaveText('Zobacz, co mu wypadło z kurtki'); expect(await page.evaluate(() => window.__game.couriers.people.filter(q => q.van === 0).every(q => q.state === 'down'))).toBe(true)
  await place(page, -20.8, 24.6, 0); await press('Naciśnij E, aby podnieść papier', 60_000); await expect(letter).toBeVisible(); await expect(letter).toContainText('TOMASZOWO 2'); await page.waitForTimeout(600); await page.keyboard.press('Escape'); await expect(letter).toBeHidden()
  await expect(goal).toHaveText('Znajdź Tomaszowo 2'); await place(page, 487.5, 266.5, Math.PI); await press('Naciśnij E, aby pogadać z facetem w żywopłocie', 60_000)
  await expect(page.locator('#subtitle')).toContainText('SZELMA: Szelma. Dariusz Szelma.', { timeout: 30_000 }); await page.keyboard.press('Escape'); const glass = page.locator('#glass'); await expect(glass).toBeVisible({ timeout: 10_000 }); await expect(glass).toContainText('0/3')
  for (const [k, id] of ['desks', 'pools', 'faces'].entries()) { await page.evaluate(id => { const q = window.__game.drama.glass, c = q.clues.find((c: any) => c.id === id), dx = c.x - q.eye.x, dy = c.y - q.eye.y; q.yaw = Math.atan2(-dx, dy); q.pitch = Math.atan2(c.z - q.eye.z, Math.hypot(dx, dy)) }, id); if (k < 2) await expect(glass).toContainText(`${k + 1}/3`, { timeout: 40_000 }) }
  await expect(glass).toBeHidden({ timeout: 60_000 }); await skip(page); await expect(goal).toHaveText('Obejrzyj działkę 3')
  await place(page, 492.6, 273.4, 0); await press('Naciśnij E, aby przeczytać tablicę budowy', 150_000); await expect(letter).toContainText('trzema basenami'); await page.waitForTimeout(600); await page.keyboard.press('Escape'); await skip(page); await expect(goal).toHaveText('Wybierz, co dalej'); await expect(page.locator('#choice')).toBeVisible({ timeout: 30_000 })
  expect(await page.evaluate(() => JSON.stringify(window.__game.story))).not.toMatch(new RegExp(String.fromCharCode(107, 114, 117, 103), 'i')); expect(errors).toEqual([])
})
test('the choice after plot 3: looking for Kamil leads back to the campfire, and a reload keeps it', async ({ page }) => {
  test.setTimeout(90_000); const errors = watch(page); await page.addInitScript(() => { if (!localStorage.getItem('tomaszowo.story')) localStorage.setItem('tomaszowo.story', JSON.stringify({ done: 'villa', told: true, crossed: [] })) }); await ride(page)
  const choice = page.locator('#choice'); await expect(choice).toBeVisible({ timeout: 30_000 }); await expect(choice).toContainText('szukaj dalej Kamila'); await page.keyboard.press('Digit2'); await expect(choice).toBeHidden()
  await expect(page.locator('#goal')).toHaveText('Wróć do ogniska'); await ride(page); await expect(page.locator('#goal')).toHaveText('Wróć do ogniska'); await expect(choice).toBeHidden(); expect(errors).toEqual([])
})
test('following the money: Szelma sends Domel to the warehouse, a man in a check suit talks and shoots, then try again', async ({ page }) => {
  test.setTimeout(150_000); const errors = watch(page); await page.addInitScript(() => { if (!localStorage.getItem('tomaszowo.story')) localStorage.setItem('tomaszowo.story', JSON.stringify({ done: 'villa', told: true, crossed: [] })) }); await ride(page)
  const goal = page.locator('#goal'), prompt = page.locator('#prompt'), choice = page.locator('#choice'), sub = page.locator('#subtitle'), over = page.locator('#over')
  await expect(choice).toBeVisible({ timeout: 30_000 }); await page.keyboard.press('Digit1'); await expect(goal).toHaveText('Wróć do Szelmy')
  await place(page, 487.5, 266.5, Math.PI); await expect(prompt).toHaveText('Naciśnij E, aby zapytać Szelmę o kasę', { timeout: 60_000 }); await expect(prompt).toHaveClass(/on/, { timeout: 30_000 }); await page.keyboard.press('KeyE')
  await page.waitForTimeout(1200); await page.keyboard.press('Escape'); const book = page.locator('#case'), verify = book.locator('footer button'), card = (id: string) => page.click(`[data-card=${id}]`); await expect(book).toBeVisible({ timeout: 15_000 }); await expect(verify).toBeDisabled()
  for (const id of ['roofs', 'waybill', 'pools']) await card(id); await verify.click(); await expect(book).toContainText('2 z 3 zweryfikowane'); await book.locator('ol li').nth(2).locator('button').click(); await card('palms'); await verify.click(); await expect(book).toBeHidden({ timeout: 15_000 }); await skip(page)
  await expect(goal).toContainText('Jedź za żółtym busem', { timeout: 60_000 }); await page.waitForFunction(() => window.__game.drama.tail.on, null, { timeout: 10_000 }); await place(page, 502.6, 513, 0)
  await expect(page.locator('body')).toHaveClass(/cinema/, { timeout: 30_000 }); await expect(sub).toContainText('SZEF: Brawo. Brawo. Brawo.', { timeout: 30_000 })
  const still = await page.evaluate(() => [window.__game.bike.x, window.__game.bike.y]); await page.keyboard.press('KeyF'); await page.keyboard.press('KeyQ'); await page.keyboard.down('KeyW'); await page.waitForTimeout(600); await page.keyboard.up('KeyW'); expect(await page.evaluate(() => [window.__game.bike.x, window.__game.bike.y, window.__game.bottles.list.length])).toEqual([...still, 0])
  await page.evaluate(() => { const s = window.__game.sound, f = s.fatal.bind(s), w = window as any; w.fatal = 0; s.fatal = () => { w.fatal++; f() } }); await page.evaluate(() => { const e = window.__game.ending!; e.t = e.bang - 2.5 }); await expect(sub).toContainText('na etapie weryfikacji', { timeout: 10_000 })
  await expect(over).toBeVisible({ timeout: 15_000 }); expect(await page.evaluate(() => (window as any).fatal)).toBe(1); await expect(over).toContainText('KONIEC GRY'); await page.waitForTimeout(800); await page.keyboard.press('KeyE')
  await expect(over).toBeHidden(); await expect(choice).toBeVisible({ timeout: 30_000 }); await expect(choice).toContainText('Co teraz?'); await expect(page.locator('body')).not.toHaveClass(/cinema/); expect(errors).toEqual([])
})
test('a trick fills the can, Shift drinks it and the bike goes faster than it can', async ({ page }) => {
  const errors = watch(page); await ride(page); const can = page.locator('#fuel'); await expect(can).toHaveAttribute('aria-label', 'Ciuchex Soda'); await expect(can).toHaveClass(/none/)
  await page.evaluate(() => { const g = window.__game; g.flow.fuel = 1; Object.assign(g.bike, { x: 27.4, y: -10, heading: Math.PI, vf: 14, vs: 0 }) }); await expect(can).not.toHaveClass(/none/); await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft')
  await expect(can).toHaveClass(/gulp/, { timeout: 4000 }); await page.waitForFunction(() => window.__game.flow.fuel < 0.7, null, { timeout: 6000 }); await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyW'); expect(errors).toEqual([])
})
/** Turns Kamil to the next pin, or to the next dog, and keeps W down until this part of the night is over. */
const walk = async (page: any, part: string) => {
  await page.waitForFunction((q: string) => window.__game.drama.played.part === q, part, { timeout: 60_000 }); await page.evaluate(() => { const D = window.__game.drama; clearInterval((window as any).bot); (window as any).bot = setInterval(() => { const q = D.played, w = q.walker, d = q.part === 'rockyta' ? D.folk.pack.dogs.find((d: any) => !d.calm) : null, t = d ? [d.x, d.y] : q.way?.next; if (t && !w.held) w.heading = Math.atan2(-(t[0] - w.x), t[1] - w.y) }, 16) })
  await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft'); for (let k = 0; k < 400 && (await page.evaluate((q: string) => window.__game.drama.played.part === q, part)); k++) { if (part === 'rockyta') await page.keyboard.press('KeyE'); await page.waitForTimeout(150) } await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft'); expect(await page.evaluate(() => window.__game.drama.played.part)).not.toBe(part)
}
const nights = async (page: any, done: string) => { await page.addInitScript((done: string) => { if (!localStorage.getItem('tomaszowo.story')) localStorage.setItem('tomaszowo.story', JSON.stringify({ done, told: true, crossed: [], branch: 'kamil' })) }, done); await ride(page); await page.waitForFunction(() => window.__game.cast, null, { timeout: 60_000 }) }
/** Press E where the step is, and Escape through its talk up to the part that is walked. */
const enter = async (page: any, x: number, y: number, h: number, prompt: string) => { await place(page, x, y, h); await expect(page.locator('#prompt')).toHaveText(prompt, { timeout: 60_000 }); await expect(page.locator('#prompt')).toHaveClass(/on/, { timeout: 30_000 }); await page.keyboard.press('KeyE'); await page.waitForFunction(() => window.__game.drama.stage.on, null, { timeout: 20_000 }); await page.waitForTimeout(500); await page.keyboard.press('Escape') }
test('the watch in the field: Domel puts it on, and the player is Kamil who runs from him', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page); await nights(page, 'choice'); const goal = page.locator('#goal'), sub = page.locator('#subtitle')
  await place(page, -440, -144, 0); await expect(page.locator('#prompt')).toHaveText('Naciśnij E, aby zapytać, co się naprawdę stało', { timeout: 60_000 }); await expect(page.locator('#prompt')).toHaveClass(/on/, { timeout: 30_000 }); await page.keyboard.press('KeyE'); await expect(sub).toContainText('Nie ma go w Bukowinie.', { timeout: 20_000 }); await skip(page); await expect(goal).toHaveText('Znajdź zegarek w polu')
  await enter(page, -424, -153.5, 0, 'Naciśnij E, aby podnieść zegarek'); await walk(page, 'flee'); await expect(sub).toContainText('Przewróciłem się o własne nogi', { timeout: 30_000 }); expect(await page.evaluate(() => [window.__game.village.light, window.__game.drama.stage.kamil.here])).toEqual(['morning', false]); await skip(page)
  await expect(goal).toHaveText('Znajdź tego, kto błyskał'); expect(await page.evaluate(() => window.__game.drama.stage.owner)).toBe(true); await ride(page); await expect(goal).toHaveText('Znajdź tego, kto błyskał'); expect(errors).toEqual([])
})
test('Jurek and his hen, the wet children and the ghosts', async ({ page }) => {
  test.setTimeout(300_000); const errors = watch(page); await nights(page, 'watch'); const goal = page.locator('#goal'), sub = page.locator('#subtitle'); await expect(goal).toHaveText('Znajdź tego, kto błyskał')
  await enter(page, -172.6, -116, 0, 'Naciśnij E, aby zagadać do fotografa'); await walk(page, 'jurek'); await expect(sub).toContainText('JERZY „JUREK”: Stój!', { timeout: 20_000 }); await expect(page.locator('#photo')).toBeVisible({ timeout: 90_000 }); expect(await page.locator('#photo img').getAttribute('src')).toMatch(/^data:image\/jpeg/); await skip(page); await expect(page.locator('#photo')).toBeHidden()
  await expect(goal).toHaveText('Znajdź trójkę dzieciaków na rowerach'); await enter(page, -112.5, -90, 0, 'Naciśnij E, aby pogadać z dzieciakami'); await expect(page.locator('#when')).toContainText('02:10', { timeout: 30_000 }); await walk(page, 'kids'); await expect(sub).toContainText('DUCHY:', { timeout: 20_000 }); await skip(page); await expect(goal).toHaveText('Znajdź Rockytę i trzy psy'); expect(errors).toEqual([])
})
test('Rockyta with Luna, Leon and Binladen, then old Skinder and the three in yellow', async ({ page }) => {
  test.setTimeout(300_000); const errors = watch(page); await nights(page, 'kids'); const goal = page.locator('#goal'), sub = page.locator('#subtitle')
  await enter(page, 30.2, -112, 0, 'Naciśnij E, aby zagadać do Rockyty'); await walk(page, 'rockyta'); expect(await page.evaluate(() => window.__game.folk.pack.left)).toBe(0); await expect(sub).toContainText('Binladen cię lubi', { timeout: 20_000 }); await skip(page); await expect(goal).toHaveText('Odwiedź starego Skindera')
  await enter(page, 225, -299, 0, 'Naciśnij E, aby pogadać ze Skinderem'); await walk(page, 'skinder'); await skip(page); await expect(goal).toHaveText('Zapytaj człowieka z kamerami'); expect(errors).toEqual([])
})
test('the last minute before 3:33 as the cameras saw it; then the trail ends', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page); await nights(page, 'skinder'); const goal = page.locator('#goal'), sub = page.locator('#subtitle')
  await enter(page, 253.3, -255, 0, 'Naciśnij E, aby zadzwonić'); await expect(page.locator('#cam')).toContainText('20.06.1999   03:32', { timeout: 20_000 }); expect(await page.evaluate(() => window.__game.garage.open)).toBe(false); await walk(page, 'garage'); await expect(sub).toContainText('Zamknięte?!', { timeout: 20_000 }); await walk(page, 'trail')
  await expect(page.locator('#choice')).toContainText('Wpuść mnie!', { timeout: 30_000 }); await page.keyboard.press('Digit1'); await expect(sub).toContainText('Powiedz Domelowi...', { timeout: 30_000 }); await expect(sub).toContainText('Odpowiedział jak normalny człowiek.', { timeout: 30_000 }); await ended(page); await expect(goal).toHaveText('Poproś Rockytę o psy'); expect(await page.evaluate(() => window.__game.garage.open)).toBe(true); expect(errors).toEqual([])
})
test('the playground: empty bottles under a swing break under the wheels', async ({ page }) => {
  const errors = watch(page); await ride(page); const s = await page.evaluate(() => { const s = window.__game.playground.seats[1]; return { x: s.x, y: s.y, a: s.a } })
  await place(page, s.x + Math.sin(s.a) * 3, s.y - Math.cos(s.a) * 3, s.a); await page.evaluate(() => { window.__game.bike.vf = 9 })
  await page.waitForFunction(() => { const p = window.__game.playground; return p.empties.some((e: any) => e.broken) && p.seats.some((s: any) => Math.abs(s.angle) > 0.4) }, null, { timeout: 10_000 }); expect(errors).toEqual([])
})
test('two wrecks: one can be jumped over, by the other somebody small runs off', async ({ page }) => {
  const errors = watch(page); await ride(page); await place(page, 435, 486, -0.2); await page.evaluate(() => { window.__game.bike.vf = 14 }); await page.keyboard.down('KeyW')
  await page.waitForFunction(() => { const g = window.__game, b = g.bike; return b.airborne && b.z - g.world.ground(b.x, b.y) > 1 }, null, { timeout: 6000 }); await page.keyboard.up('KeyW'); await expect(page.locator('#caption')).toContainText('nie jest balon pogodowy', { timeout: 4000 })
  await place(page, -337, -110, -1.6); await page.waitForTimeout(300); expect(await page.evaluate(() => window.__game.ufos.small.here)).toBe(true); await place(page, -326, -108, -1.6); await page.waitForFunction(() => !window.__game.ufos.small.here, null, { timeout: 3000 })
  await expect(page.locator('#caption')).toContainText('DOMEL: Już nigdy nie piję', { timeout: 12_000 }); expect(errors).toEqual([])
})
/** Escape up to the next question. */
const skip2 = async (page: any) => { for (let k = 0; k < 40 && !(await page.locator('#choice').isVisible()); k++) { await page.evaluate(() => { if (window.__game.drama.stage.on && !window.__game.pick.open) for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })) }); await page.waitForTimeout(250) } await expect(page.locator('#choice')).toBeVisible() }
/** Points the magnifying glass at everything that is to be found on a print. */
const search = async (page: any, clock: string, n: number) => { await expect(page.locator('#when')).toContainText(clock, { timeout: 60_000 }); await page.waitForFunction(() => window.__game.drama.glass, null, { timeout: 20_000 }); for (let k = 0; k < n; k++) { await page.evaluate(() => { const q = window.__game.drama.glass, c = q.clues.find((c: any) => !q.found.includes(c.id)), dx = c.x - q.eye.x, dy = c.y - q.eye.y; q.yaw = Math.atan2(-dx, dy); q.pitch = Math.atan2(c.z - q.eye.z, Math.hypot(dx, dy)) }); await page.waitForFunction((k: number) => (window.__game.drama.glass?.found.length ?? 9) > k, k, { timeout: 25_000 }) } await page.waitForFunction(() => !window.__game.drama.glass, null, { timeout: 40_000 }) }
test('three dogs and pepper, then what is behind the hens; from then on the can in the corner is a jar of kompot', async ({ page }) => {
  test.setTimeout(300_000); const errors = watch(page); await nights(page, 'trail'); const goal = page.locator('#goal'), sub = page.locator('#subtitle'), can = page.locator('#fuel'); await expect(can).toHaveAttribute('aria-label', 'Ciuchex Soda')
  await enter(page, 30.2, -112, 0, 'Naciśnij E, aby poprosić o psy'); await ended(page); await expect(goal).toHaveText('Zapytaj Jurka, co widział w górze'); await enter(page, -172.6, -116, 0, 'Naciśnij E, aby poprosić o zdjęcia')
  await search(page, '0:50', 2); await search(page, '3:33', 1); await search(page, '3:34', 1); await expect(sub).toContainText('Kocham tanie piwo', { timeout: 20_000 }); await skip(page); await expect(goal).toHaveText('Zapytaj faceta w kapeluszu o garaż 14'); await expect(can).toHaveAttribute('aria-label', 'Kompot'); await ride(page); await expect(can).toHaveAttribute('aria-label', 'Kompot'); expect(errors).toEqual([])
})
test('Szelma has to answer three questions; then the radio', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page); await nights(page, 'photos'); const goal = page.locator('#goal'), sub = page.locator('#subtitle'), choice = page.locator('#choice'); await place(page, 487.5, 266.5, Math.PI); await expect(page.locator('#prompt')).toHaveText('Naciśnij E. Tym razem ty pytasz.', { timeout: 60_000 }); await expect(page.locator('#prompt')).toHaveClass(/on/, { timeout: 30_000 }); await page.keyboard.press('KeyE')
  for (const [ask, says] of [['Kto oddychał', 'SZELMA: Nie.'], ['Dlaczego boisz się', 'Bo pije kompot'], ['Skąd wiesz', 'Poznaliśmy się cztery razy']]) { await expect(choice).toBeVisible({ timeout: 60_000 }); await expect(choice.locator('button').first()).toContainText(ask); await page.keyboard.press('Digit1'); await expect(sub).toContainText(says, { timeout: 60_000 }) } await skip(page)
  await expect(goal).toHaveText('Powiedz o tym człowiekowi z kamerami'); await enter(page, 253.3, -255, 0, 'Naciśnij E, aby zadzwonić'); await ended(page); await expect(goal).toHaveText('Bądź na dachu długiego bloku o 3:33'); expect(errors).toEqual([])
})
test('3:33 on the roof: three aerials are turned toward the airfield and the lamps go out; off the edge is a new try, over the planks is the balloon; then the hill and its three machines', async ({ page }) => {
  test.setTimeout(420_000); const errors = watch(page); await nights(page, 'radio'); const goal = page.locator('#goal'), sub = page.locator('#subtitle'); await enter(page, 12.5, -122.5, 0, 'Naciśnij E, aby wsadzić motor do windy'); await page.waitForFunction(() => window.__game.drama.sky.aerials.on, null, { timeout: 20_000 }); await expect(goal).toContainText('Anteny na lotnisko: 0/3'); expect(await page.evaluate(() => window.__game.drama.sky.run.on)).toBe(false)
  const dark = () => page.evaluate(() => window.__game.village.shared.dark.value.z); expect(await dark()).toBeGreaterThan(400); for (let k = 0; k < 3; k++) { await page.evaluate((k: number) => { const g = window.__game, q = g.drama.sky.aerials.list[k], [x, y] = g.world.deck.at(q.along, q.side * 0.4); Object.assign(g.bike, { x, y, vf: 0, vs: 0 }) }, k); if (k < 2) await expect(goal).toContainText(`Anteny na lotnisko: ${k + 1}/3`, { timeout: 10_000 }) } await page.waitForFunction(() => window.__game.drama.stage.on, null, { timeout: 10_000 }); expect(await dark()).toBeLessThan(20); await skip(page); await page.waitForFunction(() => window.__game.drama.sky.run.on, null, { timeout: 20_000 }); await expect(goal).toHaveText('Wskocz na balon'); expect(await page.evaluate(() => [window.__game.bike.z > 12, window.__game.village.light, window.__game.crowd.group.visible])).toEqual([true, 'dream', false])
  await page.evaluate(() => { const g = window.__game, [x, y] = g.world.deck.at(0, 9); Object.assign(g.bike, { x, y }) }); await expect(page.locator('#caption')).toContainText('Nie trafiłem w balon', { timeout: 20_000 }); await page.waitForFunction(() => window.__game.drama.sky.run.on && window.__game.bike.z > 12, null, { timeout: 10_000 }); expect(await page.evaluate(() => window.__game.life.hearts)).toBe(3)
  await page.evaluate(() => { (window as any).bot = setInterval(() => { const g = window.__game, d = g.world.deck; g.life.hearts = 3; if (!d || !g.drama.sky.run.on || g.bike.airborne) return; const [a] = d.local(g.bike.x, g.bike.y), [x, y] = a < -12 ? d.at(-10, 1.6) : a < 1 ? d.at(3, -3.6) : d.at(60, -4.35); g.bike.heading = Math.atan2(-(x - g.bike.x), y - g.bike.y) }, 8) }); await page.keyboard.down('KeyW'); await page.waitForFunction(() => window.__game.drama.stage.on, null, { timeout: 60_000 }); await page.keyboard.up('KeyW')
  await expect(sub).toContainText('W mojej siatce jest motor!', { timeout: 20_000 }); await page.reload(); await page.waitForFunction(() => window.__game?.ready); await expect(goal).toHaveText('Bądź na dachu długiego bloku o 3:33')   // the jump cannot be kept
  expect(errors).toEqual([])
})
test('the hill: three machines are switched off, and Domel is back on the road from Bukowina', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page); await nights(page, 'roof'); await page.evaluate(() => { const g = window.__game; g.story.at = g.story.steps.findIndex((s: any) => s.id === 'jump'); g.drama.soar(() => { g.story.finish('jump'); g.landed = true }) }); await page.waitForTimeout(800); for (let k = 0; k < 60 && (await page.evaluate(() => window.__game.drama.played.part)) !== 'plugs'; k++) { await page.evaluate(() => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })) }); await page.waitForTimeout(250) }
  expect(await page.evaluate(() => { const g = window.__game, H = { x: -428, y: -292 }; return g.world.ground(H.x, H.y) - g.world.ground(H.x + 60, H.y) })).toBeGreaterThan(5); await expect(page.locator('#when')).toContainText('Znajdź, kto tam krzyczy.', { timeout: 20_000 }); expect(await page.evaluate(() => [window.__game.folk.storm.on, window.__game.drama.sky.machines.list.some((m: any) => m.seen)])).toEqual([true, false])
  await page.evaluate(() => { clearInterval((window as any).bot); (window as any).bot = setInterval(() => { const D = window.__game.drama, w = D.played.walker, m = D.sky.machines?.list.find((m: any) => m.on); if (m && !w.held) w.heading = Math.atan2(-(m.x - w.x), m.y - w.y) }, 16) }); await page.keyboard.down('KeyW'); for (let k = 0; k < 300 && (await page.evaluate(() => window.__game.drama.played.part)); k++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120) } await page.keyboard.up('KeyW'); expect(await page.evaluate(() => window.__game.drama.sky.machines.left)).toBe(0)
  await skip(page); await page.waitForFunction(() => (window.__game as any).landed, null, { timeout: 20_000 }); expect(await page.evaluate(() => { const g = window.__game, H = { x: -428, y: -292 }; return [g.world.deck, Math.abs(g.world.ground(H.x, H.y) - g.world.ground(H.x + 60, H.y)) < 3, g.drama.sky.all.some((a: any) => a.here)] })).toEqual([null, true, false]); expect(errors).toEqual([])
})
test('the gnome is touched, the ground opens, he counts, and the rocket leaves; its washing machine lies on the way to the airfield', async ({ page }) => {
  test.setTimeout(240_000); const errors = watch(page); await nights(page, 'jump'); const goal = page.locator('#goal'), sub = page.locator('#subtitle'), R = (k: string) => page.evaluate((k: string) => window.__game.drama.rocket[k], k); await expect(goal).toHaveText('Jedź do domu z kamerami. Szybko!'); expect(await page.evaluate(() => window.__game.village.light)).toBe('dream'); expect(await R('phase')).toBe('shut')
  await enter(page, 253.6, -247.0, 0, 'Naciśnij E, aby dotknąć krasnala'); await ended(page); await expect(goal).toContainText('UCIEKAJ!'); expect(await R('phase')).toBe('counts'); expect(await page.evaluate(() => window.__game.village.shared.pit.value.z)).toBeGreaterThan(5)
  await place(page, 238, -268, 0); await expect(sub).toContainText('LECĘ! Młody', { timeout: 30_000 }); expect(await R('phase')).toBe('flies'); await skip(page); await expect(goal).toHaveText('Jedź na lotnisko. Tam spadła pralka.'); await page.reload(); await page.waitForFunction(() => window.__game?.ready); await expect(goal).toHaveText('Jedź na lotnisko. Tam spadła pralka.'); expect([await R('phase'), await R('landed')]).toEqual(['away', true])
  await place(page, 503.5, 463, 0); await expect(page.locator('#caption')).toContainText('Jest pralka', { timeout: 20_000 }); expect(errors).toEqual([])
})
test('the good ending: who drinks wakes up by the fire, who likes only cheap beer sees a robber jump off a beer truck at three', async ({ page }) => {
  test.setTimeout(420_000); const errors = watch(page); await nights(page, 'launch'); const goal = page.locator('#goal'), sub = page.locator('#subtitle'), choice = page.locator('#choice'); await expect(goal).toHaveText('Jedź na lotnisko. Tam spadła pralka.'); await place(page, 501, 507, 0); await expect(sub).toContainText('SZEF: Brawo.', { timeout: 60_000 }); await skip2(page)
  await page.keyboard.press('Digit1'); await expect(sub).toContainText('Moja głowa... Było ognisko.', { timeout: 20_000 }); await skip2(page); await page.keyboard.press('Digit2'); await expect(sub).toContainText('Po tym zawsze boli mnie głowa', { timeout: 20_000 }); await skip(page).catch(() => {}); for (let k = 0; k < 40 && !(await page.locator('#finis').isVisible()); k++) { await page.evaluate(() => { if (window.__game.drama.stage.on) for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true })) }); await page.waitForTimeout(400) }
  await expect(page.locator('#finis')).toContainText('ZWERYFIKOWANO'); await page.keyboard.press('KeyE'); await expect(page.locator('#finis')).toBeHidden(); await expect(goal).toHaveText('Koniec. Jeździj, gdzie chcesz.'); await page.waitForFunction(() => window.__game.drama.stage.kamil.here && window.__game.drama.sky.has('tv'), null, { timeout: 10_000 }); await ride(page); await expect(goal).toHaveText('Koniec. Jeździj, gdzie chcesz.'); expect(errors).toEqual([])
})
test('Escape that closed the pause or the map does not skip the next talk', async ({ page }) => {
  test.setTimeout(120_000); const errors = watch(page); await nights(page, 'watch'); const sub = page.locator('#subtitle'); await place(page, -172.6, -116, 0); await expect(page.locator('#prompt')).toHaveClass(/on/, { timeout: 30_000 })
  await page.keyboard.press('Escape'); await expect(page.locator('#pause')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('#pause')).toBeHidden(); await page.keyboard.press('KeyM'); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await page.waitForTimeout(400)
  await page.keyboard.press('KeyE'); await expect(sub).toContainText('Nie ruszaj się. To jej lepszy profil.', { timeout: 5_000 }); expect(await page.evaluate(() => window.__game.drama.played.part)).toBeNull(); await expect(sub).toContainText('To jest kura.', { timeout: 8_000 }); expect(errors).toEqual([])
})
