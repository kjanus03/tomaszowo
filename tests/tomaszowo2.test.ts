import { expect, test } from 'vitest'
import { Estate, POOL, SITE } from '../src/tomaszowo2'
import { makeWorld } from './helpers'

const PLAN = {
  gate: { x: 491.7, y: 190, heading: 0.2373, span: 15 }, site: { x: 490, y: 283, a: 0.27, half: [11, 8] as [number, number] },
  pools: [[514.8, 314.8], [548.5, 320]] as [number, number][], hedge: { from: [483.5, 260] as [number, number], to: [495.5, 263] as [number, number] }, szelma: { x: 489.7, y: 260.6, heading: 0.2434 }, cut: [],
}
const make = () => { const w = makeWorld(); return { w, e: new Estate(PLAN, w) } }

test('pools are in the way, the lawn around them is not', () => {
  const { w, e } = make()
  for (const [x, y] of PLAN.pools) {
    expect(w.solid(x, y)).toBe(true); expect(w.solid(...e.pool(x, y, POOL.u - 0.3, POOL.v - 0.3))).toBe(true)
    expect(w.blocked(...e.pool(x, y, POOL.u + 1.4, 0), 0.3)).toBe(false); expect(w.blocked(...e.pool(x, y, 0, POOL.v + 1.4), 0.3)).toBe(false)
  }
})
test('the building site is fenced off; only the gap by the road lets you into the yard', () => {
  const { w, e } = make(), [hu, hv] = PLAN.site.half
  for (const [u, v] of [[-hu, 0], [hu, 0], [0, hv], [-hu + 1.5, -hv], [hu - 1.5, -hv]]) expect(w.solid(...e.site(u, v)), `${u} ${v}`).toBe(true)
  expect(w.blocked(...e.site(0, -hv), 0.4)).toBe(false); expect(w.blocked(...e.site(0, -hv - 2), 0.4)).toBe(false); expect(w.blocked(...e.site(0, -5.5), 0.4)).toBe(false)
  const [u0, v0, u1, v1] = SITE.slab; expect(w.solid(...e.site((u0 + u1) / 2, (v0 + v1) / 2))).toBe(true)
  for (const [u, v] of SITE.pits) expect(w.solid(...e.site(u, v))).toBe(true)
})
test('the arch stands on two pillars and the road under it stays open', () => {
  const { w } = make(), G = PLAN.gate, r = [Math.cos(G.heading), Math.sin(G.heading)]
  for (const s of [-1, 1]) expect(w.solid(G.x + s * r[0] * G.span / 2, G.y + s * r[1] * G.span / 2)).toBe(true)
  for (const k of [-0.4, -0.2, 0, 0.2, 0.4]) expect(w.blocked(G.x + k * r[0] * G.span, G.y + k * r[1] * G.span, 0.5)).toBe(false)
})
test('the hedge is solid along its length and Szelma sits in it', () => {
  const { w, e } = make(), H = PLAN.hedge
  for (let k = 0; k <= 10; k++) expect(w.solid(H.from[0] + (H.to[0] - H.from[0]) * k / 10, H.from[1] + (H.to[1] - H.from[1]) * k / 10)).toBe(true)
  expect(w.solid(e.szelma.x, e.szelma.y)).toBe(true)
})
test('Szelma lowers his binoculars and looks at whoever comes close, then goes back to watching the site', () => {
  const { e } = make(), z = e.szelma, b = { x: 486, y: 266, z: 0 }
  for (let k = 0; k < 120; k++) e.step(b, 1 / 60)
  const to = Math.atan2(-(b.x - z.x), b.y - z.y); expect(Math.cos(z.heading + z.look - to)).toBeGreaterThan(0.9); expect(z.lowered).toBeGreaterThan(0.9)
  b.x = 300; for (let k = 0; k < 240; k++) e.step(b, 1 / 60); expect(Math.abs(z.look)).toBeLessThan(0.05); expect(z.lowered).toBeLessThan(0.1)
})
