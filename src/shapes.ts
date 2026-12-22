/** Small builder for vertex-coloured geometry, plus trees, lamps and grass tufts as in viewer/geom.py. */
import * as THREE from 'three'
import { rng } from './textures'

/** position3 normal3 uv2 color4 info4 */
export function geometry(v: number[][], idx: number[]) {
  const n = v.length, g = new THREE.BufferGeometry(), put = (name: string, size: number, at: number) => { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) a[i * size + k] = v[i][at + k]; g.setAttribute(name, new THREE.BufferAttribute(a, size)) }
  put('position', 3, 0); put('normal', 3, 3); put('uvs', 2, 6); put('color', 4, 8); put('info', 4, 12); g.setIndex(idx); return g
}

const unit = (a: number[]) => { const l = Math.hypot(...a); return a.map(q => q / l) }, cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** Crown base in the model; the shader moves it to the value measured for each tree. */
export const CROWN = [0.2, 0.55, 0.28, 0.06]

export function treeGeometry(sp: number, cards: number, big = 1) {
  const r = rng(sp * 7 + 3), normal = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.28318 * r()), V: number[][] = [], I: number[] = [], z0 = CROWN[sp], zc = (1 + z0) / 2, zr = (1 - z0) / 2, size = [0.66, 0.6, 0.56, 0.58][sp] * (28 / cards) ** 0.42 * big
  for (let k = 0; k < cards; k++) {
    const f = (k + 0.5) / cards, t = k * 2.39996, ca = Math.cos(t), sa = Math.sin(t); let cz = 1 - 2 * f, rr: number, c: number[]
    if (sp === 3) { const h = f ** 0.62; rr = h; c = [rr * ca * 0.62, rr * sa * 0.62, 0.97 - h * (1 - z0)]; cz = 0.2 }
    else if (sp === 2) { rr = (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, f * 0.95 + 0.12)) ** 0.8) * (0.55 + 0.5 * r()); c = [rr * ca * 0.8, rr * sa * 0.8, 0.95 - f * (1 - z0) * 0.93] }
    else { rr = Math.sqrt(1 - cz * cz); const q = 0.62 + 0.25 * r(); c = [rr * ca * q, rr * sa * q, zc + cz * zr * 0.86] }
    const nr = unit([rr * ca, rr * sa, cz * 0.8 + 0.35]), ao = 0.45 + 0.55 * Math.min(1, Math.max(0, (c[2] - z0) / (1 - z0))); let u: number[], w: number[]; const a = r() * 6.283
    if (sp === 2) { u = [Math.cos(a), Math.sin(a), 0.12 * normal()]; w = [0.18 * normal(), 0.18 * normal(), 0.95] }
    else if (sp === 3) { u = [-sa, ca, 0]; w = [ca, sa, -0.55] }
    else { u = [Math.cos(a), Math.sin(a), 0.25 * normal()]; w = unit(cross(nr.map(q => q + normal() * 0.45), u)) }
    u = unit(u); const k2 = size * (sp !== 3 ? 1 : 0.45 + 0.75 * f), j = 0.85 + 0.3 * r(), col = [[0.34, 0.42, 0.21], [0.31, 0.37, 0.25], [0.39, 0.47, 0.26], [0.24, 0.3, 0.22]][sp].map(q => q * j), n = V.length
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) V.push([...c, ...nr, (su + 1) / 2, (sv + 1) / 2, ...col, ao, ...[0, 1, 2].map(q => (su * u[q] + sv * w[q]) * k2), 0])
    I.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  if (big > 1.5) return geometry(V, I)   // the farthest level has no trunk
  const S = cards > 12 ? 6 : 3, top = [0.7, 0.95, 0.92, 0.95][sp], bw = [0.026, 0.022, 0.016, 0.022][sp], rings = [[-0.02, bw * 1.25], [0.05, bw], [0.5, bw * 0.62], [top, 0.005]], lean = [normal(), normal()].map(q => q * (sp === 2 ? 0.012 : 0.006)), base = V.length
  for (let k = 0; k <= S; k++) {
    const a = k / S * 6.2832
    for (const [z, w] of rings) V.push([Math.cos(a) * w + lean[0] * Math.sin(z * 5), Math.sin(a) * w + lean[1] * Math.sin(z * 4), z, Math.cos(a), Math.sin(a), 0, k / S, z, ...[[0.4, 0.37, 0.33], z < 0.4 ? [0.44, 0.37, 0.32] : [0.66, 0.42, 0.27], [0.84, 0.83, 0.79], [0.28, 0.23, 0.2]][sp], 1, 0, 0, 0, 1])
    if (k < S) for (let j = 0; j < 3; j++) { const q = base + 4 * k + j; I.push(q, q + 4, q + 5, q, q + 5, q + 1) }
  }
  return geometry(V, I)
}

export function lampGeometry() {
  const V: number[][] = [], I: number[] = [], g = [0.52, 0.54, 0.55]
  const strip = (n: number, S: number) => { for (let k = 0; k < S; k++) I.push(n + 2 * k, n + 2 * k + 2, n + 2 * k + 3, n + 2 * k, n + 2 * k + 3, n + 2 * k + 1) }
  let n = V.length
  for (let k = 0; k <= 6; k++) { const a = k / 6 * 6.2832, c = Math.cos(a), s = Math.sin(a); V.push([c * 0.075, s * 0.075, 0, c, s, 0, 0, 0, ...g, 1, 0, 0, 0, 0], [c * 0.04, s * 0.04, 1, c, s, 0, 0, 1, ...g, 1, 0, 0, 0, 0]) } strip(n, 6)
  n = V.length
  for (let k = 0; k <= 6; k++) { const a = k / 6 * 6.2832, c = Math.cos(a), s = Math.sin(a); V.push([-0.02, c * 0.03, 1, 0, c, s, 0, 0, ...g, 1, 0, 0, s * 0.03, 0], [1, c * 0.03, 1, 0, c, s, 0, 1, ...g, 1, 0, 0, s * 0.03, 0]) } strip(n, 6)
  for (const [z, nz, em] of [[0.04, 1, 1], [-0.04, -1, 0]]) { n = V.length; for (const [x, y] of [[0.85, -0.12], [1.4, -0.12], [1.4, 0.12], [0.85, 0.12]]) V.push([x, y, 1, 0, 0, nz, 0, 0, 0.55, 0.56, 0.58, em, 0, 0, z, 1]); I.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  for (const [z0, z1, r0, r1, em, c] of [[0, 0.42, 0.09, 0.2, 0, [0.86, 0.85, 0.78]], [0.42, 0.5, 0.27, 0.05, 1, [0.6, 0.62, 0.62]]] as [number, number, number, number, number, number[]][]) {
    n = V.length; for (let k = 0; k <= 8; k++) { const a = k / 8 * 6.2832, x = Math.cos(a), y = Math.sin(a); V.push([0, 0, 1, x, y, 0.2, 0, 0, ...c, em, x * r0, y * r0, z0, 2], [0, 0, 1, x, y, 0.2, 0, 1, ...c, em, x * r1, y * r1, z1, 2]) } strip(n, 8)
  }
  return geometry(V, I)
}

export function tuftGeometry() {
  const V: number[][] = [], I: number[] = []
  for (let k = 0; k < 2; k++) { const t = k * 1.57 + 0.3, c = Math.cos(t) * 0.34, s = Math.sin(t) * 0.34, n = V.length; for (const [u, z] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) V.push([c * u, s * u, z * 0.3, 0, 0, 1, (u + 1) / 2, z, 1, 1, 1, 1, 0, 0, 0, 0]); I.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  return geometry(V, I)
}

/** The material of cloth: no noise that would swim on something that moves. */
export const CLOTH = [0, 0, -1, 0]

/** Boxes, tubes and plates for props and the bike. Colours 0-255; info = material, gloss, extra, extra. */
export class Builder {
  v: number[][] = []; i: number[] = []
  quad(p: number[][], col: number[], info: number[], uv: number[][] = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const nr = unit(cross(p[1].map((q, k) => q - p[0][k]), p[2].map((q, k) => q - p[0][k]))), n = this.v.length
    p.forEach((q, k) => this.v.push([...q, ...nr, ...uv[k], ...col.map(c => c / 255), 1, ...info])); for (let k = 1; k < p.length - 1; k++) this.i.push(n, n + k, n + k + 1); return this
  }
  box([x, y, z]: number[], [a, b, c]: number[], col: number[], info: number[], top = 1) {
    const q = (sx: number, sy: number, sz: number) => { const k = sz > 0 ? top : 1; return [x + sx * a * k, y + sy * b * k, z + sz * c] }
    for (const f of [[[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[1, 1, -1], [-1, 1, -1], [-1, 1, 1], [1, 1, 1]], [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, 1, -1], [1, 1, -1], [1, -1, -1], [-1, -1, -1]]]) this.quad(f.map(s => q(s[0], s[1], s[2])), col, info)
    return this
  }
  tube(a: number[], b: number[], r0: number, r1: number, col: number[], info: number[], S = 10, caps = true) {
    const d = unit(b.map((q, k) => q - a[k])), u = unit(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), w = cross(d, u), n = this.v.length, c = col.map(q => q / 255)
    for (let k = 0; k <= S; k++) { const t = k / S * 6.28318, nr = u.map((q, j) => q * Math.cos(t) + w[j] * Math.sin(t)); this.v.push([...a.map((q, j) => q + nr[j] * r0), ...nr, k / S, 0, ...c, 1, ...info], [...b.map((q, j) => q + nr[j] * r1), ...nr, k / S, 1, ...c, 1, ...info]) }
    for (let k = 0; k < S; k++) this.i.push(n + 2 * k, n + 2 * k + 2, n + 2 * k + 3, n + 2 * k, n + 2 * k + 3, n + 2 * k + 1)
    if (caps) for (const [p, r, s] of [[a, r0, -1], [b, r1, 1]] as [number[], number, number][]) { if (r < 0.004) continue; const m = this.v.length; this.v.push([...p, ...d.map(q => q * s), 0, 0, ...c, 1, ...info]); for (let k = 0; k <= S; k++) { const t = k / S * 6.28318; this.v.push([...p.map((q, j) => q + (u[j] * Math.cos(t) + w[j] * Math.sin(t)) * r), ...d.map(q => q * s), 0, 0, ...c, 1, ...info]) } for (let k = 1; k <= S; k++) this.i.push(m, m + k, m + k + 1) }
    return this
  }
  ball([x, y, z]: number[], [a, b, c]: number[], col: number[], info: number[], S = 12) {
    const n = this.v.length, R = Math.ceil(S / 2)
    for (let i = 0; i <= R; i++) for (let k = 0; k <= S; k++) { const p = i / R * Math.PI, t = k / S * 6.28318, d = [Math.sin(p) * Math.cos(t), Math.sin(p) * Math.sin(t), Math.cos(p)]; this.v.push([x + d[0] * a, y + d[1] * b, z + d[2] * c, ...unit([d[0] / a, d[1] / b, d[2] / c]), k / S, i / R, ...col.map(q => q / 255), 1, ...info]) }
    for (let i = 0; i < R; i++) for (let k = 0; k < S; k++) { const q = n + i * (S + 1) + k; this.i.push(q, q + S + 1, q + S + 2, q, q + S + 2, q + 1) }
    return this
  }
  /** Picture from the sign sheet on a quad: bottom left, bottom right, top right, top left; `part` trims it from the bottom and top. */
  decal(p: number[][], [x, y]: readonly [number, number], part: [number, number] = [0, 1]) { const v = (k: number) => 1 - (y + 1 - k) / 4; return this.quad(p, [255, 255, 255], [4, 0, 0, 0], [[x / 4, v(part[0])], [(x + 1) / 4, v(part[0])], [(x + 1) / 4, v(part[1])], [x / 4, v(part[1])]]) }
  /** Adds a finished part, turned by `a` about the vertical and moved. */
  put(b: Builder, x = 0, y = 0, z = 0, a = 0) { const n = this.v.length, c = Math.cos(a), s = Math.sin(a); for (const v of b.v) this.v.push([x + v[0] * c - v[1] * s, y + v[0] * s + v[1] * c, z + v[2], v[3] * c - v[4] * s, v[3] * s + v[4] * c, ...v.slice(5)]); for (const i of b.i) this.i.push(i + n); return this }
  /** Any three.js geometry, e.g. an extruded outline. */
  add(g: THREE.BufferGeometry, col: number[], info: number[]) {
    const p = g.getAttribute('position'), m = g.getAttribute('normal'), n = this.v.length, c = col.map(q => q / 255)
    for (let k = 0; k < p.count; k++) this.v.push([p.getX(k), p.getY(k), p.getZ(k), m.getX(k), m.getY(k), m.getZ(k), 0, 0, ...c, 1, ...info])
    const x = g.getIndex(); if (x) for (let k = 0; k < x.count; k++) this.i.push(n + x.getX(k)); else for (let k = 0; k < p.count; k++) this.i.push(n + k)
    g.dispose(); return this
  }
  build() { return geometry(this.v, this.i) }
}
