import { beforeEach, expect, test } from 'vitest'
import { DT, spawn, velocity, type Bike, type Hit } from '../src/bike'
import { Bottles } from '../src/bottles'
import type { MapData } from '../src/frame'
import { People } from '../src/people'
import { makeWorld } from './helpers'

const roads: MapData['roads'] = [{ name: 'Testowa', width: 5, xy: [[0, -200], [0, 200]] }, { name: null, width: 5, xy: [[-200, 50], [200, 50]] }]
// houses right behind the pavement on one side, a kiosk on the other
const w = makeWorld({ paved: () => true, blocked: (x, y) => (x > 5 && x < 12 && y < 45) || (Math.abs(x + 3.5) < 1 && Math.abs(y - 20) < 1.5) })
let b: Bike, p: People
const make = (seed: number, count = 24) => new People(w, roads, { count, seed, x: 0, y: 0 })
beforeEach(() => { b = spawn(w, 0, 0, 0); p = make(1) })
function run(s: number, move = false) { const hits: Hit[] = []; for (let t = 0; t < s; t += DT) { if (move) { const [vx, vy] = velocity(b); b.x += vx * DT; b.y += vy * DT } hits.push(...p.step(b, DT)) } return hits }
/** One person standing 8 m ahead of the bike. */
function ahead(o: { sleepy: number }) { p = make(1, 1); const q = p.list[0]; Object.assign(q, { x: 0.1, y: 8, z: 0, state: 'stand', timer: 99, reaction: o.sleepy }); b.vf = 14; return q }

test('24 people stand on free ground near the street', () => { expect(p.list).toHaveLength(24); for (const q of p.list) { expect(w.blocked(q.x, q.y, 0.25)).toBe(false); expect(Math.min(Math.abs(q.x), Math.abs(q.y - 50))).toBeLessThan(6); expect(Math.hypot(q.x, q.y)).toBeLessThan(145) } })
test('two seeds give different people, one seed the same', () => { const look = (s: number) => make(s).list.map(q => [q.x, q.y, q.look]); expect(look(1)).toEqual(look(1)); expect(look(1)).not.toEqual(look(2)) })
test('a crowd is mixed: at least four kinds of people', () => expect(new Set(p.list.map(q => q.look.kind)).size).toBeGreaterThanOrEqual(4))
test('they walk: after 10 s most have moved and nobody is in a wall', () => {
  b.x = 60; b.y = -100; const a = p.list.map(q => [q.x, q.y]); run(10)
  expect(p.list.filter((q, k) => Math.hypot(q.x - a[k][0], q.y - a[k][1]) > 3).length).toBeGreaterThan(12); for (const q of p.list) expect(w.solid(q.x, q.y)).toBe(false)
})
test('someone in the way of a fast bike jumps aside and is not hit', () => { const q = ahead({ sleepy: 0 }), hits = run(0.2, true); expect(q.state).toBe('dodge'); expect([...hits, ...run(1, true)]).toHaveLength(0); expect(Math.abs(q.x)).toBeGreaterThan(1); run(1); expect(q.state).toBe('angry') })
test('a slow bike scares nobody', () => { const q = ahead({ sleepy: 0 }); b.vf = 2; run(2, true); expect(q.state).toBe('stand') })
test('a hit person falls, the bike loses speed, and the person gets up', () => {
  const q = ahead({ sleepy: 9 }), hits = run(1, true); expect(hits).toHaveLength(1); expect(hits[0].kind).toBe('person'); expect(q.state).toBe('down'); expect(b.vf).toBeLessThan(13); expect(b.vf).toBeGreaterThan(6)
  b.x = 80; run(3); expect(q.state).toBe('angry'); run(6); expect(['walk', 'stand']).toContain(q.state); expect(Math.abs(q.z - w.floor(q.x, q.y))).toBeLessThan(0.05)
})
test('people left behind come back near the bike, out of sight', () => {
  for (const q of p.list) { q.x = 0; q.y = -190 } b.y = 60; run(0.5)
  for (const q of p.list) { const d = Math.hypot(q.x, q.y - 60); expect(d).toBeGreaterThan(58); expect(d).toBeLessThan(142); const ahead = (q.y - 60) / d; if (d < 98) expect(ahead).toBeLessThan(0.65) }
})
test('a bottle that breaks near a person makes them jump', () => { const q = p.list[0]; q.state = 'stand'; q.timer = 99; p.scare(q.x + 2, q.y, 5); expect(q.state).toBe('dodge'); const far = p.list.find(o => Math.hypot(o.x - q.x, o.y - q.y) > 12)!; expect(far.state).not.toBe('dodge') })
test('a bottle thrown at a person breaks on them and makes them angry, not fall', () => {
  const q = ahead({ sleepy: 9 }); b.vf = 0; const l = new Bottles(); l.throwAt(b, { x: q.x, y: q.y, z: 1 }, 0.6); let on = ''
  for (let t = 0; t < 1; t += DT) for (const s of l.step(w, undefined, p)) on = s.on
  expect(on).toBe('person'); expect(q.state).toBe('angry')
})
test('a bullet puts a villager down for a while, and only one at a time', () => {
  const q = ahead({ sleepy: 0 }); b.vf = 0; expect(p.shot(q.x, q.y, q.z + 3)).toBe(false); expect(p.shot(q.x, q.y, q.z + 1)).toBe(true); expect(q.state).toBe('down'); expect(p.shot(q.x, q.y, q.z + 1)).toBe(false)
})
