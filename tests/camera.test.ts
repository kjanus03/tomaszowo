import { expect, test } from 'vitest'
import { spawn } from '../src/bike'
import { ChaseCamera } from '../src/camera'
import { makeWorld, road } from './helpers'
const w = road(), F = 1 / 60
function settle(vf: number, o = {}) { const c = new ChaseCamera(o), b = spawn(w, 0, 0, 0); b.vf = vf; let v = c.update(b, w, F); for (let i = 0; i < 180; i++) v = c.update(b, w, F); return { ...v, c, b } }

test('view widens from 50 to 76 degrees with speed', () => { expect(settle(0).fov).toBeCloseTo(50, 0); expect(settle(24).fov).toBeCloseTo(76, 0) })
test('at speed the camera is lower and further back', () => { const a = settle(0), b = settle(28); expect(b.pos[1]).toBeLessThan(a.pos[1]); expect(b.pos[2]).toBeLessThan(a.pos[2]); expect(a.pos[1]).toBeLessThan(0) })
test('the camera trails a sudden turn, then catches up', () => {
  const { c, b } = settle(15), off = () => { const v = c.update(b, w, F); return Math.abs(Math.atan2(-(b.x - v.pos[0]), b.y - v.pos[1]) - b.heading) }
  b.heading = 0.8; const first = off(); for (let i = 0; i < 60; i++) off(); expect(first).toBeGreaterThan(0.5); expect(off()).toBeLessThan(0.1)
})
test('shake fades within 0.6 s', () => { const { c, b } = settle(10); c.trauma = 1; for (let i = 0; i < 36; i++) c.update(b, w, F); expect(c.trauma).toBeLessThan(0.05) })
test('shake moves the view', () => { const { c, b, pos } = settle(10); c.trauma = 1; const p = c.update(b, w, F).pos; expect(Math.hypot(p[0] - pos[0], p[2] - pos[2])).toBeGreaterThan(0.01) })
test('reduced motion: fixed view, no shake, no roll', () => { const s = settle(28, { reduced: true }); s.b.lean = 0.8; s.c.trauma = 1; const v = s.c.update(s.b, w, F); expect(v.fov).toBe(60); expect(v.roll).toBe(0); expect(Math.hypot(v.pos[0] - s.pos[0], v.pos[1] - s.pos[1])).toBeLessThan(0.02) })
test('the camera never sits inside a wall', () => { const box = makeWorld({ paved: () => true, blocked: (_, y) => y < -3 }), c = new ChaseCamera(), b = spawn(box, 0, 0, 0); let v = c.update(b, box, F); for (let i = 0; i < 90; i++) v = c.update(b, box, F); expect(box.solid(v.pos[0], v.pos[1])).toBe(false) })
test('a long frame does not blow the camera up', () => { const { c, b } = settle(20); const v = c.update(b, w, 2); expect(Math.hypot(v.pos[0], v.pos[1])).toBeLessThan(15) })
test('a frame time below zero does not throw the camera off', () => { const b = { ...settle(0).b, heading: -2.503 }, c = new ChaseCamera(); const a = c.update(b, w, -4); for (let k = 0; k < 2; k++) c.update(b, w, -4); const v = c.update(b, w, F); expect(Math.hypot(v.pos[0] - a.pos[0], v.pos[1] - a.pos[1])).toBeLessThan(0.05) })
