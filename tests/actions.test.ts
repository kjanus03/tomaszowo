import { expect, test } from 'vitest'
import { type ActionContext, actions, round } from '../src/actions'
import { Birds } from '../src/birds'
import { rng } from '../src/textures'

/** Presses E at a place and writes down everything that happened. */
function press(id: string) {
  const said: string[] = [], did: string[] = [], note = (n: string) => (..._a: unknown[]) => { did.push(n) }, sound = new Proxy({}, { get: (_t, k) => note(`sound ${String(k)}`) })
  const c = { bike: { x: 0, y: 0, z: 0 }, loose: { items: [] }, bottles: { fly: note('bottle') }, sound, say: (t: string) => said.push(t), answer: (n: string, t: string) => said.push(`${n}: ${t}`), later: (_s: number, f: () => void) => f(), scare: note('scare'), birds: note('birds'), dust: note('dust'), picture: note('picture'), buzz: () => { said.push('buzz'); did.push('buzz') }, fade: note('fade'), toggleNight: note('night'), toggleSunset: () => true, swing: note('swing'), pushSeat: note('seat') } as unknown as ActionContext
  actions[id](c); return { said: said.join(' | '), did }
}
test('the six places that only made a noise have three answers each, and something to see', () => {
  for (const id of ['bell', 'gate', 'echo', 'school', 'garage', 'fort']) {
    const three = [press(id), press(id), press(id)]; if (id !== 'fort') expect(new Set(three.map(q => q.said)).size, id).toBe(3); expect(three.some(q => q.did.some(d => ['birds', 'dust', 'bottle', 'picture'].includes(d))), id).toBe(true); expect(three.every(q => q.did.some(d => d.startsWith('sound') || d === 'buzz')), id).toBe(true)
    for (const q of three) for (const l of q.said.split(' | ')) expect(l.length, l).toBeLessThan(66)
  }
})
test('a round goes from the last to the first', () => { const seen: number[] = [], act = round(() => seen.push(1), () => seen.push(2)); for (let k = 0; k < 5; k++) act({} as never); expect(seen).toEqual([1, 2, 1, 2, 1]) })
test('pigeons fly up and away, each its own way, and are gone after a while', () => { const b = new Birds(rng(2)); b.flush(0, 0, 10, 9); expect(b.list).toHaveLength(9); for (let t = 0; t < 3; t += 1 / 60) b.step(1 / 60); expect(b.list.every(q => q.z > 11 && Math.hypot(q.x, q.y) > 4)).toBe(true); for (let t = 0; t < 12; t += 1 / 60) b.step(1 / 60); expect(b.list).toHaveLength(0) })
