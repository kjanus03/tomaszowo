import { expect, test } from 'vitest'
import { COURIERS, PEOPLE, SEATS, speaker } from '../src/names'
import { EXTRAS, MONOLOGUE, STEPS } from '../src/quests'

test('every line of the story has somebody who says it, written in capitals', () => {
  const lines = [...STEPS.flatMap(s => [...s.lines, ...(s.near ? [s.near] : []), ...(s.choice ?? []).flatMap(o => o.lines)]), ...EXTRAS.flatMap(e => e.talks.flat()), ...MONOLOGUE]
  for (const l of lines) { const n = speaker(l.who); expect(n).toMatch(/^[A-ZĄĆĘŁŃÓŚŹŻ0-9 ]+$/u); expect(n.length).toBeLessThan(16) }
})
test('the names: Domel, Szelma, the loudspeaker of the man with the cameras, and in Polish the boss and his lizard', () => {
  expect(speaker('domel')).toBe('DOMEL'); expect(speaker('szelma')).toBe('SZELMA'); expect(speaker('man')).toBe('LOUDSPEAKER'); expect(speaker('boss')).toBe('SZEF'); expect(speaker('lizard')).toBe('JASZCZUR')
})
test('seven at the campfire and six couriers each have a name of their own; the courier who drives is Zbychu, as on the waybill', () => {
  expect(new Set(SEATS).size).toBe(7); expect(speaker(0)).toBe(SEATS[0]); expect(speaker(6)).toBe(SEATS[6])
  expect(new Set(COURIERS).size).toBe(6); expect(speaker('c0')).toBe('ZBYCHU'); expect(speaker('c2')).toBe(COURIERS[2])
})
test('a villager is named by what they look like', () => {
  for (const k of ['hoodie', 'tracksuit', 'skater', 'gran', 'dad', 'grunge', 'football', 'girl'] as const) expect(PEOPLE[k]).toMatch(/^[A-Z ]+$/)
  expect(PEOPLE.gran).toBe('GRANNY')
})
