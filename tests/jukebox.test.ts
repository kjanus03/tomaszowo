import { readdirSync, statSync } from 'node:fs'
import { expect, test } from 'vitest'
import { FILES, LEVEL, SONGS, Shuffle, TRACKS, track } from '../src/jukebox'

test('the shuffle plays every song once per round and never the same song twice in a row', () => {
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const s = new Shuffle(SONGS, rand), got = Array.from({ length: 40 }, () => s.next())
  for (let k = 0; k < 40; k += 4) expect([...got.slice(k, k + 4)].sort()).toEqual([...SONGS].sort())
  for (let k = 1; k < 40; k++) expect(got[k]).not.toBe(got[k - 1])
})
test('the radio song and the main theme are not in the shuffle', () => {
  expect(SONGS).toEqual(['song1', 'song2', 'song3', 'song4']); expect(Object.keys(TRACKS).sort()).toEqual(['radio1', 'song1', 'song2', 'song3', 'song4', 'theme'])
})
test('the theme on the first screen and the pause screen, the songs while riding, radio1 in the new car, nothing in the cutscene', () => {
  expect(track('landing')).toBe('theme'); expect(track('pause')).toBe('theme'); expect(track('ride')).toBe('songs'); expect(track('radio')).toBe('radio1'); expect(track('quiet')).toBeNull()
})
test('the songs stay quiet under the game; the theme is louder when nothing else plays', () => {
  expect(LEVEL.ride).toBeGreaterThan(0.1); expect(LEVEL.ride).toBeLessThan(0.45); expect(LEVEL.landing).toBeGreaterThan(LEVEL.ride); expect(LEVEL.pause).toBe(LEVEL.landing); expect(LEVEL.quiet).toBe(0)
})
test('every track is evened out to about the same loudness', () => {
  // measured integrated loudness (ffmpeg ebur128), LUFS
  const measured = { theme: -8.4, radio1: -22.1, song1: -15.4, song2: -8.8, song3: -11.8, song4: -9.5 }
  for (const [k, l] of Object.entries(measured)) expect(Math.abs(l + TRACKS[k as keyof typeof TRACKS] + 16)).toBeLessThan(0.3)
})
test('every track has its file, and no file is over 0.7 MB', () => {
  const dir = 'public/music/', have = readdirSync(dir).sort()
  expect(have).toEqual(Object.values(FILES).sort()); for (const f of have) expect(statSync(dir + f).size).toBeLessThanOrEqual(700_000)
})
