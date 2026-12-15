import { beforeEach, expect, test } from 'vitest'
import { DT, spawn, type Bike } from '../src/bike'
import { Bottles, type Smash } from '../src/bottles'
import { Loose } from '../src/loose'
import { makeWorld, road } from './helpers'

const w = road(), wallNorth = makeWorld({ paved: () => true, blocked: (_, y) => y > 15 && y < 16 })
let b: Bike, l: Bottles
beforeEach(() => { b = spawn(w, 0, 0, 0); l = new Bottles() })
const speed = () => Math.hypot(l.list[0].vx, l.list[0].vy)
function fly(world = w, s = 4, loose?: Loose) { const out: Smash[] = []; for (let t = 0; t < s; t += DT) out.push(...l.step(world, loose)); return out }

test('a bottle keeps the speed of the bike', () => { b.vf = 20; expect(l.throwFrom(b)).toBe(true); expect(speed()).toBeGreaterThan(30); expect(l.list[0].vz).toBeGreaterThan(0) })
test('it can be thrown in any direction', () => { l.throwFrom(b, Math.PI / 2); expect(l.list[0].vx).toBeLessThan(-10); expect(Math.abs(l.list[0].vy)).toBeLessThan(1) })
test('no second bottle within 0.35 s, none after a crash, at most 12 in the air', () => {
  l.throwFrom(b); expect(l.throwFrom(b)).toBe(false); fly(w, 0.36); expect(l.throwFrom(b)).toBe(true)
  fly(w, 5); b.thrown = 1; expect(l.throwFrom(b)).toBe(false); b.thrown = 0
  for (let k = 0; k < 30; k++) { l.throwFrom(b); l.wait = 0 } expect(l.list.length).toBe(12)
})
test('a bottle breaks once, on the ground', () => { l.throwFrom(b); const s = fly(); expect(s).toHaveLength(1); expect(s[0].z).toBeCloseTo(0, 1); expect(s[0].y).toBeGreaterThan(6); expect(l.list).toHaveLength(0) })
test('a bottle breaks on a wall, not behind it', () => { b.vf = 20; l.throwFrom(b); const [s] = fly(wallNorth); expect(s.y).toBeGreaterThan(14); expect(s.y).toBeLessThan(15.6); expect(s.z).toBeGreaterThan(0.3) })
test('a bottle flies over a wall when it is high enough', () => { l.throwAt(b, { x: 0, y: 25, z: 0 }, 1.6); const [s] = fly(wallNorth); expect(s.y).toBeGreaterThan(20) })
test('a bottle aimed at a bin lands on it and knocks it', () => {
  const loose = new Loose([{ kind: 'bin', x: 2, y: 9, heading: 0, mass: 15 }], w); l.throwAt(b, loose.items[0], 0.8); const [s] = fly(w, 2, loose)
  expect(Math.hypot(s.x - 2, s.y - 9)).toBeLessThan(0.6); expect(loose.items[0].resting).toBe(false)
})
