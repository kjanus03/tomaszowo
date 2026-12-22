import { expect, test } from 'vitest'
import { COURIERS, PEOPLE, SEATS, speaker } from '../src/names'
import { CASE, EXTRAS, MONOLOGUE, NIGHTS, SKY, STEPS, WAYBILL } from '../src/quests'

test('every line of the story has somebody who says it, written in capitals', () => {
  const lines = [...STEPS.flatMap(s => [...s.lines, ...(s.near ? [s.near] : []), ...(s.choice ?? []).flatMap(o => o.lines)]), ...EXTRAS.flatMap(e => e.talks.flat()), ...MONOLOGUE, ...Object.values(SKY).flat(), ...Object.values(NIGHTS).flatMap(n => [...n.night, ...n.walk, ...n.after])]
  for (const l of lines) { const n = speaker(l.who); expect(n).toMatch(/^[A-ZĄĆĘŁŃÓŚŹŻ0-9 „”]+$/u); expect(n.length).toBeLessThan(26) }
})
test('the names: Domel, Szelma, the loudspeaker of the man with the cameras, and in Polish the boss and his lizard', () => {
  expect(speaker('domel')).toBe('DOMEL'); expect(speaker('szelma')).toBe('SZELMA'); expect(speaker('man')).toBe('GŁOŚNIK'); expect(speaker('boss')).toBe('SZEF'); expect(speaker('lizard')).toBe('JASZCZUR')
})
test('seven at the campfire have a name of their own; every courier of Ciuchex is called Pat, as on the waybill, and they mix each other up', () => {
  expect(new Set(SEATS).size).toBe(7); expect(speaker(0)).toBe(SEATS[0]); expect(speaker(6)).toBe(SEATS[6])
  expect(COURIERS).toEqual(Array(6).fill('PAT')); for (let k = 0; k < 6; k++) expect(speaker(`c${k}` as 'c0')).toBe('PAT'); expect(WAYBILL.join(' ')).toMatch(/Kierowca: Pat/); const l = STEPS.find(s => s.id === 'couriers')!.lines, k = l.findIndex(q => q.text === 'Zamknij się, Pat.'); expect(l.slice(k, k + 3).map(q => q.who)).toEqual(['c0', 'c2', 'c0']); expect(l[k + 2].text).toBe('Nie ty. Tamten Pat.')
  expect(JSON.stringify([STEPS, EXTRAS, SKY, NIGHTS, WAYBILL, CASE])).not.toMatch(/Zbych|Mietek|Heniek|Romek|Janusz/i)
})
test('round the fire sit Łysy, Seba, Mati, Kacper, Chudy, Bobik and Alan; Łysy is the one with no hair to speak of, Chudy the thinnest', () => {
  expect([...SEATS].sort()).toEqual(['ALAN', 'BOBIK', 'CHUDY', 'KACPER', 'MATI', 'SEBA', 'ŁYSY'].sort()); expect(speaker(4)).toBe('ŁYSY'); expect(speaker(2)).toBe('CHUDY')
})
test('a villager is named by what they look like', () => {
  for (const k of ['hoodie', 'tracksuit', 'skater', 'gran', 'dad', 'grunge', 'football', 'girl'] as const) expect(PEOPLE[k]).toMatch(/^[A-ZĄĆĘŁŃÓŚŹŻ ]+$/)
  expect(PEOPLE.gran).toBe('BABCIA')
})
test('those who saw Kamil that night: the photographer is Jerzy "Jurek"', () => { expect(speaker('jurek')).toBe('JERZY „JUREK”'); expect(speaker('rockyta')).toBe('ROCKYTA'); expect(speaker('skinder')).toBe('SKINDER'); expect(speaker('kamil')).toBe('KAMIL'); expect(new Set(['k0', 'k1', 'k2'].map(k => speaker(k as 'k0'))).size).toBe(3); expect(speaker('ghost')).toBe('DUCHY') })
