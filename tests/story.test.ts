import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { BUZZER, CASE, CIUCHEX, CLUES, EXTRAS, FORT_LINES, INTRO, LETTER, MONOLOGUE, NIGHTS, STEPS, TAG_LINE } from '../src/quests'
import { Speech, Story, type Line, type Step } from '../src/story'

const spots = { a: { x: 0, y: 0, radius: 6 }, b: { x: 100, y: 0, radius: 5 } }, me = (text: string): Line => ({ who: 'domel', text })
const steps: Step[] = [
  { id: 'one', spot: 'a', label: 'A', goal: 'Find A', prompt: 'Press E to ask', near: { who: 2, text: 'Hi' }, hint: 'West.', lines: [me('Where?'), { who: 1, text: 'Not here.' }] },
  { id: 'two', spot: 'b', label: 'B', goal: 'Find B', prompt: 'Press E to take', hint: 'East.', lines: [me('Mine.')] },
]
const later = [{ id: 'again', after: 'one', spot: 'a', label: 'A', prompt: 'Press E to ask again', talks: [[me('1')], [me('2')]] }]
const make = (saved?: string | null) => new Story(steps, later, spots, [{ x: 50, y: 50 }], saved)

test('the first step is on the map and answers to E', () => { const s = make(); expect(s.goal).toBe('Find A'); expect(s.points()).toEqual([{ id: 'story:one', x: 0, y: 0, radius: 6, label: 'A', prompt: 'Press E to ask' }]); expect(s.use('story:one')).toEqual(steps[0].lines); expect(s.passed('one')).toBe(true); expect(s.goal).toBe('Find B') })
test('a later step cannot be done early', () => { const s = make(); expect(s.use('story:two')).toBeNull(); expect(s.passed('two')).toBe(false) })
test('after the last step nothing is asked for, and the old place still has something to say, in turn', () => { const s = make(); s.use('story:one'); s.use('story:two'); expect(s.goal).toBeNull(); expect(s.points().map(p => p.id)).toEqual(['story:again']); expect([s.use('story:again'), s.use('story:again'), s.use('story:again')]).toEqual([[me('1')], [me('2')], [me('1')]]) })
test('progress survives a reload, and rubbish in the store starts from the beginning', () => {
  const s = make(); s.use('story:one'); s.told = true; s.pass(50, 50); const t = make(s.saved); expect(t.goal).toBe('Find B'); expect(t.told).toBe(true); expect(t.passed('one')).toBe(true); t.use('story:two'); expect(make(t.saved).goal).toBeNull()
  for (const bad of ['', '{', 'null', '7', '{"next":"gone"}', '{"done":"gone"}', null]) expect(make(bad).goal).toBe('Find A')
})
test('a story finished before new steps were written goes on with the first new one', () => {
  const s = make(); s.use('story:one'); s.use('story:two'); const more = [...steps, { ...steps[0], id: 'three', goal: 'Find C' }], on = (saved: string) => new Story(more, later, spots, [], saved)
  expect(on(s.saved).goal).toBe('Find C'); expect(on(s.saved).passed('two')).toBe(true)
  const old = (next: string) => new Story(STEPS, EXTRAS, {}, [], JSON.stringify({ next, told: true, crossed: [] }))   // saved by the first version, which ended at the garage
  expect(old('end').step!.id).toBe('kick'); expect(old('jacket').step!.id).toBe('jacket'); expect(old('end').told).toBe(true)
})
test('a step can be the last thing done in a place and another the first', () => { const s = new Story([steps[0], { ...steps[1], spot: 'a' }], [], spots, []); s.use('story:one'); expect(s.points()[0]).toMatchObject({ id: 'story:two', x: 0, prompt: 'Press E to take' }) })
test('somebody greets a rider who comes slowly, once', () => { const s = make(); expect(s.update(0, 10, 0, 20)).toBeNull(); expect(s.update(1, 10, 0, 3)).toEqual([steps[0].near]); expect(s.update(2, 10, 0, 3)).toBeNull() })
test('a hint comes after a minute and a half without success, then every two minutes, and starts anew with each step', () => {
  const s = make(), heard: number[] = []; for (let t = 0; t < 340; t++) if (s.update(t, 60, 60, 12)) heard.push(t); expect(heard).toHaveLength(3); expect(heard[0]).toBeGreaterThanOrEqual(90); expect(heard[1] - heard[0]).toBeGreaterThanOrEqual(120)
  s.use('story:one'); let first = 0; for (let t = 340; t < 500 && !first; t++) if (s.update(t, 60, 60, 12)) first = t; expect(first).toBeGreaterThanOrEqual(430)
})
test('a name on a wall is crossed out once the rider has seen it and gone', () => { const s = make(); expect(s.pass(50, 100)).toBeNull(); expect(s.crossed).toEqual([]); expect(s.pass(50, 58)).toBe('seen'); expect(s.pass(50, 60)).toBeNull(); expect(s.crossed).toEqual([]); expect(s.pass(50, 100)).toBe('crossed'); expect(s.crossed).toEqual([0]); expect(s.pass(50, 58)).toBeNull(); expect(make(s.saved).crossed).toEqual([0]) })
test('starting again forgets everything', () => { const s = make(); s.use('story:one'); s.told = true; s.pass(50, 50); s.pass(0, 0); s.reset(); expect(s.goal).toBe('Find A'); expect(s.told).toBe(false); expect(s.crossed).toEqual([]) })

test('lines are said one after another, longer ones stay longer', () => {
  const q = new Speech(); expect(q.busy(0)).toBe(false); q.add([me('Hi'), me('This one is a good deal longer than the other.')]); const at: number[] = []; let end = 0
  for (let t = 0; t < 20; t += 0.05) { if (q.next(t)) at.push(t); if (q.busy(t)) end = t } expect(at).toHaveLength(2); expect(at[1]).toBeGreaterThan(1.5); expect(end - at[1]).toBeGreaterThan(at[1] - at[0]); expect(q.busy(19)).toBe(false)
})

test('the real story: campfire, jacket, garage, kick, letter, gate, car, couriers, with a place in the world for each', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story; expect(STEPS.map(s => s.id)).toEqual(['campfire', 'jacket', 'garage', 'kick', 'letter', 'gate', 'tins', 'car', 'couriers', 'shootout', 'waybill', 'szelma', 'villa', 'choice', 'follow', 'hangar', 'ask', 'watch', 'jurek', 'kids', 'rockyta', 'skinder', 'trail']); for (const s of [...STEPS, ...EXTRAS]) expect(m.spots[s.spot]).toBeDefined(); expect(m.tags).toHaveLength(3)
  const said = STEPS[0].lines.map(l => l.text), k = said.findIndex(t => t.includes('really don\'t remember')); expect(STEPS[0].lines[k + 1]).toMatchObject({ who: 'domel', text: 'No. Nothing.' })   // between the two the player sees what he did with the watch
  expect(STEPS[0].lines.some(l => l.text === 'He must be in Bukowina by now...' && l.who !== 'domel')).toBe(true); for (const l of STEPS.flatMap(s => s.lines)) if (typeof l.who === 'number') expect(l.who).toBeLessThan(7)
})
test('the letter says who it is afraid of, where the car is and what to tell the man', () => {
  const t = LETTER.join(' '); expect(t).toMatch(/afraid of Kamil/); expect(t).toMatch(/blue car/); expect(t).toMatch(/cameras/); expect(t).toMatch(/behind the garages/); expect(t).toMatch(/Do not answer like a normal person/); expect(t).not.toMatch(/antenna/i)
  const gate = STEPS.find(s => s.id === 'gate')!.lines; expect(gate.at(-1)).toMatchObject({ who: 'man', text: 'Three questions. Normal people fail.' }); expect(gate.some(l => l.who === 'man')).toBe(true); expect(gate.some(l => l.who === 'domel' && /letter|Kamil/i.test(l.text))).toBe(false)
})
test('every line fits on the screen', () => { for (const t of [...INTRO, ...STEPS.flatMap(s => [...s.lines, ...(s.near ? [s.near] : [])]), ...EXTRAS.flatMap(e => e.talks.flat()), ...BUZZER, TAG_LINE, ...Object.values(FORT_LINES).flat().map(text => ({ text })), ...Object.values(CIUCHEX).flat().map(text => ({ text }))].map(l => l.text)) expect(t.length).toBeLessThan(60) })

test('a greeting does not block E, a conversation does until its last line is read', () => {
  const s = new Speech(), hi: Line = { who: 1, text: 'Hi.' }, t = Speech.time('Hi.')
  s.add([hi]); s.next(0); expect(s.busy(0.1)).toBe(true); expect(s.talking(0.1)).toBe(false)
  s.clear(); s.add([hi, hi], true); expect(s.talking(0.2)).toBe(true); s.next(0.2); s.next(0.2 + t); expect(s.talking(0.3 + t)).toBe(true); expect(s.talking(0.3 + 2 * t)).toBe(false)
  s.add([hi]); expect(s.talking(0.4 + 2 * t)).toBe(false)
})

test('the man with the cameras sends Domel to the couriers, and a story saved at the car goes on there', () => {
  const car = STEPS.find(s => s.id === 'car')!.lines; expect(car.some(l => l.who === 'man' && /courier|yellow van/i.test(l.text))).toBe(true)
  const s = new Story(STEPS, EXTRAS, {}, [], JSON.stringify({ done: 'car', told: true, crossed: [] })); expect(s.step!.id).toBe('couriers'); expect(s.goal).toMatch(/yellow van/i); expect(s.goal).toMatch(/playground/i)
})
test('the couriers: armed, they just robbed old Skinder, they serve the Prezes, and they send Domel up a tree', () => {
  const c = STEPS.find(s => s.id === 'couriers')!, they = c.lines.filter(l => typeof l.who === 'string' && /^c[0-2]$/.test(l.who)), all = c.lines.map(l => l.text).join(' ')
  expect(new Set(they.map(l => l.who)).size).toBe(3); expect(they.some(l => /Skinder/.test(l.text))).toBe(true); expect(they.filter(l => /Prezes/.test(l.text)).length).toBeGreaterThanOrEqual(2)
  expect(they.some(l => /climb a tree/i.test(l.text))).toBe(true); expect(all).toMatch(/hair dryer|pistol|gun/i); expect(c.lines.some(l => l.who === 'domel' && /Couriers, my foot/.test(l.text))).toBe(true)
  expect(EXTRAS.find(e => e.after === 'waybill' && e.spot === 'van')).toBeDefined()
})

test('a step that is done by what happens, not by E: on the map, deaf to E, finished from outside', () => {
  const s = new Story([steps[0], { ...steps[1], auto: true }], [], spots, []); s.use('story:one')
  expect(s.points()).toEqual([{ id: 'story:two', x: 100, y: 0, radius: 5, label: 'B', prompt: 'Press E to take', quiet: true }]); expect(s.use('story:two')).toBeNull(); expect(s.finish('one')).toBeNull(); expect(s.finish('two')).toEqual(steps[1].lines); expect(s.goal).toBeNull()
})
test('after the talk the couriers shoot, and a paper from a pocket leads to Tomaszowo 2', () => {
  const at = (id: string) => STEPS.find(s => s.id === id)!
  expect(at('couriers').lines.slice(-2).every(l => typeof l.who === 'string' && l.who.startsWith('c'))).toBe(true); expect(at('shootout').auto).toBe(true); expect(at('shootout').goal).toMatch(/courier/i)
  const w = at('waybill'); expect(w.letter!.join(' ')).toMatch(/Tomaszowo 2/i); expect(w.letter!.join(' ')).toMatch(/etap weryfikacji/i); expect(w.letter!.join(' ')).toMatch(/III|3/)
})
test('Szelma asks questions, and his questions still tell what is going on; the man behind it has no name', () => {
  const s = STEPS.find(s => s.id === 'szelma')!, his = [...s.lines, ...Object.values(CLUES).flat()].filter(l => l.who === 'szelma'), all = his.map(l => l.text).join(' ')
  expect(s.near!.who).toBe('szelma'); expect(his.length).toBeGreaterThanOrEqual(7); expect(his.filter(l => /\?$/.test(l.text)).length / his.length).toBeGreaterThan(0.6)
  for (const k of [/school/i, /Żagań/, /three|3/i, /etap weryfikacji/i, /cash|money/i, /van|courier/i, /power|vote|elect/i]) expect(all).toMatch(k)
  const v = STEPS.find(s => s.id === 'villa')!; expect(v.letter!.join(' ')).toMatch(/school/i)
  const every = JSON.stringify([STEPS, EXTRAS]); expect(every).not.toMatch(new RegExp(String.fromCharCode(107, 114, 117, 103), 'i'))   // the man behind it is never named
})

const forks: Step[] = [
  steps[0],
  { id: 'pick', spot: 'a', label: 'A', goal: 'Choose', prompt: '', hint: 'Choose.', lines: [], auto: true, choice: [{ text: 'Money', branch: 'money', lines: [me('Money.')] }, { text: 'Kamil', branch: 'kamil', lines: [me('Kamil.')] }] },
  { ...steps[1], branch: 'money' },
]
test('a choice splits the story: one way goes on, the other ends for now, and a reload keeps the way taken', () => {
  const s = new Story(forks, [], spots, []); s.use('story:one'); expect(s.step!.id).toBe('pick'); expect(s.points()[0]).toMatchObject({ id: 'story:pick', quiet: true }); expect(s.use('story:pick')).toBeNull()
  expect(s.choose(0)).toEqual([me('Money.')]); expect(s.goal).toBe('Find B'); expect(s.choose(1)).toBeNull(); expect(new Story(forks, [], spots, [], s.saved).goal).toBe('Find B')
  const k = new Story(forks, [], spots, []); k.use('story:one'); expect(k.choose(1)).toEqual([me('Kamil.')]); expect(k.step).toBeNull(); expect(k.branch).toBe('kamil'); const r = new Story(forks, [], spots, [], k.saved); expect(r.step).toBeNull(); expect(r.branch).toBe('kamil')
})
test('after the bad end the story goes back to the choice', () => {
  const s = new Story(forks, [], spots, []); s.use('story:one'); s.choose(0); s.use('story:two'); s.back('pick'); expect(s.step!.id).toBe('pick'); expect(s.branch).toBeNull(); expect(new Story(forks, [], spots, [], s.saved).step!.id).toBe('pick')
})
test('the real choice: follow the money with Szelma, or keep looking for Kamil, which ends for now', () => {
  const c = STEPS.find(s => s.id === 'choice')!; expect(c.auto).toBe(true); expect(c.choice).toHaveLength(2); expect(c.choice!.map(o => o.branch)).toEqual(['money', 'kamil'])
  expect(c.choice![1].text).toMatch(/Kamil/); expect(STEPS.filter(s => s.branch === 'money').map(s => s.id)).toEqual(['follow', 'hangar']); expect(STEPS.find(s => s.id === 'hangar')!.auto).toBe(true)
  expect(STEPS.find(s => s.id === 'follow')!.lines.filter(l => l.who === 'szelma').length).toBeGreaterThanOrEqual(3)
})
test('the last words: in Polish, with every phrase that was asked for, ending on the verification', () => {
  const all = MONOLOGUE.map(l => l.text).join(' ')
  for (const k of ['Wychodzimy tutaj na przeciw', 'Jeżeli chodzi', 'I mamy trzeci konkurs', 'konkurs składania dokumentów', 'Szelma nigdy nie był nawet blisko zrozumienia skali przekrętu', 'To taka bardzo fajna szkoła związana ze środowiskiem lokalnym', 'I tutaj konkurs']) expect(all.toLowerCase()).toContain(k.toLowerCase())
  expect(MONOLOGUE.at(-1)!.text).toBe('Prawda jest taka, że gra od początku była na etapie weryfikacji.'); expect(MONOLOGUE.at(-1)!.who).toBe('boss')
  expect(MONOLOGUE[0].text).toBe('Brawo. Brawo. Brawo. Trzy razy, Domel. Zawsze trzy razy.'); expect(all).toContain('Wiesz, ile kosztuje cisza w Tomaszowie? Trzy złote. I jedna kula.')
  expect(MONOLOGUE.some(l => l.who === 'lizard')).toBe(true); expect(JSON.stringify(MONOLOGUE)).not.toMatch(new RegExp(String.fromCharCode(107, 114, 117, 103), 'i'))
})
test('when the next step waits at the spot of an extra talk, the step answers E, not the extra', () => {
  const back: Step[] = [steps[0], { id: 'again2', spot: 'a', label: 'A', goal: 'Go back to A', prompt: 'Press E to ask about the money', hint: 'West.', lines: [me('Money?')] }]
  const s = new Story(back, later, spots, []); s.use('story:one'); const at = s.points().filter(p => p.x === 0 && p.y === 0)
  expect(at.map(p => p.id)).toEqual(['story:again2']); expect(s.use('story:again2')).toEqual([me('Money?')])
})
test('the case in the notebook can be proved with what the player has seen, and three papers are only there to mislead', () => { const ids = CASE.cards.map(c => c.id); for (const q of CASE.questions) expect(ids).toContain(q.card); expect(new Set(CASE.questions.map(q => q.card)).size).toBe(3); expect(ids).toHaveLength(6) })

test('the way of Kamil: seven steps after the choice, one witness after another, and what belongs to the other way never counts as done', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story, s = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'villa', told: true })); expect(s.choose(1)!.length).toBeGreaterThan(0); expect(s.branch).toBe('kamil')
  const ids: string[] = []; while (s.step) { ids.push(s.step.id); expect(s.passed('hangar')).toBe(false); expect(s.passed('follow')).toBe(false); expect(s.use('story:' + s.step.id)).not.toBeNull() } expect(ids).toEqual(['ask', 'watch', 'jurek', 'kids', 'rockyta', 'skinder', 'trail']); expect(s.goal).toBeNull(); expect(s.passed('trail')).toBe(true)
  const money = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'follow', told: true, branch: 'money' })); expect(money.step!.id).toBe('hangar'); expect(money.passed('jurek')).toBe(false)
  const old = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'choice', told: true, branch: 'kamil' })); expect(old.step!.id).toBe('ask')   // somebody who chose Kamil when it still said "To be continued"
})
test('the watch, the six who tell and the six nights: every line is short, and each witness sends Domel to the next one', () => {
  const step = (id: string) => STEPS.find(s => s.id === id)!, after = (id: keyof typeof NIGHTS) => NIGHTS[id].after.map(l => l.text).join(' ')
  for (const n of Object.values(NIGHTS)) for (const l of [...n.night, ...n.walk, ...n.after]) expect(l.text.length, l.text).toBeLessThan(64)
  expect(step('ask').lines.map(l => l.text).join(' ')).toMatch(/watch.*field/); expect(step('watch').lines.map(l => l.text).join(' ')).toMatch(/If I were Kamil/); expect(after('watch')).toMatch(/flash/); expect(after('jurek')).toMatch(/bicycles/i); expect(after('kids')).toMatch(/Rockyta/); expect(after('rockyta')).toMatch(/Skinder/); expect(after('skinder')).toMatch(/number 14/); for (const d of ['Luna', 'Leon', 'Binladen']) expect(step('rockyta').lines[0].text).toContain(d)
  expect(step('jurek').lines.some(l => l.text.includes('Jerzy. "Jurek"'))).toBe(true); expect(step('kids').lines.some(l => l.text.includes('Wzgórze Kammlera'))).toBe(true); expect(after('trail')).toMatch(/trail ends/)
})
