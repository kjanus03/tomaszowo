/** The warehouse by the airfield and the two who wait there: the man in the check suit with a revolver, and his grey-haired lizard of a helper. Faces are made up. */
import * as THREE from 'three'
import { vanGeometry } from './ciuchexModel'
import { type Warehouse, YARD } from './hangar'
import { type Dye, Human, type People } from './cast'
import type { Uniforms } from './scene'
import { Builder, CLOTH } from './shapes'
import { stick } from './stickers'
import { rng } from './textures'
import type { World } from './world'

const MATTE = [0, 0.4, -1, 0], LEAF = [0, 0.9, -1, 0], METAL = [0, 2.4, -1, 0], LAMP = (k: number) => [10, k, 0, 0]
const RUST = [112, 80, 62]

/** A yucca in a concrete tub: ringed trunks, and crowns of stiff blades that bend under their own weight; the old ones hang down brown. */
function yucca(b: Builder, u: number, v: number, k: number) {
  const r = rng(k * 7 + 2); b.tube([u, v, 0], [u, v, 0.52], 0.36, 0.44, [150, 148, 140], MATTE, 16).tube([u, v, 0.50], [u, v, 0.56], 0.46, 0.46, [164, 162, 154], MATTE, 16).ball([u, v, 0.5], [0.4, 0.4, 0.07], [64, 48, 36], MATTE, 10)
  for (let t = 0; t < 2 + (k % 2); t++) {
    const a = k * 2.1 + t * 2.4, h = 1.9 + 0.85 * t + 0.3 * (k % 3), top = [u + Math.cos(a) * (0.12 + 0.3 * t), v + Math.sin(a) * (0.12 + 0.3 * t), h], N = 9, foot = [u + Math.cos(a) * 0.1, v + Math.sin(a) * 0.1, 0.45], at = (i: number) => { const q = i / N; return foot.map((c, n) => c + (top[n] - c) * q + (n < 2 ? 0.05 * Math.sin(q * 5 + t + n) : 0)) }
    for (let i = 0; i < N; i++) b.tube(at(i), at(i + 1), 0.085 + 0.012 * (i % 2), 0.070, [112 + 14 * (i % 2), 94 + 10 * (i % 2), 70], MATTE, 9)
    for (let j = 0; j < 46; j++) {
      const old = j < 9, q = j * 2.39996, lift = old ? -0.9 - 0.4 * r() : -0.25 + 1.6 * (j / 46) ** 0.8, l = (old ? 0.55 : 0.78) + 0.22 * r(), w = 0.030 + 0.008 * r(), c = Math.cos(q), s = Math.sin(q), col = old ? [148, 118, 70] : [58 + 40 * r(), 104 + 36 * r(), 58], S = 4, p = (i: number) => { const e = i / S, o = l * e, bend = lift - e * e * 0.55; return [top[0] + c * o * Math.cos(bend), top[1] + s * o * Math.cos(bend), top[2] + o * Math.sin(bend) + 0.04] }
      for (let i = 0; i < S; i++) { const A = p(i), B = p(i + 1), x = w * (1 - (i / S) ** 2.2), y = w * (1 - ((i + 1) / S) ** 2.2), e = 0.012; b.quad([[A[0] - s * x, A[1] + c * x, A[2] + e], [A[0], A[1], A[2]], [B[0], B[1], B[2]], [B[0] - s * y, B[1] + c * y, B[2] + e]], col, LEAF).quad([[A[0], A[1], A[2]], [A[0] + s * x, A[1] - c * x, A[2] + e], [B[0] + s * y, B[1] - c * y, B[2] + e], [B[0], B[1], B[2]]], col.map(z => z * 0.9), LEAF) }
    }
  }
}

/** The hall, the yard and what stands in it, in the frame of the yard: x = u, y = v. */
function yard() {
  const b = new Builder(), { hall } = YARD, door = hall.v - hall.half
  b.add(new THREE.CylinderGeometry(hall.r, hall.r, hall.half * 2, 22, 1, true, -Math.PI / 2, Math.PI).translate(hall.u, hall.v, 0), RUST, MATTE)
  for (let v = -hall.half; v <= hall.half + 1e-6; v += 1.5) b.add(new THREE.TorusGeometry(hall.r + 0.04, 0.05, 4, 22, Math.PI).rotateX(Math.PI / 2).translate(hall.u, hall.v + v, 0), [84, 62, 50], METAL)
  for (const [y, s] of [[door, -1], [hall.v + hall.half, 1]]) b.add(new THREE.CircleGeometry(hall.r, 22, 0, Math.PI).rotateX(s * Math.PI / 2).translate(hall.u, y, 0), [92, 70, 56], MATTE)
  // the door: warm light from inside, two sliding leaves pushed aside, parcels on the threshold
  b.quad([[hall.u - 2.2, door - 0.03, 0], [hall.u + 2.2, door - 0.03, 0], [hall.u + 2.2, door - 0.03, 3.8], [hall.u - 2.2, door - 0.03, 3.8]], [255, 168, 82], LAMP(0.55))
  for (const s of [-1, 1]) b.box([hall.u + s * 3.2, door - 0.12, 1.95], [1.05, 0.05, 1.95], [70, 56, 46], METAL)
  for (const [x, z, k] of [[-1.4, 0.3, 0], [-0.8, 0.3, 1], [-1.1, 0.88, 2], [1.2, 0.3, 3], [1.6, 0.88, 4]]) b.box([hall.u + x, door - 0.45 - 0.1 * (k % 2), z], [0.32, 0.3, 0.28], k === 2 ? [96, 160, 90] : [236, 196, 34], CLOTH)
  b.box([hall.u, door - 0.15, 4.25], [0.16, 0.1, 0.06], [255, 222, 150], LAMP(1.4)); stick(b, 'three', [[hall.u - 0.6, door - 0.05, 4.4], [hall.u + 0.6, door - 0.05, 4.4], [hall.u + 0.6, door - 0.05, 5.8], [hall.u - 0.6, door - 0.05, 5.8]])
  // a burning barrel, pallets of parcels and cash by the van, palms in tubs
  const [bu, bv] = YARD.barrel; b.tube([bu, bv, 0], [bu, bv, 0.92], 0.3, 0.3, [96, 52, 32], METAL, 14, false).tube([bu, bv, 0.86], [bu, bv, 0.88], 0.29, 0.29, [255, 120, 30], LAMP(2.2), 14)
  for (const [u, v] of [[-1.6, -6.2], [-1.6, -8.6]]) { b.box([u, v, 0.07], [0.6, 0.5, 0.07], [150, 110, 64], MATTE); for (let k = 0; k < 4; k++) b.box([u + (k % 2) * 0.55 - 0.27, v, 0.36 + Math.floor(k / 2) * 0.5], [0.26, 0.42, 0.22], k === 3 ? [96, 160, 90] : [236, 196, 34], CLOTH) }
  YARD.palms.forEach(([u, v], k) => yucca(b, u, v, k))
  return b
}

/** A short revolver, the barrel along the fingers. */
export function revolverGeometry() { return new Builder().tube([0, 0.04, -0.05], [0, 0.04, -0.21], 0.010, 0.010, [206, 210, 216], METAL, 10).box([0, 0.026, -0.12], [0.005, 0.006, 0.07], [190, 194, 200], METAL).tube([0, 0.032, -0.035], [0, 0.032, -0.085], 0.021, 0.021, [176, 180, 186], METAL, 12).box([0, 0.032, -0.015], [0.011, 0.018, 0.022], [190, 194, 200], METAL).box([0, -0.012, 0.004], [0.012, 0.040, 0.017], [84, 46, 28], [0, 0.6, -1, 0]).build() }
export const BOSS: Dye = { hair: [98, 72, 56], skin: [255, 240, 224] }, LIZARD: Dye = { top: [38, 84, 58], bottom: [70, 74, 80], hair: [206, 206, 204], skin: [186, 216, 164] }

export function hangarModel(h: Warehouse, world: World, mat: THREE.Material, depth: THREE.Material, shared: Uniforms) {
  const P = h.plan, z0 = world.ground(P.x, P.y), group = new THREE.Group(), shadow = new THREE.Group(), all = new Builder()
  all.put(yard(), P.x, P.y, z0, P.a); const g = all.build(), m = new THREE.Mesh(g, mat), s = new THREE.Mesh(g, depth); group.add(m); shadow.add(s)
  const van = vanGeometry('back').build(); for (const [k, q] of [[0, new THREE.Mesh(van, mat)], [1, new THREE.Mesh(van, depth)]] as const) { q.position.set(h.van.x, h.van.y, world.ground(h.van.x, h.van.y)); q.rotation.z = h.van.heading; (k ? shadow : group).add(q) }
  const boss = new Human(shared), lizard = new Human(shared); group.add(boss.group, lizard.group); shadow.add(boss.shadow, lizard.shadow)
  const revolver = new THREE.Mesh(revolverGeometry(), mat); revolver.matrixAutoUpdate = false; group.add(revolver)
  const moon = new THREE.Mesh(new Builder().add(new THREE.CircleGeometry(7, 32), [236, 232, 214], LAMP(1.6)).build(), mat); moon.visible = false; group.add(moon)
  return {
    group, shadow, moon, boss, lizard,
    dress(cast: People) { boss.dress(cast.boss, BOSS); lizard.dress(cast.lizard, LIZARD) },
    /** `here`: the two are waiting; `aim`: the revolver is up; `look`: how far the helper turns his head */
    draw(eye: { x: number; y: number }, t: number, dt: number, here: boolean, aim: boolean, look = 0, clap = -1) {
      const d = Math.hypot(P.x - eye.x, P.y - eye.y); m.visible = d < 420; s.visible = d < 160; group.children.forEach(c => { if (c !== m && c !== moon) c.visible = d < 420 })
      const on = here && d < 160; boss.show(on); lizard.show(on); revolver.visible = on && aim; if (!on) return
      boss.group.position.set(h.boss.x, h.boss.y, h.boss.z); boss.group.rotation.z = h.boss.heading; boss.detail(d - 30); boss.pose({ state: aim ? 'aim' : clap >= 0 ? 'clap' : 'stand', t, phase: 0, stride: 0, squat: false, look: 0, timer: Math.max(0, clap) }, dt)
      lizard.group.position.set(h.lizard.x, h.lizard.y, h.lizard.z); lizard.group.rotation.z = h.lizard.heading; lizard.detail(d - 30); lizard.pose({ state: 'scheme', t: t + 2, phase: 1, stride: 0, squat: false, look, timer: 0 }, dt)
      boss.hold('R', revolver.matrix); revolver.matrixWorldNeedsUpdate = true
    },
  }
}
