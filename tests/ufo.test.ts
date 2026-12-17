import { expect, test } from 'vitest'
import { type Bike, spawn, step } from '../src/bike'
import { Ufos } from '../src/ufo'
import { road } from './helpers'

const PLAN = { field: { x: 0, y: 0, heading: Math.PI, from: [0, 34] }, wood: { x: 200, y: 0, heading: 0, hide: [208, 0, 0.5] }, cut: [], soil: [], trail: [] }
const make = () => { const w = road(); return { w, u: new Ufos(PLAN as never, w) } }
const ride = (b: Bike, w: ReturnType<typeof road>, s: number) => { let top = 0, flew = false; for (let k = 0; k < s * 120; k++) { step(b, { throttle: 1, steer: 0, slide: false }, w); top = Math.max(top, b.z); flew ||= b.airborne && b.z > 1 } return { top, flew } }

test('the craft on the airfield is a ramp from its buried side, left and right of the dome', () => {
  for (const x of [-3, 3]) for (const car of [false, true]) { const { w } = make(), b = spawn(w, x, -22, 0, car); b.vf = 13; const r = ride(b, w, 2.2); expect(r.top).toBeGreaterThan(1.5); expect(r.flew).toBe(true); expect(b.y).toBeGreaterThan(8); expect(b.thrown).toBe(0) }
})
test('nobody rides under its raised edge or through the dome', () => {
  const { w } = make(), a = spawn(w, 3, 16, Math.PI); a.vf = 9; ride(a, w, 2); expect(a.y).toBeGreaterThan(4); expect(w.blocked(0, 0, 0.1)).toBe(true)
})
test('it hums near the wrecks and only there', () => {
  const { w, u } = make(), b = spawn(w, 80, 0, 0), settle = () => { for (let k = 0; k < 600; k++) u.step(b, 1 / 60) }; settle(); expect(u.hum).toBe(0); b.x = 8; settle(); expect(u.hum).toBeGreaterThan(0.8); expect(u.at).toBe(u.sites[0]); b.x = 192; settle(); expect(u.at).toBe(u.sites[1])
})
test('the small one keeps the trunk between himself and the rider, and is gone when somebody comes close', () => {
  const { w, u } = make(), b = spawn(w, 230, 0, 0); for (let k = 0; k < 30; k++) u.step(b, 1 / 60); expect(u.small.here).toBe(true); expect(u.small.x).toBeLessThan(208.4)
  b.x = 186; for (let k = 0; k < 400; k++) u.step(b, 1 / 60); expect(u.small.x).toBeGreaterThan(207.8)
  const out = new Set<boolean>(); for (let k = 0; k < 600; k++) { u.step(b, 1 / 60); out.add(u.small.out > 0.9); out.add(u.small.out < 0.1) } expect(out.has(true)).toBe(true)
  b.x = 199; expect(u.step(b, 1 / 60)).toBe('gone'); expect(u.small.here).toBe(false); expect(u.step(b, 1 / 60)).toBe(null); b.x = 150; u.step(b, 1 / 60); expect(u.small.here).toBe(true)
})
test('a bottle scares him off', () => { const { w, u } = make(), b = spawn(w, 230, 0, 0); u.step(b, 1 / 60); expect(u.struck(u.small.x, u.small.y, u.small.z + 5)).toBe(false); expect(u.struck(u.small.x, u.small.y, u.small.z + 0.6)).toBe(true); expect(u.step(b, 1 / 60)).toBe('gone') })
test('Domel remarks on each wreck once', () => { const { w, u } = make(), b = spawn(w, 60, 0, 0); expect(u.remark(b)).toBe(null); b.x = 14; expect(u.remark(b)).toBe('field'); expect(u.remark(b)).toBe(null); expect(u.seen).toBe(true); b.x = 190; expect(u.remark(b)).toBe('wood'); expect(u.remark(b)).toBe(null) })
