import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { Eyes, Flight, Haunt, Hunt, Pack, RUN, Walker, Way } from '../src/night'
import { GRID, World } from '../src/world'
import { makeWorld } from './helpers'

const DT = 1 / 60, open = makeWorld(), still = { turn: 0, go: 0, run: false }, ahead = { turn: 0, go: 1, run: true }
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

test('on foot: W walks, Shift runs, letting go stops at once, and nobody walks through a wall', () => {
  const k = new Walker(open, 0, 0, 0); for (let t = 0; t < 2; t += DT) k.step({ ...ahead, run: false }, DT); const walked = k.y; expect(walked).toBeGreaterThan(4); expect(Math.abs(k.x)).toBeLessThan(0.01)
  for (let t = 0; t < 2; t += DT) k.step(ahead, DT); expect(k.y - walked).toBeGreaterThan(9); expect(k.v).toBeCloseTo(RUN, 1); for (let t = 0; t < 0.5; t += DT) k.step(still, DT); expect(k.v).toBeLessThan(0.05)
  const w = makeWorld(); for (let x = -25; x <= 25; x += 0.25) w.block(x, 5, 0.3); const q = new Walker(w, 0, 0, -0.5); for (let t = 0; t < 4; t += DT) q.step(ahead, DT); expect(q.y).toBeLessThan(5); expect(q.x).toBeGreaterThan(1.5)   // slides along it instead of sticking
})
test('a way is walked point by point, and says when the last one is reached', () => {
  const w = new Way([[0, 10], [10, 10]]); expect(w.step(0, 0)).toBeNull(); expect(w.next).toEqual([0, 10]); expect(w.step(0, 8)).toBe('next'); expect(w.next).toEqual([10, 10]); expect(w.step(9, 10)).toBe('done'); expect(w.next).toBeNull(); expect(w.step(9, 10)).toBeNull(); expect(w.left).toBe(0)
})
test('Domel runs after Kamil, is never quite fast enough, and falls over his own feet', () => {
  const k = new Walker(open, 0, 0, 0), d = new Flight(open, 0, -2.5); let fell = 0, near = 9; for (let t = 0; t < 20; t += DT) { k.step(ahead, DT); if (d.step(k, DT) === 'fell') fell++; if (t > 1) near = Math.min(near, dist(k, d)) }
  expect(fell).toBe(1); expect(d.down).toBe(true); expect(near).toBeGreaterThan(1); expect(dist(k, d)).toBeGreaterThan(25)
  const s = new Walker(open, 0, 0, 0), e = new Flight(open, 0, -8); for (let t = 0; t < 6; t += DT) e.step(s, DT); expect(dist(s, e)).toBeGreaterThan(0.8); expect(dist(s, e)).toBeLessThan(2.5); expect(e.down).toBe(false)   // whoever waits for him has him at his neck, no more
})
test('ghosts come nearer in the dark and stay out of the light of a street lamp', () => {
  const lamps: [number, number][] = [[0, 0], [0, 40]], h = new Haunt(lamps, 5), k = new Walker(open, 0, 0, 0); for (let t = 0; t < 12; t += DT) expect(h.step(k, DT)).toBeNull(); for (const g of h.ghosts) expect(Math.hypot(g.x, g.y)).toBeGreaterThan(5.9)
  k.y = 20; let touched = 0; for (let t = 0; t < 12; t += DT) if (h.step(k, DT) === 'touched') touched++; expect(touched).toBeGreaterThan(0); expect(touched).toBeLessThan(9)
  expect(h.lamp(1, 1)).toEqual([0, 0]); expect(h.lamp(0, 30)).toEqual([0, 40])
})
test('whoever runs from lamp to lamp arrives', () => { const h = new Haunt([[0, 0], [0, 40]], 5), k = new Walker(open, 0, 0, 0); let touched = 0; for (let t = 0; t < 3; t += DT) h.step(k, DT); for (let t = 0; t < 12 && k.y < 38; t += DT) { k.step(ahead, DT); if (h.step(k, DT) === 'touched') touched++ } expect(k.y).toBeGreaterThan(37); expect(touched).toBeLessThan(2) })
test('three dogs bark and run about until each has been stroked; then they come along', () => {
  const p = new Pack([[0, 6], [8, 0], [-7, -3]], open), k = new Walker(open, 0, 0, 0); let barks = 0; for (let t = 0; t < 8; t += DT) barks += p.step(k, DT).barks; expect(barks).toBeGreaterThan(4); expect(p.left).toBe(3); for (const d of p.dogs) expect(Math.hypot(d.x - d.home[0], d.y - d.home[1])).toBeLessThan(9)
  expect(p.stroke(100, 100)).toBeNull(); for (let n = 0; n < 3; n++) { const d = p.dogs.find(d => !d.calm)!; k.x = d.x; k.y = d.y + 0.5; const s = p.stroke(k.x, k.y); expect(s).not.toBeNull(); expect(s!.calm).toBe(true) } expect(p.left).toBe(0); expect(p.stroke(k.x, k.y)).toBeNull()
  k.x = 0; k.y = 0; for (let t = 0; t < 10; t += DT) p.step(k, DT); for (const d of p.dogs) expect(dist(d, k)).toBeLessThan(3.5)
})
test('the couriers stay behind somebody who runs and catch somebody who does not', () => {
  const way: [number, number][] = [[0, 0], [0, 120]], h = new Hunt(open, [[-1, -9], [1, -10], [0, -11]], way, 16), k = new Walker(open, 0, 0, 0); let caught = 0; for (let t = 0; t < 18; t += DT) { k.step(ahead, DT); if (h.step(k, DT) === 'caught') caught++ } expect(caught).toBe(0); expect(k.y - h.van.y).toBeGreaterThan(8); expect(k.y - h.van.y).toBeLessThan(26); expect(Math.min(...h.men.map(m => dist(m, k)))).toBeLessThan(14)
  let t = 0; for (; t < 10; t += DT) if (h.step(k, DT) === 'caught') break; expect(t).toBeLessThan(6); h.again(); expect(Math.min(...h.men.map(m => Math.hypot(m.x, m.y)))).toBeGreaterThan(8)
})
test('the security cameras: the one that sees him best, no jumping to and fro, nothing through a wall', () => {
  const w = makeWorld(); for (let y = -6; y <= 6; y += 0.25) w.block(10, y, 0.3); const e = new Eyes(w, [[0, -8, 4, 2, 0], [20, -8, 4, 16, 0]]); expect(e.step(2, 0, DT)).toBe(0); expect(e.step(8, 0, DT)).toBe(0); expect(e.step(12, 0, 2)).toBe(1); expect(e.step(12, 0, 0.1)).toBe(1); expect(e.step(3, 0, 0.1)).toBe(1); expect(e.step(3, 0, 2)).toBe(0)
})
test('the places of the night: free ground from start to end, lamps that are lit, cameras that see their ground', () => {
  const m = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')), N = m.night, lamps = JSON.parse(readFileSync('public/world/lamps.json', 'utf8')); expect(N.kids.lamps.length).toBeGreaterThan(3)
  for (const [x, y] of N.kids.lamps) expect(lamps.some((l: any) => l.on && Math.hypot(l.x - x, l.y - y) < 0.5), `${x}, ${y}`).toBe(true); expect(Math.hypot(N.kids.to[0] - N.kids.lamps.at(-1)[0], N.kids.to[1] - N.kids.lamps.at(-1)[1])).toBeLessThan(5)
  for (const s of ['field', 'jurek', 'kids', 'rockyta', 'skinder']) expect(m.story.spots[s]).toBeDefined(); expect(m.hill.h).toBeGreaterThan(5)
})
const real = () => { const b = gunzipSync(readFileSync('public/world/grid.bin.gz')), n = GRID.rows * GRID.cols, u = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); return new World(new Float32Array(u.slice(2 * n, 2 * n + GRID.hRows * GRID.hCols * 4).buffer), u.slice(0, n), u.slice(n, 2 * n)) }
test('in the real village somebody who runs from pin to pin gets through every part of the night in a short time', () => {
  const w = real(), N = JSON.parse(readFileSync('public/world/manifest.json', 'utf8')).night, S = N.skinder, T = N.trail
  const parts: [string, number[], number[][], number][] = [['flee', N.flee.from, [...N.flee.way, N.flee.to], 25], ['jurek', N.jurek.from, [...N.jurek.way, N.jurek.to], 25], ['kids', N.kids.meet, [...N.kids.lamps.slice(0, -1), N.kids.to], 45], ['rockyta', N.rockyta.from, [...N.rockyta.dogs, N.rockyta.to], 30], ['skinder', S.from, [...S.way, S.to], 35], ['garage', T.from, [T.garage], 14], ['trail', T.garage, [...T.way, T.to], 40]]
  for (const [name, from, way, most] of parts) {
    const k = new Walker(w, from[0], from[1], 0), q = new Way(way as [number, number][], 4); let t = 0; expect(w.blocked(from[0], from[1], 0.4), name).toBe(false)
    for (; t < most && q.next; t += DT) { const [x, y] = q.next, a = Math.atan2(-(x - k.x), y - k.y) - k.heading, d = Math.atan2(Math.sin(a), Math.cos(a)); k.step({ turn: Math.max(-1, Math.min(1, d * 4)), go: 1, run: Math.abs(d) < 0.7 }, DT); q.step(k.x, k.y) } expect(q.next, `${name} after ${t.toFixed(0)} s at ${k.x.toFixed(1)}, ${k.y.toFixed(1)}`).toBeNull()
  }
  const e = new Eyes(w, T.cameras), seen = new Set<number>(); for (const [a, b] of [[T.from, T.garage], ...[T.garage, ...T.way, T.to].slice(1).map((p, k) => [[T.garage, ...T.way][k], p])]) for (let k = 0; k <= 20; k++) seen.add(e.step(a[0] + (b[0] - a[0]) * k / 20, a[1] + (b[1] - a[1]) * k / 20, 0.3)); expect(seen.size).toBeGreaterThan(4)
})
