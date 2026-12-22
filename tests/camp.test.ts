import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { DT, spawn, step, type Bike } from '../src/bike'
import { Camp, sip } from '../src/camp'
import { rockRings } from '../src/rock'
import type { World } from '../src/world'
import { makeWorld } from './helpers'

const rock = { x: -5, y: 0, heading: 1.57, w: 2, l: 1.5, h: 1 }
let w: World, b: Bike, c: Camp
beforeEach(() => { w = makeWorld(); b = spawn(w, 0, 60, 0); c = new Camp({ x: 0, y: 0, heading: 0, rock }, w) })
const run = (s: number, each?: () => void) => { const out: string[] = []; for (let t = 0; t < s; t += DT) { const e = c.step(b, DT); if (e) out.push(e); each?.() } return out }

test('seven people sit in a circle and face the fire', () => {
  expect(c.seats).toHaveLength(7)
  for (const s of c.seats) { const d = Math.hypot(s.x, s.y); expect(d).toBeGreaterThan(1.8); expect(d).toBeLessThan(2.8); const ahead = (-Math.sin(s.heading) * -s.x + Math.cos(s.heading) * -s.y) / d; expect(ahead).toBeGreaterThan(0.95) }
  for (let k = 0; k < 7; k++) { const [p, q] = [c.seats[k], c.seats[(k + 1) % 7]]; expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(1.3) }
})
test('one plays the guitar, the other six drink', () => { expect(c.seats.filter(s => s.role === 'guitar')).toHaveLength(1); expect(c.seats.filter(s => s.role === 'drink')).toHaveLength(6) })
test('everyone drinks within half a minute, but never all together', () => {
  const had = new Set<number>(); let most = 0
  run(30, () => { const now = c.seats.map((s, k) => s.sip > 0.9 ? k : -1).filter(k => k >= 0); now.forEach(k => had.add(k)); most = Math.max(most, now.length) })
  expect(had.size).toBe(6); expect(most).toBeLessThan(5); expect(c.seats.find(s => s.role === 'guitar')!.sip).toBe(0)
})
test('a sip rises, stays and falls without a jump', () => { let last = sip(0, 8), top = 0; for (let t = 0; t < 16; t += 0.02) { const q = sip(t, 8); expect(Math.abs(q - last)).toBeLessThan(0.12); top = Math.max(top, q); last = q } expect(top).toBe(1); expect(sip(0, 8)).toBe(0) })
test('the guitar is heard nearby and not from the village', () => { run(0.1); expect(c.near).toBe(0); b.y = 25; run(0.1); const far = c.near; expect(far).toBeGreaterThan(0); b.y = 5; run(0.1); expect(c.near).toBeGreaterThan(far); expect(c.near).toBeLessThanOrEqual(1) })
test('a fast pass makes them shout, a slow one does not, and nobody shouts all the time', () => { b.y = 3.5; b.vf = 2; expect(run(1)).toEqual([]); b.vf = 10; expect(run(0.5)).toEqual(['hey']); expect(run(3)).toEqual([]) })
test('a bottle that hits somebody does the same', () => { const s = c.seats[2]; expect(c.struck(s.x, s.y, s.z + 1)).toBe(true); expect(c.struck(s.x, s.y, s.z + 3)).toBe(false); expect(c.struck(9, 9, 1)).toBe(false); expect(run(0.1)).toEqual(['hey']) })
test('they look at a rider who comes close', () => { const s = c.seats[0]; b.x = s.x * 3; b.y = s.y * 3 + 3; run(3); expect(c.seats.some(s => Math.abs(s.turn) > 0.5)).toBe(true); for (const s of c.seats) expect(Math.abs(s.turn)).toBeLessThanOrEqual(1.25) })
test('in a scene they look at whoever stands there, not at the bike behind him', () => { const s = c.seats[0], f = [-Math.sin(s.heading), Math.cos(s.heading)]; b.x = s.x - f[0] * 2 + f[1]; b.y = s.y - f[1] * 2 - f[0]; c.guest = { x: s.x + f[0] - f[1] * 1.4, y: s.y + f[1] + f[0] * 1.4 }; run(3); expect(s.turn).toBeGreaterThan(0.6); c.guest = null; run(3); expect(s.turn).toBeLessThan(-0.6) })
test('the bike cannot ride through them, and it is never stuck there', () => {
  for (let k = 0; k < 9; k++) {
    b = spawn(w, -8 + k * 0.1, -0.8 + k * 0.2, -Math.PI / 2); b.vf = 12; let close = 9
    for (let t = 0; t < 5; t += DT) { step(b, { throttle: 1, steer: 0, slide: false }, w); for (const s of c.seats) close = Math.min(close, Math.hypot(s.x - b.x, s.y - b.y)) }
    expect(close).toBeGreaterThan(0.3); expect(Math.hypot(b.x, b.y)).toBeGreaterThan(8)
  }
})
test('the exported camp is under the birches, on free ground', () => { const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')); expect(Math.hypot(m.camp.x + 441, m.camp.y + 139)).toBeLessThan(5) })
test('the rock is 2 m wide, 1.5 m long and 1 m high, with a flat top', () => {
  const rings = rockRings(rock), all = rings.flat(), span = (k: number) => Math.max(...all.map(p => p[k])) - Math.min(...all.map(p => p[k])); expect(span(0)).toBeCloseTo(2, 1); expect(span(1)).toBeCloseTo(1.5, 1)
  const top = rings.at(-1)!; expect(Math.max(...all.map(p => p[2]))).toBeCloseTo(1, 2); for (const p of top) expect(p[2]).toBeGreaterThan(0.97)
})
test('the rock stops the bike and leaves the way round it free', () => { for (const [x, y] of [[-5, 0], [-5, 0.8], [-5, -0.8], [-5.5, 0], [-4.5, 0]]) expect(w.solid(x, y)).toBe(true); for (const [x, y] of [[-5, 1.3], [-5, -1.3], [-6.1, 0], [-3.9, 0]]) expect(w.solid(x, y)).toBe(false) })
