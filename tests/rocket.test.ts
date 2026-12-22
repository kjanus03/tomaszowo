import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import type { Bike } from '../src/bike'
import { COUNTS, DEEP, OPENS, RISES, Rocket, type RocketEvent, SAFE } from '../src/rocket'
import { rocketScenes } from '../src/rocketScenes'
import { ROCKET, STEPS } from '../src/quests'
import { Fort } from '../src/fort'
import type { World } from '../src/world'
import { makeWorld } from './helpers'

const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), field = { x: m.hangar.x, y: m.hangar.y }, DT = 1 / 60
let w: World, r: Rocket
beforeEach(() => { w = makeWorld(); r = new Rocket(m.rocket, w, field) })
const run = (secs: number, b: Pick<Bike, 'x' | 'y' | 'heading' | 'vf'> | null = null) => { const out: RocketEvent[] = []; for (let t = 0; t < secs; t += DT) out.push(...r.step(DT, b)); return out }

test('nobody knows until the gnome is touched; then the slab slides apart, the rocket comes up, and nobody can ride into the shaft', () => {
  expect(r.phase).toBe('shut'); expect(r.gap).toBe(0); expect(w.solid(...r.at(m.rocket.half, 0))).toBe(false); expect(r.z).toBeCloseTo(r.floor - DEEP); r.open(); expect(w.solid(...r.at(m.rocket.half + 0.3, 0))).toBe(true); run(OPENS); expect(r.gap).toBeCloseTo(1, 1); expect(r.z).toBeLessThan(r.floor - DEEP * 0.8); run(RISES + 0.5); expect(r.phase).toBe('ready'); expect(r.z).toBe(r.floor)
})
test('he counts from twelve, and from the yard there is time to get away', () => { r.count(); expect(r.left).toBe(COUNTS); run(5); expect(r.left).toBe(COUNTS - 5); const f = new Fort(m.fort, makeWorld()), [x, y] = f.at(8.8, -4.6); expect(r.near(x, y)).toBeLessThan(SAFE); expect(SAFE - r.near(x, y)).toBeLessThan(COUNTS * 5) })
test('it goes straight up, first the wrong way, over the airfield, and then to the Moon; the ground closes behind it', () => {
  r.fly(); run(1.3); expect(r.z - r.floor).toBeLessThan(0.3); run(6); expect(r.z - r.floor).toBeGreaterThan(25); expect(r.near(r.x, r.y)).toBeLessThan(2); const [x, y] = [r.x, r.y]; run(16); const d = [r.x - x, r.y - y], to = [field.x - x, field.y - y]; expect((d[0] * to[0] + d[1] * to[1]) / Math.hypot(...d) / Math.hypot(...to)).toBeGreaterThan(0.97); expect(r.gap).toBe(0); expect(w.solid(...r.at(m.rocket.half + 0.3, 0))).toBe(false)
  const before = r.y, z = r.z; run(40); expect(r.y).toBeLessThan(before + 200); expect(r.z).toBeGreaterThan(z + 1000); expect(r.dir.x).toBeGreaterThan(0.2); expect(r.dir.y).toBeLessThan(-0.2); run(40); expect(r.phase).toBe('away')
})
test('on the way a bath and a dish come down beside the rider, never on him; the washing machine falls on the way out of the warehouse, once, and lies there', () => {
  r.fly(); run(20); const b = { x: 262, y: -100, heading: 0, vf: 15 }, seen: RocketEvent[] = []; for (let t = 0; t < 40; t += DT) { b.y += b.vf * DT; if (b.y > 150) b.y = -100; seen.push(...r.step(DT, b)) } const crash = seen.filter(e => e.kind === 'crash').map(e => e.drop.kind); expect(crash).toEqual(['bath', 'dish']); for (const e of seen) if (e.kind === 'crash') expect(Math.abs(e.drop.x - b.x)).toBeGreaterThan(5)
  expect(r.landed).toBe(false); const near = { x: 510, y: 380, heading: 0, vf: 12 }, more = run(12, near); expect(more.map(e => [e.kind, e.drop.kind].join(' '))).toEqual(['shed wash', 'crash wash']); expect(r.landed).toBe(true); expect(w.solid(m.rocket.wash.x, m.rocket.wash.y)).toBe(true); expect(run(5, near)).toEqual([])
})
test('the bath and the dish still come when the washing machine has fallen during the scene', () => { r.fly(); run(30); r.lose('wash', m.rocket.wash.x, m.rocket.wash.y, 3); run(4); expect(r.landed).toBe(true); const b = { x: 262, y: -100, heading: 0, vf: 15 }, got: string[] = []; for (let t = 0; t < 30; t += DT) { b.y += b.vf * DT; if (b.y > 150) b.y = -100; for (const e of r.step(DT, b)) if (e.kind === 'crash') got.push(e.drop.kind) } expect(got).toEqual(['bath', 'dish']) })
test('a story that is opened again finds the ground shut before the gnome, and the washing machine where it fell after the flight', () => {
  r.settle('after'); expect(r.phase).toBe('away'); expect(r.landed).toBe(true); expect(r.gap).toBe(0); r.settle('before'); expect(r.phase).toBe('shut'); expect(r.landed).toBe(false); r.count(); r.settle('now'); expect(r.phase).toBe('counts'); r.fly(); r.settle('after'); expect(r.phase).toBe('flies')
})
test('the gnome and the flight: every shot and event exists and every line is said', () => {
  const all = rocketScenes({ stage: { domel: {} }, rocket: r, fort: new Fort(m.fort, w), yard: { at: (u: number, v: number) => [u, v], a: 0 } } as never), lines = STEPS.find(s => s.id === 'gnome')!.lines
  for (const [s, said] of [[all.gnome(lines), lines], [all.liftoff(), ROCKET.liftoff]] as const) { expect(s.beats.filter(b => b.line).map(b => b.line)).toEqual([...said]); for (const b of s.beats) { if (b.shot) expect(s.shots[b.shot], b.shot).toBeDefined(); if (b.do) expect(s.events![b.do], b.do).toBeDefined() } }
})
