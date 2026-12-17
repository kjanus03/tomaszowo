import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { spawn, step } from '../src/bike'
import { Fort } from '../src/fort'
import { makeWorld } from './helpers'

const plan = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).fort, DT = 1 / 120
let w = makeWorld({ paved: () => true }), f = new Fort(plan, w)
beforeEach(() => { w = makeWorld({ paved: () => true }); f = new Fort(plan, w) })
const at = (u: number, v: number) => f.at(u, v), bike = (u: number, v: number) => { const [x, y] = at(u, v); return { ...spawn(makeWorld(), x, y, f.south) } }
const wait = (b: ReturnType<typeof bike>, s: number) => { for (let k = 0; k < s * 120; k++) f.step(b, DT) }

test('local and world coordinates go there and back', () => { const [u, v] = f.local(...at(3, -7)); expect(u).toBeCloseTo(3); expect(v).toBeCloseTo(-7) })
test('the fence is solid all the way round, the gate too while it is shut', () => {
  const [u0, v0, u1, v1] = plan.fence; for (const [a, b, c, d] of [[u0, v0, u1, v0], [u1, v0, u1, v1], [u1, v1, u0, v1], [u0, v1, u0, v0]]) for (let t = 0; t <= 1; t += 0.01) expect(w.blocked(...at(a + (c - a) * t, b + (d - b) * t), 0.2)).toBe(true)
})
test('the gate opens once, slowly, and then there is a way in and out for the car', () => {
  const b = bike(8.8, -13), mid = at((plan.gate[0] + plan.gate[1]) / 2, plan.fence[1]); f.open(); wait(b, 0.5); expect(f.gate).toBeGreaterThan(0); expect(f.gate).toBeLessThan(0.6); wait(b, 4); expect(f.gate).toBe(1); expect(w.solid(...mid)).toBe(false)
  const car = spawn(w, ...at(plan.car[0], plan.car[1]), f.south, true); expect(f.local(car.x, car.y)[0]).toBeCloseTo(plan.car[0], 1); for (let k = 0; k < 360; k++) step(car, { throttle: 1, steer: 0, slide: false }, w); expect(f.local(car.x, car.y)[1]).toBeLessThan(plan.fence[1] - 4)
})
test('a gate that was opened earlier is open at once', () => { f.open(true); expect(f.gate).toBe(1); expect(w.solid(...at(8.8, plan.fence[1]))).toBe(false) })
test('the cameras turn towards whoever is outside, and lose interest far away', () => {
  const b = bike(30, -20); wait(b, 4); for (const c of f.cameras) { const want = Math.atan2(-20 - c.v, 30 - c.u); expect(Math.abs(Math.atan2(Math.sin(c.yaw - want), Math.cos(c.yaw - want))), `camera at ${c.u}, ${c.v}`).toBeLessThan(0.1) }
  const far = bike(400, 0); wait(far, 1); const a = f.cameras.map(c => c.yaw); wait(far, 3); expect(f.cameras.some((c, k) => Math.abs(c.yaw - a[k]) > 0.1)).toBe(true)   // it looks about
})
test('his loudspeaker warns whoever comes near, not every second, and not from far away', () => {
  expect(f.say(bike(60, 0), 0)).toBeNull(); const b = bike(10, -14), said: number[] = []; for (let t = 1; t < 90; t += 0.5) if (f.say(b, t)) said.push(t); expect(said.length).toBeGreaterThan(1); expect(said.length).toBeLessThan(7); expect(said[1] - said[0]).toBeGreaterThan(12)
})
test('touching the fence or breaking a bottle on it sets off the alarm, a bottle elsewhere does not', () => {
  const [x, y] = at(0, plan.fence[1] - 0.5); expect(f.bump(x, y, 2)).toBeNull(); expect(f.alarm).toBe(0); expect(f.bump(x, y, 9)).toMatch(/\w/); expect(f.alarm).toBeGreaterThan(2); wait(bike(60, 0), 8); expect(f.alarm).toBe(0)
  expect(f.glass(...at(60, 0))).toBeNull(); expect(f.glass(...at(4.6, -2))).toMatch(/\w/); expect(f.alarm).toBeGreaterThan(2); expect(f.bump(0, 0, 20)).toBeNull()
})
test('the slit in the steel door shuts when somebody looks', () => { wait(bike(40, 0), 1); expect(f.slit).toBeGreaterThan(0.9); wait(bike(9, 2), 1); expect(f.slit).toBeLessThan(0.1) })
test('a rider can go round the whole fence', () => { const [u0, v0, u1, v1] = plan.fence, o = 2; for (const [a, b, c, d] of [[u0 - o, v0 - o, u1 + o, v0 - o], [u1 + o, v0 - o, u1 + o, v1 + o], [u1 + o, v1 + o, u0 - o, v1 + o], [u0 - o, v1 + o, u0 - o, v0 - o]]) for (let t = 0; t <= 1; t += 0.01) expect(w.blocked(...at(a + (c - a) * t, b + (d - b) * t))).toBe(false) })
test('when the story starts again the gate is shut and solid again', () => { f.open(true); f.shut(); expect(f.gate).toBe(0); expect(w.solid(...at(8.8, plan.fence[1]))).toBe(true); wait(bike(8.8, -13), 1); expect(f.gate).toBe(0); f.open(true); expect(w.solid(...at(8.8, plan.fence[1]))).toBe(false) })
