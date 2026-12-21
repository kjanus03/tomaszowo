/** The warehouse by the airfield and the two who wait there: the man in the check suit with a revolver, and his grey-haired lizard of a helper. Faces are made up. */
import * as THREE from 'three'
import { vanGeometry } from './ciuchexModel'
import { type Warehouse, YARD } from './hangar'
import { CLOTH, Figure, Puppet } from './peopleModel'
import { ARM } from './reach'
import type { Uniforms } from './scene'
import { Builder } from './shapes'
import { stick } from './stickers'
import type { World } from './world'

const MATTE = [0, 0.4, -1, 0], PAINT = [1, 0, 0, 0], METAL = [0, 2.4, -1, 0], CHECK = [11, 24, 0, 0], LAMP = (k: number) => [10, k, 0, 0]
const RUST = [112, 80, 62], WHITE = [236, 234, 228], BLACK = [16, 16, 18]

/** Everything added to `b` since vertex `from` gets the material `info`. */
function paint(b: Builder, from: number, info: number[]) { for (let k = from; k < b.v.length; k++) b.v[k].splice(12, 4, ...info) }

/** A yucca in a concrete tub: a bent trunk or two and stiff leaves fanning out from the top. */
function yucca(b: Builder, u: number, v: number, k: number) {
  b.tube([u, v, 0], [u, v, 0.5], 0.42, 0.38, [150, 148, 140], MATTE, 12)
  for (let t = 0; t < 2 + (k % 2); t++) {
    const a = k * 2.1 + t * 2.4, h = 2.4 + 0.9 * t + 0.3 * (k % 3), top = [u + Math.cos(a) * 0.4 * t, v + Math.sin(a) * 0.4 * t, h]
    b.tube([u, v, 0.45], [top[0], top[1], top[2]], 0.09, 0.07, [96, 80, 62], MATTE, 7)
    for (let j = 0; j < 14; j++) { const q = j / 14 * 6.28 + t, up = 0.5 + 0.7 * ((j * 7) % 5) / 5; b.tube(top, [top[0] + Math.cos(q) * 0.85, top[1] + Math.sin(q) * 0.85, top[2] + up], 0.035, 0.004, [44 + (j % 3) * 8, 86 + (j % 4) * 6, 52], MATTE, 4) }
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

/** The man in the check suit: tall, broad, short dark hair, a square jaw, a little smile. The revolver is a part of its own. */
function bossFigure() {
  const b = new Figure(), skin = [212, 164, 134], hair = [48, 36, 30], w = 1.12; let from = b.v.length
  b.cloth([[-0.2, 0.215 * w, 0.15 * w], [0.1, 0.212 * w, 0.15 * w, 2.3, 0.02], [0.32, 0.235 * w, 0.14], [0.46, 0.215 * w, 0.12], [0.54, 0.085, 0.075]], WHITE); paint(b, from, CHECK)
  b.box([0, 0.15 * w, 0.42], [0.055, 0.006, 0.11], WHITE, CLOTH).box([0, 0.157 * w, 0.36], [0.018, 0.006, 0.17], BLACK, CLOTH).joint(0)
  b.tube([0, 0, -0.06], [0, 0.008, 0.06], 0.056, 0.054, skin, CLOTH, 10, false).ball([0, 0.012, 0.145], [0.08, 0.095, 0.11], skin, CLOTH, 14).ball([0, 0.04, 0.07], [0.07, 0.062, 0.05], skin, CLOTH, 10).ball([0, 0.112, 0.128], [0.016, 0.022, 0.022], skin, CLOTH, 6)
  for (const s of [-1, 1]) { b.ball([s * 0.031, 0.097, 0.15], [0.009, 0.006, 0.008], [30, 26, 24], CLOTH, 6); b.box([s * 0.032, 0.1, 0.171], [0.022, 0.006, 0.006], hair.map(c => c * 0.6), CLOTH).ball([s * 0.08, 0.004, 0.135], [0.012, 0.02, 0.028], skin, CLOTH, 6) }
  b.add(new THREE.BoxGeometry(0.05, 0.006, 0.006).rotateY(-0.12).translate(0.004, 0.106, 0.09), [84, 48, 42], CLOTH)   // a smile on one side
  b.ball([0, -0.002, 0.185], [0.087, 0.1, 0.088], hair, CLOTH, 14).ball([0, -0.035, 0.14], [0.082, 0.076, 0.076], hair, CLOTH, 10).ball([0.012, 0.04, 0.244], [0.074, 0.066, 0.04], hair, CLOTH, 10).joint(1)   // full dark hair with a little volume over the forehead
  for (const [s, j] of [[-1, 2], [1, 3]] as const) {
    const { upper, fore } = ARM(s); from = b.v.length; b.ball([0, 0, 0], [0.078, 0.08, 0.078], WHITE, CLOTH, 8).tube([0, 0, 0], [...upper], 0.074, 0.066, WHITE, CLOTH, 8); paint(b, from, CHECK); b.joint(j)
    from = b.v.length; b.ball([0, 0, 0], [0.06, 0.06, 0.06], WHITE, CLOTH, 8).tube([0, 0, 0], [fore[0], fore[1] * 0.78, fore[2] * 0.78], 0.06, 0.052, WHITE, CLOTH, 8); paint(b, from, CHECK)
    b.tube([fore[0], fore[1] * 0.76, fore[2] * 0.76], [fore[0], fore[1] * 0.8, fore[2] * 0.8], 0.05, 0.05, WHITE, CLOTH, 8).ball([...fore], [0.034, 0.038, 0.052], skin, CLOTH, 8).joint(j + 6)
  }
  for (const j of [4, 6]) { b.tube([0, 0, 0.03], [0, 0, -0.44], 0.092, 0.076, [34, 34, 38], CLOTH, 10).joint(j); b.tube([0, 0, 0], [0, 0, -0.39], 0.072, 0.064, [34, 34, 38], CLOTH, 10).box([0, 0.05, -0.425], [0.048, 0.135, 0.034], BLACK, PAINT, 0.85).joint(j + 1) }
  return b
}

/** His helper: hunched, a long neck, pale green skin, slits for eyes, a wide thin mouth, short grey hair slicked back, a shiny jacket and a red folder. */
function lizardFigure() {
  const b = new Figure(), skin = [170, 184, 146], hair = [150, 150, 148], coat = [34, 54, 42]
  b.cloth([[-0.12, 0.18, 0.13], [0.1, 0.18, 0.13, 2.3, 0.03], [0.3, 0.19, 0.125, 2.3, 0.07], [0.44, 0.17, 0.105, 2.3, 0.1], [0.52, 0.06, 0.06, 2, 0.12]], coat); paint(b, 0, PAINT); b.tube([0, 0.12, 0.5], [0, 0.17, 0.62], 0.045, 0.042, skin, CLOTH, 8).joint(0)
  b.tube([0, 0.05, -0.04], [0, 0.07, 0.06], 0.045, 0.045, skin, CLOTH, 10, false).ball([0, 0.05, 0.12], [0.09, 0.1, 0.085], skin, CLOTH, 14).ball([0, 0.1, 0.085], [0.07, 0.06, 0.04], skin, CLOTH, 10)
  for (const s of [-1, 1]) { b.ball([s * 0.036, 0.138, 0.13], [0.019, 0.008, 0.006], [214, 196, 70], CLOTH, 8).box([s * 0.036, 0.145, 0.13], [0.0025, 0.002, 0.006], BLACK, CLOTH).ball([s * 0.008, 0.155, 0.105], [0.004, 0.003, 0.003], BLACK, CLOTH, 4) }
  b.box([0, 0.14, 0.072], [0.05, 0.004, 0.003], [70, 40, 46], CLOTH)   // a wide thin mouth
  b.ball([0, 0.02, 0.17], [0.085, 0.09, 0.045], hair, PAINT, 12).ball([0, -0.03, 0.13], [0.083, 0.06, 0.07], hair, PAINT, 10).joint(1)
  for (const [s, j] of [[-1, 2], [1, 3]] as const) {
    const { upper, fore } = ARM(s); b.ball([0, 0, 0], [0.066, 0.066, 0.066], coat, PAINT, 8).tube([0, 0, 0], [...upper], 0.062, 0.054, coat, PAINT, 8).joint(j)
    b.ball([0, 0, 0], [0.05, 0.05, 0.05], coat, PAINT, 8).tube([0, 0, 0], [fore[0], fore[1] * 0.8, fore[2] * 0.8], 0.05, 0.044, coat, PAINT, 8).ball([...fore], [0.03, 0.036, 0.055], skin, CLOTH, 8)
    if (s < 0) b.box([fore[0] + 0.03, fore[1] + 0.04, fore[2] - 0.02], [0.012, 0.16, 0.12], [170, 30, 34], PAINT)   // the folder of documents
    b.joint(j + 6)
  }
  for (const j of [4, 6]) { b.tube([0, 0, 0.03], [0, 0, -0.44], 0.08, 0.066, [86, 88, 92], CLOTH, 10).joint(j); b.tube([0, 0, 0], [0, 0, -0.39], 0.062, 0.056, [86, 88, 92], CLOTH, 10).box([0, 0.07, -0.43], [0.04, 0.16, 0.026], [40, 30, 26], PAINT, 0.7).joint(j + 1) }
  return b
}

export function hangarModel(h: Warehouse, world: World, mat: THREE.Material, depth: THREE.Material, shared: Uniforms, signs: THREE.IUniform) {
  const P = h.plan, z0 = world.ground(P.x, P.y), group = new THREE.Group(), shadow = new THREE.Group(), all = new Builder()
  all.put(yard(), P.x, P.y, z0, P.a); const g = all.build(), m = new THREE.Mesh(g, mat), s = new THREE.Mesh(g, depth); group.add(m); shadow.add(s)
  const van = vanGeometry('back').build(); for (const [k, q] of [[0, new THREE.Mesh(van, mat)], [1, new THREE.Mesh(van, depth)]] as const) { q.position.set(h.van.x, h.van.y, world.ground(h.van.x, h.van.y)); q.rotation.z = h.van.heading; (k ? shadow : group).add(q) }
  const boss = new Puppet(bossFigure().build(), shared, signs, [1.04, 1.05]), lizard = new Puppet(lizardFigure().build(), shared, signs, [0.98, 0.97]); group.add(boss.group, lizard.group); shadow.add(boss.shadow, lizard.shadow)
  const gun = new Builder(), H = ARM(1).fore; gun.tube([H[0], H[1] + 0.02, H[2] - 0.03], [H[0], H[1] + 0.02, H[2] - 0.22], 0.011, 0.011, [200, 204, 210], METAL, 8).tube([H[0], H[1] + 0.02, H[2] - 0.035], [H[0], H[1] + 0.02, H[2] - 0.09], 0.024, 0.024, [170, 174, 180], METAL, 10).box([H[0], H[1] - 0.02, H[2] - 0.01], [0.014, 0.032, 0.02], [70, 40, 26], MATTE)
  const revolver = new THREE.Mesh(gun.build(), mat); revolver.matrixAutoUpdate = false; group.add(revolver)
  const moon = new THREE.Mesh(new Builder().add(new THREE.CircleGeometry(7, 32), [236, 232, 214], LAMP(1.6)).build(), mat); moon.visible = false; group.add(moon)
  return {
    group, shadow, moon,
    /** `here`: the two are waiting; `aim`: the revolver is up; `look`: how far the helper turns his head */
    draw(eye: { x: number; y: number }, t: number, dt: number, here: boolean, aim: boolean, look = 0) {
      const d = Math.hypot(P.x - eye.x, P.y - eye.y); m.visible = d < 420; s.visible = d < 160; group.children.forEach(c => { if (c !== m && c !== moon) c.visible = d < 420 })
      for (const p of [boss, lizard]) p.group.visible = p.shadow.visible = here && d < 160; revolver.visible = boss.group.visible; if (!here || d > 160) return
      boss.group.position.set(h.boss.x, h.boss.y, h.boss.z); boss.group.rotation.z = h.boss.heading; boss.pose({ state: aim ? 'aim' : 'stand', t, phase: 0, stride: 0, squat: false, look: 0, timer: 0 }, dt)
      lizard.group.position.set(h.lizard.x, h.lizard.y, h.lizard.z); lizard.group.rotation.z = h.lizard.heading; lizard.pose({ state: 'stand', t: t + 2, phase: 1, stride: 0, squat: false, look, timer: 0 }, dt)
      revolver.matrix.multiplyMatrices(boss.group.matrixWorld, boss.bone(9))
    },
  }
}
