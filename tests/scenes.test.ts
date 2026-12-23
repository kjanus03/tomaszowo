import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { Camp } from '../src/camp'
import { Director } from '../src/director'
import { Fort } from '../src/fort'
import { CONFESS, CONGRATS, INTRO, LOOP, NIGHTS, QUIZ, SKY, STEPS } from '../src/quests'
import { scenes, type Set as Places } from '../src/scenes'
import { skyScenes, type SkyPlaces } from '../src/scenes2'
import type { Line } from '../src/story'
import { Deck } from '../src/world'
import { makeWorld } from './helpers'

const camp = new Camp({ x: 0, y: 0, heading: 0.9, rock: { x: -5, y: 0, heading: 1.57, w: 2, l: 1.5, h: 1 } }, makeWorld()), sc = scenes({ stage: { domel: {}, kamil: {} }, camp } as unknown as Places)
const fire = sc.campfire(STEPS[0].lines), beats = fire.beats, at = (what: string) => beats.findIndex(b => b.do === what)

test('the night comes back after they say that he does not remember, and he does not know it when he wakes up', () => {
  const asked = beats.findIndex(b => b.line?.text.includes('nic nie pamiętasz')); expect(at('dream')).toBe(asked + 1); expect(beats.slice(at('wake')).find(b => b.line)!.line!.text).toBe('No nie. Nic.')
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
test('whoever answers like nobody normal gets through without a siren', () => { const r = talk(q => right[q]); expect(r.over).toBe(true); expect(r.asked).toEqual(QUIZ.map(q => q.ask)); expect(r.sirens).toBe(0); expect(r.said.at(-1)).toMatch(/nie umieją rzucać/) })
test('a normal answer sets off the siren, gets a reply of its own, and the same question again', () => {
  const r = talk((q, times) => times === 1 ? (right[q] + 1) % 3 : right[q]); expect(r.over).toBe(true); expect(r.sirens).toBe(3); expect(r.asked).toEqual(QUIZ.flatMap(q => [q.ask, q.ask])); QUIZ.forEach((q, k) => expect(r.said).toContain(q.options[(right[k] + 1) % 3].says[0].text))
})
test('every shot and event of the talk at the buzzer exists', () => { const all = (b: typeof gate.beats): typeof gate.beats => b.flatMap(x => [x, ...(x.ask ? x.ask.options.flatMap(o => all(o.then)) : [])]); for (const b of all(gate.beats)) { if (b.shot) expect(gate.shots[b.shot], b.shot).toBeDefined(); if (b.do) expect(gate.events![b.do], b.do).toBeDefined(); expect(b.wait).toBeUndefined() } })

test('the way of Kamil: in every scene each shot and each event exists, every line of the step is said, and Domel is himself again at the end', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), at = (x = 0, y = 0) => ({ x, y, heading: 0, body: {} }), folk = { jurek: at(), rockyta: at(), skinder: at(221.7, -303.5), kids: [at(-114, -85), at(-112, -84), at(-110, -85)], men: [at(), at(), at()], ghosts: [], bikes: [], hens: [], pack: { dogs: [] } }
  const all = scenes({ stage: { domel: {}, kamil: {}, watch: {} }, camp, fort, garage: m.story.garage, spots: m.story.spots, night: m.night, hill: { x: -428, y: -292 }, folk } as unknown as Places), flat = (b: typeof beats): typeof beats => b.flatMap(x => [x, ...(x.ask ? x.ask.options.flatMap(o => flat(o.then)) : [])])
  for (const id of ['ask', 'watch', 'jurek', 'kids', 'rockyta', 'skinder', 'trail'] as const) {
    const step = STEPS.find(s => s.id === id)!, s = all[id](step.lines), b = flat(s.beats), said = b.filter(x => x.line).map(x => x.line!.text)
    for (const x of b) { if (x.shot) expect(s.shots[x.shot], `${id}: ${x.shot}`).toBeDefined(); if (x.do) expect(s.events?.[x.do], `${id}: ${x.do}`).toBeDefined(); if (x.wait) expect(x.wait).toBe('walk') } for (const l of step.lines) expect(said, id).toContain(l.text)
    if (id === 'ask') continue; const N = NIGHTS[id]; for (const l of [...N.night, ...N.after]) expect(said, `${id}: ${l.text}`).toContain(l.text); const night = b.findIndex(x => ['night', 'hill'].includes(x.do ?? '')), wake = b.findIndex(x => x.do === 'wake'); expect(night).toBeGreaterThan(0); expect(wake).toBeGreaterThan(night); expect(b.slice(night, wake).some(x => x.wait === 'walk')).toBe(true)
  }
})

test('the balloon and the good ending: in every scene each shot and each event exists and every line is said', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), at = (x = 0, y = 0) => ({ x, y, heading: 0, body: {} }), folk = { skinder: at(221.7, -303.5), ghosts: [] }, sky = { deck: new Deck(m.roof), run: { balloon: at() }, float: { x: 0, y: 0, z: 0 }, caught: { x: 0, y: 0, z: 0 }, boss: at(), pilot: at(), fourth: at(), kamil: at(), wet: [at(), at()] }
  const all = skyScenes({ robber: { man: at() }, stage: { domel: {}, kamil: {}, watch: {} }, camp, fort, garage: m.story.garage, estate: { szelma: { x: 489, y: 262, rest: 0 } }, spots: m.story.spots, night: m.night, hill: { x: -428, y: -292 }, folk, sky, dreamt: () => false, yard: { at: (u: number, v: number) => [u, v], a: 0 } } as unknown as SkyPlaces), lines = (id: string) => STEPS.find(s => s.id === id)!.lines, flat = (b: typeof beats): typeof beats => b.flatMap(x => [x, ...(x.ask ? x.ask.options.flatMap(o => flat(o.then)) : [])])
  const list = [['pepper', all.pepper(lines('pepper')), lines('pepper')], ['photos', all.photos(lines('photos')), lines('photos')], ['confess', all.confess(lines('confess')), [...lines('confess'), ...CONFESS.flatMap(q => q.says)]], ['radio', all.radio(lines('radio')), lines('radio')], ['roof', all.roof(lines('roof')), [...lines('roof'), ...SKY.roof]], ['arrive', all.arrive(), SKY.arrive], ['flight', all.flight(), SKY.flight], ['hill', all.hill(), SKY.hill], ['finale', all.finale(), [...SKY.finale, ...LOOP]], ['after', all.after(), SKY.after]] as const
  for (const [id, s, said] of list) {
    const b = flat(s.beats); for (const x of b) { if (x.shot) expect(s.shots[x.shot], `${id}: ${x.shot}`).toBeDefined(); if (x.do) expect(s.events?.[x.do], `${id}: ${x.do}`).toBeDefined(); if (x.wait) expect(['hill walk', 'photos glass']).toContain(`${id} ${x.wait}`) }
    for (const l of said) expect(b.map(x => x.line), `${id}: ${l.text}`).toContainEqual(l); if (id !== 'confess' && id !== 'finale') expect(b.filter(x => x.line).map(x => x.line), id).toEqual([...said])
  }
})
/** Plays a scene to its end. `pick`: the option for the question that is asked for the n-th time. */
function through(s: { beats: typeof beats; shots: typeof fire.shots }, pick: (texts: string[], n: number) => number) { const d = new Director(), said: string[] = [], did: string[] = []; let over = false, n = 0; d.play(s.beats, s.shots, () => { over = true }); for (let k = 0; k < 60 * 400 && !over; k++) { const r = d.step(1 / 60); if (r.line) said.push(r.line.text); did.push(...r.events); if (d.asking) d.answer(pick(d.asking.options.map(o => o.text), n++)); if (d.waiting) d.done(d.waiting) } return { said, did, over, asked: n } }
const places = () => { const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), at = () => ({ x: 0, y: 0, heading: 0, body: {} }); return skyScenes({ robber: { man: at() }, stage: { domel: {}, kamil: {}, watch: {} }, camp, fort, garage: m.story.garage, estate: { szelma: { x: 489, y: 262, rest: 0 } }, spots: m.story.spots, night: m.night, hill: { x: 0, y: 0 }, folk: { skinder: at(), ghosts: [] }, sky: { deck: new Deck(m.roof), run: { balloon: at() }, float: {}, caught: {}, boss: at(), pilot: at(), fourth: at(), kamil: at(), wet: [at(), at()] }, dreamt: () => false, yard: { at: (u: number, v: number) => [u, v], a: 0 } } as unknown as SkyPlaces) }
test('Szelma has to answer all three questions, in any order, before he asks again', () => { for (const last of [true, false]) { const r = through(places().confess(STEPS.find(s => s.id === 'confess')!.lines), t => last ? t.length - 1 : 0); expect(r.over).toBe(true); expect(r.asked).toBe(3); for (const q of CONFESS) for (const l of q.says) expect(r.said).toContain(l.text); expect(r.said.at(-1)).toBe('Mam kompot.') } })
test('who drinks the can of the boss wakes up by the fire as in the first minute of the game, and stands there again; who only likes cheap beer meets a robber, and then Kamil', () => {
  const r = through(places().finale(), (_, n) => n < 2 ? 0 : 1); expect(r.over).toBe(true); expect(r.asked).toBe(3); expect(r.said.filter(t => t === INTRO[0].text)).toHaveLength(2); const k = (w: string) => r.did.indexOf(w); for (const [a, b] of [['loop', 'back'], ['back', 'witness'], ['witness', 'cap'], ['cap', 'aim'], ['aim', 'lorry'], ['lorry', 'turn'], ['turn', 'high'], ['high', 'leap'], ['leap', 'hit'], ['hit', 'lost'], ['lost', 'dawn'], ['dawn', 'grab'], ['grab', 'bare'], ['bare', 'seat'], ['seat', 'give'], ['give', 'pose'], ['pose', 'flash'], ['flash', 'print']]) expect(k(a), `${a} before ${b}`).toBeLessThan(k(b)); expect(r.said.indexOf('A to kto?')).toBe(r.said.indexOf('Prawda jest taka, że gra od początku była na etapie weryfikacji.') + 1)
})

test('only three lines in all the scenes are interrupted; every other one stays as long as it takes to read', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), at = (x = 0, y = 0) => ({ x, y, heading: 0, body: {} }), w = makeWorld(), yes = { at: (u: number, v: number) => [u, v], a: 0 }
  const set = { stage: { domel: {}, kamil: {}, watch: {} }, camp: new Camp(m.camp, w), fort: new Fort(m.fort, w), garage: m.story.garage, spots: m.story.spots, night: m.night, hill: at(-428, -292), folk: { jurek: at(), rockyta: at(), skinder: at(221.7, -303.5), kids: [at(-114, -85), at(-112, -84), at(-110, -85)], men: [at(), at(), at()], ghosts: [], bikes: [], hens: [], pack: { dogs: [] } }, sky: { deck: new Deck(m.roof), run: { balloon: at() }, float: at(), caught: at(), boss: at(), pilot: at(), fourth: at(), kamil: at(), wet: [at(), at()] }, robber: { man: at() }, dreamt: () => false, couriers: { people: [at(1, 1), at(2, 2), at(0, 2)], vans: [at(5, 5)] }, estate: { szelma: { x: 489, y: 262, rest: 0 }, site: (u: number, v: number) => [u, v], plan: { site: { a: 0, half: [9, 9] } } }, yard: yes }
  const all = { ...scenes(set as unknown as Places), ...skyScenes(set as unknown as SkyPlaces) } as unknown as Record<string, (l: Line[]) => { beats: typeof beats }>, flat = (b: typeof beats): typeof beats => b.flatMap(x => [x, ...(x.ask ? x.ask.options.flatMap(o => flat(o.then)) : [])]), cut: string[] = []
  for (const id of [...STEPS.map(s => s.id).filter(id => id in all && id !== 'villa'), 'open', 'arrive', 'flight', 'hill', 'after']) for (const b of flat(all[id](STEPS.find(s => s.id === id)?.lines ?? []).beats)) if (b.line && b.cut) cut.push(b.line.text)
  expect([...new Set(cut)].sort()).toEqual(['Mnie chujem??', 'Powiedz Domelowi...', 'Uważaj na gitarę!'])
})
test('garage 14 is one press: the key turns, the bolt holds, the boot goes in; every line is said and every shot exists', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), all = scenes({ stage: { domel: {}, kamil: {}, ground: () => 0 }, camp, garage: m.story.garage } as unknown as Places), l = ['garage', 'kick'].flatMap(id => STEPS.find(s => s.id === id)!.lines), s = all.garage(l)
  expect(s.beats.filter(b => b.line).map(b => b.line)).toEqual(l); for (const b of s.beats) { if (b.shot) expect(s.shots[b.shot], b.shot).toBeDefined(); if (b.do) expect(s.events![b.do], b.do).toBeDefined() } const at = (d: string) => s.beats.findIndex(b => b.do === d); expect(at('key')).toBe(0); expect(at('boot')).toBeGreaterThan(at('shake')); expect(at('bang')).toBeGreaterThan(at('boot'))
})
test('the last picture: everybody round Domel on a small planet, everybody says one word and the hen says Ko, a smile, and away, in about forty seconds', () => {
  const party = { glad: { put() {}, body: { wink() {} } }, begin() {}, end() {}, on: true }, S = skyScenes({ stage: { domel: {}, kamil: {}, watch: {}, ground: () => 0 }, camp, fort, garage: { x: 0, y: 0, heading: 0 }, estate: { szelma: { x: 489, y: 262, rest: 0 } }, spots: {}, night: {}, hill: { x: 0, y: 0 }, folk: { ghosts: [] }, sky: {}, party } as unknown as SkyPlaces).congrats(), said = S.beats.filter(b => b.line).map(b => b.line)
  expect(said).toEqual([CONGRATS.what, ...CONGRATS.roll, CONGRATS.last, CONGRATS.thanks]); for (const b of S.beats) { if (b.shot) expect(S.shots[b.shot], b.shot).toBeDefined(); if (b.do) expect(S.events![b.do], b.do).toBeDefined() }
  const d = new Director(), did: string[] = []; let over = false, t = 0; d.play(S.beats, S.shots, () => { over = true }); while (!over && t < 90) { did.push(...d.step(1 / 60).events); t += 1 / 60 } expect(t).toBeGreaterThan(36); expect(t).toBeLessThan(46); expect(did).toEqual(['around', 'front', 'smile'])
  for (const l of [...CONGRATS.roll, CONGRATS.last]) expect(l.text, String(l.who)).toBe(l.who === 'hen' ? 'Ko.' : 'Gratulacje.'); const who = CONGRATS.roll.map(l => l.who); expect(who).toHaveLength(14); expect(who).toContain('lizard'); expect(who.filter(w => typeof w === 'number')).toEqual([1]); expect(CONGRATS.last.who).toBe('kamil')
})
