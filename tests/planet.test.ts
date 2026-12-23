import { expect, test } from 'vitest'
import { GUESTS, on, place, PLANET, portrait, RING, stand } from '../src/planet'
import { CONGRATS } from '../src/quests'
import { LEVEL, track } from '../src/jukebox'
import { SEATS, speaker } from '../src/names'

test('everybody stands on the planet, looks at Domel, leans away from him as the ground does, and nobody stands on anybody', () => {
  const s = GUESTS.map((_, k) => stand(k)); for (const q of s) { expect(Math.hypot(q.x - PLANET.x, q.y - PLANET.y, q.z - PLANET.z + PLANET.r)).toBeCloseTo(PLANET.r, 6); const to = [PLANET.x - q.x, PLANET.y - q.y], l = Math.hypot(...to); expect((-Math.sin(q.heading) * to[0] + Math.cos(q.heading) * to[1]) / l).toBeCloseTo(1, 6); expect(q.lean).toBeCloseTo(RING / PLANET.r); const [ax, ay] = q.axis; expect(Math.abs(ax * to[0] + ay * to[1])).toBeLessThan(1e-9); }
  s.forEach((q, k) => { const o = s[(k + 1) % s.length]; expect(Math.hypot(q.x - o.x, q.y - o.y)).toBeGreaterThan(1.1) }); expect(on(1, 0)).toEqual([-0, 0, 0].map(v => expect.closeTo(v, 9)))
})
test('leaning goes outward: the head of a guest is farther from the middle than the feet, by the same angle as the ground', () => { const s = stand(3), [ax, ay] = s.axis, up = [ay * Math.sin(s.lean), -ax * Math.sin(s.lean), Math.cos(s.lean)], n = [(s.x - PLANET.x) / PLANET.r, (s.y - PLANET.y) / PLANET.r, (s.z - PLANET.z + PLANET.r) / PLANET.r]; up.forEach((v, k) => expect(v).toBeCloseTo(n[k], 6)) })
test('whoever says it stands in the ring and has a name; a portrait has one of them in the picture, from in front', () => {
  for (const l of [...CONGRATS.roll, CONGRATS.last]) { if (l.who !== 'hen') expect(place(l.who as 'boss'), String(l.who)).toBeGreaterThanOrEqual(0); expect(speaker(l.who)).toMatch(/^[A-ZĄĆĘŁŃÓŚŹŻ0-9 „”]+$/u) } expect(GUESTS.filter(g => typeof g.who === 'number').map(g => SEATS[g.who as number]), 'from the fire only one comes').toEqual(['MATI']); expect(GUESTS.length).toBeGreaterThan(17); const k = place('boss'), p = portrait(k, 0), s = stand(k), d = Math.hypot(PLANET.x + p.from[0] - s.x, PLANET.y + p.from[1] - s.y); expect(d).toBeGreaterThan(1.5); expect(d).toBeLessThan(3.5); expect(Math.hypot(p.from[0], p.from[1])).toBeLessThan(RING)
})
test('for the end the theme plays, much louder than the songs under the ride and louder than in the menu', () => { expect(track('cheer')).toBe('theme'); expect(LEVEL.cheer).toBeGreaterThan(LEVEL.ride * 2); expect(LEVEL.cheer).toBeGreaterThan(LEVEL.landing); expect(LEVEL.cheer).toBeLessThanOrEqual(1) })
