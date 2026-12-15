import { expect, test } from 'vitest'
import { missed, STEPS, song } from '../src/music'
test('the riff stays in A major and always has a chord on the first beat of a bar', () => {
  const scale = new Set([9, 11, 1, 2, 4, 6, 8])
  for (let k = 0; k < STEPS; k++) { const s = song(k); for (const n of [s.chord, s.lead]) if (n) expect(scale.has(n % 12)).toBe(true); if (k % 8 === 0) expect(s.chord).toBeTruthy() }
  expect(song(STEPS)).toEqual(song(0))
})
test('steps missed while the page was blocked are skipped, not played at once', () => {
  expect(missed(10, 9.9, 0.2)).toBe(0); expect(missed(10, 10.05, 0.2)).toBe(1); expect(missed(10, 17, 0.2)).toBe(35)
  for (const now of [10.05, 12.3, 17]) expect(10 + missed(10, now, 0.2) * 0.2).toBeGreaterThanOrEqual(now - 1e-9)
})
