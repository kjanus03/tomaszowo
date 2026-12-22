import { expect, test } from 'vitest'
import { type Beat, Director } from '../src/director'
import { Speech } from '../src/story'

const line = (text: string) => ({ who: 'domel' as const, text }), shots = { a: { from: [0, 0, 1], at: [0, 5, 1], fov: 40 }, b: { from: [1, 0, 1], to: [3, 0, 1], at: [0, 5, 1], fov: 30, secs: 2 } } as const
const beats: Beat[] = [{ shot: 'a', line: line('One.') }, { do: 'bang', hold: 1 }, { shot: 'b', line: line('Two, and this one is a little longer.') }, { line: line('Three.') }]
const run = (d: Director, seconds: number) => { const said: string[] = [], done: string[] = []; for (let k = 0; k < seconds * 60; k++) { const r = d.step(1 / 60); if (r.line) said.push(r.line.text); done.push(...r.events) } return { said, done } }

test('a scene says its lines in order, each as long as it takes to read, and does what it has to do on the way', () => {
  const d = new Director(); let over = 0; d.play(beats, shots, () => over++); expect(d.on).toBe(true); const { said, done } = run(d, 0.1); expect(said).toEqual(['One.']); expect(d.view!.name).toBe('a'); expect(done).toEqual([])
  const r = run(d, 20); expect(r.said).toEqual(['Two, and this one is a little longer.', 'Three.']); expect(r.done).toEqual(['bang']); expect(over).toBe(1); expect(d.on).toBe(false)
  const long = Speech.time(beats[0].line!.text) + 1 + Speech.time(beats[2].line!.text) + Speech.time(beats[3].line!.text), e = new Director(); e.play(beats, shots, () => {}); let t = 0; while (e.on) { e.step(1 / 60); t += 1 / 60 } expect(t).toBeCloseTo(long, 0)
})
test('E goes on to the next line, but not in the first moment of one', () => { const d = new Director(); d.play([{ hold: 1 }, ...beats], shots, () => {}); run(d, 1.1); d.next(); expect(run(d, 0.05).done).toEqual([]); run(d, 0.3); d.next(); expect(run(d, 0.05).done).toEqual(['bang']) })
test('Escape skips the rest: nothing more is said, everything that must happen happens', () => { const d = new Director(); let over = 0; d.play(beats, shots, () => over++); run(d, 0.1); d.skip(); const r = run(d, 0.1); expect(r.said).toEqual([]); expect(r.done).toEqual(['bang']); expect(over).toBe(1) })
test('a question waits for an answer, also when the rest is skipped; the answer leads on', () => {
  const ask: Beat[] = [{ line: line('Well?') }, { ask: { id: 'gas', options: [{ text: 'No', then: [{ line: line('Good.') }] }, { text: 'Yes', then: [{ line: line('Bad.') }, { again: true }] }] } }, { line: line('End.') }]
  const d = new Director(); d.play(ask, shots, () => {}); d.skip(); run(d, 5); expect(d.asking!.id).toBe('gas'); d.answer(1); const r = run(d, 6); expect(r.said).toEqual(['Bad.']); expect(d.asking!.id).toBe('gas'); d.answer(0); expect(run(d, 8).said).toEqual(['Good.', 'End.']); expect(d.on).toBe(false)
})
test('something the player has to do holds the scene until it is done', () => { const d = new Director(); d.play([{ wait: 'word' }, { line: line('Right.') }], shots, () => {}); run(d, 5); expect(d.waiting).toBe('word'); d.skip(); run(d, 1); expect(d.waiting).toBe('word'); d.done('word'); expect(run(d, 0.1).said).toEqual(['Right.']) })
test('the camera moves along its shot and rests at the end', () => { const d = new Director(); d.play([{ shot: 'b', hold: 4 }], shots, () => {}); d.step(0.01); expect(d.view!.k).toBeLessThan(0.05); run(d, 1); const mid = d.view!.k; expect(mid).toBeGreaterThan(0.3); expect(mid).toBeLessThan(0.7); run(d, 1.5); expect(d.view!.k).toBe(1) })
test('a skipped scene hands over what still has to happen before it says that it is over', () => { const d = new Director(), seen: string[] = []; d.play(beats, shots, () => seen.push(...d.flush(), 'over')); run(d, 0.1); expect(d.skipping).toBe(false); d.skip(); expect(d.skipping).toBe(true); run(d, 0.1); expect(seen).toEqual(['bang', 'over']) })

test('the key that opened a talk, pressed again at once, does not swallow the first line; later E goes on as always', () => {
  const d = new Director(), said: string[] = [], L = (text: string) => ({ who: 'domel' as const, text }); d.play([{ line: L('Pierwsza linia, dość długa.') }, { line: L('Druga.') }], {}, () => {}); const run = (secs: number) => { for (let t = 0; t < secs - 1e-9; t += 1 / 60) { const r = d.step(1 / 60); if (r.line) said.push(r.line.text) } }
  run(0.4); d.next(); run(0.2); expect(said).toEqual(['Pierwsza linia, dość długa.']); run(0.4); d.next(); run(0.1); expect(said).toEqual(['Pierwsza linia, dość długa.', 'Druga.'])
})
test('a hold can make a line longer, never shorter, unless somebody interrupts it', () => {
  const text = 'Trzy maszyny na jednym kablu. A kabel idzie...', secs = (b: Beat) => { const d = new Director(); let over = false, t = 0; d.play([b], {}, () => { over = true }); while (!over && t < 20) { d.step(1 / 60); t += 1 / 60 } return t }; expect(secs({ line: line(text), hold: 1 })).toBeCloseTo(Speech.time(text), 1); expect(secs({ line: line(text), hold: 7 })).toBeCloseTo(7, 1); expect(secs({ line: line(text), hold: 1, cut: true })).toBeCloseTo(1, 1)
})
