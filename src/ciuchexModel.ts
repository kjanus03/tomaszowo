/** The yellow vans of Ciuchex, the couriers in yellow, and Ciuchex Soda painted on two gable walls. Van frame: x right, y forward, z up from the ground. */
import { J } from './rig'
import * as THREE from 'three'
import { type Couriers, VAN, type Van } from './ciuchex'
import { STUN } from './fight'
import { type Dye, Human, type People } from './cast'
import type { Uniforms } from './scene'
import { Builder, CLOTH } from './shapes'
import { stick } from './stickers'
import type { World } from './world'

const MATTE = [0, 0.4, -1, 0], PAINT = [1, 0, 0, 0], GLASS = [2, 0, 0, 0], METAL = [0, 2.4, -1, 0], LAMP = [10, 0.9, 0, 0]
const YELLOW = [242, 192, 20], DARK = [26, 27, 30], GREY = [70, 72, 76], STEEL = [170, 172, 176], TINT = [20, 24, 28], BOARD = [176, 140, 92], WOOD = [120, 82, 48]
const L = VAN.L, W = VAN.W - 0.03, FLOOR = 0.58, ROOF = 2.42, AXLE = 1.78, WHEEL = 0.36, DOOR = [-0.35, 1.0] as const

/** A flat sticker on a side of the van: `side` 1 right, -1 left; middle y, z, width; the height follows the picture. */
function side(b: Builder, name: Parameters<typeof stick>[1], s: number, x: number, y: number, z: number, w: number, h: number) { const a = y - s * w / 2, c = y + s * w / 2; stick(b, name, [[x, a, z - h / 2], [x, c, z - h / 2], [x, c, z + h / 2], [x, a, z + h / 2]]) }

function wheel(b: Builder, x: number, y: number) {
  const s = Math.sign(x); b.add(new THREE.TorusGeometry(WHEEL - 0.07, 0.075, 8, 22).rotateY(Math.PI / 2).scale(1.4, 1, 1).translate(x, y, WHEEL), [24, 24, 26], MATTE).tube([x - 0.11, y, WHEEL], [x + 0.11, y, WHEEL], WHEEL - 0.08, WHEEL - 0.08, [30, 30, 33], MATTE, 18, false)
  b.tube([x, y, WHEEL], [x + s * 0.115, y, WHEEL], 0.2, 0.17, STEEL, METAL, 16).tube([x + s * 0.11, y, WHEEL], [x + s * 0.125, y, WHEEL], 0.06, 0.05, GREY, METAL, 10)
}

/** A boxy van of the nineties: a tall cargo box, a short cab and a nose, painted yellow; `open` is the door that stands open. */
export function vanGeometry(open: Van['open']) {
  const b = new Builder(), cab = 1.0
  // cargo box: roof, floor, left side, right side with or without the doorway, back
  b.box([0, (cab - L) / 2, ROOF], [W, (cab + L) / 2, 0.03], YELLOW, PAINT).box([0, (cab - L) / 2, FLOOR], [W - 0.04, (cab + L) / 2, 0.025], [58, 52, 44], MATTE).box([-W, (cab - L) / 2, (FLOOR + ROOF) / 2], [0.025, (cab + L) / 2, (ROOF - FLOOR) / 2], YELLOW, PAINT)
  if (open === 'side') { const [a, c] = DOOR; b.box([W, (-L + a) / 2, (FLOOR + ROOF) / 2], [0.025, (a + L) / 2, (ROOF - FLOOR) / 2], YELLOW, PAINT).box([W, (a + c) / 2, ROOF - 0.14], [0.025, (c - a) / 2, 0.14], YELLOW, PAINT).box([W, (a + c) / 2, FLOOR + 0.03], [0.025, (c - a) / 2, 0.05], YELLOW, PAINT); b.box([W + 0.01, a, FLOOR + 0.06], [0.03, 0.02, 0.02], STEEL, METAL).box([W + 0.01, (a + c) / 2, ROOF - 0.26], [0.015, (c - a) / 2 + 0.05, 0.012], GREY, METAL) }
  else b.box([W, (cab - L) / 2, (FLOOR + ROOF) / 2], [0.025, (cab + L) / 2, (ROOF - FLOOR) / 2], YELLOW, PAINT)
  b.box([0, cab, (FLOOR + ROOF) / 2], [W - 0.03, 0.02, (ROOF - FLOOR) / 2], [96, 94, 88], MATTE)   // behind the seats
  /** A back door from its hinge, `dir` the way to the middle of the van. */
  const back = (dir: number) => { const q = new Builder(); q.box([dir * W / 2, -0.025, (FLOOR + ROOF) / 2], [W / 2 - 0.005, 0.025, (ROOF - FLOOR) / 2 - 0.03], YELLOW, PAINT).quad([[dir * 0.12, -0.056, 1.72], [dir * (W - 0.1), -0.056, 1.72], [dir * (W - 0.1), -0.056, 2.2], [dir * 0.12, -0.056, 2.2]], TINT, GLASS).box([dir * (W - 0.12), -0.07, 1.3], [0.05, 0.02, 0.015], STEEL, METAL); return q }
  if (open === 'back') b.put(back(1), -W, -L, 0, -1.745).put(back(-1), W, -L, 0, 1.745)
  else { b.put(back(1), -W, -L, 0).put(back(-1), W, -L, 0); stick(b, 'rear', [[-0.9, -L - 0.065, 1.0], [0.9, -L - 0.065, 1.0], [0.9, -L - 0.065, 1.355], [-0.9, -L - 0.065, 1.355]]) }
  // cab: lower body, the sides with their windows, a sloping windscreen, a short nose
  const top = 2.3, sill = 1.36, screen = [2.1, 1.86]
  b.box([0, (cab + 2.18) / 2, (FLOOR - 0.05 + sill) / 2], [W, (2.18 - cab) / 2, (sill - FLOOR + 0.05) / 2], YELLOW, PAINT).box([0, (cab + screen[1]) / 2, top], [W, (screen[1] - cab) / 2, 0.03], YELLOW, PAINT)
  for (const s of [-1, 1]) {
    b.quad([[s * W, cab, sill], [s * W, screen[0], sill], [s * W, screen[1], top], [s * W, cab, top]], YELLOW, PAINT).quad([[s * (W + 0.007), cab + 0.1, sill + 0.06], [s * (W + 0.007), screen[0] - 0.1, sill + 0.06], [s * (W + 0.007), screen[1] - 0.06, top - 0.06], [s * (W + 0.007), cab + 0.1, top - 0.06]], TINT, GLASS)
    b.tube([s * W, 1.85, 1.9], [s * (W + 0.22), 1.93, 1.92], 0.012, 0.012, DARK, MATTE, 5).box([s * (W + 0.25), 1.95, 1.86], [0.04, 0.02, 0.11], DARK, MATTE)   // mirrors
    b.box([s * (W - 0.2), L - 0.01, 0.98], [0.16, 0.03, 0.09], [236, 236, 222], LAMP).box([s * (W - 0.03), L - 0.01, 0.98], [0.03, 0.03, 0.08], [236, 140, 30], LAMP).box([s * (W - 0.12), -L - 0.04, 0.95], [0.08, 0.02, 0.16], [190, 20, 18], LAMP)
    b.box([s * (W + 0.01), cab + 0.25, 1.22], [0.02, 0.1, 0.012], DARK, MATTE)   // door handle
  }
  b.quad([[-W + 0.04, screen[0], sill], [W - 0.04, screen[0], sill], [W - 0.04, screen[1], top], [-W + 0.04, screen[1], top]], [40, 46, 52], GLASS)
  b.box([0, (2.18 + L) / 2, 0.83], [W, (L - 2.18) / 2, 0.3], YELLOW, PAINT).box([0, L - 0.01, 0.76], [W - 0.4, 0.012, 0.13], DARK, MATTE)   // nose and grille
  for (const y of [L + 0.03, -L - 0.03]) b.box([0, y, 0.48], [W + 0.03, 0.06, 0.09], GREY, MATTE)   // bumpers
  stick(b, 'vplate', [[0.27, L + 0.095, 0.43], [-0.27, L + 0.095, 0.43], [-0.27, L + 0.095, 0.55], [0.27, L + 0.095, 0.55]]); stick(b, 'vplate', [[-0.27, -L - 0.095, 0.43], [0.27, -L - 0.095, 0.43], [0.27, -L - 0.095, 0.55], [-0.27, -L - 0.095, 0.55]])
  b.box([0, 0, 0.42], [W - 0.12, L - 0.3, 0.16], [34, 34, 36], MATTE); for (const [x, y] of [[-1, AXLE], [1, AXLE], [-1, -AXLE], [1, -AXLE]]) { wheel(b, x * (W - 0.16), y); b.box([x * (W + 0.005), y, 0.86], [0.02, 0.5, 0.04], [40, 40, 42], MATTE) }
  // the logo on both sides, on the door that slid back over the right one
  side(b, 'ciuchex', -1, -W - 0.03, -0.9, 1.55, 3.4, 1.12); if (open !== 'side') side(b, 'ciuchex', 1, W + 0.03, -0.9, 1.55, 3.4, 1.12)
  if (open === 'side') { const [a, c] = DOOR, y0 = a - (c - a) + 0.05, y1 = a + 0.05, x = W + 0.09; b.box([x, (y0 + y1) / 2, (FLOOR + 0.06 + ROOF - 0.28) / 2], [0.025, (y1 - y0) / 2, (ROOF - 0.34 - FLOOR) / 2], YELLOW, PAINT); side(b, 'ciuchex', 1, x + 0.03, (y0 + y1) / 2, 1.55, c - a - 0.1, (c - a - 0.1) * 0.33) }
  // seats and a dashboard behind the glass
  for (const s of [-1, 1]) b.box([s * 0.5, cab + 0.45, 1.0], [0.26, 0.24, 0.08], [44, 40, 38], MATTE).box([s * 0.5, cab + 0.12, 1.35], [0.25, 0.06, 0.32], [44, 40, 38], MATTE)
  b.box([0, 1.98, 1.32], [W - 0.05, 0.14, 0.06], [36, 36, 38], MATTE).tube([-0.5, 1.72, 1.45], [-0.5, 1.64, 1.52], 0.17, 0.17, DARK, MATTE, 16)
  return b
}

export const crate = (b: Builder, x: number, y: number, z: number) => { b.box([x, y, z + 0.14], [0.2, 0.28, 0.14], [178, 28, 30], MATTE); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b.tube([x - 0.13 + i * 0.13, y - 0.21 + j * 0.14, z + 0.06], [x - 0.13 + i * 0.13, y - 0.21 + j * 0.14, z + 0.3], 0.055, 0.055, [236, 200, 30], METAL, 10) }
/** Soft bales of T-shirts, tied with string; the colours of a market stall. */
const bale = (b: Builder, x: number, y: number, z: number, k: number) => { const c = [[226, 84, 138], [72, 186, 190], [236, 236, 228], [150, 104, 190], [70, 150, 70], [236, 196, 70]][k % 6]; b.ball([x, y, z], [0.34, 0.26, 0.2], c, CLOTH, 10).tube([x - 0.35, y, z], [x + 0.35, y, z], 0.205, 0.205, [180, 160, 120], MATTE, 10, false) }

/** What is in the van by the playground: an old man's television, his box, his stick, his carpet, and shirts and soda for cover. */
function loot(b: Builder) {
  const tv = 0.62; b.box([0.45, tv, FLOOR + 0.3], [0.3, 0.27, 0.28], [92, 84, 72], MATTE); b.quad([[0.756, tv + 0.22, FLOOR + 0.1], [0.756, tv - 0.22, FLOOR + 0.1], [0.756, tv - 0.22, FLOOR + 0.48], [0.756, tv + 0.22, FLOOR + 0.48]], [28, 34, 36], GLASS)
  for (const s of [-1, 1]) b.tube([0.45, tv, FLOOR + 0.58], [0.45 + 0.08, tv + s * 0.3, FLOOR + 1.0], 0.006, 0.004, STEEL, METAL, 4)   // rabbit ears
  b.box([0.5, -0.02, FLOOR + 0.25], [0.32, 0.28, 0.25], BOARD, MATTE); stick(b, 'skinder', [[0.825, -0.28, FLOOR + 0.12], [0.825, 0.24, FLOOR + 0.12], [0.825, 0.24, FLOOR + 0.32], [0.825, -0.28, FLOOR + 0.32]])
  b.tube([0.9, 0.96, FLOOR + 0.03], [0.62, 0.92, FLOOR + 0.92], 0.016, 0.016, WOOD, MATTE, 6).tube([0.62, 0.92, FLOOR + 0.92], [0.57, 0.9, FLOOR + 1.0], 0.016, 0.016, WOOD, MATTE, 6).tube([0.57, 0.9, FLOOR + 1.0], [0.5, 0.88, FLOOR + 0.93], 0.016, 0.016, WOOD, MATTE, 6)   // walking stick with a crook
  b.tube([-0.62, -2.6, FLOOR + 0.18], [-0.62, 0.7, FLOOR + 0.18], 0.17, 0.17, [128, 34, 40], MATTE, 14).tube([-0.62, 0.7, FLOOR + 0.18], [-0.62, 0.71, FLOOR + 0.18], 0.16, 0.0, [210, 170, 90], MATTE, 14)   // a rolled carpet off a wall
  for (let k = 0; k < 5; k++) bale(b, -0.3 + (k % 2) * 0.5, -2.2 + Math.floor(k / 2) * 0.55, FLOOR + 0.22 + (k > 3 ? 0.36 : 0), k); crate(b, 0.6, -2.3, FLOOR); crate(b, 0.6, -2.3, FLOOR + 0.29); crate(b, 0.15, -1.6, FLOOR)
}
/** The one at the shop: shirts on a rail, crates, and the prices on a bit of box. */
function stall(b: Builder) {
  b.tube([-0.85, -2.4, 2.25], [0.85, -2.4, 2.25], 0.015, 0.015, STEEL, METAL, 6)
  for (let k = 0; k < 7; k++) { const x = -0.72 + k * 0.24, c = [[242, 192, 20], [226, 84, 138], [236, 236, 228], [72, 186, 190], [30, 30, 34], [242, 192, 20], [150, 104, 190]][k]; b.box([x, -2.4, 1.9], [0.02, 0.24, 0.3], c, CLOTH).box([x, -2.4, 2.1], [0.021, 0.34, 0.07], c, CLOTH) }
  for (const [x, y, z] of [[-0.55, -1.2, FLOOR], [-0.55, -1.2, FLOOR + 0.29], [0.55, -1.0, FLOOR], [-0.55, -0.55, FLOOR], [0.55, -0.4, FLOOR]]) crate(b, x, y, z)
  for (let k = 0; k < 4; k++) bale(b, 0.45, 0.2 + k * 0.0, FLOOR + 0.22 + k * 0.38, k + 2)
  stick(b, 'price', [[-0.28, -L - 0.06, 0.66], [0.28, -L - 0.06, 0.66], [0.28, -L - 0.06, 1.02], [-0.28, -L - 0.06, 1.02]]); b.box([0, -L + 0.02, 0.62], [0.3, 0.08, 0.02], [140, 140, 140], METAL)
  for (let k = 0; k < 6; k++) b.tube([-0.2 + (k % 3) * 0.13 + (k > 2 ? 0.065 : 0), -L + 0.02, 0.64 + (k > 2 ? 0.12 : 0)], [-0.2 + (k % 3) * 0.13 + (k > 2 ? 0.065 : 0), -L + 0.02, 0.76 + (k > 2 ? 0.12 : 0)], 0.033, 0.033, [236, 200, 30], METAL, 10)   // a little pyramid of cans
}

/** A painted advert on a wall: the middle of its bottom edge on the wall line, `up` the middle above the ground. */
function mural(b: Builder, t: { x: number; y: number; heading: number; w: number; up: number }, world: World) {
  const s = Math.sin(t.heading), c = Math.cos(t.heading), n = [-s, c], r = [-c, -s], z = world.ground(t.x + n[0] * 2, t.y + n[1] * 2) + t.up, h = t.w * 1000 / 760 / 2, at = (u: number, v: number) => [t.x + r[0] * u + n[0] * 0.05, t.y + r[1] * u + n[1] * 0.05, z + v]
  stick(b, 'soda', [at(-t.w / 2, -h), at(t.w / 2, -h), at(t.w / 2, h), at(-t.w / 2, h)])
}

/** What each of them wears besides the yellow, and what he holds: a bat, a wad of notes, a gun in the belt, a can. */
export const DYE: Dye[] = [{ bottom: [70, 72, 84], hair: [92, 74, 66] }, { bottom: [120, 128, 150], hair: [150, 130, 110] }, { bottom: [54, 54, 62], hair: [120, 84, 60] }, { bottom: [150, 160, 190], hair: [110, 90, 74] }, { bottom: [90, 100, 130], hair: [196, 120, 70] }]
/** A bat, a wad of notes, a can of soda: held where the palm is, the fingers along -z. */
function held(k: number) {
  const b = new Builder()
  if (k === 0) b.tube([0, 0.0, 0.10], [0, 0.10, -0.68], 0.016, 0.036, [168, 116, 64], [0, 0.7, -1, 0], 10).ball([0, 0.0, 0.10], [0.022, 0.022, 0.014], [168, 116, 64], [0, 0.7, -1, 0], 8)
  else if (k === 1) for (let j = 0; j < 3; j++) b.box([0.004 * j, 0.05, -0.03 + j * 0.008], [0.006, 0.075, 0.034], [[150, 168, 140], [168, 150, 130], [140, 160, 176]][j], [0, 0, -1, 0])
  else b.tube([0, 0.03, -0.06], [0, 0.03, 0.055], 0.032, 0.032, [236, 200, 30], METAL, 14).tube([0, 0.03, 0.055], [0, 0.03, 0.062], 0.03, 0.026, STEEL, METAL, 14)
  return b.build()
}

export function ciuchexModel(c: Couriers, world: World, mat: THREE.Material, depth: THREE.Material, shared: Uniforms) {
  const group = new THREE.Group(), shadow = new THREE.Group(), vans: THREE.Object3D[][] = []
  for (const v of c.vans) {
    const b = vanGeometry(v.open); (v.open === 'side' ? loot : stall)(b); const geo = b.build(), m = new THREE.Mesh(geo, mat), s = new THREE.Mesh(geo, depth)
    for (const o of [m, s]) { o.position.set(v.x, v.y, v.z); o.rotation.z = v.heading } group.add(m); shadow.add(s); vans.push([m, s])
  }
  const ads = new Builder(); for (const t of c.plan.ads) mural(ads, t, world); group.add(new THREE.Mesh(ads.build(), mat))
  const people = c.people.map(() => { const p = new Human(shared); group.add(p.group); shadow.add(p.shadow); return p })
  // the pistols come out only in a fight
  const loose = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.visible = false; group.add(m); return m }, pistol = pistolGeometry(), pistols = c.people.map(() => loose(pistol)), things = c.people.map((_, k) => k === 0 || k === 1 || k === 3 ? loose(held(k)) : null)
  /** a pistol flies out of the hand of whoever is knocked out, and stays where it falls */
  const paces = c.people.map(() => 0), lost = c.people.map(() => ({ on: false, had: false, turn: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), spin = new THREE.Euler(), floor = (x: number, y: number) => world.ground(x, y)
  return {
    group, shadow, people,
    dress(cast: People) { people.forEach((p, k) => p.dress(cast[`courier${k % 5}`], DYE[k % 5])) },
    draw(eye: { x: number; y: number }, t: number, dt: number) {
      c.vans.forEach((v, k) => { const d = Math.hypot(v.x - eye.x, v.y - eye.y); vans[k][0].visible = d < 320; vans[k][1].visible = d < 110 })
      c.people.forEach((q, k) => {
        const p = people[k], d = Math.hypot(q.x - eye.x, q.y - eye.y), g = pistols[k], o = things[k]; p.show(d < 170, d < 70); g.visible = false; if (o) o.visible = false; if (d >= 170) return
        p.group.position.set(q.x, q.y, q.z); p.group.rotation.z = q.heading; p.detail(d); const act = q.state === 'aim' ? q.act : null; if (act === 'run') paces[k] += dt * 9.6; p.pose({ state: act === 'run' ? 'run' : act === 'hit' ? 'hit' : act === 'duck' ? 'stand' : q.state, t: t + k * 1.7, phase: act === 'run' ? paces[k] : k, stride: act === 'run' ? 1 : 0, squat: act === 'duck', look: q.look, timer: act === 'hit' ? 1 - q.stun / STUN : 0 }, dt); if (d > 60) return
        const f = lost[k]; if (q.state === 'aim') f.had = true; else if (q.state === 'down' && f.had) { f.had = false; f.on = true; f.p.setFromMatrixPosition(g.matrix); f.v.set(q.vx * 1.2 + Math.random() - 0.5, q.vy * 1.2 + Math.random() - 0.5, 3.4) } else if (q.state === 'stand') f.on = f.had = false
        if (f.on) { const z = floor(f.p.x, f.p.y) + 0.03; f.v.z -= 9.8 * dt; f.p.addScaledVector(f.v, dt); f.turn += dt * 16; if (f.p.z < z) { f.p.z = z; f.v.set(f.v.x * 0.4, f.v.y * 0.4, Math.abs(f.v.z) > 1 ? -f.v.z * 0.3 : 0); f.turn = f.v.z ? f.turn : 0 } g.visible = true; g.matrix.makeRotationFromEuler(spin.set(f.v.z ? f.turn : 0, Math.PI / 2, 0.7 + k)).setPosition(f.p); return }
        g.visible = q.state === 'aim'; if (g.visible) p.hold('R', g.matrix); else if (k === 2 && q.state === 'stand') { g.visible = true; g.matrix.multiplyMatrices(p.group.matrixWorld, p.rig.m[J.hips]).multiply(BELT) } else if (o && q.state !== 'down') { o.visible = true; p.hold(k === 1 ? 'L' : 'R', o.matrix) }
      })
    },
  }
}
/** where Pat wears his pistol: down the front of his trousers, a little to the right */
const BELT = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.10, 0, 0.35)).setPosition(0.07, 0.175, 0.13)
/** A small black pistol, the barrel along the fingers. */
export function pistolGeometry() { return new Builder().box([0, 0.035, -0.09], [0.013, 0.017, 0.095], [22, 22, 24], METAL).box([0, -0.005, -0.012], [0.012, 0.042, 0.019], [30, 28, 28], MATTE).box([0, 0.012, -0.055], [0.004, 0.012, 0.022], [22, 22, 24], METAL).build() }
