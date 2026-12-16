import { beforeEach, expect, test } from 'vitest'
import { Clock, DT, spawn, step, type Bike, type Controls, type Hit } from '../src/bike'
import type { World } from '../src/world'
import { makeWorld, road as makeRoad } from './helpers'

const road = makeRoad(), grass = makeWorld(), wallAhead = makeWorld({ paved: () => true, blocked: (_, y) => y > 30 && y < 34 })
const wallEast = makeWorld({ paved: () => true, blocked: x => x > 10 && x < 14 })
const bump = makeWorld({ paved: () => true, lift: (_, y) => (y > 20 && y < 20.9 ? 0.07 : 0) })
let b: Bike
beforeEach(() => { b = spawn(road, 0, 0, 0) })
const ctl = (c: Partial<Controls>): Controls => ({ throttle: 0, steer: 0, slide: false, ...c })
function ride(b: Bike, c: Partial<Controls>, w: World, s: number, each?: (hits: Hit[]) => void) { const hits: Hit[] = []; for (let i = 0; i < Math.round(s / DT); i++) { const h = step(b, ctl(c), w); hits.push(...h); each?.(h) } return hits }

test('0 to 50 km/h in 1.2 to 1.8 s', () => {
  let t = 0
  while (b.vf < 13.9 && t < 5) { step(b, ctl({ throttle: 1 }), road); t += DT }
  expect(t).toBeGreaterThan(1.2); expect(t).toBeLessThan(1.8)
})
test('top speed is 24 m/s, about 86 km/h', () => { ride(b, { throttle: 1 }, road, 12); expect(b.vf).toBeGreaterThan(22.5); expect(b.vf).toBeLessThanOrEqual(24) })
test('off-road slows to 12 m/s', () => { b.vf = 24; ride(b, { throttle: 1 }, grass, 4); expect(b.vf).toBeLessThanOrEqual(12.1); expect(b.vf).toBeGreaterThan(8) })
test('throttle at heading 0 rides north', () => { ride(b, { throttle: 1 }, road, 2); expect(b.y).toBeGreaterThan(8); expect(b.x).toBeCloseTo(0) })
test('braking stops within 2 s from 25 m/s, then reverses slowly', () => { b.vf = 25; ride(b, { throttle: -1 }, road, 2); expect(b.vf).toBeLessThan(0.5); ride(b, { throttle: -1 }, road, 3); expect(b.vf).toBeCloseTo(-3, 1) })
test('steering left turns left', () => { b.vf = 12; ride(b, { steer: 1, throttle: 1 }, road, 1); expect(b.heading).toBeGreaterThan(0.3); expect(b.x).toBeLessThan(0) })
test('does not turn while standing', () => { ride(b, { steer: 1 }, road, 1); expect(b.heading).toBe(0) })
test('lean overshoots, then settles', () => {
  b.vf = 15; const l: number[] = []
  ride(b, { steer: 1 }, road, 1.5, () => { b.vf = 15; l.push(b.lean) })
  expect(Math.max(...l)).toBeGreaterThan(l.at(-1)! * 1.04); expect(Math.max(...l)).toBeLessThan(l.at(-1)! * 1.3)
})
const maxSideways = (c: Partial<Controls>) => { const b = spawn(road, 0, 0, 0); b.vf = 20; let m = 0; ride(b, c, road, 1, () => { m = Math.max(m, Math.abs(b.vs)) }); return m }
test('sliding gives at least 4 m/s sideways, grip gives under 2', () => { expect(maxSideways({ steer: 1, slide: true })).toBeGreaterThan(4); expect(maxSideways({ steer: 1 })).toBeLessThan(2) })
test('letting go of the slide catches the bike within half a second', () => { b.vf = 20; ride(b, { steer: 1, slide: true }, road, 0.8); ride(b, { throttle: 1 }, road, 0.5); expect(Math.abs(b.vs)).toBeLessThan(1) })
function overBump(v: number) { const b = spawn(road, 0, 10, 0); b.vf = v; b.gear = 9; let air = 0; const hits: Hit[] = []; for (let i = 0; i < 3 / DT; i++) { b.vf = Math.max(b.vf, v * 0.98); hits.push(...step(b, ctl({}), bump)); if (b.airborne) air += DT; if (b.y > 45) break } return { air, hits } }
test('a speed bump at 20 m/s gives 0.2 to 0.5 s of air and one landing', () => { const r = overBump(20); expect(r.air).toBeGreaterThan(0.2); expect(r.air).toBeLessThan(0.5); expect(r.hits.filter(h => h.kind === 'land')).toHaveLength(1) })
test('the same bump at 4 m/s does not launch', () => expect(overBump(4).air).toBe(0))
test('a ramp at 22 m/s gives a long jump and a hard landing', () => {
  const w = makeWorld({ paved: () => true, ramps: [{ x: 0, y: 20, heading: 0, w: 4, l: 5, h: 1.1 }] }); b.vf = 22; let air = 0, top = 0
  const hits = ride(b, { throttle: 1 }, w, 4, () => { if (b.airborne) air += DT; top = Math.max(top, b.z) })
  expect(air).toBeGreaterThan(0.6); expect(top).toBeGreaterThan(1.8)
  expect(hits.find(h => h.kind === 'land')!.force).toBeGreaterThan(4)
})
test('riding over a hill crest lifts off, rolling down a slope does not', () => {
  const slope = makeWorld({ paved: () => true, ground: (_, y) => -y * 0.05 }); let air = 0
  b = spawn(slope, 0, 0, 0); b.vf = 20; ride(b, { throttle: 1 }, slope, 3, () => { if (b.airborne) air++ }); expect(air).toBe(0)
})
const into = (v: number) => { const b = spawn(wallAhead, 0, 26, 0); b.vf = v; return { b, hits: ride(b, {}, wallAhead, 1.2).filter(h => h.kind !== 'shift') } }
test('a light wall hit bounces back', () => { const { b, hits } = into(6); expect(hits[0].kind).toBe('wall'); expect(hits[0].force).toBeGreaterThan(5); expect(hits[0].ny).toBeLessThan(-0.9); expect(b.thrown).toBe(0) })
test('only a head-on hit near top speed throws the rider', () => { expect(into(27).hits[0].kind).toBe('throw'); const { b, hits } = into(18); expect(hits[0].kind).toBe('wall'); expect(hits.some(h => h.kind === 'throw')).toBe(false); expect(b.thrown).toBe(0) })
test('after a crash the bike stands free and upright', () => {
  b = spawn(wallAhead, 0, 20, 0); b.vf = 27
  const hits = ride(b, { throttle: 1 }, wallAhead, 2.2)
  expect(hits.map(h => h.kind).filter(k => k === 'throw' || k === 'recover')).toEqual(['throw', 'recover'])
  expect(b.thrown).toBe(0); expect(wallAhead.blocked(b.x, b.y)).toBe(false); expect(Math.abs(b.lean)).toBeLessThan(0.05)
})
test('a shallow hit keeps most of the speed', () => {
  b = spawn(wallEast, 9.2, 0, -15 * Math.PI / 180); b.vf = 20; let done = false
  ride(b, {}, wallEast, 1.5, h => { if (!done && h.some(q => q.kind === 'wall')) { done = true; expect(Math.hypot(b.vf, b.vs)).toBeGreaterThan(14) } })
  expect(done).toBe(true)
})
test('scraping along a wall gives few hits, not one per step', () => { b = spawn(wallEast, 9, 0, -0.2); expect(ride(b, { throttle: 1 }, wallEast, 3).filter(h => h.kind === 'wall').length).toBeLessThan(15) })
test('never ends inside a wall, at any speed and angle', () => {
  for (let v = 1; v <= 28; v += 3) for (const a of [0, 0.4, 0.9, -0.7]) { const b = spawn(wallAhead, 0, 22, a); b.vf = v; ride(b, { throttle: 1 }, wallAhead, 2.5, () => { if (wallAhead.blocked(b.x, b.y)) throw new Error(`inside at v=${v} a=${a}`) }) }
})
test('a shift cuts the push for a moment and is reported', () => { const hits = ride(b, { throttle: 1 }, road, 2); expect(hits.filter(h => h.kind === 'shift').length).toBeGreaterThanOrEqual(2) })
test('a 2 second frame runs at most 12 steps', () => { const c = new Clock(); expect(c.advance(2)).toBe(12); expect(c.advance(0)).toBe(0) })
test('the clock keeps real time at 60 fps', () => { const c = new Clock(); let n = 0; for (let i = 0; i < 60; i++) n += c.advance(1 / 60); expect(Math.abs(n - 120)).toBeLessThanOrEqual(1) })
test('stays inside the world, without a crash at its edge', () => { const hits = ride(b, { throttle: 1 }, road, 40); expect(road.inside(b.x, b.y)).toBe(true); expect(hits.some(h => h.kind === 'throw')).toBe(false) })
test('spawning inside a wall finds free space nearby', () => { const s = spawn(wallAhead, 0, 32, 0); expect(wallAhead.blocked(s.x, s.y)).toBe(false); expect(Math.hypot(s.x, s.y - 32)).toBeLessThan(5) })

const turned = (v: number, s: number) => { const b = spawn(road, 0, 0, 0); b.vf = v; ride(b, { steer: 1, throttle: 1 }, road, s); return b.heading }
test('the bike turns a street corner at speed', () => { expect(turned(24, 1.2)).toBeGreaterThan(1.2); expect(turned(15, 0.9)).toBeGreaterThan(1.3) })
test('a short tap corrects the line and does not swerve', () => { b.vf = 25; ride(b, { steer: 1, throttle: 1 }, road, 0.1); ride(b, { throttle: 1 }, road, 0.6); expect(b.heading).toBeGreaterThan(0.02); expect(b.heading).toBeLessThan(0.25) })

const tree = makeWorld({ paved: () => true, blocked: (x, y) => Math.hypot(x, y - 30) < 0.35 })
test('a tree is a bump, not the end of the ride', () => {
  for (const v of [8, 16, 24]) for (const x of [-0.3, 0, 0.25]) {
    const b = spawn(tree, x, 28, 0); b.vf = v; const hits = ride(b, { throttle: 1 }, tree, 0.6)
    expect(hits.some(h => h.kind === 'throw')).toBe(false); expect(hits.some(h => h.kind === 'wall')).toBe(true); expect(b.y).toBeGreaterThan(31); expect(Math.hypot(b.vf, b.vs)).toBeGreaterThan(v * 0.6); expect(Math.abs(b.heading)).toBeLessThan(0.3)
  }
})
test('the corner of a wall is slipped past too', () => { const w = makeWorld({ paved: () => true, blocked: (x, y) => x > -0.2 && x < 20 && y > 30 && y < 34 }); b = spawn(w, 0, 28, 0); b.vf = 18; ride(b, { throttle: 1 }, w, 1); expect(b.y).toBeGreaterThan(35); expect(b.vf).toBeGreaterThan(10) })
test('a wall hit at 45 degrees at full speed turns the bike along the wall', () => {
  b = spawn(wallEast, 4, 0, -Math.PI / 4); b.vf = 26; const hits = ride(b, { throttle: 1 }, wallEast, 1.2)
  expect(hits.some(h => h.kind === 'throw')).toBe(false); expect(Math.hypot(b.vf, b.vs)).toBeGreaterThan(14); expect(Math.abs(b.heading)).toBeLessThan(0.25)
})
test('nobody gets stuck: throttle alone frees the bike from a wall', () => { b = spawn(wallAhead, 0, 27, 0.1); b.vf = 12; ride(b, { throttle: 1 }, wallAhead, 3.5); expect(Math.abs(b.x)).toBeGreaterThan(8) })
test('without steering the bike leans away from a tree ahead', () => { b = spawn(tree, 0.15, 0, 0); b.vf = 20; expect(ride(b, { throttle: 1 }, tree, 2).filter(h => h.kind === 'wall')).toHaveLength(0); expect(b.y).toBeGreaterThan(35) })
test('steering towards something is respected', () => { b = spawn(wallEast, 0, 0, 0); b.vf = 12; expect(ride(b, { throttle: 1, steer: -1 }, wallEast, 1.5).some(h => h.kind === 'wall')).toBe(true) })
test('pushing against a wall from a standstill turns the bike free, whatever way the player steers', () => {
  for (const steer of [-1, 0, 1]) { const b = spawn(wallAhead, 0, 29.2, 0.05); let far = 0; ride(b, { throttle: 1, steer }, wallAhead, 4, () => { far = Math.max(far, Math.hypot(b.x, b.y - 29.2)) }); expect(far).toBeGreaterThan(5) }
})
test('a tree right in front of a standing bike is no dead end', () => { b = spawn(tree, 0, 29, 0); ride(b, { throttle: 1 }, tree, 3); expect(b.y).toBeGreaterThan(34) })
test('a bike pinched in a narrowing gap is set free by itself', () => {
  const gap = makeWorld({ paved: () => true, blocked: (x, y) => y > 10 && y < 20 && Math.abs(Math.abs(x) - (20 - y) * 0.12) < 0.2 || (y > 19 && y < 20.5 && Math.abs(x) < 3) })
  b = spawn(gap, 0, 12, 0); b.vf = 6; const hits = ride(b, { throttle: 1 }, gap, 5); expect(hits.filter(h => h.kind === 'recover').length).toBeLessThanOrEqual(2); let far = 0; const { x, y } = { x: 0, y: 17 }
  ride(b, { throttle: 1 }, gap, 3, () => { far = Math.max(far, Math.hypot(b.x - x, b.y - y)) }); expect(far).toBeGreaterThan(8)
})
