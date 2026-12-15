import { expect, test } from 'vitest'
import { flight, open, showroom } from '../src/showroom'
const bike = { x: 10, y: 20, z: 90, heading: 0.7 } as any, place = { x: 10, y: 20, heading: 0.7, side: 1 }
const to = { pos: [10 + Math.sin(0.7) * 4.6, 20 - Math.cos(0.7) * 4.6, 92] as [number, number, number], look: [10, 20, 91] as [number, number, number], fov: 50, roll: 0.1 }
test('the showroom looks at the bike from the front', () => { const v = showroom(bike, 0, place, 1.7), ahead = (v.pos[0] - 10) * -Math.sin(0.7) + (v.pos[1] - 20) * Math.cos(0.7); expect(ahead).toBeGreaterThan(1.5) })
test('the flight starts in the showroom, ends in the chase view and never enters the bike', () => {
  const from = showroom(bike, 2, place, 1.7), near = (a: number[], b: number[]) => a.forEach((x, k) => expect(x).toBeCloseTo(b[k], 5))
  near(flight(bike, from, to, 0).pos, from.pos); near(flight(bike, from, to, 1).pos, to.pos); near(flight(bike, from, to, 1).look, to.look); expect(flight(bike, from, to, 1).roll).toBeCloseTo(0.1)
  for (let k = 0; k <= 1; k += 0.05) { const p = flight(bike, from, to, k).pos; expect(Math.hypot(p[0] - 10, p[1] - 20)).toBeGreaterThan(2) }
})
test('the flight goes round the open side and stays out of walls', () => {
  const b = { x: 0, y: 0, z: 0, heading: 0 } as any
  for (const side of [1, -1]) {   // a wall 2 m away on the side where the camera stands
    const solid = (x: number, _y: number) => x * -side > 2.2 && _y < 3, from = showroom(b, 0, { ...b, side }, 1.7), to = { ...from, pos: [0, -4.6, 2] as [number, number, number] }, way = open(b, from, to, solid)
    for (let k = 0; k <= 1; k += 0.02) { const p = flight(b, from, to, k, way, solid).pos; expect(solid(p[0], p[1])).toBe(false) }
  }
})
