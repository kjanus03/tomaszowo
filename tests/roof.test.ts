import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { AERIAL_AT, Aerials, NEAR } from '../src/aerials'
import { Balloon, CLOUD, DROP, Guards, RoofRun } from '../src/balloon'
import { grove, GROVE, Machines, PLACES } from '../src/hill'
import { type Bike, DT, spawn, step } from '../src/bike'
import { Deck, type World } from '../src/world'
import { makeWorld } from './helpers'

const plan = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).roof
let w: World, d: Deck, b: Bike
beforeEach(() => { w = makeWorld({ blocked: () => true }); d = new Deck(plan); w.deck = d; const [x, y] = d.at(-37, -4.35); b = spawn(w, x, y, d.heading) })

test('on the roof there is only the roof: chimneys stop the bike, the walls of the house below do not', () => {
  const [x, y] = d.at(0, -4); expect(w.floor(x, y)).toBeCloseTo(plan.z, 3); expect(w.blocked(x, y, 0.4)).toBe(false); expect(w.paved(x, y)).toBe(true); const c = plan.boxes[0], [u, v] = d.at((c[0] + c[1]) / 2, (c[2] + c[3]) / 2); expect(w.blocked(u, v, 0.3)).toBe(true)
  const [p, q] = d.at(48, 0); expect(w.floor(p, q)).toBeLessThan(1); expect(w.blocked(p, q, 0.5)).toBe(false); w.deck = null; expect(w.blocked(x, y, 0.4)).toBe(true)
  const r = plan.ramp, [a, e] = d.at(r.at + r.l - 0.1, r.side); w.deck = d; expect(w.floor(a, e) - plan.z).toBeGreaterThan(r.h * 0.9)
})
/** Rides straight for the planks and says what became of it. */
const run = (k: Balloon, wait = 0, boost = false) => { for (let t = 0; t < wait; t += DT) k.step(DT); for (let t = 0; t < 20; t += DT) { step(b, { throttle: 1, steer: 0, slide: false, boost }, w, undefined as never); k.step(DT); if (k.caught(b.x, b.y, b.z)) return 'landed'; if (d.fell(b)) return 'fell' } return 'nothing' }
test('the planks carry a bike at full speed into the net of the balloon, with the soda and without', () => { for (const boost of [false, true]) { const [x, y] = d.at(-37, -4.35); b = spawn(w, x, y, d.heading); const k = new Balloon(d); k.cut(); expect(run(k, 5, boost), String(boost)).toBe('landed') } })
test('whoever starts right before the planks is too slow, and falls', () => { const [x, y] = d.at(34, -4.35); b = spawn(w, x, y, d.heading); const k = new Balloon(d); k.cut(); expect(run(k, 5)).toBe('fell') })
test('too much money: the balloon sinks below the edge, throws pepper out and slowly rises until it is out of reach', () => {
  const k = new Balloon(d), z0 = k.z; expect(k.phase).toBe('moored'); for (let t = 0; t < 5; t += DT) k.step(DT); expect(k.z).toBeCloseTo(z0, 1); expect(k.basket).toBeGreaterThan(plan.z); k.cut(); let low = 99, pepper = 0, t = 0; while (k.phase !== 'gone' && t < 90) { if (k.step(DT) === 'pepper') pepper++; low = Math.min(low, k.z); t += DT }
  expect(low).toBeLessThan(plan.z + 3); expect(pepper).toBeGreaterThan(2); expect(t).toBeGreaterThan(22); expect(t).toBeLessThan(50); expect(k.z).toBeGreaterThan(plan.z + 7)
})
test('two men on the roof shoot at who rides, fall when hit twice or run over, and never shoot through a chimney', () => {
  const g = new Guards(d, w); expect(g.men).toHaveLength(2); for (const m of g.men) expect(w.blocked(m.x, m.y, 0.3)).toBe(false); let shots = 0; const [x, y] = d.at(-10, -4); for (let t = 0; t < 8; t += DT) shots += g.step({ x, y, z: plan.z, vf: 10, vs: 0 }, DT).length; expect(shots).toBeGreaterThan(3); expect(shots).toBeLessThan(16)
  const m = g.men[0]; expect(g.shot(m.x, m.y, m.z + 1.2)).toBe('hit'); expect(g.shot(m.x, m.y, m.z + 1.2)).toBe('down'); expect(g.shot(m.x, m.y, m.z + 1.2)).toBeNull(); const o = g.men[1]; g.step({ x: o.x, y: o.y, z: plan.z, vf: 12, vs: 0 }, DT); expect(o.state).toBe('down'); expect(g.step({ x, y, z: plan.z, vf: 0, vs: 0 }, 3)).toEqual([]); g.again(); expect(g.men.every(q => q.state === 'aim')).toBe(true)
})

/** One try: Domel rides on after `wait` seconds. What it ended with, and what was heard on the way. */
const attempt = (r: RoofRun, wait: number, from = -37) => { const [x, y] = d.at(from, -4.35), heard: string[] = []; b = spawn(w, x, y, d.heading); r.begin(); for (let t = 0; t < 90; t += DT) { step(b, { throttle: t > wait ? 1 : 0, steer: 0, slide: false }, w, undefined as never); const q = r.step(b, DT); if (q.event) heard.push(q.event); if (q.event && q.event !== 'pepper') return heard } return heard }
test('one try on the roof ends in the net, in the street, or with a balloon that has left without him; after each the next try starts from the beginning', () => {
  const r = new RoofRun(d, w); expect(r.on).toBe(false); expect(attempt(r, 4).at(-1)).toBe('landed'); expect(r.on).toBe(false); expect(attempt(r, 5, 34).at(-1)).toBe('fell'); const late = attempt(r, 80); expect(late.at(-1)).toBe('gone'); expect(late.filter(e => e === 'pepper').length).toBeGreaterThan(2); expect(r.on).toBe(false)
  r.guards.men[0].state = 'down'; r.begin(); expect(r.on).toBe(true); expect(r.guards.men[0].state).toBe('aim'); expect(r.balloon.phase).toBe('sinks')
})
test('three machines make the noise on the hill; each goes off once, from close by', () => {
  const q = new Machines(100, 50); expect(q.left).toBe(3); expect(q.off(100, 50)).toBeNull(); for (const m of [...q.list]) { expect(q.running(m.kind)).toBe(true); expect(q.off(m.x + 1, m.y)).toBe(m.kind); expect(q.running(m.kind)).toBe(false); expect(q.off(m.x + 1, m.y)).toBeNull() } expect(q.left).toBe(0)
})
test('the forest stands thick round the bare top: nobody and nothing of the scene is in a tree', () => {
  const g = grove(), d = (t: { x: number; y: number }) => Math.hypot(t.x, t.y); expect(g.length).toBeGreaterThan(180); expect(g.every(t => d(t) >= GROVE.from && d(t) <= GROVE.to)).toBe(true); expect(g).toEqual(grove()); expect(g.filter(t => d(t) < 30).length).toBeGreaterThan(60)
  for (const [x, y] of Object.values(PLACES)) expect(Math.min(...g.map(t => Math.hypot(t.x - x, t.y - y)))).toBeGreaterThan(2.5); for (let a = 0; a < 6.28; a += 0.52) if (Math.abs(a - 4.05) > 0.5) expect(g.some(t => Math.abs(Math.atan2(Math.sin(Math.atan2(t.y, t.x) - a), Math.cos(Math.atan2(t.y, t.x) - a))) < 0.3), `${a}`).toBe(true)
})
test('at first there are only voices: a machine is known when he comes close, and whoever finds nothing for a while hears where to go', () => {
  const q = new Machines(0, 0), [a] = q.list; expect(q.search(0, 0, 1)).toBeNull(); expect(q.hint(0, 0)).toBeNull(); expect(q.search(a.x + 4, a.y, 0.1)).toBe(a); expect(q.search(a.x + 4, a.y, 0.1)).toBeNull(); expect(q.hint(0, 0)).toBe(a); q.off(a.x, a.y); expect(q.hint(0, 0)).toBeNull(); for (let t = 0; t < 25; t++) q.search(0, 0, 1); expect(q.hint(0, 0)).not.toBeNull()
})
test('three aerials stand free on the roof, far from each other; one turns while he is beside it and slow, and not while he flies past', () => {
  const A = new Aerials(d); for (const a of A.list) { expect(d.on(a.x, a.y)).toBe(true); expect(w.blocked(a.x, a.y, 0.8)).toBe(false); expect(d.ramp(a.x, a.y)).toBe(0) } expect(Math.abs(AERIAL_AT[0][0] - AERIAL_AT[1][0])).toBeGreaterThan(15); expect(A.step({ x: A.list[0].x, y: A.list[0].y, vf: 0, vs: 0 }, 1)).toBeNull()
  A.begin(); const [a, b2, c] = A.list, by = (q: { x: number; y: number }, v = 2) => { for (let t = 0; t < 3; t += DT) { const e = A.step({ x: q.x + 1, y: q.y, vf: v, vs: 0 }, DT); if (e) return e } return null }; expect(by(a, 15)).toBeNull(); expect(A.left).toBe(3); expect(by(a)).toBe('turned'); expect(by(a)).toBeNull(); expect(A.step({ x: b2.x + NEAR + 0.2, y: b2.y, vf: 0, vs: 0 }, 5)).toBeNull(); expect(by(b2)).toBe('turned'); expect(A.clock).toMatch(/^3:(29|3[012])$/); expect(by(c)).toBe('all'); expect(A.on).toBe(false); expect(A.left).toBe(0); A.begin(); expect(A.left).toBe(3)
})
test('the run over the roof: pepper comes down where he is going and is shown before, a cloud makes him sneeze once, money flies when he rides through it', () => {
  const r = new RoofRun(d, w), seen: string[] = []; const [x, y] = d.at(-37, -4.35); b = spawn(w, x, y, d.heading); r.begin(); let first = 0, burst = 0; for (let t = 0; t < 12 && r.on; t += DT) { step(b, { throttle: 1, steer: 0, slide: false }, w, undefined as never); for (const e of r.step(b, DT).more) { seen.push(e.kind); if (e.kind === 'bomb') first ||= t; if (e.kind === 'burst') burst ||= t; if (e.kind === 'bomb') expect(d.local(e.x, e.y)[0]).toBeLessThan(17) } }
  expect(seen).toContain('bomb'); expect(burst - first).toBeCloseTo(DROP, 1); expect(seen).toContain('cash'); expect(CLOUD).toBeGreaterThan(2)
  r.begin(); const c = r.cash[0]; expect(r.step({ ...b, x: c.x, y: c.y, z: plan.z }, DT).more.map(e => e.kind)).toContain('cash'); expect(r.step({ ...b, x: c.x, y: c.y, z: plan.z }, DT).more.map(e => e.kind)).not.toContain('cash'); r.begin(); expect(r.cash.every(q => q.on)).toBe(true)
  r.begin(); r.bombs.push({ x: b.x, y: b.y, t: DROP + 0.1, hit: false }); let n = 0; for (let t = 0; t < 1; t += DT) n += r.step({ ...b, z: plan.z }, DT).more.filter(e => e.kind === 'sneeze').length; expect(n).toBeLessThanOrEqual(1)
})
test('the two on the roof go from one chimney to the next, on the roof and never through anything', () => {
  const g = new Guards(d, w), [x, y] = d.at(-30, -4), was = g.men.map(m => [m.x, m.y]); let far = [0, 0], ran = false; for (let t = 0; t < 40; t += DT) { g.step({ x, y, z: plan.z, vf: 0, vs: 0 }, DT); g.men.forEach((m, k) => { far[k] = Math.max(far[k], Math.hypot(m.x - was[k][0], m.y - was[k][1])); ran ||= m.pace > 3; expect(d.on(m.x, m.y)).toBe(true); expect(w.solid(m.x, m.y)).toBe(false) }) } expect(Math.min(...far)).toBeGreaterThan(3); expect(ran).toBe(true)
})
