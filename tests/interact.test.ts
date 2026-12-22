import { beforeEach, expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { actions } from '../src/actions'
import type { Point } from '../src/frame'
import { Interactions, nearest } from '../src/interact'

const points: Point[] = [{ id: 'bottle', x: 28.6, y: -36.8, radius: 6, label: 'Brzozowa', prompt: 'Press E to throw a bottle' }, { id: 'bell', x: -34, y: 112, radius: 6, label: 'Church', prompt: 'Press E to ring the bell' }]
let i: Interactions
beforeEach(() => { i = new Interactions(points) })
const at = (x: number, y: number) => i.update(x, y, false, false, 0), press = (now: number) => i.update(28.6, -36.8, true, false, now)

test('shows the prompt only inside the radius', () => { expect(at(28.6, -31).prompt).toBe('Press E to throw a bottle'); expect(at(28.6, -29).prompt).toBeNull() })
test('picks the closer of two points', () => { const p = (x: number) => ({ ...points[0], x, y: 0, radius: 20 }), far = p(9), close = p(4); expect(nearest([far, close], 0, 0)).toBe(close); expect(nearest([far, close], 90, 0)).toBeNull() })
test('E fires once, then waits 2 seconds', () => { expect(press(0).fire).toBe('bottle'); expect(press(1).fire).toBeNull(); expect(press(2.1).fire).toBe('bottle') })
test('the prompt hides while the action runs', () => { press(0); expect(i.update(28.6, -36.8, false, false, 1).prompt).toBeNull(); expect(i.update(28.6, -36.8, false, false, 2.1).prompt).not.toBeNull() })
test('nothing fires while the map is open', () => expect(i.update(28.6, -36.8, true, true, 0)).toEqual({ prompt: null, fire: null }))
test('every exported point has an action', () => { const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')); expect(m.points.map((p: Point) => p.id)).toEqual(['bottle', 'bell', 'gate', 'echo', 'bus', 'school', 'garage', 'fort', 'swing', 'sun']); expect(m.points.every((p: Point) => p.id in actions)).toBe(true) })

test('after a talk E waits a moment before it means something else', () => {
  const q = new Interactions([{ id: 'a', x: 0, y: 0, radius: 5, label: 'A', prompt: 'Naciśnij E' }]); q.rest(10); expect(q.update(0, 0, true, false, 10.3)).toEqual({ prompt: null, fire: null }); expect(q.update(0, 0, false, false, 11.2).prompt).toBe('Naciśnij E'); expect(q.update(0, 0, true, false, 11.3).fire).toBe('a')
})
