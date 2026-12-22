import { expect, test } from 'vitest'
import { DT, spawn, step } from '../src/bike'
import { Flow, type FlowEvent } from '../src/flow'
import { makeWorld, road } from './helpers'

const go = { throttle: 1, steer: 0, slide: false }, w0 = road()
/** Rides `seconds` on `w` and returns everything the flow had to say. */
function ride(f: Flow, b: ReturnType<typeof spawn>, w: ReturnType<typeof road>, seconds: number, c: Partial<typeof go & { boost: boolean }> | ((t: number) => object) = {}) {
  const out: ReturnType<Flow['step']> = []
  for (let k = 0; k < seconds / DT; k++) { const q = typeof c === 'function' ? c(k * DT) : c, hits = step(b, { ...go, ...q }, w); out.push(...f.step(b, w, hits, DT)) }
  return out
}
type Paying = Extract<FlowEvent, { points: number; text: string }>
const tricks = (e: FlowEvent[], t?: string) => e.filter((q): q is Extract<FlowEvent, { kind: 'trick' }> => q.kind === 'trick' && (!t || q.trick === t))
const fast = (x = 0, v = 20) => Object.assign(spawn(w0, x, -100, 0), { vf: v })

test('a post passed close by at speed is a near miss, graded by how close; a post far away or a slow ride is nothing', () => {
  const post = (x: number) => makeWorld({ paved: () => true, blocked: (a, y) => Math.hypot(a - x, y + 80) < 0.3 })
  const at = (x: number, v = 20) => tricks(ride(new Flow(), fast(0, v), post(x), 2, { throttle: v < 10 ? 0 : 1 }), 'close')
  expect(at(1.25)).toHaveLength(1); expect(at(3)).toHaveLength(0); expect(at(1.25, 6)).toHaveLength(0)
  expect(at(0.95)[0].points).toBeGreaterThan(at(1.4)[0].points)
})
test('riding along a wall is not a string of near misses', () => { const w = makeWorld({ paved: () => true, blocked: x => x > 1.2 }); expect(ride(new Flow(), fast(), w, 3).filter(e => e.kind === 'trick').length).toBeLessThanOrEqual(1) })
test('a slide pays by its length, once, when it is over', () => {
  const f = new Flow(), e = ride(f, fast(), w0, 4, t => t < 1.6 ? { steer: 1, slide: true } : { steer: 0 }), s = tricks(e, 'slide'); expect(s).toHaveLength(1); expect(s[0].points).toBeGreaterThan(40)
})
test('tricks one after another make a chain that multiplies; it is paid when nothing goes wrong for a moment, and fills the can', () => {
  const f = new Flow(); f.trick('slide', 100); f.trick('close', 50); expect(f.chain!.times).toBe(2); expect(f.chain!.points).toBe(150); expect(f.fuel).toBe(0)
  const b = fast(), e = ride(f, b, w0, 3), paid = e.find(q => q.kind === 'paid') as Paying; expect(paid.points).toBe(300); expect(f.chain).toBeNull(); expect(f.fuel).toBeGreaterThan(0.1); expect(f.best.chain).toBe(300)
})
test('the same trick again and again is worth less, and does not multiply', () => { const f = new Flow(); const a = f.trick('smash', 40).points, b = f.trick('smash', 40).points, c = f.trick('smash', 40).points; expect(b).toBeLessThan(a); expect(c).toBeLessThan(b); expect(f.chain!.times).toBe(1) })
test('a crash loses the chain and the can keeps what it had', () => {
  const f = new Flow(); f.fuel = 0.5; f.trick('slide', 200); const wall = makeWorld({ paved: () => true, blocked: (_x, y) => y > -90 }), e = ride(f, fast(0, 24), wall, 2); expect(e.some(q => q.kind === 'lost')).toBe(true); expect(e.some(q => q.kind === 'paid')).toBe(false); expect(f.chain).toBeNull(); expect(f.fuel).toBeCloseTo(0.5, 1)
})
test('air pays by the seconds and with free hands twice; hands still off when the wheels touch down cost the chain', () => {
  const ramp = makeWorld({ paved: () => true, ramps: [{ x: 0, y: -90, heading: 0, w: 4, l: 5, h: 1.3 }] })
  const P = ride(new Flow(), fast(0, 22), ramp, 2.2), plain = tricks(P, 'air')[0]; expect(plain).toBeTruthy()
  const free = tricks(ride(new Flow(), fast(0, 22), ramp, 2.2, t => ({ slide: t > 0.62 && t < 0.95 })), 'air')[0]; expect(free.points).toBeGreaterThan(plain.points)
  const f = new Flow(), b = fast(0, 22), e = ride(f, b, ramp, 2.2, t => ({ slide: t > 0.62 && t < 1.8 })); expect(e.some(q => q.kind === 'lost')).toBe(true)
})
test('Shift drinks the can: more push and a higher top speed while it lasts, nothing when it is empty', () => {
  const run = (fuel: number) => { const f = new Flow(), b = spawn(w0, 0, -390, 0); f.fuel = fuel; let top = 0; for (let k = 0; k < 6 / DT; k++) { const boost = f.drink(true, b, DT); step(b, { ...go, boost }, w0); top = Math.max(top, b.vf) } return { top, left: f.fuel } }
  const a = run(1), n = run(0); expect(a.top).toBeGreaterThan(n.top + 3); expect(a.left).toBe(0)
  const f = new Flow(); f.fuel = 0.05; expect(f.drink(true, fast(), DT)).toBe(false)   // a sip is not worth it
})
test('the best of everything is kept', () => { const f = new Flow(); f.trick('slide', 120, 31); f.trick('air', 80, 1.4); const g = new Flow(f.saved); expect(g.best.slide).toBe(31); expect(g.best.air).toBe(1.4); expect(new Flow('rubbish').best.slide).toBe(0) })
