import { expect, test } from 'vitest'
import { Chatter, DOMEL, KAMIL } from '../src/chatter'
import { rng } from '../src/textures'

const listen = (s: number, c = new Chatter(rng(3))) => { const out: [number, string][] = []; for (let t = 0; t < s; t += 0.1) { const l = c.idle(t); if (l) out.push([t, l]) } return out }
test('nobody talks over somebody who has just spoken', () => { const c = new Chatter(rng(3)); c.hush(6); for (let t = 6; t < 11.9; t += 0.1) expect(c.idle(t)).toBeNull() })
test('the village has its four lines', () => expect([...KAMIL, ...DOMEL]).toEqual(expect.arrayContaining(['Muszę zadzwonić do Kamila.', 'Gdzie jest Kamil?', 'Domel jest niebezpieczny', 'Domel znowu pijany!'])))
test('somebody says something now and then, starting within 12 s, never the same twice in a row', () => {
  const l = listen(300); expect(l[0][0]).toBeLessThan(12); expect(l.length).toBeGreaterThan(12); expect(l.length).toBeLessThan(26)
  for (let k = 1; k < l.length; k++) { expect(l[k][1]).not.toBe(l[k - 1][1]); expect(l[k][0] - l[k - 1][0]).toBeGreaterThan(8) }
  expect(new Set(l.map(q => q[1]))).toEqual(new Set([...KAMIL, ...DOMEL]))
})
test('a fall is always noticed: Domel is drunk again', () => { const c = new Chatter(rng(1)); expect(c.about('fall', 5)).toBe('Domel znowu pijany!'); expect(c.idle(6)).toBeNull(); expect(c.idle(11)).toBeNull() })
test('knocking someone over makes Domel dangerous, but not every time', () => { const c = new Chatter(rng(2)); let n = 0; for (let k = 0; k < 40; k++) { const l = c.about('person', k * 20); if (l) { n++; expect(DOMEL).toContain(l) } } expect(n).toBeGreaterThan(8); expect(n).toBeLessThan(36) })
