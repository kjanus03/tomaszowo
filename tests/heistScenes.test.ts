import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Heist } from '../src/heist'
import { type HeistPlaces, heistScenes } from '../src/heistScenes'
import { STEPS } from '../src/quests'
import { makeWorld } from './helpers'

const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), calls: string[] = [], man = { x: 0, y: 0, heading: 0, act: () => calls.push('act'), put: (p: object) => Object.assign(man, p) }, heist = new Heist(m.harnas.road, makeWorld())
const robber = { heist, man, aboard: true, runs: false, held: false, home() { const [x, y] = robber.aboard ? heist.on2(0.2, -2.15, 0) : heist.on2(2.3, -2.5, 0); Object.assign(man, { x, y }) } }
const all = heistScenes({ stage: { domel: { put: () => {}, look: null }, ground: () => 0 }, spots: m.story.spots, robber, sound: () => {}, shake: () => {}, rattle: () => calls.push('engine') } as unknown as HeistPlaces), lines = (id: string) => STEPS.find(s => s.id === id)!.lines
test('both scenes at the truck: every shot and event exists, every line is said in order, and nobody waits for a key that is not there', () => {
  for (const id of ['harnas', 'beers'] as const) { const s = all[id](lines(id)); for (const b of s.beats) { if (b.shot) expect(s.shots[b.shot], b.shot).toBeDefined(); if (b.do) expect(s.events![b.do], b.do).toBeDefined(); expect(b.wait ?? b.ask).toBeUndefined() } expect(s.beats.filter(b => b.line).map(b => b.line)).toEqual(lines(id)); s.begin!(); for (const e of Object.values(s.events!)) e(); s.end!() }
  expect(calls).toContain('engine')
})
test('after the ride the truck stands at the end of its road, with him beside it, where the map says', () => { all.beers(lines('beers')); const S = m.story.spots.robber; expect(Math.hypot(man.x - S.x, man.y - S.y)).toBeLessThan(S.radius); expect(robber.aboard).toBe(false) })
