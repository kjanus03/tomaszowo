import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { ROCKET, BUZZER, CASE, CIUCHEX, CLUES, CONFESS, DEVICES, DREAMT, EXTRAS, FORT_LINES, GATE, INTRO, LETTER, LOOP, MONOLOGUE, NIGHTS, PRINTS, SKY, STEPS, TAG_LINE, TRUCK_LINES } from '../src/quests'
import * as quests from '../src/quests'
import { CAMPFIRE, COMPLAINTS, WRECKS } from '../src/words'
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

test('the real story: campfire, a beer truck, jacket, garage, kick, letter, gate, car, couriers, with a place in the world for each', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story; expect(STEPS.map(s => s.id)).toEqual(['campfire', 'harnas', 'beers', 'jacket', 'garage', 'kick', 'letter', 'gate', 'tins', 'car', 'couriers', 'shootout', 'waybill', 'szelma', 'villa', 'choice', 'follow', 'hangar', 'ask', 'watch', 'jurek', 'kids', 'rockyta', 'skinder', 'trail', 'pepper', 'photos', 'confess', 'radio', 'roof', 'antennas', 'jump', 'gnome', 'launch', 'finale']); for (const s of [...STEPS, ...EXTRAS]) expect(m.spots[s.spot]).toBeDefined(); expect(m.tags).toHaveLength(3)
  const said = STEPS[0].lines.map(l => l.text), k = said.findIndex(t => t.includes('nic nie pamiętasz')); expect(STEPS[0].lines[k + 1]).toMatchObject({ who: 'domel', text: 'No nie. Nic.' })   // between the two the player sees what he did with the watch
  expect(STEPS[0].lines.some(l => l.text === 'Pewnie jest już w Bukowinie...' && l.who !== 'domel')).toBe(true); for (const l of STEPS.flatMap(s => s.lines)) if (typeof l.who === 'number') expect(l.who).toBeLessThan(7)
})
test('the letter says who it is afraid of, where the car is and what to tell the man', () => {
  const t = LETTER.join(' '); expect(t).toMatch(/Boję się Kamila/); expect(t).toMatch(/niebieskie auto/); expect(t).toMatch(/kamerami/); expect(t).toMatch(/za garażami/); expect(t).toMatch(/Nie odpowiadaj jak normalny człowiek/); expect(t).not.toMatch(/antenna/i)
  const gate = STEPS.find(s => s.id === 'gate')!.lines; expect(gate.at(-1)).toMatchObject({ who: 'man', text: 'Trzy pytania. Normalni odpadają.' }); expect(gate.some(l => l.who === 'man')).toBe(true); expect(gate.some(l => l.who === 'domel' && /list|Kamil/i.test(l.text))).toBe(false)
})
test('every line fits on the screen', () => { for (const t of [...INTRO, ...STEPS.flatMap(s => [...s.lines, ...(s.near ? [s.near] : [])]), ...EXTRAS.flatMap(e => e.talks.flat()), ...BUZZER, TAG_LINE, ...Object.values(FORT_LINES).flat().map(text => ({ text })), ...Object.values(CIUCHEX).flat().map(text => ({ text }))].map(l => l.text)) expect(t.length, t).toBeLessThan(66) })

test('a greeting does not block E, a conversation does until its last line is read', () => {
  const s = new Speech(), hi: Line = { who: 1, text: 'Hi.' }, t = Speech.time('Hi.')
  s.add([hi]); s.next(0); expect(s.busy(0.1)).toBe(true); expect(s.talking(0.1)).toBe(false)
  s.clear(); s.add([hi, hi], true); expect(s.talking(0.2)).toBe(true); s.next(0.2); s.next(0.2 + t); expect(s.talking(0.3 + t)).toBe(true); expect(s.talking(0.3 + 2 * t)).toBe(false)
  s.add([hi]); expect(s.talking(0.4 + 2 * t)).toBe(false)
})

test('the man with the cameras sends Domel to the couriers, and a story saved at the car goes on there', () => {
  const car = STEPS.find(s => s.id === 'car')!.lines; expect(car.some(l => l.who === 'man' && /kurierzy|busy/i.test(l.text))).toBe(true)
  const s = new Story(STEPS, EXTRAS, {}, [], JSON.stringify({ done: 'car', told: true, crossed: [] })); expect(s.step!.id).toBe('couriers'); expect(s.goal).toMatch(/żółtego busa/i); expect(s.goal).toMatch(/plac/i)
})
test('the couriers: armed, they just robbed old Skinder, they serve the Prezes, and they send Domel up a tree', () => {
  const c = STEPS.find(s => s.id === 'couriers')!, they = c.lines.filter(l => typeof l.who === 'string' && /^c[0-2]$/.test(l.who)), all = c.lines.map(l => l.text).join(' ')
  expect(new Set(they.map(l => l.who)).size).toBe(3); expect(they.some(l => /Skinder/.test(l.text))).toBe(true); expect(they.filter(l => /Prezes/.test(l.text)).length).toBeGreaterThanOrEqual(2)
  expect(they.some(l => /wleź na drzewo/i.test(l.text))).toBe(true); expect(all).toMatch(/suszarka|pistolet/i); expect(c.lines.some(l => l.who === 'domel' && /Kurierzy, akurat/.test(l.text))).toBe(true)
  expect(EXTRAS.find(e => e.after === 'waybill' && e.spot === 'van')).toBeDefined()
})

test('a step that is done by what happens, not by E: on the map, deaf to E, finished from outside', () => {
  const s = new Story([steps[0], { ...steps[1], auto: true }], [], spots, []); s.use('story:one')
  expect(s.points()).toEqual([{ id: 'story:two', x: 100, y: 0, radius: 5, label: 'B', prompt: 'Press E to take', quiet: true }]); expect(s.use('story:two')).toBeNull(); expect(s.finish('one')).toBeNull(); expect(s.finish('two')).toEqual(steps[1].lines); expect(s.goal).toBeNull()
})
test('after the talk the couriers shoot, and a paper from a pocket leads to Tomaszowo 2', () => {
  const at = (id: string) => STEPS.find(s => s.id === id)!
  expect(at('couriers').lines.slice(-2).every(l => typeof l.who === 'string' && l.who.startsWith('c'))).toBe(true); expect(at('shootout').auto).toBe(true); expect(at('shootout').goal).toMatch(/kurier/i)
  const w = at('waybill'); expect(w.letter!.join(' ')).toMatch(/Tomaszowo 2/i); expect(w.letter!.join(' ')).toMatch(/etap weryfikacji/i); expect(w.letter!.join(' ')).toMatch(/III|3/)
})
test('Szelma asks questions, and his questions still tell what is going on; the man behind it has no name', () => {
  const s = STEPS.find(s => s.id === 'szelma')!, his = [...s.lines, ...Object.values(CLUES).flat()].filter(l => l.who === 'szelma'), all = his.map(l => l.text).join(' ')
  expect(s.near!.who).toBe('szelma'); expect(his.length).toBeGreaterThanOrEqual(7); expect(his.filter(l => /\?$/.test(l.text)).length / his.length).toBeGreaterThan(0.6)
  for (const k of [/szk[oó]/i, /Żaga/, /trzy|3/i, /etap weryfikacji/i, /gotówka|kas[aęy]/i, /bus|kurier/i, /głosy/i]) expect(all).toMatch(k)
  const v = STEPS.find(s => s.id === 'villa')!; expect(v.letter!.join(' ')).toMatch(/szkół/i)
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

test('the way of Kamil: from the choice to the good ending, one witness after another, and what belongs to the other way never counts as done', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story, s = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'villa', told: true })); expect(s.choose(1)!.length).toBeGreaterThan(0); expect(s.branch).toBe('kamil')
  const ids: string[] = []; while (s.step) { ids.push(s.step.id); expect(s.passed('hangar')).toBe(false); expect(s.passed('follow')).toBe(false); expect(s.step.auto ? s.finish(s.step.id) : s.use('story:' + s.step.id)).not.toBeNull() } expect(ids).toEqual(['ask', 'watch', 'jurek', 'kids', 'rockyta', 'skinder', 'trail', 'pepper', 'photos', 'confess', 'radio', 'roof', 'antennas', 'jump', 'gnome', 'launch', 'finale']); expect(s.goal).toBeNull(); expect(s.passed('trail')).toBe(true)
  const money = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'follow', told: true, branch: 'money' })); expect(money.step!.id).toBe('hangar'); expect(money.passed('jurek')).toBe(false)
  const old = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'choice', told: true, branch: 'kamil' })); expect(old.step!.id).toBe('ask')   // somebody who chose Kamil when it still said "To be continued"
})
test('the watch, the six who tell and the six nights: every line is short, and each witness sends Domel to the next one', () => {
  const step = (id: string) => STEPS.find(s => s.id === id)!, after = (id: keyof typeof NIGHTS) => NIGHTS[id].after.map(l => l.text).join(' ')
  for (const n of Object.values(NIGHTS)) for (const l of [...n.night, ...n.walk, ...n.after]) expect(l.text.length, l.text).toBeLessThan(64)
  expect(step('ask').lines.map(l => l.text).join(' ')).toMatch(/zegarek.*pole/); expect(step('watch').lines.map(l => l.text).join(' ')).toMatch(/Gdybym był Kamilem/); expect(after('watch')).toMatch(/błysnęło/i); expect(after('jurek')).toMatch(/rowery/i); expect(after('kids')).toMatch(/Rockyta/); expect(after('rockyta')).toMatch(/Skinder/); expect(after('skinder')).toMatch(/czternastki/); for (const d of ['Luna', 'Leon', 'Binladen']) expect(step('rockyta').lines[0].text).toContain(d)
  expect(step('jurek').lines.some(l => l.text.includes('Jerzy. „Jurek”'))).toBe(true); expect(step('kids').lines.some(l => l.text.includes('Wzgórzu Kammlera'))).toBe(true); expect(after('trail')).toMatch(/ślad się kończy/)
})

test('whoever leaves among the aerials or in the middle of the jump finds himself in front of the lift again', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story, s = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'roof', told: true, branch: 'kamil' })); expect(s.step!.id).toBe('roof'); expect(s.use('story:roof')).not.toBeNull(); expect(s.step!.id).toBe('antennas'); expect(new Story(STEPS, EXTRAS, m.spots, m.tags, s.saved).step!.id).toBe('roof'); expect(s.finish('antennas')).toEqual([]); expect(s.step!.id).toBe('jump'); expect(new Story(STEPS, EXTRAS, m.spots, m.tags, s.saved).step!.id).toBe('roof')
})
test('the letter has not one question in it, because the man who wrote it speaks only in questions; when he answers at last, he does not ask', () => {
  expect(LETTER.join(' ')).not.toContain('?'); const step = (id: string) => STEPS.find(s => s.id === id)!, sz = step('szelma').lines.filter(l => l.who === 'szelma'); expect(sz.filter(l => l.text.includes('?')).length).toBeGreaterThan(sz.length * 0.6)
  expect(step('pepper').lines.map(l => l.text).join(' | ')).toMatch(/Pieprz.*z góry.*ani jednego pytania/s); const door = CONFESS.find(q => q.ask.includes('drzwiami'))!.says; expect(door.find(l => l.text === 'Nie.')!.who).toBe('szelma'); expect(door.at(-1)).toMatchObject({ who: 'szelma', text: 'Wiem.' }); expect(CONFESS).toHaveLength(3)
})
test('the soda takes the memory: cheap beer never hurts his head, the one without alcohol always does, and his first words were about his head', () => {
  const t = (l: { text: string }[]) => l.map(q => q.text).join(' | '), photos = t(STEPS.find(s => s.id === 'photos')!.lines); expect(INTRO[0].text).toMatch(/^Moja głowa/); expect(t(INTRO)).toMatch(/Kocham tanie piwo/); expect(photos).toMatch(/Kocham tanie piwo.*po bezalkoholowym.*dziś rano.*Wzgórzu Kammlera, nad rzeką.*bezalkoholowe.*z rzeki wyszło dwóch.*wsiadałem do auta.*Pół godziny.*burza.*Żółta.*kompot/s); expect(t(NIGHTS.kids.after)).toMatch(/dwóch panów wyszło z rzeki/); expect(t(SKY.hill)).toMatch(/Nad tą rzeką.*wyszło tych dwóch/)
  expect(PRINTS.flatMap(p => Object.keys(p.clues))).toEqual(['yellow', 'jar', 'round', 'hat']); expect(LOOP[0]).toEqual(INTRO[0]); expect(t(SKY.after)).toMatch(/Najtańsze/)
})
test('nobody ever says who does the ghosts on the hill: a smoke machine without an owner, two with a label, a cable that goes nowhere, and a voice that goes on without them', () => {
  const t = (l: { text: string }[]) => l.map(q => q.text).join(' | '); expect(Object.values(DEVICES).map(l => l.text).join(' ')).toMatch(/^Maszyna do dymu\? Ktoś tutaj straszy.*Gazownia.*Instytut Pogody/s); expect(t(SKY.hill)).toMatch(/już krzyczało.*donikąd.*Eeetaaap.*wyłączyłem.*nie NASZE/s); expect(t(SKY.after)).toMatch(/kto robił te duchy.*Myślałem, że wy.*My myśleliśmy, że kurierzy/s); expect(SKY.after.at(-1)!.who).toBe('ghost')
})
test('the good ending: every witness has his minute, 3:33 is missing, the fourth courier is not Kamil, and what comes instead of "three" is a robber out of a fairy tale', () => {
  const n = SKY.finale, t = n.map(l => l.text).join(' | '), at = (w: string) => n.findIndex(l => l.text.includes(w)), k = n.findIndex(l => l.who === 'kamil'), h = n.findIndex(l => l.who === 'harnas'); expect(t).toMatch(/Dziś cała wieś piła tanie piwo.*Za dwadzieścia druga.*Dziesięć po drugiej.*Za kwadrans trzecia.*Dwadzieścia po trzeciej.*TRZYDZIEŚCI DWA.*A 3:33\?.*Raz\..*Dwa.*Trzy to ja, Domel\..*Prawda jest taka, że gra od początku była na etapie weryfikacji\. \| A to kto\?/s)
  expect(n[at('Zdejmij czapkę') + 1]).toMatchObject({ who: 'driver' }); expect(n[at('Zdejmij czapkę') + 1].text).toMatch(/Jaki Kamil\?.*czterdzieści skrzynek/); expect(at('Zdejmij czapkę')).toBeLessThan(at('Prawda jest taka')); expect(at('Prawda jest taka')).toBeLessThan(h); expect(n[at('Prawda jest taka')]).toEqual(MONOLOGUE.at(-1)); expect(n[at('Ciupogom')]).toEqual({ who: 'harnas', text: 'Ciupogom cie ciupognę!' }); expect(at('Ciupogom')).toBeLessThan(at('Kim ja jestem?')); expect(n.map(l => l.who).lastIndexOf('harnas')).toBeLessThan(k); expect(n[k].text).toMatch(/^Trzecia trzydzieści trzy/)
  // he never says that he is sorry, and he does not believe him
  expect(t).toMatch(/Miałeś wąsy\. \| Binladen miał ogon\..*twoje siedzenie/s); expect(t).toMatch(/Czyli mi wierzysz\? \| Nie\. \| Wsiadaj\./); expect(t).not.toMatch(/przepraszam|Byłem chujem/i); expect(t).toMatch(/Ja nie jestem niewolnikiem!/)
  // what he was all the time could be seen
  const step = (id: string) => STEPS.find(s => s.id === id)!.lines.map(l => l.text).join(' | '); expect(INTRO.map(l => l.text).join(' ')).toMatch(/piankę z siedzenia/); expect(step('pepper')).toMatch(/ostrzygł ogon.*Wygodne/s); expect(step('letter')).toMatch(/gra owcę/); expect(JSON.stringify([STEPS, NIGHTS, SKY.arrive, SKY.flight, SKY.hill, EXTRAS.filter(e => e.until === 'finale')])).not.toMatch(/Kamil[^"]{0,30}Harna|Harna[^"]{0,30}Kamil/)
  expect(SKY.arrive.map(l => l.text).join(' | ')).toMatch(/czterech kurierów.*Z jakim chłopakiem\?.*Zapomniałem.*zawsze było czterech\? \| Czterech\.\.\./s); for (const id of ['flight', 'hill'] as const) expect(SKY[id].some(l => l.who === 'kamil')).toBe(false); expect(SKY.after.find(l => l.text === 'Nie pij tego, chuju.')!.who).toBe('kamil'); expect(SKY.after.map(l => l.text).join(' | ')).toMatch(/kazał ci przekazać: nie pij żółtego.*Jak to co\? Rozdamy!.*I to wszystko\. \| Mnie chujem\?\? \| Domel\. Zostaw zegarek\. \| Uważaj na gitarę! \| Wracaj i się bij!/s)
  for (const l of [...Object.values(SKY).flat(), ...LOOP, DREAMT, ...Object.values(DEVICES), ...PRINTS.flatMap(p => Object.values(p.clues).flat()), ...CONFESS.flatMap(q => q.says)]) { expect(l.text.length, l.text).toBeLessThan(66); expect(l.text).not.toMatch(new RegExp(String.fromCharCode(107, 114, 117, 103), 'i')) }
})
test('who has seen the bad end remembers a dream of it, also after a reload', () => { const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story, s = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'villa', told: true })); expect(s.dreamt).toBe(false); s.dreamt = true; s.back('choice'); expect(new Story(STEPS, EXTRAS, m.spots, m.tags, s.saved).dreamt).toBe(true); s.reset(); expect(s.dreamt).toBe(false) })
test('after the good end the talks about a boy who is away are over, and new ones begin at the same places', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story, at = (done: string) => new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done, told: true, branch: 'kamil' })).points().map(p => p.id)
  expect(at('trail')).toEqual(expect.arrayContaining(['story:crate', 'story:evening'])); expect(at('trail')).not.toContain('story:home'); const now = at('finale'); expect(now).toEqual(expect.arrayContaining(['story:home', 'story:news', 'story:list'])); expect(now).not.toContain('story:crate'); expect(now).not.toContain('story:evening')
})

test('the game speaks Polish: no English word is left in what is said, on the first screen or on the map', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), html = readFileSync('index.html', 'utf8').replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]*?(?:aria-label|alt|content)="([^"]*)"[^>]*>/g, ' $2 ').replace(/<[^>]+>/g, ' '), texts = (x: unknown): string[] => typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(texts) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => ['id', 'spot', 'branch', 'who', 'sound', 'after', 'until', 'from', 'card'].includes(k) ? [] : texts(v)) : []
  const all = [...texts(Object.values(quests)), ...Object.values(WRECKS), ...COMPLAINTS, ...CAMPFIRE, ...m.points.flatMap((p: { label: string; prompt: string }) => [p.label, p.prompt]), ...m.credits, html]; expect(all.length).toBeGreaterThan(500)
  for (const t of all) expect(t.replace('Luna, sit. Leon, sitz', ''), t).not.toMatch(/(?<!\p{L})(the|and|you|is|are|was|were|not|with|press|this|that|what|who|where|when|have|has|your|it|she|they|of|for|from|an|sound|night|ride|back|here|there|sit|camera|van|yellow)(?!\p{L})/iu)
})

test('Harnaś: from the campfire to the beer truck; he gives everything away, does not touch the yellow cans and says why; whoever stops half way starts at the truck again', () => {
  const s = new Story(STEPS, EXTRAS, {}, [], JSON.stringify({ done: 'campfire', told: true, crossed: [] })); expect(s.step!.id).toBe('harnas'); const at = (saved: string) => new Story(STEPS, EXTRAS, {}, [], JSON.stringify({ done: saved, told: true, crossed: [] })).step!.id
  expect(at('harnas')).toBe('harnas'); expect(at('beers')).toBe('jacket'); expect(at('jacket')).toBe('garage'); const l = STEPS.find(q => q.id === 'beers')!.lines, k = l.findIndex(q => q.text === 'Co zrobicie z tymi piwami?'); expect(l[k].who).toBe('domel'); expect(l[k + 1]).toEqual({ who: 'harnas', text: 'Jak to co? Rozdamy!' })
  const his = l.filter(q => q.who === 'harnas').map(q => q.text).join(' '); expect(his).toMatch(/Zero procent\? Ostaw/); expect(his).toMatch(/zabocujom/); expect(his).toMatch(/kurtka/); for (const q of Object.values(TRUCK_LINES).flat()) expect(q.text.length).toBeLessThan(66)
  expect(EXTRAS.find(e => e.id === 'again')!.until).toBe('beers'); expect(EXTRAS.find(e => e.id === 'crate')!.talks[0][0].text).toMatch(/skrzynka piwa/)
})
test('something did fall on the airfield, and the government says it was a weather balloon: the village, Szelma, the man with the cameras and at last the pilot say so', () => {
  const step = (id: string) => STEPS.find(s => s.id === id)!.lines.map(l => l.text).join(' | '), t = (l: { text: string }[]) => l.map(q => q.text).join(' | '); expect(step('campfire')).toMatch(/zanim zaczęło buczeć/); expect(step('car')).toMatch(/do rządu.*balon pogodowy/); expect(step('szelma')).toMatch(/spadło na lotnisko\? Czemu rząd mówi, że balon/); expect(step('confess')).toMatch(/balon pogodowy\? \| Rząd\./)
  expect(step('radio')).toMatch(/Dzisiaj wracają.*Tak mówi RZĄD/s); expect(t(SKY.flight)).toMatch(/Nad lotniskiem.*na zielono.*pan z rządu.*Kosmita.*UFO JEST/s); expect(t(SKY.after)).toMatch(/Zielony i taki z ogniem\. \| Nasz był żółty.*tu KSIĘŻYC.*Raz: UFO/s)
})
test('old Skinder was robbed through his intercom, and is no slave', () => { const s = STEPS.find(q => q.id === 'skinder')!.lines; expect(s.filter(l => l.who === 'skinder').map(l => l.text).join(' ')).toMatch(/DOMOFON.*Ja nie jestem niewolnikiem!/); expect(NIGHTS.skinder.night.some(l => l.who === 'skinder' && l.text === 'Ja nie jestem niewolnikiem!')).toBe(true) })
test('the man with the cameras leaves for the Moon: the gnome that must not be touched, a cesspit that is none, and from above what the boss is about to do; a washing machine shows the way', () => {
  const t = (l: { text: string }[]) => l.map(q => q.text).join(' | '), step = (id: string) => STEPS.find(s => s.id === id)!; expect(t(GATE.open)).toMatch(/Nie dotykaj.*krasnala/); expect(FORT_LINES.near.join(' ')).toMatch(/szambo/); expect(t(SKY.flight)).toMatch(/UFO JEST.*To co ja TU jeszcze robię\?/s)
  expect(step('gnome').prompt).toMatch(/krasnala/); expect(t(step('gnome').lines)).toMatch(/Teraz MOŻESZ.*Szambo\..*RAKIETA.*Na Księżyc\. Gazownia go co rano wyłącza.*UCIEKAJ!/s); expect(step('launch')).toMatchObject({ auto: true, from: 'gnome' })
  expect(t(ROCKET.liftoff)).toMatch(/LECĘ!.*trzydzieści żółtych busów.*WARSZAWA!.*Na trójkę.*Pralka\. Spadła na lotnisko.*Jadę po pralkę/s); expect(step('finale').goal).toMatch(/lotnisko.*pralka/i); expect(t(SKY.finale)).toMatch(/I po pralkę.*trzydzieści busów.*Na wyjeździe leży pralka.*Jaka pralka\?.*TU KSIĘŻYC! TRZECIA/s)
  for (const l of [...ROCKET.call, ...ROCKET.count, ...ROCKET.liftoff, ROCKET.singed, ...ROCKET.wash]) expect(l.text.length, l.text).toBeLessThan(66); const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).story, s = new Story(STEPS, EXTRAS, m.spots, m.tags, JSON.stringify({ done: 'jump', told: true, branch: 'kamil' })); expect(s.use('story:gnome')).not.toBeNull(); expect(s.step!.id).toBe('launch'); expect(new Story(STEPS, EXTRAS, m.spots, m.tags, s.saved).step!.id).toBe('gnome'); expect(s.finish('launch')).toEqual([]); expect(new Story(STEPS, EXTRAS, m.spots, m.tags, s.saved).step!.id).toBe('finale')
})
test('Rockyta says himself what he is: a translator who knows every language, and then he translates', () => { const l = STEPS.find(s => s.id === 'rockyta')!.lines, his = l.filter(q => q.who === 'rockyta').map(q => q.text), k = his.findIndex(q => /Tłumacz\. Znam wszystkie języki/.test(q)); expect(k).toBeGreaterThan(0); expect(k).toBeLessThan(his.findIndex(q => q.includes('po urzędowemu'))) })
