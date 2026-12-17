import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { DT, spawn, type Bike } from '../src/bike'
import { Playground } from '../src/playground'
import type { World } from '../src/world'
import { makeWorld } from './helpers'

const plan = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).playground
let w: World, b: Bike, p: Playground
beforeEach(() => { w = makeWorld(); b = spawn(w, 0, -60, 0); p = new Playground(plan, w) })
const run = (s: number, each?: () => void) => { const out = { smashed: 0, creaks: 0 }; for (let t = 0; t < s; t += DT) { const e = p.step(b, DT); out.smashed += e.smashed.length; out.creaks += e.creak > 0 ? 1 : 0; each?.() } return out }
const widest = (k: number, s: number) => { let a = 0; run(s, () => { a = Math.max(a, Math.abs(p.seats[k].angle)) }); return a }

test('two sets of swings with three seats that work; the wind only rocks them', () => { expect(p.seats).toHaveLength(3); const a = widest(0, 40); expect(a).toBeGreaterThan(0.02); expect(a).toBeLessThan(0.2) })
test('a pushed swing goes high, creaks and calms down', () => {
  const s = p.seats[2]; Object.assign(b, { x: s.x, y: s.y - 2 }); expect(p.push(b)).toBe(2); expect(widest(2, 3)).toBeGreaterThan(0.7); expect(widest(2, 3)).toBeLessThan(1.3); run(40); expect(widest(2, 4)).toBeLessThan(0.2)
})
test('it creaks only while somebody is near', () => { p.push(b); expect(run(3).creaks).toBe(0); Object.assign(b, { x: p.seats[0].x, y: p.seats[0].y - 4 }); p.push(b); expect(run(3).creaks).toBeGreaterThan(1) })
test('riding through a seat takes it along', () => {
  const s = p.seats[1], n = [-Math.sin(s.a), Math.cos(s.a)]; Object.assign(b, { x: s.x, y: s.y, heading: s.a, vf: 8 }); p.step(b, DT); expect(s.rate).toBeGreaterThan(1.5); expect(n[1]).toBeGreaterThan(0)
  Object.assign(b, { x: 0, y: -60 }); expect(widest(1, 2)).toBeLessThan(1.35)
})
test('empty bottles lie under one seat and break under the wheels, once', () => {
  expect(p.empties.length).toBeGreaterThanOrEqual(6); const s = p.seats[1]; for (const e of p.empties) expect(Math.hypot(e.x - s.x, e.y - s.y)).toBeLessThan(1.4)
  for (const [i, e] of p.empties.entries()) for (const q of p.empties.slice(0, i)) expect(Math.hypot(e.x - q.x, e.y - q.y)).toBeGreaterThan(0.14)
  const e = p.empties[0]; Object.assign(b, { x: e.x, y: e.y, vf: 0 }); expect(run(0.5).smashed).toBe(0)
  b.vf = 6; expect(run(0.5).smashed).toBeGreaterThan(0); expect(e.broken).toBe(true); expect(run(0.5).smashed).toBe(0)
})
test('brushing past the carousel turns it, and it stops again', () => {
  const c = plan.carousel; Object.assign(b, { x: c.x + 1.9, y: c.y, heading: 0, vf: 9 }); run(0.2); expect(p.spin).toBeGreaterThan(0.5); Object.assign(b, { x: 0, y: -60, vf: 0 }); run(30); expect(Math.abs(p.spin)).toBeLessThan(0.05)
})
test('the fence stops a bike, the gate and the space under the swings do not', () => {
  expect(w.blocked(-24, 33.3)).toBe(true); expect(w.blocked(-9.8, 37.9, 0.7)).toBe(false); for (const s of p.seats) expect(w.blocked(s.x, s.y, 0.6)).toBe(false); expect(w.blocked(plan.rocket.x, plan.rocket.y)).toBe(true)
})
