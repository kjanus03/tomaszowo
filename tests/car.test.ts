import { expect, test } from 'vitest'
import { type Bike, fits, spawn, step, swap } from '../src/bike'
import { CAR, TUNE } from '../src/tune'
import { Loose } from '../src/loose'
import { ChaseCamera } from '../src/camera'
import { engineHz } from '../src/sound'
import { makeWorld, road } from './helpers'

const GO = { throttle: 1, steer: 0, slide: false }
const run = (b: Bike, c: typeof GO, w: ReturnType<typeof road>, s: number, loose?: Loose) => { const hits = []; for (let k = 0; k < s * 120; k++) hits.push(...step(b, c, w, loose)); return hits }

test('the car is faster than the bike but takes longer to get going', () => {
  const w = road(), car = spawn(w, 0, -300, 0, true), bike = spawn(w, 50, -300, 0); run(car, GO, w, 1.5); run(bike, GO, w, 1.5); expect(car.vf).toBeLessThan(bike.vf); run(car, GO, w, 14); run(bike, GO, w, 14)
  expect(car.vf).toBeGreaterThan(bike.vf + 2); expect(car.vf).toBeLessThanOrEqual(CAR.drive.top + 0.5)
})
test('the car turns wider than the bike at town speed', () => {
  const w = road(), turned = (car: boolean) => { const b = spawn(w, 0, 0, 0, car); b.vf = 12; run(b, { throttle: 0.4, steer: 1, slide: false }, w, 1); return b.heading }; expect(turned(true)).toBeGreaterThan(0.7); expect(turned(true)).toBeLessThan(turned(false))
})
test('the handbrake puts the tail out', () => { const w = road(), b = spawn(w, 0, 0, 0, true); b.vf = 18; run(b, { throttle: 1, steer: 1, slide: true }, w, 0.7); expect(Math.abs(b.vs)).toBeGreaterThan(4); run(b, GO, w, 1.5); expect(Math.abs(b.vs)).toBeLessThan(0.6) })
test('its long nose and its sides stop at walls', () => {
  const w = makeWorld({ paved: () => true, blocked: (x, y) => y > 30 || x > 6 }), b = spawn(w, 0, 0, 0, true); run(b, GO, w, 5); expect(b.y).toBeLessThan(28.8); expect(b.y).toBeGreaterThan(24)
  const c = spawn(w, 0, -40, -0.35, true); run(c, GO, w, 2.2); expect(c.x).toBeLessThan(5.6); expect(c.y).toBeGreaterThan(-25)
})
test('even a head-on crash leaves the driver in the car, with a bang', () => { const w = makeWorld({ paved: () => true, blocked: (_, y) => y > 30 }), b = spawn(w, 0, 0, 0, true); b.vf = 28; const hits = run(b, GO, w, 2); expect(hits.some(h => h.kind === 'throw')).toBe(false); expect(hits.some(h => h.kind === 'wall' && h.force > 20)).toBe(true); expect(b.thrown).toBe(0) })
test('a tree does not end the drive', () => { const w = makeWorld({ paved: () => true, blocked: (x, y) => Math.hypot(x - 0.3, y - 25) < 0.3 }), b = spawn(w, 0, 0, 0, true); run(b, GO, w, 6); expect(b.y).toBeGreaterThan(40) })
test('turning on the spot next to a wall never puts the car into it', () => {
  const w = makeWorld({ paved: () => true, blocked: x => x > 2 }), b = spawn(w, 0.9, 0, 0, true); for (let k = 0; k < 1200; k++) { step(b, { throttle: k % 240 < 120 ? 1 : -1, steer: k % 480 < 240 ? -1 : 1, slide: false }, w); expect(fits(b, w), `step ${k}`).toBe(true) }
})
test('a car between two walls gets out again', () => { const w = makeWorld({ paved: () => true, blocked: (x, y) => Math.abs(x) > 1.2 && Math.abs(x) < 1.6 && Math.abs(y) < 20 || y > 20 && y < 20.4 && Math.abs(x) < 1.6 }), b = spawn(w, 0, 10, 0, true); run(b, GO, w, 12); expect(Math.hypot(b.vf, b.vs)).toBeGreaterThan(3) })
test('swapping keeps the place, the direction and most of the speed', () => {
  const w = road(), b = spawn(w, 5, 5, 0.4); b.vf = 15; expect(swap(b, w)).toBe(true); expect(b.car).toBe(true); expect(Math.hypot(b.x - 5, b.y - 5)).toBeLessThan(0.1); expect(b.heading).toBeCloseTo(0.4); expect(b.vf).toBeGreaterThan(9); expect(b.vf).toBeLessThanOrEqual(15)
  expect(swap(b, w)).toBe(true); expect(b.car).toBe(false)
})
test('the car needs room: a step aside is fine, a narrow passage is not, and it never jumps a fence', () => {
  const near = makeWorld({ paved: () => true, blocked: x => x > 0.6 && x < 0.9 }), b = spawn(near, 0, 0, 0); expect(swap(b, near)).toBe(true); expect(b.x).toBeLessThan(0); expect(fits(b, near)).toBe(true)
  const tight = makeWorld({ paved: () => true, blocked: x => Math.abs(x) > 0.7 && Math.abs(x) < 1 }), c = spawn(tight, 0, 0, 0); expect(swap(c, tight)).toBe(false); expect(c.car).toBe(false); expect(c.x).toBeCloseTo(0)
})
test('a thrown rider cannot swap', () => { const w = road(), b = spawn(w, 0, 0, 0); b.thrown = 0.5; expect(swap(b, w)).toBe(false) })
test('crates fly from its bumper, not from its middle', () => { const w = road(), loose = new Loose([{ kind: 'crate', x: 0.7, y: 12, heading: 0, mass: 9 }], w), b = spawn(w, 0, 0, 0, true); b.vf = 15; const hit = run(b, GO, w, 1.2, loose).find(h => h.kind === 'loose'); expect(hit).toBeDefined(); expect(hit!.y - b.y).toBeLessThan(3); expect(b.vf).toBeGreaterThan(14) })
test('its engine revs higher and the camera stands farther back', () => {
  expect(engineHz({ vf: 10, gear: 2, rpm: 1, car: true })).toBeGreaterThan(engineHz({ vf: 10, gear: 2, rpm: 1, car: false }) * 1.3)
  const w = road(), far = (car: boolean) => { const c = new ChaseCamera(), b = spawn(w, 0, 0, 0, car); let v; for (let k = 0; k < 200; k++) v = c.update(b, w, 1 / 60); return -v!.pos[1] }; expect(far(true)).toBeGreaterThan(far(false) + 1)
})
test('only what differs is written down for the car', () => { expect(CAR.air.gravity).toBe(TUNE.air.gravity); expect(CAR.drive.top).toBeGreaterThan(TUNE.drive.top) })
test('with a wall right behind the car the camera climbs and still sees the whole car', () => {
  const w = makeWorld({ paved: () => true, blocked: (_, y) => y < -3 }), b = spawn(w, 0, 0, 0, true), c = new ChaseCamera(); let v = c.update(b, w, 1 / 60); for (let k = 0; k < 120; k++) v = c.update(b, w, 1 / 60)
  const [x, y, z] = v.pos, down = (dy: number, dz: number) => Math.atan2(z - dz, dy - y) * 180 / Math.PI, axis = down(v.look[1], v.look[2]); expect(w.solid(x, y)).toBe(false); expect(z).toBeGreaterThan(3.4)
  expect(Math.abs(down(-0.5, 1.35) - axis)).toBeLessThan(24)   // the roof is well inside a view 50 degrees high
})
