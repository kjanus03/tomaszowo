/** The older brother's bike, around 2002, and its rider. Local frame: x right, y forward, z up, origin on the ground. */
import * as THREE from 'three'
import type { Bike } from './bike'
import { clamp } from './frame'
import { DECAL } from './decals'
import { Builder } from './shapes'
import { rng } from './textures'
import type { World } from './world'

export const WHEEL = { radius: 0.31, rear: -0.7, front: 0.7 }
// -1 in the third place: no noise, which would swim over a moving object
const MATTE = [0, 0.4, -1, 0], PAINT = [1, 0, 0, 0], GLASS = [2, 0, 0, 0], METAL = [0, 2.4, -1, 0]
const BLACK = [26, 27, 30], STEEL = [150, 152, 156], GOLD = [196, 148, 52], RUBBER = [22, 22, 24]

/** Skin over cross-sections along y: [y, centre z, half width, half height, squareness, centre x]. */
export function loft(rings: number[][], S = 18, closed = true) {
  if (rings[0][0] > rings[rings.length - 1][0]) rings = [...rings].reverse()
  const p: number[] = [], idx: number[] = []
  for (const [y, z, a, b, q = 2.4, x = 0] of rings) for (let k = 0; k <= S; k++) { const t = k / S * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); p.push(x + a * Math.sign(c) * Math.abs(c) ** (2 / q), y, z + b * Math.sign(s) * Math.abs(s) ** (2 / q)) }
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < S; k++) { const q = i * (S + 1) + k; idx.push(q, q + S + 1, q + S + 2, q, q + S + 2, q + 1) }
  if (closed) for (const [i, f] of [[0, 1], [rings.length - 1, 0]]) { const [y, z, , , , x = 0] = rings[i], c = p.length / 3, o = i * (S + 1); p.push(x, y, z); for (let k = 0; k < S; k++) f ? idx.push(c, o + k, o + k + 1) : idx.push(c, o + k + 1, o + k) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
const ring = (R: number, r: number, S = 28, s = 8) => new THREE.TorusGeometry(R, r, s, S).rotateY(Math.PI / 2)

function wheel(width: number, rim: number[]) {
  const b = new Builder(), R = WHEEL.radius
  b.add(ring(R - 0.055, 0.056).scale(width / 0.112, 1, 1), RUBBER, MATTE).add(ring(R - 0.105, 0.016), rim, METAL)
  for (let k = 0; k < 5; k++) for (const o of [-0.1, 0.1]) { const t = k / 5 * Math.PI * 2, e = t + o; b.tube([0, Math.cos(t) * 0.04, Math.sin(t) * 0.04], [o * 0.18, Math.cos(e) * (R - 0.11), Math.sin(e) * (R - 0.11)], 0.014, 0.009, rim, METAL, 6, false) }
  b.tube([-0.06, 0, 0], [0.06, 0, 0], 0.042, 0.042, STEEL, METAL, 12)
  for (const x of [-0.065, 0.065]) b.add(ring(0.12, 0.016, 24, 4).scale(0.3, 1, 1).translate(x, 0, 0), STEEL, METAL)
  return b.build()
}

/** Parts that take the chosen colour. */
function painted() {
  const b = new Builder(), P = BLACK
  b.add(loft([[-0.2, 0.84, 0.1, 0.05], [-0.08, 0.87, 0.14, 0.1], [0.1, 0.9, 0.17, 0.13], [0.28, 0.9, 0.165, 0.13], [0.4, 0.87, 0.11, 0.09], [0.46, 0.85, 0.05, 0.05]]), P, PAINT)           // tank
  b.add(loft([[-0.98, 0.99, 0.035, 0.018], [-0.86, 0.96, 0.08, 0.04], [-0.64, 0.9, 0.11, 0.055], [-0.4, 0.82, 0.115, 0.05], [-0.24, 0.78, 0.1, 0.04]]), P, PAINT)                          // tail
  b.add(loft([[0.42, 0.87, 0.2, 0.15], [0.56, 0.89, 0.19, 0.15], [0.7, 0.86, 0.15, 0.12], [0.82, 0.8, 0.09, 0.08], [0.9, 0.75, 0.03, 0.03]], 18, true), P, PAINT)                          // nose
  for (const s of [-1, 1]) b.add(loft([[0.62, 0.72, 0.012, 0.1, 2.6, s * 0.19], [0.5, 0.64, 0.016, 0.2, 2.6, s * 0.21], [0.26, 0.5, 0.016, 0.2, 2.6, s * 0.2], [0.02, 0.36, 0.014, 0.12, 2.6, s * 0.17], [-0.2, 0.28, 0.01, 0.05, 2.6, s * 0.14]]), P, PAINT)  // side panels
  b.add(loft([[0.34, 0.24, 0.09, 0.05], [0.12, 0.2, 0.13, 0.06], [-0.16, 0.21, 0.11, 0.05], [-0.28, 0.23, 0.05, 0.03]]), P, PAINT)                                                       // belly pan
  return b.build()
}

function chassis() {
  const b = new Builder()
  b.add(loft([[-0.62, 0.95, 0.1, 0.03], [-0.42, 0.89, 0.13, 0.04], [-0.2, 0.85, 0.11, 0.035]]), [38, 38, 42], MATTE)                                                                     // seat
  b.box([0, 0.12, 0.42], [0.13, 0.2, 0.13], [58, 60, 64], METAL, 0.8).tube([-0.16, 0.06, 0.36], [0.16, 0.06, 0.36], 0.1, 0.1, STEEL, METAL, 14).box([0, 0.26, 0.6], [0.1, 0.08, 0.1], BLACK, MATTE)
  for (const s of [-1, 1]) b.tube([s * 0.09, 0.5, 0.82], [s * 0.15, -0.2, 0.5], 0.026, 0.03, GOLD, METAL, 8).tube([s * 0.13, -0.18, 0.42], [s * 0.1, -0.7, 0.31], 0.032, 0.024, STEEL, METAL, 8).tube([s * 0.14, -0.22, 0.34], [s * 0.25, -0.24, 0.34], 0.012, 0.012, STEEL, METAL, 6)
  for (const s of [-1, 1]) b.tube([s * 0.1, 0.34, 0.34], [s * 0.12, -0.2, 0.24], 0.024, 0.026, [120, 104, 88], METAL, 8).tube([s * 0.13, -0.2, 0.26], [s * 0.2, -0.46, 0.42], 0.026, 0.03, [120, 104, 88], METAL, 8).tube([s * 0.2, -0.44, 0.41], [s * 0.21, -0.9, 0.62], 0.055, 0.062, [176, 178, 182], METAL, 14).tube([s * 0.21, -0.9, 0.62], [s * 0.21, -0.915, 0.627], 0.045, 0.045, [14, 14, 15], MATTE, 12)
  b.tube([0.08, -0.7, 0.31], [0.1, 0.02, 0.36], 0.012, 0.012, [60, 58, 54], METAL, 5)
  b.box([0, -0.99, 0.965], [0.07, 0.012, 0.02], [255, 34, 20], [10, 0.9, 0, 0]).box([0, -0.95, 0.72], [0.09, 0.004, 0.055], BLACK, MATTE).box([0, -0.93, 0.83], [0.02, 0.012, 0.09], BLACK, MATTE)
  for (const s of [-1, 1]) b.box([s * 0.062, 0.842, 0.805], [0.045, 0.02, 0.022], [255, 250, 232], [10, 0.75, 0, 0])
  // black spikes along the side panels, the tattoo-studio pattern of the time, and stickers
  const side = (y: number) => 0.19 + 0.038 * Math.sin(clamp((y + 0.2) / 0.8, 0, 1) * Math.PI) ** 0.7
  for (const s of [-1, 1]) {
    for (const [y0, z0, y1, z1, bend, w] of [[0.6, 0.79, -0.08, 0.43, 0.06, 0.034], [0.6, 0.71, 0.08, 0.37, 0.05, 0.026], [0.56, 0.62, 0.2, 0.36, 0.03, 0.02], [0.3, 0.64, 0.02, 0.36, -0.08, 0.018]]) for (let k = 0; k < 8; k++) {
      const at = (i: number, e: number) => { const t = i / 8, y = y0 + (y1 - y0) * t; return [s * (side(y) + 0.004), y, z0 + (z1 - z0) * t + bend * Math.sin(t * Math.PI) + e * w * Math.sin(Math.min(1, t * 1.6 + 0.25) * Math.PI / 2) * (1 - t) ** 0.8] }
      const q = [at(k, -1), at(k + 1, -1), at(k + 1, 1), at(k, 1)]; b.quad(s > 0 ? q.reverse() : q, [14, 14, 16], PAINT)
    }
    const d = [[s * 0.186, -0.02, 0.85], [s * 0.186, 0.26, 0.86], [s * 0.172, 0.26, 0.98], [s * 0.172, -0.02, 0.97]]; b.decal(s > 0 ? d : [d[1], d[0], d[3], d[2]], DECAL.drink)
  }
  b.decal([[0.09, -0.957, 0.665], [-0.09, -0.957, 0.665], [-0.09, -0.957, 0.775], [0.09, -0.957, 0.775]].map(([x, y, z]) => [-x, y, z]), DECAL.plate, [0.22, 0.78])
  return b.build()
}

function windscreen() { return new Builder().add(loft([[0.5, 1.0, 0.15, 0.07], [0.6, 1.04, 0.125, 0.07], [0.7, 0.98, 0.1, 0.045], [0.77, 0.93, 0.06, 0.02]]), [24, 28, 32], GLASS).build() }

/** Turns with the handlebars. Origin at the steering head. */
export const HEAD = [0, 0.46, 0.86]
function fork() {
  const b = new Builder(), [, hy, hz] = HEAD, q = (x: number, y: number, z: number) => [x, y - hy, z - hz]
  for (const s of [-1, 1]) {
    b.tube(q(s * 0.1, 0.45, 0.93), q(s * 0.1, 0.6, 0.56), 0.026, 0.026, GOLD, METAL, 10).tube(q(s * 0.1, 0.59, 0.58), q(s * 0.1, 0.7, 0.31), 0.02, 0.022, STEEL, METAL, 10)
    b.tube(q(s * 0.1, 0.45, 0.95), q(s * 0.33, 0.36, 0.95), 0.014, 0.014, STEEL, METAL, 8).tube(q(s * 0.23, 0.4, 0.95), q(s * 0.34, 0.355, 0.95), 0.019, 0.019, BLACK, MATTE, 8)
    b.tube(q(s * 0.2, 0.43, 0.97), q(s * 0.27, 0.46, 1.1), 0.007, 0.007, BLACK, MATTE, 5).ball(q(s * 0.28, 0.46, 1.12), [0.055, 0.016, 0.034], BLACK, GLASS, 8)
  }
  return b.box(q(0, 0.47, 0.95), [0.12, 0.03, 0.014], STEEL, METAL).build()
}
function mudguard() { const b = new Builder(), [, hy, hz] = HEAD, S = 10, R = WHEEL.radius + 0.025; for (let k = 0; k < S; k++) { const p = (i: number, x: number) => { const t = 0.75 + i / S * 1.75; return [x, WHEEL.front - hy + Math.cos(t) * R, WHEEL.radius - hz + Math.sin(t) * R] }; b.quad([p(k, -0.07), p(k + 1, -0.07), p(k + 1, 0.07), p(k, 0.07)], BLACK, PAINT) } return b.build() }

const SKIN = [222, 172, 142], HAIR = [52, 40, 34], SHIRT = [238, 240, 246], JEANS = [84, 104, 138], CLOTH = [0, 0, -1, 0]

/** Ellipsoid squashed into a lock of hair, turned about x and z. */
function lock(b: Builder, [x, y, z]: number[], [a, c, d]: number[], tip: number, turn = 0) { b.add(new THREE.SphereGeometry(1, 8, 6).scale(a, c, d).rotateX(tip).rotateZ(turn).translate(x, y, z), HAIR, CLOTH) }

/** Head of a careless kid: short sides, a full messy top falling on the forehead, thick brows, a bit of beard on the chin. Origin at the neck. */
export function head(b: Builder, [x, y, z]: number[]) {
  const at = (u: number, v: number, w: number) => [x + u, y + v, z + w]
  b.tube(at(0, -0.03, -0.1), at(0, 0.005, 0.05), 0.056, 0.052, SKIN, CLOTH, 12, false)
  b.ball(at(0, 0.012, 0.135), [0.079, 0.098, 0.112], SKIN, CLOTH, 20).ball(at(0, 0.052, 0.062), [0.054, 0.056, 0.045], SKIN, CLOTH, 14)                              // skull, jaw
  b.add(new THREE.ConeGeometry(0.018, 0.05, 5).rotateX(0.35).translate(x, y + 0.112, z + 0.118), SKIN, CLOTH).ball(at(0, 0.115, 0.102), [0.016, 0.015, 0.012], SKIN, CLOTH, 8)  // nose
  b.ball(at(0, 0.101, 0.069), [0.023, 0.01, 0.008], [188, 108, 100], CLOTH, 8).ball(at(0, 0.099, 0.031), [0.024, 0.014, 0.018], [74, 56, 48], CLOTH, 8).ball(at(0, 0.074, 0.018), [0.036, 0.034, 0.014], [104, 80, 68], CLOTH, 8)  // lips, goatee
  for (const s of [-1, 1]) {
    b.ball(at(s * 0.08, 0.0, 0.125), [0.012, 0.022, 0.032], SKIN, CLOTH, 8)
    b.ball(at(s * 0.031, 0.098, 0.141), [0.015, 0.008, 0.008], [240, 238, 234], CLOTH, 8).ball(at(s * 0.031, 0.104, 0.141), [0.007, 0.005, 0.007], [46, 34, 28], [0, 1, -1, 0], 6)
    b.add(new THREE.BoxGeometry(0.042, 0.012, 0.011).rotateY(s * 0.12).rotateZ(-s * 0.28).translate(x + s * 0.033, y + 0.101, z + 0.164), HAIR, CLOTH)
  }
  b.ball(at(0, -0.018, 0.158), [0.083, 0.092, 0.096], HAIR, CLOTH, 18).ball(at(0, 0.012, 0.216), [0.08, 0.1, 0.045], HAIR, CLOTH, 16)                                 // sides and back, top
  const r = rng(31)
  for (let k = 0; k < 30; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 30) * 0.075; lock(b, at(Math.cos(a) * q, 0.016 + Math.sin(a) * q * 1.2, 0.232 + 0.02 * r() - q * 0.28), [0.017 + 0.01 * r(), 0.034 + 0.014 * r(), 0.015], -0.35 + r() * 0.7, a + r()) }
  for (let k = 0; k < 8; k++) { const u = (k - 3.5) / 3.5; lock(b, at(u * 0.066, 0.1 - u * u * 0.026, 0.202 - 0.008 * r()), [0.017, 0.02, 0.028 + 0.008 * r()], 0.5 - r() * 0.2, -u * 0.55) }  // fringe
}

/** Open white short-sleeve shirt, bare chest, wide jeans, skate shoes. No helmet: do not try this at home. Origin at the hips. */
export const HIPS = [0, -0.36, 0.93]
function rider() {
  const b = new Builder(), q = (x: number, y: number, z: number) => [x, y - HIPS[1], z - HIPS[2]]
  b.add(loft([[0.0, 0.05, 0.135, 0.1, 2.3], [0.1, 0.13, 0.145, 0.11, 2.3], [0.22, 0.25, 0.165, 0.115, 2.3], [0.34, 0.36, 0.17, 0.1, 2.3], [0.43, 0.43, 0.09, 0.06, 2]]), SKIN, CLOTH)
  b.add(new THREE.TorusGeometry(0.062, 0.0035, 5, 22).rotateX(0.75).translate(0, 0.452, 0.425), [214, 180, 84], METAL)                                                // thin chain
  // shirt: an open shell around the back, its front edges flare out
  const S = 22, rows = [[-0.07, 0.0, 0.2, 0.155], [0.04, 0.1, 0.19, 0.15], [0.18, 0.22, 0.205, 0.15], [0.31, 0.35, 0.215, 0.135], [0.41, 0.425, 0.15, 0.085], [0.45, 0.452, 0.085, 0.066]], gap = [0.95, 0.85, 0.72, 0.58, 0.5, 0.45]
  const n = [0, 0.72, -0.69], sheet = (k: number, i: number, out: number) => { const [y, z, w, d] = rows[k], t = -Math.PI / 2 + gap[k] + (Math.PI * 2 - 2 * gap[k]) * i / S, edge = Math.max(0, 1 - Math.min(i, S - i) / 3) * (0.035 - k * 0.006), c = Math.cos(t) * (w + out + edge), s = -Math.sin(t) * (d + out + edge); return [c, y + n[1] * s, z + n[2] * s] }
  const pos: number[] = [], idx: number[] = []
  for (const out of [0, -0.008]) { const o = pos.length / 3; for (let k = 0; k < rows.length; k++) for (let i = 0; i <= S; i++) pos.push(...sheet(k, i, out)); for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < S; i++) { const a = o + k * (S + 1) + i, f = [a, a + 1, a + S + 2, a, a + S + 2, a + S + 1]; idx.push(...(out ? f : [...f].reverse())) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add(g, SHIRT, CLOTH)
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.09, 0.05, 0.008).rotateX(-0.5).rotateZ(s * 0.6).translate(s * 0.058, 0.468, 0.438), SHIRT, CLOTH)                // collar
  // the print bends with the cloth: `h` climbs through the rows, `u` runs across the back
  const back = (h: number, u: number) => { const k = Math.min(rows.length - 2, Math.floor(h)), f = h - k, [y, z, w, d] = rows[k].map((v, c) => v + (rows[k + 1][c] - v) * f), t = Math.PI / 2 - u * 0.62, c = Math.cos(t) * (w + 0.005), e = -Math.sin(t) * (d + 0.005); return [c, y + n[1] * e, z + n[2] * e] }, [cx, cy] = DECAL.shirt, D = 6
  for (let a = 0; a < D; a++) for (let e = 0; e < D; e++) { const at = (i: number, j: number) => back(1.15 + 2 * j / D, -1 + 2 * i / D), tex = (i: number, j: number) => [(cx + i / D) / 4, 1 - (cy + 1 - j / D) / 4]; b.quad([at(a, e), at(a + 1, e), at(a + 1, e + 1), at(a, e + 1)], [255, 255, 255], [4, 0, 0, 0], [tex(a, e), tex(a + 1, e), tex(a + 1, e + 1), tex(a, e + 1)]) }
  for (const s of [-1, 1]) {
    const hip = q(s * 0.1, -0.36, 0.92), knee = q(s * 0.2, 0.06, 0.7), foot = q(s * 0.21, -0.22, 0.4)
    b.tube(hip, knee, 0.098, 0.084, JEANS, CLOTH, 12).ball(knee, [0.086, 0.086, 0.086], JEANS, CLOTH, 10).tube(knee, foot, 0.08, 0.104, JEANS, CLOTH, 12)
    b.box([foot[0], foot[1] + 0.07, foot[2] - 0.045], [0.052, 0.145, 0.04], [34, 35, 40], CLOTH, 0.82).box([foot[0], foot[1] + 0.07, foot[2] - 0.09], [0.056, 0.15, 0.015], [240, 240, 236], CLOTH).box([foot[0] + s * 0.05, foot[1] + 0.06, foot[2] - 0.05], [0.006, 0.07, 0.01], [240, 240, 236], CLOTH)
  }
  b.box([0, 0.02, 0.0], [0.15, 0.12, 0.035], [40, 32, 28], CLOTH, 0.95)                                                                                                 // belt
  head(b, q(0, 0.1, 1.42))
  const limb = (s: number) => {  // origin at the shoulder
    const a = new Builder(), el = [s * 0.11, 0.17, -0.19], hand = [s * 0.085, 0.385, -0.325], mid = el.map(c => c * 0.78)
    a.ball([0, 0, 0], [0.082, 0.085, 0.08], SHIRT, CLOTH, 12).tube([0, 0, 0], mid, 0.078, 0.092, SHIRT, CLOTH, 12, false)
    a.tube([0, 0, 0], el, 0.05, 0.043, SKIN, CLOTH, 10).ball(el, [0.043, 0.043, 0.043], SKIN, CLOTH, 8).tube(el, hand, 0.042, 0.031, SKIN, CLOTH, 10).ball(hand, [0.036, 0.05, 0.034], SKIN, CLOTH, 8)
    if (s > 0) a.tube(el.map((c, k) => c + (hand[k] - c) * 0.78), el.map((c, k) => c + (hand[k] - c) * 0.86), 0.037, 0.036, [24, 24, 26], MATTE, 10)                           // watch
    return a.build()
  }
  return { body: b.build(), arms: [-1, 1].map(s => ({ geometry: limb(s), at: q(s * 0.2, -0.01, 1.3) })) }
}

export function makeBike(colour: string, mat: THREE.Material, depth: THREE.Material) {
  const group = new THREE.Group(), lean = new THREE.Group(), body = new THREE.Group(), steer = new THREE.Group(), man = new THREE.Group(), rear = new THREE.Group(), front = new THREE.Group(), tinted: THREE.BufferGeometry[] = [], offset = new Map<THREE.BufferGeometry, number>()
  group.add(lean); lean.add(body, rear); body.add(steer, man); steer.position.set(...HEAD as [number, number, number]); man.position.set(...HIPS as [number, number, number])
  rear.position.set(0, WHEEL.rear, WHEEL.radius); front.position.set(0, WHEEL.front - HEAD[1], WHEEL.radius - HEAD[2]); steer.add(front)
  const part = (g: THREE.BufferGeometry, into: THREE.Object3D, tint = false) => { const m = new THREE.Mesh(g, mat); into.add(m); if (tint) { tinted.push(g); offset.set(g, into === steer ? HEAD[1] : 0) } return m }
  part(painted(), body, true); part(chassis(), body); part(windscreen(), body); part(fork(), steer); part(mudguard(), steer, true);  part(wheel(0.18, [44, 44, 48]), rear); part(wheel(0.12, [44, 44, 48]), front)
  const kid = rider(), arms = kid.arms.map(a => { const g = new THREE.Group(); g.position.set(...a.at as [number, number, number]); man.add(g); part(a.geometry, g); return g }); part(kid.body, man)
  // The same parts again for the shadow map; matrices are copied in pose().
  const shadow = new THREE.Group(), pairs: [THREE.Mesh, THREE.Mesh][] = []; group.traverse(o => { if (o instanceof THREE.Mesh) { const m = new THREE.Mesh(o.geometry, depth); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; shadow.add(m); pairs.push([o, m]) } })
  let air = 0, side = 0, turn = 0, spin = 0, swing = 0
  const fly = { on: false, v: new THREE.Vector3(), w: new THREE.Vector3() }, q = new THREE.Quaternion(), axis = new THREE.Vector3()
  let sweep: { c: number[]; at: number; rate: number } | null = null
  function cover(dt: number) {
    if (!sweep) return
    sweep.at = sweep.rate === Infinity ? 1 : Math.min(1, sweep.at + dt * sweep.rate); const edge = 1.25 - 2.5 * sweep.at
    for (const g of tinted) { const a = g.getAttribute('color') as THREE.BufferAttribute, p = g.getAttribute('position'), y0 = offset.get(g)!; for (let k = 0; k < a.count; k++) if (p.getY(k) + y0 >= edge || sweep.at === 1) a.setXYZ(k, sweep.c[0], sweep.c[1], sweep.c[2]); a.needsUpdate = true }
    if (sweep.at === 1) sweep = null
  }
  const api = {
    /** Something strapped on behind the rider. */
    load(g: THREE.BufferGeometry) { const m = part(g, body), s = new THREE.Mesh(g, depth); m.position.set(0, -0.76, 1.0); s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; shadow.add(s); pairs.push([m, s]); m.visible = false; return m },
    group, shadow, lean, body, man, steer, arms,
    colour,
    /** New paint; with `seconds` it runs over the bike from front to back. */
    paint(c: string, seconds = 0) {
      api.colour = c; const q = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); sweep = { c: [q.r, q.g, q.b], at: 0, rate: seconds ? 1 / seconds : Infinity }; cover(0)
    },
    /** The right arm throws. */
    swing() { swing = 1 },
    /** The rider leaves the bike with this velocity and tumbles until `sit`. */
    fling(x: number, y: number, z: number) { if (fly.on) return; fly.on = true; group.parent!.attach(man); fly.v.set(x, y, z); fly.w.set(-y, x, 0).multiplyScalar(0.75).add(axis.set(0, 0, 2)) },
    sit() { if (!fly.on) return; fly.on = false; body.add(man); man.quaternion.identity() },
    tumble(dt: number, w: World) {
      if (!fly.on || dt <= 0) return
      const p = man.position, x = p.x + fly.v.x * dt, y = p.y + fly.v.y * dt
      if (w.solid(x, y)) { fly.v.x *= -0.25; fly.v.y *= -0.25; fly.w.multiplyScalar(0.5) } else { p.x = x; p.y = y }
      fly.v.z -= 13 * dt; p.z += fly.v.z * dt; const f = w.floor(p.x, p.y) + 0.24
      if (p.z < f) { p.z = f; fly.v.z = Math.abs(fly.v.z) * 0.32; const k = Math.exp(-dt * 14); fly.v.x *= 0.6 + 0.4 * k; fly.v.y *= 0.6 + 0.4 * k; fly.w.multiplyScalar(0.72) }
      const a = fly.w.length(); if (a > 0.01) man.quaternion.premultiply(q.setFromAxisAngle(axis.copy(fly.w).divideScalar(a), a * dt))
    },
    /** `slope`: climb of the ground under the wheels, radians; `steerTo`: -1 to 1, left positive. */
    pose(b: Bike, dt: number, slope = 0, steerTo = 0) {
      const ease = (t: number) => 1 - Math.exp(-dt / t)
      air += ((b.airborne ? 1 : 0) - air) * ease(0.06); side += (b.lean * 0.16 - side) * ease(0.12); turn += (clamp(steerTo * 0.34 / (1 + Math.abs(b.vf) * 0.16) + (b.sliding ? Math.atan2(b.vs, Math.max(4, b.vf)) * 0.6 : 0), -0.5, 0.5) - turn) * ease(0.08)
      cover(dt); spin -= b.vf * dt / WHEEL.radius
      group.position.set(b.x, b.y, b.z); group.rotation.set(0, 0, b.heading)
      lean.rotation.set(slope * (1 - air) + b.pitch * air, -b.lean, 0, 'YXZ'); lean.position.z = b.thrown > 0 ? 0.12 * Math.min(1, Math.abs(b.lean)) : 0
      body.rotation.x = b.pitch * (1 - air) * 0.75; body.position.z = -b.squash * 0.7
      steer.rotation.z = turn; rear.rotation.x = spin; front.rotation.x = spin
      // back for the first third, then a fast swing forward and down to the handlebar
      swing = Math.max(0, swing - dt / 0.42); const w = 1 - swing; arms[1].rotation.set(swing ? (w < 0.3 ? 2.3 * Math.sin(w / 0.3 * Math.PI / 2) : w < 0.62 ? 2.3 - 2.7 * ((w - 0.3) / 0.32) : -0.4 * (1 - (w - 0.62) / 0.38)) : 0, 0, swing ? -0.5 * Math.sin(w * Math.PI) : 0)
      if (!fly.on) {
      man.position.y = HIPS[1]; man.position.x = HIPS[0] - side * 0.75; man.position.z = HIPS[2] + air * 0.07 - Math.max(0, b.squash) * 0.35; man.rotation.set(-clamp(b.vf / 28, 0, 1) * 0.2 + b.pitch * -0.35 + air * 0.1, -side * 0.8, side * 0.5)
      }
      group.updateMatrixWorld(); if (fly.on) man.updateMatrixWorld(); for (const [a, m] of pairs) { m.matrixWorld.copy(a.matrixWorld); m.visible = a.visible }
    },
  }
  api.paint(colour); return api
}
export type BikeModel = ReturnType<typeof makeBike>
