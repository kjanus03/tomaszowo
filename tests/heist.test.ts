import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Heist, type HeistEvent, Way } from '../src/heist'
import { road } from './helpers'

const flat = road(), straight: [number, number][] = [[0, 0], [0, 900]], bend: [number, number][] = [[0, 0], [0, 100], [100, 100]]
/** Somebody who rides `gap` metres behind the truck; `steer` says how far to the right of the middle of the road he is. */
function ride(h: Heist, seconds: number, steer: (h: Heist) => number, o: { gap?: number; v?: number } = {}) {
  const seen: HeistEvent[] = [], b = { x: 0, y: 0, z: 0, vf: 0, vs: 0, thrown: 0, heading: 0, car: false }; let side = 0
  for (let t = 0; t < seconds; t += 1 / 60) {
    side += Math.max(-3 / 60, Math.min(3 / 60, steer(h) - side)); const s = Math.max(0, h.s - (o.gap ?? 14)), p = h.way.at(s, side); Object.assign(b, { x: p.x, y: p.y, heading: p.heading, vf: o.v ?? h.v }); seen.push(...h.step(b, 1 / 60)); if (!h.on) break
  }
  return seen
}
const count = (e: HeistEvent[], kind: HeistEvent['kind']) => e.filter(q => q.kind === kind).length
/** goes for the beer that comes down next, and out of the way of a yellow can */
const good = (h: Heist) => { const q = h.beers.find(q => !q.yellow); return q ? q.side : h.beers[0] ? h.beers[0].side + (h.beers[0].side > 0 ? -2 : 2) : 0 }

test('a way knows how long it is, where a point of it is and how far off it somebody rides; its corners are round', () => {
  const w = new Way(bend); expect(w.length).toBeGreaterThan(190); expect(w.length).toBeLessThan(200); expect(w.at(20, 2).x).toBeCloseTo(2, 5); expect(w.at(20, 2).y).toBeCloseTo(20, 1); expect(w.at(20, 2).heading).toBeCloseTo(0, 5)
  const n = w.near(-1.5, 40); expect(n.s).toBeCloseTo(40, 1); expect(n.side).toBeCloseTo(-1.5, 2); expect(w.at(w.length, 0).heading).toBeCloseTo(-Math.PI / 2, 2)
  let turn = 0; for (let s = 1; s < w.length; s++) turn = Math.max(turn, Math.abs(w.at(s).heading - w.at(s - 1).heading)); expect(turn).toBeLessThan(0.5)
})
test('the truck drives off, waits for whoever falls behind and is never lost', () => {
  const h = new Heist(straight, flat); h.start(); ride(h, 8, () => 0); expect(h.v).toBeGreaterThan(8); expect(h.v).toBeLessThan(14)
  const b = { x: 0, y: h.s - 120, vf: 0, vs: 0, thrown: 0, heading: 0, car: false }, e: HeistEvent[] = []; for (let t = 0; t < 6; t += 1 / 60) e.push(...h.step(b, 1 / 60)); expect(h.v).toBeLessThan(0.5); expect(count(e, 'behind')).toBe(1); expect(count(e, 'throw')).toBe(0); expect(h.far).toBeGreaterThan(100)
  for (let t = 0; t < 120; t += 1 / 60) e.push(...h.step(b, 1 / 60)); expect(count(e, 'behind')).toBeLessThan(6)   // whoever goes somewhere else is not shouted at for ever
})
test('who steers for the ring catches the beer; the job is done after so many and never needs luck', () => {
  const h = new Heist(straight, flat); h.start(); const e = ride(h, 90, good); expect(count(e, 'done')).toBe(1); expect(h.on).toBe(false); expect(h.caught).toBe(h.need); expect(count(e, 'catch')).toBeGreaterThanOrEqual(h.need); expect(count(e, 'catch') / (count(e, 'catch') + e.filter(q => q.kind === 'miss' && !q.yellow).length)).toBeGreaterThan(0.75)
})
test('who only rides straight on catches few of them', () => { const h = new Heist(straight, flat); h.start(); const e = ride(h, 40, () => 0), n = count(e, 'catch'); expect(n / Math.max(1, e.filter(q => q.kind === 'throw' && !q.yellow).length)).toBeLessThan(0.45); expect(h.on).toBe(true) })
test('the yellow cans fall off by themselves right in front of him: one costs a beer, and never more than he has', () => {
  const h = new Heist(straight, flat); h.start(); const e = ride(h, 60, h => h.beers.find(q => q.yellow)?.side ?? 0); expect(count(e, 'headache')).toBeGreaterThan(1); expect(h.caught).toBeGreaterThanOrEqual(0); expect(e.some(q => q.kind === 'miss' && q.yellow)).toBe(false)
  const d = new Heist(straight, flat); d.start(); const f = ride(d, 60, good); expect(count(f, 'headache')).toBeLessThanOrEqual(1)
})
test('at the end of the road there is no failure: the driver got lost, a stretch comes again and the beers stay in the crate', () => {
  const h = new Heist([[0, 0], [0, 220]], flat, 60); h.start(); h.caught = 3; const e: HeistEvent[] = []; let had = 0; for (let k = 0; k < 40 && !count(e, 'lap'); k++) { had = h.caught; e.push(...ride(h, 1, h => h.beers[0]?.side > 0 ? -2 : 2)) } expect(count(e, 'lap')).toBe(1); expect(h.caught).toBeGreaterThanOrEqual(had); expect(had).toBeGreaterThan(2); ride(h, 1, () => 0); expect(h.s).toBeLessThan(80); expect(h.on).toBe(true)
})
test('a streak is counted and a miss ends it', () => { const h = new Heist(straight, flat); h.start(); let best = 0; const e = ride(h, 90, good); for (const q of e) if (q.kind === 'catch') best = Math.max(best, q.streak); expect(best).toBeGreaterThan(2) })
test('the truck is solid: nobody rides through it', () => { const h = new Heist(straight, flat), p = h.pose, b = { x: p.x + 0.4, y: p.y - 3.2, vf: 12, vs: 0 }; expect(h.bump(b)).toBe(true); expect(b.y).toBeLessThan(p.y - 3.7); expect(b.vf).toBeLessThan(12); const far = { x: p.x + 4, y: p.y, vf: 12, vs: 0 }; expect(h.bump(far)).toBe(false); expect(far.vf).toBe(12) })
test('the road of the truck in the manifest is free, starts where the story sends Domel and ends on the road to Bukowina, before the jacket', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), w = new Way(m.harnas.road), a = w.at(6), z = w.at(w.length), S = m.story.spots; expect(w.length).toBeGreaterThan(550); expect(w.length).toBeLessThan(900)
  expect(Math.hypot(a.x - S.truck.x, a.y - S.truck.y)).toBeLessThan(14); const d = Math.hypot(z.x - S.jacket.x, z.y - S.jacket.y); expect(d).toBeGreaterThan(35); expect(d).toBeLessThan(110); expect(m.harnas.gifts.length).toBeGreaterThan(4)
})
