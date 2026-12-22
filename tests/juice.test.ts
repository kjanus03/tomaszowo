import { beforeEach, expect, test } from 'vitest'
import { spawn, type Bike, type Hit } from '../src/bike'
import { feel, Juice, Particles } from '../src/juice'
import { engineHz } from '../src/sound'
import { road } from './helpers'

const w = road(), wall = (force: number): Hit => ({ kind: 'wall', force, x: 0, y: 1, nx: 0, ny: -1 }), thrown: Hit = { ...wall(18), kind: 'throw' }
let b: Bike, j: Juice
beforeEach(() => { b = spawn(w, 0, 0, 0); j = new Juice() })
const run = (s: number) => { let t = 0; for (; s > 0; s -= 0.01) t += j.update(b, w, 0.01) * 0.01; return t }
const hz = (vf: number, gear: number, rpm: number) => engineHz({ ...b, vf, gear, rpm })

test('harder hits freeze and shake more', () => { const [a, c] = [feel(wall(4)), feel(wall(16))]; expect(c.stop).toBeGreaterThan(a.stop); expect(c.trauma).toBeGreaterThan(a.trauma); expect(c.stop).toBeLessThanOrEqual(90) })
test('reduced motion has no freeze and no shake', () => expect(feel(wall(16), { reduced: true })).toMatchObject({ stop: 0, trauma: 0 }))
test('a hit freezes the game for its stop time only', () => { j.on(wall(20), b, w); expect(j.update(b, w, 0.01)).toBe(0); expect(0.5 - run(0.5)).toBeCloseTo(0.08, 1); expect(j.update(b, w, 0.01)).toBe(1) })
test('time returns to normal after a crash', () => { j.on(thrown, b, w); run(0.13); expect(j.update(b, w, 0.01)).toBe(0.25); run(0.5); expect(j.update(b, w, 0.01)).toBe(1) })
test('a hit makes sparks that fade within 2 s', () => { j.on(wall(12), b, w); expect(j.particles.alive).toBeGreaterThan(8); run(3); expect(j.particles.alive).toBe(0) })
test('the particle pool never grows past its size', () => { for (let k = 0; k < 60; k++) j.on(wall(20), b, w); expect(j.particles.alive).toBeLessThanOrEqual(Particles.MAX) })
test('a slide on the road leaves a skid mark, riding does not', () => {
  b.vf = 12; for (let k = 0; k < 60; k++) { b.y += 0.12; j.update(b, w, 0.01) } expect(j.skid.length).toBe(0)
  b.sliding = true; b.vs = 4; for (let k = 0; k < 60; k++) { b.y += 0.12; j.update(b, w, 0.01) } expect(j.skid.length).toBeGreaterThan(10)
})
test('engine pitch stays in range, rises within a gear and drops on a shift', () => { expect(hz(11.9, 2, 0.98)).toBeGreaterThan(hz(8, 2, 0.2)); expect(hz(12.1, 3, 0.02)).toBeLessThan(hz(11.9, 2, 0.98)); for (const r of [0, 0.5, 1]) { expect(hz(5, 1, r)).toBeGreaterThanOrEqual(55); expect(hz(5, 1, r)).toBeLessThanOrEqual(210) } })
test('the car leaves two marks as far apart as its wheels, the bike only one', () => {
  const slide = (car: boolean) => { const q = new Juice(), c = spawn(w, 0, 0, 0, car); c.vf = 12; c.vs = 4; c.sliding = true; for (let k = 0; k < 60; k++) { c.y += 0.12; q.update(c, w, 0.01) } return q.skids }
  const [l, r] = slide(true); expect(l.length).toBeGreaterThan(10); expect(r.length).toBe(l.length); expect(r.data[6] - l.data[6]).toBeCloseTo(1.44, 2); expect(slide(false)[1].length).toBe(0)
})
