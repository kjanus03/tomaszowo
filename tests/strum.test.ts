import { expect, test } from 'vitest'
import { CHORDS, pluck, strum, STRUM_STEPS } from '../src/strum'

const rand = () => { let s = 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
test('a plucked string has the right pitch and dies away', () => {
  const rate = 22050, q = pluck(196, 1.5, rate, rand()), from = 2000; let best = 0, lag = 0
  for (let l = 60; l < 200; l++) { let s = 0; for (let k = 0; k < 3000; k++) s += q[from + k] * q[from + k + l]; if (s > best) { best = s; lag = l } }
  expect(rate / lag).toBeGreaterThan(192); expect(rate / lag).toBeLessThan(200)
  const loud = (a: number) => { let s = 0; for (let k = 0; k < 2000; k++) s += Math.abs(q[a + k]); return s }; expect(loud(26000)).toBeLessThan(loud(500) * 0.5); expect(Math.abs(q.at(-1)!)).toBeLessThan(0.01)
})
test('the song has at least four chords and down and up strokes', () => { const all = Array.from({ length: STRUM_STEPS }, (_, k) => strum(k)), on = all.filter(s => s)!; expect(new Set(on.map(s => s!.chord)).size).toBeGreaterThanOrEqual(4); expect(on.some(s => s!.up)).toBe(true); expect(on.some(s => !s!.up)).toBe(true); expect(all.some(s => !s)).toBe(true); for (const s of on) expect(CHORDS[s!.chord]).toBeDefined(); expect(strum(STRUM_STEPS)).toEqual(strum(0)) })
