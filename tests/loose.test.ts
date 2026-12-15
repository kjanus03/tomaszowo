import { beforeEach, expect, test } from 'vitest'
import { DT, spawn, step, type Bike } from '../src/bike'
import type { LooseItem } from '../src/frame'
import { Loose } from '../src/loose'
import { makeWorld, road } from './helpers'

const MASS = { bin: 15, bench: 45, sign: 12, cone: 4, crate: 9, mirror: 14 }
const item = (kind: LooseItem['kind'], x = 0, y = 2): LooseItem => ({ kind, x, y, heading: 0, mass: MASS[kind], top: 2.5, face: 'D-6' })
const w = road(), idle = { throttle: 0, steer: 0, slide: false }
let b: Bike
beforeEach(() => { b = spawn(w, 0, 0, 0) })
/** Rides straight on until something is hit. */
function hit(l: Loose, b: Bike, seconds = 5) { for (let t = 0; t < seconds; t += DT) { const h = step(b, { ...idle, throttle: b.vf < 2 ? 0.2 : 0 }, w, l).filter(q => q.kind === 'loose'); if (h.length) return h[0] } throw new Error('nothing was hit') }
const speedAfter = (kind: LooseItem['kind']) => { const c = spawn(w, 0, 0, 0); c.vf = 20; hit(new Loose([item(kind)], w), c); return Math.hypot(c.vf, c.vs) }

test('a bin flies away and the bike keeps 85% of its speed', () => {
  const l = new Loose([item('bin')], w), bin = l.items[0]; b.vf = 20; const h = hit(l, b)
  expect(h.kind).toBe('loose'); expect(h.mass).toBe(15); expect(Math.hypot(bin.vx, bin.vy)).toBeGreaterThan(14); expect(bin.vz).toBeGreaterThan(1.9); expect(b.vf).toBeGreaterThan(17); expect(bin.resting).toBe(false)
})
test('a bench costs more speed than a bin', () => expect(speedAfter('bench')).toBeLessThan(speedAfter('bin')))
test('objects beside the bike are not touched', () => { const l = new Loose([item('bin', 1.6)], w); b.vf = 20; expect(() => hit(l, b, 1)).toThrow('nothing'); expect(l.items[0].resting).toBe(true) })
test('touching a resting bin at walking pace only nudges it', () => { const l = new Loose([item('bin')], w); b.vf = 1; hit(l, b); expect(l.items[0].vz).toBe(0); expect(Math.hypot(l.items[0].vx, l.items[0].vy)).toBeLessThan(2) })
test('one collision counts once', () => { const l = new Loose([item('bench')], w); b.vf = 20; let n = 0; for (let k = 0; k < 60; k++) n += step(b, idle, w, l).filter(q => q.kind === 'loose').length; expect(n).toBe(1) })
test('loose objects come to rest within 6 s, on the ground and outside walls', () => {
  const yard = makeWorld({ paved: () => true, blocked: (x, y) => Math.abs(x) > 8 || y > 20 }), l = new Loose((['bin', 'bench', 'sign', 'cone', 'crate'] as const).map((k, i) => item(k, i * 1.5 - 3, 4)), yard)
  for (const [i, q] of l.items.entries()) { const c = spawn(yard, q.x, 1, 0); c.vf = 24 - i; for (let t = 0; t < 0.4; t += DT) { l.collide(c); c.y += c.vf * DT; l.step(yard) } }
  expect(l.items.every(i => !i.resting)).toBe(true)
  for (let t = 0; t < 6; t += DT) l.step(yard)
  for (const i of l.items) { expect(i.resting).toBe(true); expect(yard.blocked(i.x, i.y)).toBe(false); expect(Math.abs(i.z - yard.floor(i.x, i.y))).toBeLessThan(0.05) }
})
test('a flying object knocks over the next one', () => { const l = new Loose([item('crate'), item('crate', 0, 4)], w); b.vf = 22; hit(l, b); for (let t = 0; t < 1; t += DT) l.step(w); expect(l.items[1].y).toBeGreaterThan(4.3) })
