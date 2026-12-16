/** A flat boulder: layers of stone with broken edges and a level top. Origin on the ground, x across, y along. */
import type { Rock } from './frame'
import { Builder } from './shapes'
import { rng } from './textures'

const N = 22
/** height as a part of `h`, how far each layer is drawn in */
const LAYERS = [[-0.3, 0.97], [0.06, 1], [0.44, 0.97], [0.49, 0.925], [0.9, 0.91], [1, 0.84]]

/** Rings of points from the bottom up. */
export function rockRings(r: Pick<Rock, 'w' | 'l' | 'h'>): number[][][] {
  const rand = rng(11), chip = Array.from({ length: N }, () => 1 - 0.09 * rand()), round = (c: number) => Math.sign(c) * Math.abs(c) ** 0.62
  const rings = LAYERS.map(([z, k], i) => chip.map((q, n) => { const a = n / N * 6.28318, j = k * (q - 0.03 * rand()); const x = round(Math.cos(a)) * j, y = round(Math.sin(a)) * j; return [x, y, z * r.h + (i === 2 || i === 3 ? 0.13 * x - 0.08 * y + 0.07 * Math.sin(n * 2.3) : i === 4 ? -0.07 * rand() : 0)] }))
  for (const [c, size] of [[0, r.w], [1, r.l]]) { const all = rings.flat().map(p => p[c]), lo = Math.min(...all), hi = Math.max(...all); for (const ring of rings) for (const p of ring) p[c] = ((p[c] - lo) / (hi - lo) - 0.5) * size }
  return rings
}

export function rockGeometry(r: Rock) {
  const b = new Builder(), rings = rockRings(r), rand = rng(5), M = [0, 0.15, 0, 0], tone = (v: number, moss = 0) => [v + 4 - 34 * moss, v + 1 + 2 * moss, v - 7 - 46 * moss], n = rings.length - 1
  for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const e = (k + 1) % N, v = (i === 2 ? 58 : 88 + 3 * i) + 22 * rand(); b.quad([rings[i][k], rings[i][e], rings[i + 1][e], rings[i + 1][k]], tone(v, i < 2 ? 0.5 * rand() : 0), M) }
  const mid = [0.1, 0.05, r.h - 0.012], inner = rings[n].map(p => [p[0] * 0.55 + 0.04, p[1] * 0.55, r.h - 0.012 * rand()])
  for (let k = 0; k < N; k++) { const e = (k + 1) % N, moss = k % 9 < 3 ? 0.6 * rand() : 0; b.quad([rings[n][k], rings[n][e], inner[e], inner[k]], tone(112 + 5 * rand(), moss), M).quad([inner[k], inner[e], mid], tone(114), M) }
  return b.build()
}
