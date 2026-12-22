import { expect, test } from 'vitest'
import { Ending, INTRO } from '../src/ending'
import { Warehouse, YARD } from '../src/hangar'
import { AIM_FROM, MONOLOGUE } from '../src/quests'
import { makeWorld } from './helpers'

const run = () => {
  const e = new Ending(MONOLOGUE, AIM_FROM), said: { t: number; text: string; shot: string; aim: boolean }[] = [], bangs: number[] = [], overs: number[] = []
  for (let k = 0; k < 60 * 120; k++) { const r = e.step(1 / 60); if (r.line) said.push({ t: e.t, text: r.line.text, shot: e.shot, aim: e.aim }); if (r.bang) bangs.push(e.t); if (r.over) overs.push(e.t) }
  return { e, said, bangs, overs }
}

test('the cutscene says every line once, in order, after a quiet wide shot', () => {
  const { said } = run(); expect(said.map(s => s.text)).toEqual(MONOLOGUE.map(l => l.text)); expect(said[0].t).toBeGreaterThanOrEqual(INTRO)
  for (let k = 1; k < said.length; k++) expect(said[k].t - said[k - 1].t).toBeGreaterThan(2.4)
  expect(said.at(-1)!.t).toBeLessThan(80)
})
test('he raises the revolver when he starts to count, fires once after the last words, and then it is over', () => {
  const { said, bangs, overs } = run(), from = MONOLOGUE.findIndex(l => l.text.startsWith('Liczę do trzech')); expect(from).toBeGreaterThan(5)
  expect(said.slice(from).every(s => s.aim)).toBe(true); expect(said.slice(0, from).every(s => !s.aim)).toBe(true)
  expect(bangs).toHaveLength(1); expect(bangs[0]).toBeGreaterThan(said.at(-1)!.t + 2); expect(overs).toHaveLength(1); expect(overs[0]).toBeGreaterThan(bangs[0] + 1)
})
test('the camera looks at whoever speaks, and the last words are said straight into it', () => {
  const { e, said } = run(); expect(new Ending(MONOLOGUE).shot).toBe('wide')
  MONOLOGUE.forEach((l, k) => { if (l.who === 'lizard') expect(said[k].shot).toBe('lizard'); else expect(['boss', 'close', 'over', 'final']).toContain(said[k].shot) }); expect(said.filter(q => q.shot === 'over').length).toBeGreaterThan(1)   // Domel, small, past the shoulder of the man who talks
  expect(said.at(-1)!.shot).toBe('final'); expect(e.shot).toBe('final')
})
test('nobody can ride through the warehouse, the van, the barrel or the two of them; the yard in front stays open', () => {
  const w = makeWorld(), h = new Warehouse({ x: 500, y: 528, a: -0.337 }, w), { hall } = YARD
  expect(w.solid(...h.at(hall.u, hall.v))).toBe(true); expect(w.solid(...h.at(hall.u + hall.r - 0.3, hall.v))).toBe(true)
  for (const p of [h.boss, h.lizard]) expect(w.solid(p.x, p.y)).toBe(true); expect(w.solid(...h.at(...YARD.barrel))).toBe(true)
  expect(w.blocked(h.stop.x, h.stop.y, 0.6)).toBe(false); expect(w.blocked(...h.at(YARD.stop[0], YARD.stop[1] + 4), 0.5)).toBe(false)
  const f = [-Math.sin(h.boss.heading), Math.cos(h.boss.heading)]; expect(f[0] * (h.stop.x - h.boss.x) + f[1] * (h.stop.y - h.boss.y)).toBeGreaterThan(7)   // he faces Domel
  expect(Math.cos(h.stop.heading - h.boss.heading)).toBeLessThan(-0.99)
})
test('the count to three is filmed close, and the lizard says two', () => {
  const { said } = run(), k = MONOLOGUE.findIndex(l => l.text.startsWith('Liczę do trzech'))
  expect(said[k].shot).toBe('close'); expect(MONOLOGUE[k + 1]).toMatchObject({ who: 'lizard' }); expect(MONOLOGUE[k + 1].text).toMatch(/^Dwa/); expect(said[k + 2].shot).toBe('close'); expect(MONOLOGUE[k + 2].text).toMatch(/^Trzy to ja/)
})
test('Escape goes to the count, again to the last words, and never past the shot; E goes on line by line', () => {
  const e = new Ending(MONOLOGUE, AIM_FROM), said: string[] = [], run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) { const r = e.step(1 / 60); if (r.line) said.push(r.line.text); if (r.bang) said.push('BANG') } }
  run(4); expect(said).toEqual([MONOLOGUE[0].text]); e.next(); run(0.6); expect(said.at(-1)).toBe(MONOLOGUE[1].text); e.skip(); run(0.2); expect(said.at(-1)).toMatch(/^Liczę do trzech/); expect(said).toHaveLength(3); e.skip(); run(0.2); expect(said.at(-1)).toBe(MONOLOGUE.at(-1)!.text); e.skip(); expect(said).not.toContain('BANG'); run(12); expect(said.filter(s => s === 'BANG')).toHaveLength(1); expect(e.done).toBe(true)
})
