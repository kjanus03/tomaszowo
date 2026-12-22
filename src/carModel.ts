/** The blue car: a Japanese hatchback of the late nineties with everything bolted on. Local frame: x right, y forward, z up, origin on the ground. */
import type { Aim } from './sidearm'
import * as THREE from 'three'
import type { Bike } from './bike'
import { clamp } from './frame'
import { DOMEL } from './bikeModel'
import { Human, type People } from './cast'
import type { Uniforms } from './scene'
import { Builder } from './shapes'
import { stick } from './stickers'

const MATTE = [0, 0.4, -1, 0], PAINT = [1, 0, 0, 0], GLASS = [2, 0, 0, 0], METAL = [0, 2.4, -1, 0], CLOTH = [0, 0, -1, 0]
const BLUE = [18, 66, 190], BLACK = [20, 21, 24], STEEL = [168, 170, 174], WHITE = [240, 241, 238], TINT = [16, 19, 24]
const FRONT = 1.28, REAR = -1.34, WHEEL = 0.3, ARCH = 0.362, HALF = 0.845, TRACK = 0.735
export type Look = { col: number[]; info: number[] }
const paint: Look = { col: BLUE, info: PAINT }, black: Look = { col: BLACK, info: MATTE }

/** A grid of points with smooth normals; every cell gets its own look, or stays open. */
export function skin(b: Builder, p: number[][][], look: (c: number[], i: number, j: number) => Look | null, flip = false) {
  const R = p.length, C = p[0].length, n = p.map(r => r.map(() => [0, 0, 0]))
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) {
    const a = p[i][j], d = p[i + 1][j + 1], e = p[i + 1][j], f = p[i][j + 1], u = [0, 1, 2].map(k => d[k] - a[k]), v = [0, 1, 2].map(k => f[k] - e[k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const q of [n[i][j], n[i + 1][j + 1], n[i + 1][j], n[i][j + 1]]) for (let k = 0; k < 3; k++) q[k] += flip ? -m[k] : m[k]
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], mid = [0, 1, 2].map(k => q.reduce((s, [a, c]) => s + p[a][c][k], 0) / 4), l = look(mid, i, j); if (!l) continue
    const at = b.v.length; for (const [a, c] of q) { const m = n[a][c], s = Math.hypot(...m) || 1; b.v.push([...p[a][c], m[0] / s, m[1] / s, m[2] / s, 0, 0, ...l.col.map(x => x / 255), 1, ...l.info]) } b.i.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
}
const along = (t: number[][], y: number) => { for (let k = 1; k < t.length; k++) if (y <= t[k][0]) { const [a, p] = t[k - 1], [c, q] = t[k]; return p + (q - p) * clamp((y - a) / (c - a), 0, 1) } return t[t.length - 1][1] }
/** height of the shoulder line, from tail to nose */
const TOP = [[-2.02, 0.88], [-1.74, 0.925], [-0.9, 0.93], [0.3, 0.915], [0.7, 0.895], [0.98, 0.865], [1.3, 0.82], [1.66, 0.755], [1.9, 0.7], [2.06, 0.655], [2.13, 0.625]]
const RISE = [0, 0.08, 0.2, 0.36, 0.5, 0.62, 0.74, 0.86, 0.95, 1], TUCK = [0.06, 0.02, 0, 0, 0.004, 0, 0.012, 0.022, 0.046, 0.085]

/** The right half of the outline from above, tail to nose, with the lower edge of the body at each place. */
function outline() {
  const p: { x: number; y: number; low: number; wheel: number }[] = [], end = (xs: number[], y: (k: number) => number, low: (k: number) => number) => xs.map(x => { const k = (1 - Math.min(1, x / HALF) ** 4) ** 0.25; return { x, y: y(k), low: low(k), wheel: 0 } })
  p.push(...end([0, 0.2, 0.28, 0.4, 0.55, 0.7, 0.79, 0.83, 0.842], k => -1.74 - 0.28 * k, () => 0.24))
  const side = (y: number, low = 0.19, wheel = 0) => p.push({ x: HALF + 0.02 * wheel, y, low, wheel }), arch = (c: number) => { side(c - ARCH - 0.001); for (let k = 0; k <= 16; k++) { const t = Math.PI * (1 - k / 16), z = Math.sin(t); side(c + Math.cos(t) * ARCH, WHEEL + z * ARCH, z) } side(c + ARCH + 0.001) }
  arch(REAR); for (const y of [-0.9, -0.66, -0.434, -0.42, -0.1, 0.2, 0.5, 0.64, 0.654, 0.8]) side(y); arch(FRONT)
  p.push(...end([0.842, 0.83, 0.79, 0.72, 0.62, 0.5, 0.36, 0.28, 0.15, 0], k => 1.66 + 0.47 * k, k => 0.19 - 0.04 * k)); return p
}

function shell() {
  const b = new Builder(), o = outline(), rows = o.map((q, i) => {
    const a = o[Math.max(0, i - 1)], c = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, nx = (c.y - a.y) / l, ny = -(c.x - a.x) / l, top = along(TOP, q.y)
    return RISE.map((t, j) => [Math.max(0, q.x - (q.x ? nx : 0) * TUCK[j] + (j < 5 ? 0 : -0.02 * q.wheel)), q.y - ny * TUCK[j], q.low + (top - q.low) * t])
  })
  const body = ([, y, z]: number[], i: number, j: number): Look => {
    const u = (o[i].x + o[i + 1].x) / 2, e = (o[i].y + o[i + 1].y) / 2, lamp = j > 4 && j < 8   // lamps follow the rows and columns of the sheet, so their edges are straight
    if (e > 1.75) { if (lamp) return u > 0.36 ? { col: u > 0.76 ? [255, 150, 40] : [232, 238, 246], info: [10, 0.62, 0, 0] } : black; if ((j === 2 || j === 1) && u < 0.5) return black }
    if (e < -1.8) { if (lamp && u > 0.4) return { col: j === 7 ? [226, 120, 30] : [190, 16, 14], info: [10, 0.5, 0, 0] }; if (j < 2 && u < 0.6) return black }
    if (z > 0.27 && (Math.abs(y - 0.647) < 0.006 || Math.abs(y + 0.427) < 0.006)) return black
    return z < 0.235 ? { col: BLUE.map(c => c * 0.55), info: PAINT } : paint
  }
  skin(b, rows, body); skin(b, rows.map(r => r.map(([x, y, z]) => [-x, y, z])), body, true)
  const across = [-1, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 1], deck = rows.map((r, i) => { const [x, y, z] = r[r.length - 1], h = 0.05 * Math.min(1, x / 0.5) * (o[i].y > 0.9 ? 1 : 0.4); return across.map(k => [x * k, y, z + h * (1 - k * k)]) })
  skin(b, deck, () => paint, true)
  // black inside of the wheel arches and a floor, so that nobody looks through the car
  b.box([0, -0.12, 0.45], [0.6, 1.78, 0.25], [12, 12, 13], MATTE); for (const y of [FRONT, REAR]) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(ARCH + 0.02, ARCH + 0.02, 0.24, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(s * 0.7, y, WHEEL), [10, 10, 11], MATTE)
  return b
}

/** z, front, back, half width of the cabin from the belt to the roof */
const CABIN = [[0.85, 1.04, -1.86, 0.79], [0.905, 0.95, -1.82, 0.765], [1.02, 0.75, -1.71, 0.728], [1.14, 0.53, -1.57, 0.684], [1.25, 0.31, -1.4, 0.635], [1.29, 0.2, -1.3, 0.608], [1.322, 0.08, -1.16, 0.56], [1.342, -0.12, -0.94, 0.44], [1.35, -0.4, -0.66, 0.2], [1.351, -0.52, -0.54, 0.01]]
function cabin() {
  const b = new Builder(), N = 48, turns = Array.from({ length: N + 1 }, (_, k) => k / N * Math.PI * 2), pow = (c: number) => Math.sign(c) * Math.abs(c) ** 0.4
  const p = CABIN.map(([z, f, r, w]) => turns.map(t => [w * pow(Math.cos(t)), (f + r) / 2 + (f - r) / 2 * pow(Math.sin(t)), z + (z > 1.3 ? 0 : 0)]))
  skin(b, p, ([x, y], i) => {
    const [, f, r, w] = CABIN[i].map((v, k) => (v + CABIN[i + 1][k]) / 2), u = Math.abs(x) / w, m = (f + r) / 2, h = (f - r) / 2, e = (y - m) / h
    if (i >= 5) return paint; if (i === 0) return black
    if (u > 0.8 && (e > 0.87 || e < -0.74)) return paint
    if (x < 0 && u > 0.8 && y > -0.34 && y < 0.62) return null   // his window is down
    if (u > 0.9 && Math.abs(y + 0.43 - (1.05 - CABIN[i][0]) * 0.25) < 0.055) return black
    return { col: TINT, info: GLASS }
  }, true)
  return b
}

function trim() {
  const b = new Builder()
  // wing on two posts, mirrors, scoop on the bonnet, exhaust like a drainpipe
  for (const s of [-1, 1]) { b.box([s * 0.46, -1.83, 1.03], [0.018, 0.07, 0.13], BLACK, PAINT); b.box([s * 0.74, -1.87, 1.19], [0.012, 0.15, 0.06], BLUE, PAINT) }
  b.add(new THREE.BoxGeometry(1.48, 0.24, 0.028, 1, 1, 1).rotateX(-0.12).translate(0, -1.87, 1.175), BLUE, PAINT)
  for (const s of [-1, 1]) b.ball([s * 0.865, 0.6, 0.985], [0.085, 0.06, 0.06], BLUE, PAINT, 12).tube([s * 0.865, 0.574, 0.985], [s * 0.865, 0.538, 0.985], 0.06, 0.056, BLACK, MATTE, 16, false).tube([s * 0.865, 0.54, 0.985], [s * 0.865, 0.536, 0.985], 0.049, 0.049, [170, 190, 205], GLASS, 16, false).tube([s * 0.76, 0.64, 0.93], [s * 0.83, 0.61, 0.97], 0.018, 0.014, BLACK, MATTE, 6)
  b.box([0.0, 1.3, 0.875], [0.2, 0.17, 0.022], BLUE, PAINT, 0.8).box([0.0, 1.468, 0.858], [0.17, 0.006, 0.013], [8, 8, 9], MATTE)
  b.tube([0.48, -1.72, 0.25], [0.48, -2.12, 0.27], 0.075, 0.082, STEEL, METAL, 18, false).tube([0.48, -1.9, 0.26], [0.48, -2.11, 0.27], 0.066, 0.072, [10, 10, 10], MATTE, 16)
  b.box([0, 2.09, 0.175], [0.6, 0.05, 0.012], BLACK, MATTE).tube([-0.3, -0.95, 1.33], [-0.34, -1.4, 1.62], 0.006, 0.003, BLACK, MATTE, 5)
  for (const s of [-1, 1]) b.box([s * 0.35, 2.075, 0.31], [0.07, 0.03, 0.045], [250, 226, 150], [10, 0.6, 0, 0]).box([s * 0.858, -0.29, 0.79], [0.008, 0.07, 0.016], BLACK, MATTE)
  b.box([0, 2.115, 0.56], [0.045, 0.01, 0.035], [208, 30, 24], PAINT); for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.5, 0.012, 0.012).rotateZ(-0.06).translate(s * 0.28 - 0.06, 0.97, 0.925), BLACK, MATTE)
  // stickers
  stick(b, 'plate', [[0.22, -2.032, 0.46], [-0.22, -2.032, 0.46], [-0.22, -2.032, 0.57], [0.22, -2.032, 0.57]].map(([x, y, z]) => [-x, y, z])); stick(b, 'plate', [[0.22, 2.142, 0.4], [-0.22, 2.142, 0.4], [-0.22, 2.136, 0.51], [0.22, 2.136, 0.51]])
  stick(b, 'honta', [[-0.2, -2.026, 0.68], [0.2, -2.026, 0.68], [0.2, -2.02, 0.77], [-0.2, -2.02, 0.77]])
  for (const s of [-1, 1]) { const on = (y0: number, y1: number, z0: number, z1: number, x = HALF + 0.004) => { const q = [[s * x, y0, z0], [s * x, y1, z0], [s * (x - 0.004), y1, z1], [s * (x - 0.004), y0, z1]]; return s > 0 ? q : [q[1], q[0], q[3], q[2]] }; stick(b, 'type', on(-0.36, 0.2, 0.42, 0.63)); stick(b, 'vteg', on(-0.95, -0.5, 0.3, 0.42)); stick(b, 'team', on(0.66, 0.88, 0.57, 0.64)) }
  stick(b, 'strip', [[0.63, 0.365, 1.232], [-0.63, 0.365, 1.232], [-0.6, 0.225, 1.297], [0.6, 0.225, 1.297]])
  // inside, seen through his open window: two seats, a dashboard, a wheel
  for (const x of [-0.36, 0.36]) b.box([x, -0.24, 0.42], [0.24, 0.25, 0.07], SEAT, CLOTH).box([x, -0.56, 0.74], [0.23, 0.07, 0.31], SEAT, CLOTH).box([x, -0.60, 1.09], [0.12, 0.045, 0.08], SEAT, CLOTH)
  b.box([0, -0.42, 0.872], [0.70, 1.22, 0.012], [22, 22, 25], MATTE).box([0, 0.62, 0.86], [0.7, 0.16, 0.07], [30, 30, 33], MATTE).add(new THREE.TorusGeometry(0.17, 0.016, 8, 26).rotateX(1.15).translate(...WHEEL_AT as [number, number, number]), [24, 24, 26], MATTE).tube(WHEEL_AT, [WHEEL_AT[0], WHEEL_AT[1] + 0.18, WHEEL_AT[2] - 0.08], 0.02, 0.03, [24, 24, 26], MATTE, 8)
  return b
}

/** White rims with five double spokes; the axle runs along x. */
function wheel() {
  const b = new Builder(), ring = (R: number, r: number, w: number, S = 30) => new THREE.TorusGeometry(R, r, 8, S).rotateY(Math.PI / 2).scale(w, 1, 1)
  b.add(ring(WHEEL - 0.04, 0.04, 2.4), [22, 22, 24], MATTE).tube([-0.095, 0, 0], [0.095, 0, 0], WHEEL - 0.05, WHEEL - 0.05, [30, 30, 33], MATTE, 24, false).tube([-0.02, 0, 0], [0.0, 0, 0], 0.15, 0.15, STEEL, METAL, 20)
  for (const s of [-1, 1]) { b.add(ring(WHEEL - 0.065, 0.013, 1.2).translate(s * 0.09, 0, 0), WHITE, PAINT).tube([s * 0.03, 0, 0], [s * 0.1, 0, 0], 0.045, 0.036, WHITE, PAINT, 12); for (let k = 0; k < 5; k++) for (const o of [-0.13, 0.13]) { const t = k / 5 * Math.PI * 2, e = t + o; b.tube([s * 0.085, Math.cos(t) * 0.03, Math.sin(t) * 0.03], [s * 0.088, Math.cos(e) * (WHEEL - 0.07), Math.sin(e) * (WHEEL - 0.07)], 0.017, 0.013, WHITE, PAINT, 6, false) } }
  return b.build()
}

const WHEEL_AT = [-0.36, 0.40, 0.92], SEAT = [58, 34, 38]
export function makeCar(mat: THREE.Material, depth: THREE.Material, shared: Uniforms, people: People) {
  const group = new THREE.Group(), shadow = new THREE.Group(), body = new THREE.Group(), pairs: [THREE.Mesh, THREE.Mesh][] = []; group.add(body); group.visible = shadow.visible = false
  const part = (g: THREE.BufferGeometry, into: THREE.Object3D) => { const m = new THREE.Mesh(g, mat), s = new THREE.Mesh(g, depth); s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; into.add(m); shadow.add(s); pairs.push([m, s]); return m }
  part(shell().put(cabin()).put(trim()).build(), body); const round = wheel(), wheels = ([[-1, FRONT], [1, FRONT], [-1, REAR], [1, REAR]] as const).map(([s, y]) => { const g = new THREE.Group(); g.position.set(s * TRACK, y, WHEEL); g.rotation.order = 'ZXY'; group.add(g); part(round, g); return g })
  // Domel drives with one hand, the other arm hangs over the door
  const kid = new Human(shared).dress(people.domel, DOMEL); kid.group.position.set(-0.36, -0.26, 0); body.add(kid.group); shadow.add(kid.shadow); const left = new THREE.Vector3(), right = new THREE.Vector3(), out = new THREE.Vector3()
  let spin = 0, turn = 0, roll = 0, squat = 0, pop = 1, clock = 0
  return {
    group, shadow, kid, /** his left arm with the pistol, out of the window */ aim: undefined as Aim | undefined,
    show(on: boolean) { kid.show(on); if (on && !group.visible) pop = 0; group.visible = shadow.visible = on },
    /** Stands still at a place, engine off. */
    park(x: number, y: number, z: number, heading: number) { pop = 1; kid.show(false); group.visible = shadow.visible = true; group.position.set(x, y, z); group.rotation.set(0, 0, heading); this.settle() },
    settle() { group.updateMatrixWorld(); for (const [a, m] of pairs) m.matrixWorld.copy(a.matrixWorld) },
    /** `slope` along and `bank` across the ground, radians; `steerTo`: -1 to 1, left positive. */
    pose(b: Bike, dt: number, slope = 0, bank = 0, steerTo = 0) {
      const ease = (t: number) => 1 - Math.exp(-dt / t), drift = b.sliding || Math.abs(b.vs) > 2 ? Math.atan2(b.vs, Math.max(5, b.vf)) * 0.8 : 0
      turn += (clamp(steerTo * 0.5 / (1 + Math.abs(b.vf) * 0.09) + drift, -0.62, 0.62) - turn) * ease(0.09); roll += (b.lean * Math.min(1, Math.abs(b.vf) / 9) * 0.075 - roll) * ease(0.11); squat += (b.pitch * 0.32 - squat) * ease(0.07); spin -= b.vf * dt / WHEEL
      pop = Math.min(1, pop + dt / 0.28); const k = 1 - (1 - pop) ** 2 * (1 - pop * 3.2) * 0.55; group.scale.set(1, 1, 1).multiplyScalar(pop < 1 ? k : 1)
      group.position.set(b.x, b.y, b.z); group.rotation.set(slope, bank, b.heading, 'ZXY'); body.rotation.set(squat, roll, 0); body.position.z = -b.squash * 0.5
      wheels.forEach((w, n) => { w.rotation.set(spin * (b.sliding && n > 1 ? 0.15 : 1), 0, n < 2 ? turn : 0); w.position.z = WHEEL + clamp(b.squash * 0.2, -0.02, 0.03) }); this.settle(); clock += dt; kid.live(dt)
      kid.rig.sit({ seat: 0.36, lean: -0.58 + b.accel * -0.006, turn: turn * 0.9 + roll * 2, nod: -0.05, knees: 0, apart: 0.05, sway: roll * 1.6 }, dt, (_, l, r) => { l.copy(left.set(-0.56, 0.36, 0.955 + 0.01 * Math.sin(clock * 7))); const a = 0.9 - turn * 1.6; r.copy(right.set(0.17 * Math.sin(a), 0.70 - 0.17 * Math.cos(a) * 0.41 - 0.02, 0.92 + 0.17 * Math.cos(a) * 0.91)); const m = this.aim; if (m?.k) l.lerp(out.set(-0.62 - Math.sin(m.yaw) * 0.3, 0.52 - 0.10 * m.kick, 1.10 + 0.09 * m.kick), m.k) }); if (this.aim?.k) kid.rig.point('L', (1.5708 + 0.4 * this.aim.kick) * this.aim.k, this.aim.yaw * this.aim.k); kid.done()
    },
  }
}
export type CarModel = ReturnType<typeof makeCar>
