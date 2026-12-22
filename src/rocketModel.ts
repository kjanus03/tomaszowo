/** The rocket under the slab: a hundred and twenty washing machines, garage doors for fins, the windows of a bus, and on top a hat like the one of the gnome. The shaft, the slab, what falls off, and the light it gives. The rules are in `rocket.ts`. */
import * as THREE from 'three'
import { makeDots } from './effects'
import { clamp, smooth } from './frame'
import { EMBER, type Juice, Particles, SMOKE, TRAIL } from './juice'
import { DEEP, type Piece, type Rocket, TALL } from './rocket'
import { material, type Uniforms } from './scene'
import { FIRE, FIRE_VS } from './shaders'
import { Builder } from './shapes'
import { roundSticker, stick } from './stickers'
import { rng } from './textures'

const M = [0, 0.3, -1, 0], PAINT = [1, 0, 0, 0], STEEL = [0, 2.0, -1, 0], GLASS = [2, 0, 0, 0], LAMP = (k: number) => [10, k, 0, 0]
const WHITE = [226, 226, 220], DARK = [34, 34, 38], CHROME = [186, 190, 194], COPPER = [176, 104, 62], GREEN = [58, 104, 76], RED = [186, 30, 28], YELLOW = [236, 196, 40], CONCRETE = [152, 148, 140]
const R = 2.25, STAGE = 9.3, CABIN = 18.4, HAT = 22.2
const ringAt = (a: number, r: number, z: number) => [Math.cos(a) * r, Math.sin(a) * r, z]

/** One washing machine, its door toward -y, its middle at 0; `k` how big. */
export function washer(b: Builder, k = 1, col = WHITE) {
  b.box([0, 0, 0], [0.30 * k, 0.26 * k, 0.43 * k], col, PAINT).tube([0, -0.262 * k, -0.06 * k], [0, -0.30 * k, -0.06 * k], 0.20 * k, 0.185 * k, CHROME, STEEL, 16).tube([0, -0.298 * k, -0.06 * k], [0, -0.312 * k, -0.06 * k], 0.145 * k, 0.11 * k, [40, 52, 62], GLASS, 14)
  return b.box([-0.06 * k, -0.263 * k, 0.335 * k], [0.19 * k, 0.006 * k, 0.045 * k], [70, 74, 80], M).tube([0.20 * k, -0.262 * k, 0.335 * k], [0.20 * k, -0.29 * k, 0.335 * k], 0.036 * k, 0.03 * k, DARK, M, 10)
}
export function rocketGeometry() {
  const b = new Builder(), r = rng(77), any = (a: number, c: number) => a + (c - a) * r(), tint = (c: number[], k: number) => c.map(q => Math.min(255, q * k))
  // five kegs for engines, and the first stage: twelve round, ten high
  for (let k = 0; k < 5; k++) { const [x, y] = k ? ringAt(k * Math.PI / 2, 1.15, 0) : [0, 0]; b.tube([x, y, 1.5], [x, y, 0.75], 0.34, 0.40, tint(CHROME, 0.8), STEEL, 14, false).tube([x, y, 0.8], [x, y, 0.0], 0.34, 0.72, COPPER, STEEL, 18, false).tube([x, y, 0.02], [x, y, 0.0], 0.72, 0.68, DARK, STEEL, 18, false) }
  b.tube([0, 0, 1.0], [0, 0, STAGE], R - 0.28, R - 0.28, [70, 72, 76], STEEL, 24)
  const old = [WHITE, WHITE, WHITE, [236, 232, 214], [214, 220, 226], [232, 214, 168], [150, 176, 196], [196, 120, 74]]
  for (let row = 0; row < 9; row++) for (let k = 0; k < 12; k++) { const a = (k + (row % 2) * 0.5) / 12 * 2 * Math.PI, w = washer(new Builder(), 1, tint(old[Math.floor(r() * old.length)], any(0.86, 1.04))), [x, y] = ringAt(a, R - 0.08, 0); for (const v of w.v) v[0] *= 1.86; b.put(w, x, y, 1.45 + row * 0.885, a + Math.PI / 2 + any(-0.03, 0.03)) }
  const band = (z: number, h: number, q: number) => { for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * Math.PI, c = (k + 1) / 24 * 2 * Math.PI, d = 0.13; b.quad([ringAt(a, q, z), ringAt(c, q, z), ringAt(c + d, q, z + h), ringAt(a + d, q, z + h)], k % 2 ? YELLOW : DARK, PAINT) } b.tube([0, 0, z + h], [0, 0, z + h + 0.05], q, q - 0.1, DARK, STEEL, 24, false) }
  band(STAGE - 0.05, 0.62, R + 0.06)
  // the second stage is whatever sheet metal there was
  const scrap = [GREEN, GREEN, [150, 52, 36], [34, 78, 148], [206, 198, 170], [120, 124, 128], [172, 142, 60], [196, 190, 180], [88, 60, 44]], S2 = STAGE + 0.6; b.tube([0, 0, S2], [0, 0, CABIN], R - 0.06, R - 0.06, [92, 94, 98], STEEL, 28, false)
  for (let row = 0; row < 7; row++) for (let k = 0; k < 9; k++) { const h = (CABIN - S2) / 7, a0 = (k + row * 0.37) / 9 * 2 * Math.PI, a1 = a0 + 2 * Math.PI / 9 * any(0.93, 1.02), q = R + any(-0.02, 0.05), z0 = S2 + row * h + any(0, 0.04), z1 = z0 + h * any(0.92, 1.0), c = tint(scrap[Math.floor(r() * scrap.length)], any(0.8, 1.1)), n = 3; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, e = a0 + (a1 - a0) * (i + 1) / n; b.quad([ringAt(a, q, z0), ringAt(e, q, z0), ringAt(e, q, z1), ringAt(a, q, z1)], c, r() < 0.5 ? PAINT : M) } for (const [a, z] of [[a0 + 0.05, z0 + 0.1], [a1 - 0.05, z0 + 0.1], [a0 + 0.05, z1 - 0.1], [a1 - 0.05, z1 - 0.1]]) b.ball(ringAt(a, q, z), [0.035, 0.035, 0.035], [60, 60, 62], STEEL, 5) }
  for (const turn of [-Math.PI / 2, Math.PI / 2]) roundSticker(b, 'moon', 7.6, (u, v) => { const a = turn - v / R, n = ringAt(a, 1, 0); return [ringAt(a, R + 0.09, (S2 + CABIN) / 2 + u), n] }, 20)
  // the cabin: windows of a bus, one of them with a curtain; a periscope; a house for one pigeon
  b.tube([0, 0, CABIN], [0, 0, HAT], R, R - 0.12, [214, 206, 186], PAINT, 28, false); band(CABIN - 0.02, 0.34, R + 0.05); b.tube([0, 0, CABIN + 0.6], [0, 0, CABIN + 0.75], R + 0.02, R + 0.02, RED, PAINT, 28, false)
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI + 0.2, w = 0.21, z0 = CABIN + 1.45, z1 = CABIN + 2.5, q = R + 0.02, f = (d: number, z: number, o = 0) => ringAt(a + d, q + o, z); b.quad([f(-w - 0.03, z0 - 0.07), f(w + 0.03, z0 - 0.07), f(w + 0.03, z1 + 0.07), f(-w - 0.03, z1 + 0.07)], DARK, PAINT).quad([f(-w, z0, 0.03), f(w, z0, 0.03), f(w, z1, 0.03), f(-w, z1, 0.03)], k === 3 ? [190, 70, 60] : [255, 206, 120], LAMP(k === 3 ? 0.35 : 0.95)); if (k === 3) for (let i = 0; i < 5; i++) b.quad([f(-w + i * 0.084, z0, 0.045), f(-w + i * 0.084 + 0.05, z0, 0.045), f(-w + i * 0.084 + 0.05, z1, 0.045), f(-w + i * 0.084, z1, 0.045)], [236, 226, 206], M) }
  roundSticker(b, 'eye', 2.3, (u, v) => { const a = -Math.PI / 2 + 0.95 + u / R, n = ringAt(a, 1, 0); return [ringAt(a, R + 0.06, CABIN + 3.2 + v), n] })
  { const p = ringAt(2.4, R, CABIN + 2.9), q = ringAt(2.4, R + 0.55, CABIN + 3.0); b.tube(p, q, 0.09, 0.09, [70, 80, 60], STEEL, 10).tube(q, [q[0], q[1], CABIN + 4.1], 0.09, 0.09, [70, 80, 60], STEEL, 10).box([q[0] * 1.03, q[1] * 1.03, CABIN + 4.15], [0.16, 0.16, 0.11], [70, 80, 60], STEEL) }
  { const p = ringAt(-0.3, R + 0.24, CABIN + 1.0); b.box(p, [0.24, 0.24, 0.24], [146, 106, 64], M).box([p[0], p[1], p[2] + 0.28], [0.3, 0.3, 0.04], RED, PAINT).tube([p[0] + 0.23, p[1] - 0.07, p[2]], [p[0] + 0.25, p[1] - 0.075, p[2]], 0.09, 0.09, DARK, M, 12) }
  for (const [a, z, k] of [[1.1, CABIN + 0.95, 1], [-2.2, STAGE + 5.8, 0.8], [4.4, STAGE + 3.1, 0.7]]) dish(b, a, z, k)
  // the hat, a little crooked, with a band of fleece
  b.add(new THREE.TorusGeometry(R + 0.02, 0.27, 10, 30).translate(0, 0, HAT), [240, 238, 230], M); const lean = (z: number) => 0.55 * Math.max(0, (z - 24.5) / 3) ** 2; let was = [R - 0.05, HAT]; for (const [q, z] of [[1.95, 23.1], [1.55, 24.1], [1.12, 25.1], [0.68, 26.0], [0.32, 26.8], [0.07, TALL]]) { b.tube([lean(was[1]), 0, was[1]], [lean(z), 0, z], was[0], q, RED, PAINT, 26, false); was = [q, z] } b.ball([lean(TALL) + 0.02, 0, TALL + 0.1], [0.24, 0.24, 0.24], [255, 60, 40], LAMP(2.2), 14)
  // four garage doors; one of them is well known
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (u: number, z: number, o: number) => [c * u - s * o, s * u + c * o, z], col = tint(k === 1 ? [150, 60, 40] : GREEN, any(0.85, 1.05)), pts = [[R - 0.2, 0.5], [5.0, -0.0], [5.0, 3.4], [R - 0.2, 7.2]]; for (const o of [-0.07, 0.07]) b.quad((o < 0 ? pts : [...pts].reverse()).map(([u, z]) => P(u, z, o)), col, PAINT); for (let i = 0; i < 4; i++) { const p = pts[i], q = pts[(i + 1) % 4]; b.quad([P(p[0], p[1], -0.07), P(p[0], p[1], 0.07), P(q[0], q[1], 0.07), P(q[0], q[1], -0.07)], DARK, PAINT) } for (let i = 1; i < 6; i++) for (const o of [-0.075, 0.075]) { const u = R + i * 0.44, top = 7.2 - (u - R + 0.2) / (5.2 - R) * 3.8, w = 0.035; b.quad(((q: number[][]) => o < 0 ? q : q.reverse())([P(u - w, 0.5, o), P(u + w, 0.5, o), P(u + w, top - 0.2, o), P(u - w, top - 0.2, o)]), tint(col, 0.72), PAINT) } if (k === 0) { stick(b, 'n14', [P(2.9, 1.5, -0.085), P(4.3, 1.5, -0.085), P(4.3, 2.6, -0.085), P(2.9, 2.6, -0.085)]); stick(b, 'n14', [P(4.3, 1.5, 0.085), P(2.9, 1.5, 0.085), P(2.9, 2.6, 0.085), P(4.3, 2.6, 0.085)]) } }
  return b.build()
}
function dish(b: Builder, a: number, z: number, k: number) { const c = Math.cos(a), s = Math.sin(a), q = R + 0.1, d = new Builder(), N = 16, at = (r: number, i: number) => { const t = i / N * 6.2832; return [q + 0.35 * k + r * r * 0.5 / k, Math.cos(t) * r, z + Math.sin(t) * r] }; for (let i = 0; i < 4; i++) for (let j = 0; j < N; j++) d.quad([at(i * 0.24 * k, j), at((i + 1) * 0.24 * k, j), at((i + 1) * 0.24 * k, j + 1), at(i * 0.24 * k, j + 1)], [222, 222, 218], PAINT); d.tube([q - 0.2, 0, z], [q + 0.36 * k, 0, z], 0.06, 0.06, DARK, STEEL, 8).tube([q + 0.36 * k, 0, z], [q + 1.0 * k, 0, z], 0.015, 0.015, DARK, STEEL, 5).ball([q + 1.0 * k, 0, z], [0.07, 0.07, 0.07], DARK, STEEL, 8); for (const v of d.v) { const [x, y] = v, [n, m] = [v[3], v[4]]; v[0] = x * c - y * s; v[1] = x * s + y * c; v[3] = n * c - m * s; v[4] = n * s + m * c } b.put(d) }

/** The shaft: concrete, red lamps every five metres, a ladder, black and yellow round the edge. 0 is the ground. */
export function shaftGeometry(h: number) {
  const b = new Builder(), N = 6; for (let j = 0; j < N; j++) { const z1 = -DEEP * j / N, z0 = -DEEP * (j + 1) / N, c = CONCRETE.map(q => q * (0.85 - 0.62 * j / N)); for (const [p, q] of [[[-h, -h], [-h, h]], [[-h, h], [h, h]], [[h, h], [h, -h]], [[h, -h], [-h, -h]]]) { b.quad([[...p, z0], [...q, z0], [...q, z1], [...p, z1]], c, M); const m = [(p[0] + q[0]) / 2 * 0.985, (p[1] + q[1]) / 2 * 0.985]; for (const k of [-0.6, 0.6]) b.ball([m[0] + (q[0] - p[0]) / 2 * k, m[1] + (q[1] - p[1]) / 2 * k, z1 - 1.6], [0.16, 0.16, 0.16], [255, 40, 26], LAMP(1.8), 8) } }
  for (const x of [-0.25, 0.25]) b.tube([x, h - 0.12, -DEEP], [x, h - 0.12, 0.7], 0.03, 0.03, YELLOW, PAINT, 6); for (let z = -DEEP + 0.3; z < 0.5; z += 0.36) b.tube([-0.25, h - 0.12, z], [0.25, h - 0.12, z], 0.018, 0.018, YELLOW, PAINT, 5)
  for (let k = 0; k < 24; k++) { const a = -h + k * h / 12, c = a + h / 12, col = k % 2 ? YELLOW : DARK, w = 0.34, e = 0.05; for (const s of [-1, 1]) { b.quad(((q: number[][]) => s < 0 ? q : q.reverse())([[a, s * (h + w), e], [c, s * (h + w), e], [c, s * h, e], [a, s * h, e]]), col, PAINT).quad(((q: number[][]) => s > 0 ? q : q.reverse())([[s * (h + w), a, e], [s * (h + w), c, e], [s * h, c, e], [s * h, a, e]]), col, PAINT) } }
  return b.build()
}
/** Half of the slab, on the side `s`: old concrete with weeds in the joints, and on one of them a pipe and a sign. */
export function slabGeometry(h: number, s: -1 | 1) {
  const b = new Builder(), r = rng(s + 5), w = h + 0.42; b.box([s * w / 2, 0, 0.07], [w / 2, w, 0.05], CONCRETE, M); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const k = 0.88 + 0.2 * r(); b.box([s * (w * (i + 0.5) / 2), -w + (j + 0.5) * w / 2, 0.122], [w / 4 - 0.05, w / 4 - 0.05, 0.004], CONCRETE.map(q => q * k), M) }
  for (let k = 0; k < 26; k++) { const x = s * w * Math.round(r() * 2) / 2 * 0.985, y = (r() * 2 - 1) * w; for (let i = 0; i < 4; i++) { const a = r() * 6.28, l = 0.10 + 0.14 * r(); b.tube([x, y, 0.1], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, 0.1 + l], 0.010, 0.002, [82 + 40 * r(), 112 + 30 * r(), 44], M, 4, false) } }
  if (s < 0) { b.tube([-w + 0.8, -w + 0.9, 0.1], [-w + 0.8, -w + 0.9, 1.25], 0.09, 0.09, [120, 116, 108], M, 12).tube([-w + 0.8, -w + 0.9, 1.22], [-w + 0.8, -w + 0.9, 1.34], 0.19, 0.03, [96, 92, 86], M, 12).tube([-w + 2.0, -w + 0.5, 0.1], [-w + 2.0, -w + 0.5, 1.3], 0.03, 0.03, [110, 80, 50], M, 6).tube([-w + 3.4, -w + 0.5, 0.1], [-w + 3.4, -w + 0.5, 1.3], 0.03, 0.03, [110, 80, 50], M, 6); const y = -w + 0.46; stick(b, 'cess', [[-w + 1.8, y, 0.92], [-w + 3.6, y, 0.92], [-w + 3.6, y, 1.31], [-w + 1.8, y, 1.31]]); b.quad([[-w + 3.6, y + 0.02, 0.92], [-w + 1.8, y + 0.02, 0.92], [-w + 1.8, y + 0.02, 1.31], [-w + 3.6, y + 0.02, 1.31]], [140, 124, 96], M) }
  return b.build()
}
/** What falls off: larger than it should be, so that it can be seen. */
export function pieceGeometry(kind: Piece) {
  const b = new Builder(); if (kind === 'wash') return washer(b, 2.5).tube([0.3, 0.6, -0.6], [0.9, 1.5, -1.0], 0.06, 0.06, [120, 122, 126], M, 8).build()
  if (kind === 'dish') { dish(b, 0, 0, 1.5); for (const v of b.v) v[0] -= R + 0.4; return b.build() }
  const N = 18, at = (k: number, q: number, z: number) => { const a = k / N * 6.2832; return [Math.sign(Math.cos(a)) * 0.55 + Math.cos(a) * 0.5 * q, Math.sin(a) * 0.52 * q, z] }; for (let k = 0; k < N; k++) for (const [q0, z0, q1, z1, c] of [[0.72, -0.4, 1, 0.35, 236], [1, 0.35, 1.12, 0.37, 244], [0.66, -0.34, 0.95, 0.35, 206]]) b.quad([at(k, q0, z0), at(k + 1, q0, z0), at(k + 1, q1, z1), at(k, q1, z1)], [c, c, c - 6], PAINT); return b.box([0, 0, -0.39], [0.85, 0.36, 0.02], [230, 230, 226], PAINT).tube([1.0, 0, 0.35], [1.0, 0, 0.62], 0.03, 0.03, CHROME, STEEL, 8).build()
}
/** Where a piece has come down: a ring of earth. */
export function craterGeometry() { const b = new Builder(), r = rng(9), N = 22; for (let k = 0; k < N; k++) { const a = k / N * 6.2832, d = 1.5 + 0.5 * r(), z = 0.2 + 0.35 * r(); b.ball([Math.cos(a) * d, Math.sin(a) * d, z * 0.3], [0.5, 0.42, z], [84 + 20 * r(), 66 + 14 * r(), 46], M, 7) } b.ball([0, 0, -0.32], [1.5, 1.5, 0.4], [44, 36, 28], M, 14); return b.build() }

const BIG = -9
export class RocketShow {
  private make: () => void; private body: THREE.Mesh[] = []; private shaft: THREE.Mesh | null = null; private slabs: THREE.Mesh[][]; private pieces: Record<Piece, THREE.Mesh[]> = { bath: [], dish: [], wash: [] }; private craters: THREE.Mesh[] = []; private flame: THREE.Mesh; private at = new THREE.Vector4(0, 0, 0, 0); private big = { value: BIG }
  private smoke = new Particles(900); private cloud: () => void; private puffs = 0; private last = 0; private base: THREE.Vector3[] | null = null; private up = new THREE.Vector3(0, 0, 1); private to = new THREE.Vector3(); private q = new THREE.Vector3()
  constructor(readonly rocket: Rocket, private shared: Uniforms, scene: THREE.Object3D, casters: THREE.Object3D, kit: THREE.Material, depth: THREE.Material, private juice: Juice, private ground: (x: number, y: number) => number) {
    const P = rocket.plan, a = P.a * Math.PI / 180, pair = (g: THREE.BufferGeometry) => ([[kit, scene], [depth, casters]] as const).map(([m, to]) => { const q = new THREE.Mesh(g, m); q.visible = false; to.add(q); return q }), lay = (q: THREE.Mesh) => { q.position.set(P.x, P.y, rocket.floor); q.rotation.z = a }
    // nobody needs a rocket until the gnome is touched
    this.make = () => { if (this.body.length) return; this.body = pair(rocketGeometry()); this.shaft = new THREE.Mesh(shaftGeometry(P.half), kit); this.shaft.visible = false; scene.add(this.shaft); lay(this.shaft); this.pieces = { bath: pair(pieceGeometry('bath')), dish: pair(pieceGeometry('dish')), wash: pair(pieceGeometry('wash')) }; const c = craterGeometry(); this.craters = [0, 1, 2].map(() => { const q = new THREE.Mesh(c, kit); q.visible = false; scene.add(q); return q }) }
    this.slabs = ([-1, 1] as const).map(s => pair(slabGeometry(P.half, s))); this.slabs.flat().forEach(lay)
    const cards = [2, 0].flatMap(k => [[-1, 0, k], [1, 0, k], [1, 1, k], [-1, 1, k]]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cards.flat(), 3)); g.setIndex([0, 4].flatMap(n => [n, n + 1, n + 2, n, n + 2, n + 3]))
    this.flame = new THREE.Mesh(g, material(shared, FIRE_VS, FIRE, { fire: { value: this.at }, big: this.big }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.flame.frustumCulled = false; this.flame.renderOrder = 8; this.flame.visible = false; scene.add(this.flame); this.cloud = makeDots(this.smoke, shared, scene)
  }
  /** Every frame. `eye`: where the camera is. */
  draw(t: number, dt: number, eye: THREE.Vector3) {
    const r = this.rocket, P = r.plan, a = P.a * Math.PI / 180, near = Math.hypot(eye.x - P.x, eye.y - P.y) < 260, stands = r.phase === 'open' || r.phase === 'ready' || r.phase === 'counts' || r.phase === 'flies'
    ;(this.shared.pit.value as THREE.Vector4).set(P.x, P.y, r.gap > 0 ? P.half : -1, a); if (r.phase !== 'shut') this.make(); if (this.shaft) this.shaft.visible = r.gap > 0
    this.slabs.forEach((pair, k) => { const s = (k ? 1 : -1) * r.gap * (P.half + 0.3); for (const m of pair) { m.visible = near; m.position.set(P.x + Math.cos(a) * s, P.y + Math.sin(a) * s, r.floor) } })
    const shake = r.phase === 'open' ? 0.02 : r.burning && r.t < 6 ? 0.05 : 0, far = Math.hypot(r.x - eye.x, r.y - eye.y, r.z - eye.z)
    for (const m of this.body) { m.visible = stands && far < 2600; m.position.set(r.x + shake * Math.sin(t * 61), r.y + shake * Math.sin(t * 53), r.z); m.quaternion.setFromUnitVectors(this.up, this.to.set(r.dir.x, r.dir.y, r.dir.z)).multiply(this.spin.setFromAxisAngle(this.up, a + 0.4)) }
    // pieces: one of each at most, and where it lies a hole
    for (const k of ['bath', 'dish', 'wash'] as const) { const d = r.drops.find(q => q.kind === k), lies = k === 'wash' && r.landed && !d, W = P.wash; for (const m of this.pieces[k]) { m.visible = !!d || lies; if (d) { m.position.set(d.x, d.y, d.z + 0.8); if (d.down) m.rotation.set(0.5, 0.35, 0.8); else m.rotation.set(d.turn, d.turn * 0.7, d.turn * 0.3) } else if (lies) { m.position.set(W.x, W.y, this.ground(W.x, W.y) + 0.8); m.rotation.set(0.5, 0.35, 0.8) } } const n = { bath: 0, dish: 1, wash: 2 }[k], c = this.craters[n]; if (!c) continue; c.visible = lies || !!d?.down; if (c.visible) c.position.set(d?.x ?? W.x, d?.y ?? W.y, this.ground(d?.x ?? W.x, d?.y ?? W.y)) }
    this.burn(t, dt); this.light(eye)
    this.smoke.step(dt, () => -99); this.cloud()
  }
  private spin = new THREE.Quaternion()
  private burn(t: number, dt: number) {
    const r = this.rocket, f = this.flame, d = r.dir, rnd = () => Math.random() - 0.5, p = this.smoke; f.visible = r.burning; if (!r.burning) { this.last = 0; for (const q of r.drops) if (!q.down && Math.random() < dt * 40) p.add(SMOKE, q.x, q.y, q.z + 0.8, 0, 0, 0.2, 5, 0.7); this.reek(dt); return }
    const on = smooth(0, 0.7, r.t), far = clamp((r.z - r.floor) / 500, 0, 1); this.big.value = BIG * on * (0.92 + 0.08 * Math.sin(t * 37)) * (1 - 0.35 * far); this.at.set(r.x - d.x * 0.6, r.y - d.y * 0.6, r.z + 0.7, 1.15 * on * (1 + 0.12 * Math.sin(t * 29)))
    // clouds that roll away over the ground, then a trail that stays in the sky and shows the way
    if (r.z - r.floor < 45) for (this.puffs += dt * 80 * on; this.puffs > 1; this.puffs--) { const a = Math.random() * 6.283, v = 7 + 15 * Math.random(); p.add(SMOKE, r.plan.x + Math.cos(a) * 2, r.plan.y + Math.sin(a) * 2, r.floor + 0.7 + Math.random(), Math.cos(a) * v, Math.sin(a) * v, 0.6 + 2.4 * Math.random(), 5 + 6 * Math.random(), 1.7 + 1.5 * Math.random()) }
    const run = Math.hypot(r.x - r.plan.x, r.y - r.plan.y) + r.z - r.floor; for (; this.last < run && run < 2400; this.last += 3.6) p.add(TRAIL, r.x - d.x * 9 + rnd() * 2, r.y - d.y * 9 + rnd() * 2, r.z - d.z * 9, rnd() * 1.2, rnd() * 1.2, -1.5, 60 + 25 * Math.random(), 3.4 + 2.0 * Math.random())
    if (r.t < 9) for (let k = 0; k < 3; k++) if (Math.random() < dt * 30) this.juice.particles.add(EMBER, r.x + rnd() * 3, r.y + rnd() * 3, r.z, rnd() * 14, rnd() * 14, 2 + Math.random() * 5, 1 + Math.random() * 1.6, 0.06)
    for (const q of r.drops) if (!q.down && Math.random() < dt * 60) p.add(SMOKE, q.x, q.y, q.z + 0.8, 0, 0, 0.2, 9, 0.9); this.reek(dt)
  }
  /** The washing machine smokes where it lies, so that it can be found. */
  private reek(dt: number) { const r = this.rocket, W = r.plan.wash; if (r.landed && this.smoking && Math.random() < dt * 5) this.smoke.add(TRAIL, W.x, W.y, this.ground(W.x, W.y) + 1.5, 0.7, 0.3, 12 + 5 * Math.random(), 24, 1.2) }
  /** until the end of the story */ smoking = false
  /** As long as it is low it is the sun: light and shadows come from it. */
  private light(eye: THREE.Vector3) {
    const S = this.shared, v = ['sunDir', 'sunCol', 'ambCol'].map(k => S[k].value as THREE.Vector3), g = this.rocket.glow, r = this.rocket; if (g <= 0) { if (this.base) { v.forEach((q, k) => q.copy(this.base![k])); this.base = null } return } this.base ??= v.map(q => q.clone())
    const d = this.q.set(r.x - eye.x, r.y - eye.y, r.z + 4 - eye.z), l = d.length(), k = g * clamp(1.25 - l / 900, 0.12, 1) * clamp(1.15 - (r.z - r.floor) / 420, 0.3, 1), f = 0.93 + 0.07 * Math.sin(r.t * 31) * Math.sin(r.t * 17); d.divideScalar(l || 1); d.z = Math.max(0.24, d.z); d.normalize(); v[0].copy(d); v[1].set(1.15, 0.52, 0.18).multiplyScalar(k * f).addScaledVector(this.base[1], 1 - k); v[2].copy(this.base[2]); v[2].x += 0.085 * k; v[2].y += 0.042 * k; v[2].z += 0.016 * k
  }
}
