import { expect, test } from 'vitest'
import { Camp } from '../src/camp'
import { STEPS } from '../src/quests'
import { scenes, type Set as Places } from '../src/scenes'
import { makeWorld } from './helpers'

const camp = new Camp({ x: 0, y: 0, heading: 0.9, rock: { x: -5, y: 0, heading: 1.57, w: 2, l: 1.5, h: 1 } }, makeWorld()), sc = scenes({ stage: { domel: {}, kamil: {} }, camp } as unknown as Places)
const fire = sc.campfire(STEPS[0].lines), beats = fire.beats, at = (what: string) => beats.findIndex(b => b.do === what)

test('the night comes back after they say that he does not remember, and he does not know it when he wakes up', () => {
  const asked = beats.findIndex(b => b.line?.text.includes('really don\'t remember')); expect(at('dream')).toBe(asked + 1); expect(beats.slice(at('wake')).find(b => b.line)!.line!.text).toBe('No. Nothing.')
})
test('in the flashback Kamil says something nobody hears, Domel answers with the only words there are, and only then takes the watch and throws it', () => {
  const night = beats.slice(at('dream'), at('wake')); expect(night.filter(b => b.line).map(b => b.line)).toEqual([{ who: 'domel', text: 'Mnie chujem??' }])
  const order = ['dream', 'mumble', 'show', 'snatch', 'took', 'turn', 'hurl', 'release', 'wake'].map(at); expect(order).toEqual([...order].sort((a, b) => a - b)); expect(order).not.toContain(-1); const said = beats.findIndex(b => b.line?.text === 'Mnie chujem??'); expect(said).toBeGreaterThan(at('mumble')); expect(said).toBeLessThan(at('snatch'))
  expect(night.reduce((s, b) => s + (b.hold ?? 0), 0)).toBeLessThan(9)
})
test('every shot and every event of the scene exists, and all lines of the step are said in order', () => {
  for (const b of beats) { if (b.shot) expect(fire.shots[b.shot], b.shot).toBeDefined(); if (b.do) expect(fire.events![b.do], b.do).toBeDefined() }
  expect(beats.filter(b => b.line && b.line.text !== 'Mnie chujem??').map(b => b.line)).toEqual(STEPS[0].lines)
})
