import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Case, Glass, Tail, Tins, Word } from '../src/games'
import { road } from './helpers'

const type = (w: Word, s: string) => { let r: ReturnType<Word['type']> = null; for (const k of s) r = w.type(k); return r }
test('the word is typed, not picked: letters only, wrong ones are counted, the Polish spelling counts too', () => {
  const w = new Word(7, ['ANTENNA', 'ANTENA']); expect(type(w, 'gas4sta')).toBeNull(); expect(w.text).toBe('GASSTA'); w.type('Backspace'); expect(w.text).toBe('GASST'); expect(type(w, 'xx')).toBe('wrong'); expect(w.wrong).toBe(1); expect(w.text).toBe('')
  expect(type(w, 'antenna')).toBe('right'); const p = new Word(7, ['ANTENNA', 'ANTENA']); expect(type(p, 'antena')).toBeNull(); expect(p.type('Enter')).toBe('right')
})
test('a bottle knocks a tin off, once, and only while the man is watching', () => {
  const t = new Tins([[0, 10, 2], [1.5, 10, 2]]); expect(t.struck(0, 10, 2)).toBe(false); t.on = true; expect(t.struck(0, 10, 4)).toBe(false); expect(t.struck(0.1, 9.9, 2.1, 0, 14)).toBe(true); expect(t.struck(0.1, 9.9, 2.1)).toBe(false); expect(t.left).toBe(1)
  for (let k = 0; k < 300; k++) t.step(1 / 60, () => 0); expect(t.list[0].z).toBeCloseTo(0, 1); expect(t.list[0].y).toBeGreaterThan(10); expect(t.meant(0, 0, 0)).toBe(t.list[1]); expect(t.meant(0, 0, Math.PI)).toBeNull()
})
test('a clue is understood when it stays in the middle of the glass, each once, in any order', () => {
  const g = new Glass({ x: 0, y: 0, z: 1.5 }, [{ id: 'a', x: -5, y: 40, z: 1 }, { id: 'b', x: 6, y: 40, z: 1 }]), a = Math.atan2(5, 40)
  let got = null; for (let k = 0; k < 40 && !got; k++) got = g.step(k ? 0 : a, 0, 1 / 60); expect(got).toBeNull(); for (let k = 0; k < 40 && !got; k++) got = g.step(0, 0, 1 / 60); expect(got).toMatchObject({ id: 'a' }); expect(g.found).toEqual(['a'])
  for (let k = 0; k < 120; k++) expect(g.step(0, 0, 1 / 60)).toBeNull(); for (let k = 0; k < 600; k++) g.step(-0.1, 0, 1 / 60); expect(g.yaw).toBeGreaterThan(-1)   // the head turns only so far
})
test('a case is verified whole: it says how many are right, never which', () => {
  const c = new Case([{ text: 'Who?', card: 'x' }, { text: 'How?', card: 'y' }, { text: 'Where?', card: 'z' }], ['x', 'y', 'z', 'q'].map(id => ({ id, text: id })))
  c.put('x', 0); c.put('q', 1); expect(c.verify()).toBeNull(); c.put('y', 2); expect(c.verify()).toBe(1); c.put('y', 1); expect(c.slots).toEqual(['x', 'y', null]); c.put('z', 2); expect(c.verify()).toBe(3); c.put('z', 2); expect(c.slots[2]).toBeNull(); expect(c.tries).toBe(2)
})
test('the van can be followed by anybody: it waits for the slow and runs from the fast', () => {
  const w = road(), path: [number, number][] = [[0, 0], [0, 80], [80, 80], [80, 200]], t = new Tail(path, w); expect(t.step({ x: 0, y: -10 }, 0.1)).toBeNull(); expect(t.y).toBe(0); t.start()
  for (let k = 0; k < 60 * 12; k++) t.step({ x: 0, y: -10 }, 1 / 60); const waited = Math.hypot(t.x, t.y); expect(waited).toBeLessThan(120); expect(t.v).toBeLessThan(9)
  let honk = 0; const near = { x: t.x, y: t.y }; for (let k = 0; k < 30; k++) { near.x = t.x; near.y = t.y - 4; if (t.step(near, 1 / 60) === 'honk') honk++ } expect(honk).toBe(1)
  let end = null; for (let k = 0; k < 60 * 60 && end !== 'arrived'; k++) end = t.step({ x: t.x, y: t.y - 25 }, 1 / 60); expect(end).toBe('arrived'); expect([t.x, t.y]).toEqual([80, 200])
})
test('the road of the van in the manifest leads from Tomaszowo 2 to the warehouse', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), p: [number, number][] = m.hangar.road; expect(p.length).toBeGreaterThan(20); expect(Math.hypot(p[0][0] - m.tomaszowo2.site.x, p[0][1] - m.tomaszowo2.site.y)).toBeLessThan(25); expect(Math.hypot(p.at(-1)![0] - m.hangar.x, p.at(-1)![1] - m.hangar.y)).toBeLessThan(25); for (let k = 1; k < p.length; k++) expect(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])).toBeLessThan(30)
})
test('the tins stand on the fence again after they were knocked down and the story starts over', () => { const t = new Tins([[0, 0, 3], [2, 0, 3]]); t.on = true; expect(t.struck(0, 0, 3, 1, 0)).toBe(true); for (let k = 0; k < 90; k++) t.step(1 / 60, () => 0); expect(t.left).toBe(1); t.reset(); expect(t.left).toBe(2); expect(t.on).toBe(false); expect(t.list[0]).toMatchObject({ x: 0, y: 0, z: 3, vx: 0, turn: 0 }) })
