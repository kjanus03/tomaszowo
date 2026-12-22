/** Hedges and bushes from cards of leaves, the way the trees are made, over a dark heart that lets nothing through. */
import * as THREE from 'three'
import { TREE, VS } from './shaders'
import { material, type Uniforms } from './scene'
import { Builder } from './shapes'
import { leafTexture, rng } from './textures'

const INFO = [0, 0, 0, 0]
let made: THREE.Texture | null = null
export function leafMaterial(shared: Uniforms) { return material(shared, VS, TREE, { leaf: { value: made ??= leafTexture(0, 256) } }, { side: THREE.DoubleSide }) }

/** A card of leaves `size` wide around `p`, facing `n` with some disorder. `ao`: how much of the sky it sees. */
function card(b: Builder, p: number[], n: number[], size: number, col: number[], ao: number, r: () => number) {
  const j = () => (r() - 0.5) * 1.1, f = new THREE.Vector3(n[0] + j(), n[1] + j(), n[2] + j()).normalize(), a = r() * 6.283, u = new THREE.Vector3(Math.cos(a), Math.sin(a), j()).cross(f).normalize(), v = new THREE.Vector3().crossVectors(f, u), k = size / 2, from = b.v.length
  b.quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [p[0] + (u.x * x + v.x * y) * k, p[1] + (u.y * x + v.y * y) * k, p[2] + (u.z * x + v.z * y) * k]), col, INFO)
  for (let i = from; i < b.v.length; i++) { b.v[i][3] = n[0]; b.v[i][4] = n[1]; b.v[i][5] = n[2]; b.v[i][11] = ao }
}
const tone = (r: () => number, c: number[]) => { const k = 0.8 + 0.45 * r(); return c.map(q => q * k) }
export const BOX_GREEN = [66, 98, 44]

/** A clipped hedge from (0, 0) to (l, 0), `w` wide and `h` high; the ground under it at `z(x)`. */
export function hedge(b: Builder, l: number, w: number, h: number, z: (x: number) => number, seed = 4) {
  const r = rng(seed), wave = (x: number) => 0.05 * Math.sin(x * 1.7) + 0.04 * Math.sin(x * 4.3 + 1), n = Math.round(l * (2 * h + w) * 36)
  for (let k = 0; k < n; k++) {
    const x = r() * (l + 0.2) - 0.1, s = r() * (2 * h + w), top = s > h && s < h + w, side = s <= h ? -1 : 1, y = top ? s - h - w / 2 : side * w / 2, up = top ? h + wave(x) + 0.05 * r() : s <= h ? s : s - h - w, edge = Math.min(1, up / (h * 0.55))
    card(b, [x, y * (0.94 + 0.1 * r()), z(x) + up], top ? [0, y * 0.8, 1] : [0, side, 0.18 + 0.5 * Math.max(0, up / h - 0.8)], 0.24 + 0.16 * r(), tone(r, BOX_GREEN), 0.30 + 0.60 * edge, r)
  }
  for (const [x, d] of [[0, -1], [l, 1]]) for (let k = 0; k < h * w * 50; k++) { const up = r() * h; card(b, [x + d * 0.05, (r() - 0.5) * w, z(x) + up], [d, 0, 0.2], 0.3 + 0.15 * r(), tone(r, BOX_GREEN), 0.45 + 0.5 * up / h, r) }
}
/** A round bush, `rx` wide and `rz` high, its middle at `p`. */
export function bush(b: Builder, p: number[], rx: number, rz: number, seed: number, col = BOX_GREEN) {
  const r = rng(seed), n = Math.round(rx * rx * 700)
  for (let k = 0; k < n; k++) { const c = 1 - 1.75 * (k + 0.5) / n, a = k * 2.39996, s = Math.sqrt(1 - c * c), q = 0.88 + 0.18 * r(), m = [Math.cos(a) * s, Math.sin(a) * s, c]; card(b, [p[0] + m[0] * rx * q, p[1] + m[1] * rx * q, p[2] + m[2] * rz * q], m, 0.26 + 0.16 * r(), tone(r, col), 0.45 + 0.55 * Math.max(0, (c + 0.75) / 1.75), r) }
}
/** The dark inside of a hedge or bush, for the ordinary material. */
export const HEART = [26, 36, 18]
