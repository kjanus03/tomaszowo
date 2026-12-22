import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { Balloon, Guards, RoofRun } from '../src/balloon'
import { Machines } from '../src/hill'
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
