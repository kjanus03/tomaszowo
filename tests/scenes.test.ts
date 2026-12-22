import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Camp } from '../src/camp'
import { Director } from '../src/director'
import { Fort } from '../src/fort'
import { NIGHTS, QUIZ, STEPS } from '../src/quests'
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

const fort = new Fort({ x: 0, y: 0, z: 0, a: 0, half: [4.2, 6.4], fence: [-6.5, -8.6, 14, 9.5], gate: [6.6, 11], car: [8.8, 0.5] }, makeWorld()), gate = scenes({ stage: { domel: {}, kamil: {} }, camp, fort } as unknown as Places).gate(STEPS.find(s => s.id === 'gate')!.lines)
/** Plays the talk at the buzzer. `answer`: which option to take, by the number of the question and how often it was asked. */
function talk(answer: (question: number, times: number) => number) {
  const d = new Director(), said: string[] = [], asked: string[] = [], sirens: string[] = []; let over = false; d.play(gate.beats, gate.shots, () => { over = true })
  for (let k = 0; k < 60 * 240 && !over; k++) { const r = d.step(1 / 60); if (r.line) said.push(r.line.text); sirens.push(...r.events.filter(e => e === 'siren')); if (d.asking) { asked.push(d.asking.id); d.answer(answer(QUIZ.findIndex(q => q.ask === d.asking!.id), asked.filter(a => a === d.asking!.id).length)) } }
  return { said, asked, sirens: sirens.length, over }
}
const right = QUIZ.map(q => q.options.findIndex(o => o.right))
test('the man with the cameras asks three questions; each has three answers and one that he likes, never at the same place', () => {
  expect(QUIZ).toHaveLength(3); for (const q of QUIZ) { expect(q.options).toHaveLength(3); expect(q.options.filter(o => o.right)).toHaveLength(1); for (const o of q.options) expect(o.says.length).toBeGreaterThan(0) } expect(new Set(right).size).toBe(3)
})
test('whoever answers like nobody normal gets through without a siren', () => { const r = talk(q => right[q]); expect(r.over).toBe(true); expect(r.asked).toEqual(QUIZ.map(q => q.ask)); expect(r.sirens).toBe(0); expect(r.said.at(-1)).toMatch(/cannot throw/) })
test('a normal answer sets off the siren, gets a reply of its own, and the same question again', () => {
  const r = talk((q, times) => times === 1 ? (right[q] + 1) % 3 : right[q]); expect(r.over).toBe(true); expect(r.sirens).toBe(3); expect(r.asked).toEqual(QUIZ.flatMap(q => [q.ask, q.ask])); QUIZ.forEach((q, k) => expect(r.said).toContain(q.options[(right[k] + 1) % 3].says[0].text))
})
test('every shot and event of the talk at the buzzer exists', () => { const all = (b: typeof gate.beats): typeof gate.beats => b.flatMap(x => [x, ...(x.ask ? x.ask.options.flatMap(o => all(o.then)) : [])]); for (const b of all(gate.beats)) { if (b.shot) expect(gate.shots[b.shot], b.shot).toBeDefined(); if (b.do) expect(gate.events![b.do], b.do).toBeDefined(); expect(b.wait).toBeUndefined() } })

test('the way of Kamil: in every scene each shot and each event exists, every line of the step is said, and Domel is himself again at the end', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), at = (x = 0, y = 0) => ({ x, y, heading: 0, body: {} }), folk = { jurek: at(), rockyta: at(), skinder: at(221.7, -303.5), kids: [at(-114, -85), at(-112, -84), at(-110, -85)], men: [at(), at(), at()], ghosts: [], bikes: [], hens: [], pack: { dogs: [] } }
  const all = scenes({ stage: { domel: {}, kamil: {}, watch: {} }, camp, fort, garage: m.story.garage, spots: m.story.spots, night: m.night, hill: m.hill, folk } as unknown as Places), flat = (b: typeof beats): typeof beats => b.flatMap(x => [x, ...(x.ask ? x.ask.options.flatMap(o => flat(o.then)) : [])])
  for (const id of ['ask', 'watch', 'jurek', 'kids', 'rockyta', 'skinder', 'trail'] as const) {
    const step = STEPS.find(s => s.id === id)!, s = all[id](step.lines), b = flat(s.beats), said = b.filter(x => x.line).map(x => x.line!.text)
    for (const x of b) { if (x.shot) expect(s.shots[x.shot], `${id}: ${x.shot}`).toBeDefined(); if (x.do) expect(s.events?.[x.do], `${id}: ${x.do}`).toBeDefined(); if (x.wait) expect(x.wait).toBe('walk') } for (const l of step.lines) expect(said, id).toContain(l.text)
    if (id === 'ask') continue; const N = NIGHTS[id]; for (const l of [...N.night, ...N.after]) expect(said, `${id}: ${l.text}`).toContain(l.text); const night = b.findIndex(x => ['night', 'hill'].includes(x.do ?? '')), wake = b.findIndex(x => x.do === 'wake'); expect(night).toBeGreaterThan(0); expect(wake).toBeGreaterThan(night); expect(b.slice(night, wake).some(x => x.wait === 'walk')).toBe(true)
  }
})
