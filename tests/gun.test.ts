import { expect, test } from 'vitest'
import { aim, GUN, Gun, Life, trace } from '../src/gun'
import { makeWorld } from './helpers'

test('six shots, then a reload that takes its time; never faster than the trigger allows', () => {
  const g = new Gun(); let shots = 0; for (let t = 0; t < 1; t += 0.01) { if (g.pull()) shots++; g.step(0.01) } expect(shots).toBe(Math.ceil(1 / GUN.every))
  const h = new Gun(); for (let k = 0; k < GUN.mag; k++) { expect(h.pull()).toBe(true); h.step(GUN.every) } expect(h.ammo).toBe(0); expect(h.pull()).toBe(false); expect(h.loading).toBe(true)
  h.step(GUN.reload - GUN.every - 0.05); expect(h.pull()).toBe(false); h.step(0.1); expect(h.ammo).toBe(GUN.mag); expect(h.pull()).toBe(true); expect(h.pull()).toBe(false)
})
test('the aim goes to the nearest target in front, not to one behind or too far', () => {
  const me = { x: 0, y: 0, heading: 0 }   // looking north
  expect(aim(me, [{ x: 0, y: -10 }, { x: 3, y: 20 }, { x: -1, y: 12 }, { x: 0, y: 90 }])).toBe(2); expect(aim(me, [{ x: 0, y: -10 }, { x: 30, y: 5 }])).toBeNull()
})
test('a bullet stops at a wall, at what it hits, at the ground, or flies on', () => {
  const w = makeWorld({ blocked: (x, y) => y > 20 && y < 21 && Math.abs(x) < 5 }), none = () => false
  expect(trace(w, 0, 0, 1.2, 0, 1, 0, 60, none)).toMatchObject({ hit: 'wall' }); expect(trace(w, 0, 0, 1.2, 0, 1, 0, 60, none).y).toBeCloseTo(20, 0)
  expect(trace(w, 0, 0, 1.2, 0, 1, 0, 60, (_x, y) => y > 10)).toMatchObject({ hit: 'target' }); expect(trace(w, 10, 0, 1.2, 0, 1, 0, 60, none)).toMatchObject({ hit: 'air', y: 60 })
  expect(trace(w, 10, 0, 1.2, 0, 1, -0.1, 60, none)).toMatchObject({ hit: 'ground' })
})
test('Domel takes three hits, with a moment to breathe after each, and is beaten on the third', () => {
  const l = new Life(); expect(l.hit(0)).toBe('hurt'); expect(l.hit(0.3)).toBeNull(); expect(l.hearts).toBe(2); expect(l.hit(2)).toBe('hurt'); expect(l.hit(4)).toBe('beaten'); expect(l.hearts).toBe(0); l.heal(); expect(l.hearts).toBe(3)
})
