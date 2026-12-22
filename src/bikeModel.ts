/** The older brother's bike, around 2002, and its rider. Local frame: x right, y forward, z up, origin on the ground. */
import type { Aim } from './sidearm'
import * as THREE from 'three'
import type { Bike } from './bike'
import { clamp } from './frame'
import { type Dye, Human, type People } from './cast'
import { DECAL } from './decals'
import type { Uniforms } from './scene'
import { Builder } from './shapes'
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
  // the seat behind him has a round hole in it, as wide as a head: somebody has cut out the foam
  b.add(loft([[-0.93, 1.008, 0.070, 0.016], [-0.78, 0.990, 0.100, 0.026], [-0.63, 0.958, 0.105, 0.024]]), [34, 34, 38], MATTE).tube([0, -0.768, 0.985], [0, -0.775, 1.0195], 0.074, 0.074, [204, 180, 112], MATTE, 22).tube([0, -0.768, 1.0], [0, -0.775, 1.0215], 0.052, 0.052, [22, 20, 19], MATTE, 20)
  for (const [x, y, a] of [[0.070, -0.71, 0.7], [-0.072, -0.83, 0.5], [-0.066, -0.70, -0.8]]) b.put(new Builder().box([0, 0, 0], [0.045, 0.014, 0.002], [186, 190, 194], METAL), x, y, 1.012 - (y + 0.77) * 0.17, a)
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

/** Where the hips are when he sits on the bike. The left and right grips turn with the handlebars; the pegs do not. */
export const HIPS = [0, -0.37, 0.985]
const GRIPS = [-1, 1].map(s => new THREE.Vector3(s * 0.30, 0.372 - HEAD[1], 0.975 - HEAD[2])), PEGS = [-1, 1].map(s => new THREE.Vector3(s * 0.205, -0.29, 0.43))
/** What Domel looks like: the colours on top of his photograph. */
export const DOMEL: Dye = { hair: [118, 84, 64] }

/** The bike and Domel. `people`: where his body comes from. */
export function makeBike(colour: string, mat: THREE.Material, depth: THREE.Material, shared: Uniforms, people: People) {
  const group = new THREE.Group(), lean = new THREE.Group(), body = new THREE.Group(), steer = new THREE.Group(), man = new THREE.Group(), rear = new THREE.Group(), front = new THREE.Group(), tinted: THREE.BufferGeometry[] = [], offset = new Map<THREE.BufferGeometry, number>()
  group.add(lean); lean.add(body, rear); body.add(steer, man); steer.position.set(...HEAD as [number, number, number]); man.position.set(...HIPS as [number, number, number])
  rear.position.set(0, WHEEL.rear, WHEEL.radius); front.position.set(0, WHEEL.front - HEAD[1], WHEEL.radius - HEAD[2]); steer.add(front)
  const part = (g: THREE.BufferGeometry, into: THREE.Object3D, tint = false) => { const m = new THREE.Mesh(g, mat); into.add(m); if (tint) { tinted.push(g); offset.set(g, into === steer ? HEAD[1] : 0) } return m }
  part(painted(), body, true); part(chassis(), body); part(windscreen(), body); part(fork(), steer); part(mudguard(), steer, true);  part(wheel(0.18, [44, 44, 48]), rear); part(wheel(0.12, [44, 44, 48]), front)
  const kid = new Human(shared).dress(people.domel, DOMEL); kid.detail(0); man.add(kid.group)
  // The same parts again for the shadow map; matrices are copied in pose().
  const shadow = new THREE.Group(), pairs: [THREE.Mesh, THREE.Mesh][] = []; group.traverse(o => { if (o instanceof THREE.Mesh && o.parent !== kid.group) { const m = new THREE.Mesh(o.geometry, depth); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; shadow.add(m); pairs.push([o, m]) } }); shadow.add(kid.shadow)
  let air = 0, side = 0, turn = 0, spin = 0, swing = 0, hands = 0, clock = 0; const back = new THREE.Matrix4(), hold = [new THREE.Vector3(), new THREE.Vector3()], rest = [new THREE.Vector3(), new THREE.Vector3()]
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
    load(g: THREE.BufferGeometry, y = -0.76, z = 1.0) { const m = part(g, body), s = new THREE.Mesh(g, depth); m.position.set(0, y, z); s.matrixAutoUpdate = s.matrixWorldAutoUpdate = false; shadow.add(s); pairs.push([m, s]); m.visible = false; return m },
    group, shadow, lean, body, man, steer, kid, /** his right arm with the pistol */ aim: undefined as Aim | undefined,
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
    /** `slope`: climb of the ground under the wheels, radians; `steerTo`: -1 to 1, left positive; `free`: 0 to 1, hands off the bars; `look`: a turn of the head. */
    pose(b: Bike, dt: number, slope = 0, steerTo = 0, free = 0, look = 0) {
      const ease = (t: number) => 1 - Math.exp(-dt / t)
      air += ((b.airborne ? 1 : 0) - air) * ease(0.06); side += (b.lean * 0.16 - side) * ease(0.12); turn += (clamp(steerTo * 0.34 / (1 + Math.abs(b.vf) * 0.16) + (b.sliding ? Math.atan2(b.vs, Math.max(4, b.vf)) * 0.6 : 0), -0.5, 0.5) - turn) * ease(0.08)
      cover(dt); spin -= b.vf * dt / WHEEL.radius
      group.position.set(b.x, b.y, b.z); group.rotation.set(0, 0, b.heading)
      lean.rotation.set(slope * (1 - air) + b.pitch * air, -b.lean, 0, 'YXZ'); lean.position.z = b.thrown > 0 ? 0.12 * Math.min(1, Math.abs(b.lean)) : 0
      body.rotation.x = b.pitch * (1 - air) * 0.75; body.position.z = -b.squash * 0.7
      steer.rotation.z = turn; rear.rotation.x = spin; front.rotation.x = spin
      swing = Math.max(0, swing - dt / 0.42); hands += (free - hands) * ease(0.07); clock += dt
      if (!fly.on) {
      man.position.y = HIPS[1]; man.position.x = HIPS[0] - side * 0.75; man.position.z = HIPS[2] + air * 0.07 - Math.max(0, b.squash) * 0.35; man.rotation.set(b.pitch * -0.35 + air * 0.1, -side * 0.8, side * 0.5)
      }
      group.updateMatrixWorld(); if (fly.on) man.updateMatrixWorld(); kid.live(dt)
      if (fly.on) kid.rig.tumble(clock, dt)
      else {
        back.copy(man.matrixWorld).invert(); GRIPS.forEach((g, k) => hold[k].copy(g).applyMatrix4(steer.matrixWorld).applyMatrix4(back)); PEGS.forEach((g, k) => rest[k].copy(g).applyMatrix4(body.matrixWorld).applyMatrix4(back))
        kid.rig.ride({ hold, rest, tuck: clamp(b.vf / 24, 0, 1), side: side * 2.2, look: clamp(turn * 1.3 + side * 1.6, -0.7, 0.7) + look, air, swing, free: hands, t: clock, aim: api.aim }, dt)
      }
      kid.done(); for (const [a, m] of pairs) { m.matrixWorld.copy(a.matrixWorld); m.visible = a.visible }
    },
  }
  api.paint(colour); return api
}
export type BikeModel = ReturnType<typeof makeBike>
