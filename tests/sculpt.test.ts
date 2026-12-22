import { expect, test } from 'vitest'
import { DOGS, dogParts, HEN, hide } from '../src/animals'
import { sculpt } from '../src/sculpt'

/** Every edge of a closed skin belongs to exactly two triangles. */
const closed = (i: number[]) => { const n = new Map<string, number>(); for (let k = 0; k < i.length; k += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = i[k + a], q = i[k + b], e = p < q ? `${p},${q}` : `${q},${p}`; n.set(e, (n.get(e) ?? 0) + 1) } return [...n.values()].every(v => v % 2 === 0) }
test('two balls melt into one closed skin that looks outward', () => {
  const s = sculpt([{ a: [0, 0, 0], b: [0, 0, 0], ra: 0.2, rb: 0.2, col: [255, 0, 0], bone: 0 }, { a: [0.25, 0, 0], b: [0.25, 0, 0], ra: 0.15, rb: 0.15, col: [0, 0, 255], bone: 1 }], 0.03, 0.06); expect(s.v.length).toBeGreaterThan(200); expect(closed(s.i)).toBe(true)
  for (const q of s.v) { const l = Math.hypot(q.n[0], q.n[1], q.n[2]); expect(l).toBeCloseTo(1, 3); expect(q.w[0] + q.w[1]).toBeCloseTo(1, 5) }
  const left = s.v.find(q => q.p[0] < -0.17)!, right = s.v.find(q => q.p[0] > 0.37)!; expect(left.n[0]).toBeLessThan(-0.7); expect(right.n[0]).toBeGreaterThan(0.7); expect(left.b[0]).toBe(0); expect(right.b[0]).toBe(1); expect(left.c[0]).toBeGreaterThan(200); expect(right.c[2]).toBeGreaterThan(200)
  const [a, b, c] = s.i.slice(0, 3).map(k => s.v[k]), u = b.p.map((x, k) => x - a.p[k]), w = c.p.map((x, k) => x - a.p[k]), f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; expect(f[0] * a.n[0] + f[1] * a.n[1] + f[2] * a.n[2]).toBeGreaterThan(0)
})
test('three dogs of different sizes and a hen: closed, on their feet, small enough to draw', () => {
  const tall = DOGS.map(d => { const s = sculpt(dogParts(d), 0.018 * d.size, 0.03 * d.size), z = s.v.map(q => q.p[2]); expect(closed(s.i)).toBe(true); expect(Math.min(...z)).toBeGreaterThan(-0.03); expect(Math.min(...z)).toBeLessThan(0.03); expect(s.i.length / 3).toBeLessThan(9000); return Math.max(...z) }); expect(DOGS).toHaveLength(3); expect(new Set(tall.map(t => t.toFixed(2))).size).toBe(3); for (const t of tall) { expect(t).toBeGreaterThan(0.3); expect(t).toBeLessThan(0.72) }
  const h = sculpt(HEN, 0.011, 0.018); expect(closed(h.i)).toBe(true); expect(Math.max(...h.v.map(q => q.p[2]))).toBeLessThan(0.45)
})
test('the skin of an animal is ready to be drawn: every corner exists, every spot hangs on bones', () => { for (const k of ['hen', 0, 1, 2] as const) { const h = hide(k), n = h.position.length / 3; expect(h.normal.length).toBe(n * 3); expect(h.held.length).toBe(n * 4); expect(n).toBeLessThan(65536); expect(Math.max(...h.index)).toBe(n - 1); for (let i = 0; i < n; i += 37) expect(h.held[i * 4 + 2] + h.held[i * 4 + 3]).toBeCloseTo(1, 4) } })
