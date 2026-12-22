import { expect, test } from 'vitest'
import { mound } from '../src/world'
import { makeWorld } from './helpers'


test('ground interpolates between grid points', () => {
  const slope = makeWorld({ ground: x => (x + 500) / 2.5 })
  expect(slope.ground(-498.75, -400)).toBeCloseTo(0.5, 5)
  expect(slope.ground(100, 7)).toBeCloseTo(240, 3)
})

test('ground uses row 0 as south', () => expect(makeWorld({ ground: (_, y) => y / 10 }).ground(0, 200)).toBeCloseTo(20, 4))

test('floor adds kerb height', () => {
  const w = makeWorld({ lift: x => (x > 0 ? 0.1 : 0) })
  expect(w.floor(1, 0) - w.ground(1, 0)).toBeCloseTo(0.1, 5)
  expect(w.floor(-1, 0)).toBeCloseTo(0, 5)
})

test('a ramp rises in its riding direction and ends with an edge', () => {
  const w = makeWorld({ ramps: [{ x: 0, y: 0, heading: 0, w: 3, l: 5, h: 1 }] })   // heading 0 = north
  expect(w.floor(0, -2.4)).toBeLessThan(0.05)
  expect(w.floor(0, 0)).toBeCloseTo(0.5, 2)
  expect(w.floor(0, 2.4)).toBeGreaterThan(0.95)
  expect(w.floor(0, 2.6)).toBe(0)
  expect(w.floor(1.6, 0)).toBe(0)
})

test('blocked checks the whole bike radius', () => {
  const w = makeWorld({ blocked: x => x > 10 })
  expect(w.blocked(9.7, 0)).toBe(true)
  expect(w.blocked(8, 0)).toBe(false)
})

test('outside the detailed area is not inside, and counts as blocked', () => {
  const w = makeWorld()
  expect(w.inside(0, 0)).toBe(true)
  expect(w.inside(701, 0)).toBe(false)
  expect(w.blocked(701, 0)).toBe(true)
})

test('paved reads its own bit', () => {
  const w = makeWorld({ paved: x => x < 0, blocked: x => x > 5 })
  expect(w.paved(-3, 0)).toBe(true)
  expect(w.paved(3, 0)).toBe(false)
  expect(w.paved(9, 0)).toBe(false)
})

test('normal points away from a wall', () => {
  const [nx, ny] = makeWorld({ blocked: x => x > 10 }).normal(9.8, 0)
  expect(nx).toBeLessThan(-0.95)
  expect(Math.abs(ny)).toBeLessThan(0.2)
})

test('a hill is put up for a scene and taken away again, and nobody can tell afterwards', () => {
  const w = makeWorld({ ground: (x, y) => 0.01 * x - 0.02 * y }), before = w.h.slice(), away = mound(w.h, { x: 40, y: -60, r: 50, h: 9 }); expect(w.ground(40, -60) - (0.4 + 1.2)).toBeCloseTo(9, 1); expect(w.ground(92, -60)).toBeCloseTo(0.92 + 1.2, 1); expect(w.ground(65, -60)).toBeGreaterThan(w.ground(80, -60)); away(); expect(w.h).toEqual(before)
})
