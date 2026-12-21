/** Tomaszowo 2 as it looks: a gilded arch over the road, pools with loungers in the gardens, the villa going up on plot 3, and Dariusz Szelma in a hedge. */
import * as THREE from 'three'
import { CLOTH, Figure, Puppet } from './peopleModel'
import { ARM } from './reach'
import type { Uniforms } from './scene'
import { Builder } from './shapes'
import { stick, type Sticker } from './stickers'
import { type Estate, POOL, SITE } from './tomaszowo2'
import type { World } from './world'

const MATTE = [0, 0.4, -1, 0], GLASS = [2, 0, 0, 0], METAL = [0, 2.4, -1, 0], PAINT = [1, 0, 0, 0]
const WHITE = [236, 234, 226], CONCRETE = [146, 145, 139], BLOCK = [184, 179, 166], RUST = [128, 70, 40], WOOD = [150, 110, 64], GOLD = [214, 168, 58]

/** A picture facing -y (seen from -y): middle x, z, width; the height follows the sheet. Turn it round with `back`. */
function face(b: Builder, name: Sticker, x: number, y: number, z: number, w: number, h: number, back = false) {
  const s = back ? -1 : 1; stick(b, name, [[x - s * w / 2, y, z - h / 2], [x + s * w / 2, y, z - h / 2], [x + s * w / 2, y, z + h / 2], [x - s * w / 2, y, z + h / 2]])
}

/** The arch over the road in: brick pillars with gold balls, a beam with the name on both sides. x across the road, y along it. */
function arch(span: number, za: number, zb: number) {
  const b = new Builder(), h = span / 2
  for (const [x, z] of [[-h, za], [h, zb]]) {
    for (let k = 0; k < 24; k++) b.box([x, 0, z + 0.12 + k * 0.25], [0.5, 0.5, 0.12], k % 2 ? [150, 66, 46] : [160, 72, 50], MATTE)
    b.box([x, 0, z + 6.1], [0.6, 0.6, 0.1], WHITE, MATTE).ball([x, 0, z + 6.55], [0.36, 0.36, 0.36], GOLD, METAL, 14).box([x, 0, z + 0.2], [0.62, 0.62, 0.2], WHITE, MATTE)
  }
  const z0 = Math.max(za, zb) + 5.2; b.box([0, 0, z0 + 0.95], [h - 0.5, 0.18, 0.95], [16, 26, 50], PAINT).box([0, 0, z0 + 2], [h - 0.4, 0.22, 0.09], GOLD, METAL).box([0, 0, z0 - 0.05], [h - 0.4, 0.22, 0.07], GOLD, METAL)
  for (const s of [-1, 1]) face(b, 't2', 0, s * 0.19, z0 + 0.95, 12.6, 12.6 * 170 / 1200, s > 0)
  return b
}

/** A pool in a garden: water, a white edge, a ladder, two loungers, a parasol, a palm in a pot, a ring on the water. x along it. */
function pool(k: number) {
  const b = new Builder(), U = POOL.u, V = POOL.v, E = 0.4
  b.quad([[-U, -V, 0.12], [U, -V, 0.12], [U, V, 0.12], [-U, V, 0.12]], [46, 164, 206], GLASS).box([0, 0, 0.04], [U, V, 0.04], [30, 120, 170], MATTE)
  for (const s of [-1, 1]) { b.box([0, s * (V + E / 2), 0.13], [U + E, E / 2, 0.13], WHITE, MATTE); b.box([s * (U + E / 2), 0, 0.13], [E / 2, V, 0.13], WHITE, MATTE) }
  for (const s of [-0.25, 0.25]) b.tube([U - 0.3, s, 0.26], [U - 0.3, s, 0.9], 0.025, 0.025, [210, 214, 218], METAL, 8).tube([U - 0.3, s, 0.9], [U - 0.55, s, 0.9], 0.025, 0.025, [210, 214, 218], METAL, 8).tube([U - 0.55, s, 0.9], [U - 0.55, s, 0.05], 0.025, 0.025, [210, 214, 218], METAL, 8)
  b.add(new THREE.TorusGeometry(0.36, 0.13, 8, 18).translate(-U * 0.4 + (k % 3), 0.3 - (k % 2) * 0.8, 0.17), [[238, 84, 140], [250, 206, 40], [90, 200, 210]][k % 3], PAINT)
  for (const x of [-1.6, 0.2]) {   // loungers on the lawn by the long side
    const y = -V - E - 1.05; b.box([x, y, 0.32], [0.95, 0.34, 0.04], WHITE, PAINT).box([x - 0.25, y, 0.39], [0.66, 0.31, 0.05], [[40, 110, 190], [232, 92, 60], [240, 200, 50]][k % 3], CLOTH)
    b.add(new THREE.BoxGeometry(0.62, 0.62, 0.08).rotateY(-0.9).translate(x + 0.78, y, 0.6), [[40, 110, 190], [232, 92, 60], [240, 200, 50]][k % 3], CLOTH); for (const [u, v] of [[-0.85, -0.3], [-0.85, 0.3], [0.7, -0.3], [0.7, 0.3]]) b.tube([x + u, y + v, 0], [x + u, y + v, 0.3], 0.02, 0.02, WHITE, PAINT, 6)
  }
  b.tube([1.6, -V - E - 1.2, 0], [1.6, -V - E - 1.2, 2.3], 0.03, 0.03, WHITE, PAINT, 6).add(new THREE.ConeGeometry(1.25, 0.5, 12, 1, true).rotateX(Math.PI / 2).translate(1.6, -V - E - 1.2, 2.25), k % 2 ? [236, 236, 228] : [226, 70, 56], CLOTH)
  const px = -U - E - 0.8, py = V + 0.2; b.tube([px, py, 0], [px, py, 0.55], 0.28, 0.34, [196, 120, 80], MATTE, 12).tube([px, py, 0.5], [px + 0.15, py, 2.6], 0.08, 0.06, [124, 96, 66], MATTE, 8)
  for (let j = 0; j < 7; j++) { const a = j / 7 * 6.28 + k, l = 1.2; b.tube([px + 0.15, py, 2.6], [px + 0.15 + Math.cos(a) * l, py + Math.sin(a) * l, 2.2 + (j % 2) * 0.2], 0.12, 0.02, [64, 132, 58], MATTE, 5) }
  for (const s of [-1, 0, 1]) b.ball([s * 2.4, V + E + 1, 0.45], [0.48, 0.48, 0.5], [58, 112, 50], MATTE, 10)   // clipped bushes along the far side
  return b
}

/** A long hedge of clipped privet from `a` to `b`, on the ground at height z: a block of leaves with uneven tufts on it. */
function hedge(a: [number, number], to: [number, number], z: number) {
  const b = new Builder(), q = new Builder(), l = Math.hypot(to[0] - a[0], to[1] - a[1]), n = Math.ceil(l / 0.32), tone = (k: number) => [44 + 5 * Math.sin(k * 3.7), 82 + 7 * Math.sin(k * 5.3), 38 + 3 * Math.sin(k * 2.9)]
  q.box([l / 2, 0, 0.6], [l / 2 + 0.05, 0.4, 0.6], [44, 82, 38], MATTE)
  for (let k = 0; k <= n; k++) {
    const x = l * k / n, r = 0.5 + 0.5 * Math.sin(k * 7.31); q.ball([x, 0.12 * Math.sin(k * 2.3), 1.18], [0.26 + 0.08 * r, 0.3, 0.1 + 0.05 * r], tone(k), MATTE, 7)
    for (const s of [-1, 1]) for (const h of [0.4, 0.85]) q.ball([x + 0.1 * Math.sin(k * 4.1 + s + h), s * 0.39, h + 0.12 * Math.sin(k * 9.7 + s * 2)], [0.22, 0.05 + 0.03 * r, 0.24], tone(k + s * 11 + h * 7), MATTE, 7)
  }
  return b.put(q, a[0], a[1], z, Math.atan2(to[1] - a[1], to[0] - a[0]))
}

/** Plot 3: fence, a floor with block walls going up, three pools to be, a skip of what the schools threw out, a mixer, the board. x along the plot, y away from the road. */
function site(hu: number, hv: number) {
  const b = new Builder()
  // fence panels on concrete feet, with a gap by the road; the banner and two posters on the front
  const run = (x0: number, y0: number, x1: number, y1: number) => {
    const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / 3.4))
    for (let k = 0; k < n; k++) {
      const a = [x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n], c = [x0 + (x1 - x0) * (k + 1) / n, y0 + (y1 - y0) * (k + 1) / n]
      stick(b, 'mesh', [[a[0], a[1], 0.12], [c[0], c[1], 0.12], [c[0], c[1], 2.0], [a[0], a[1], 2.0]]); b.box([a[0], a[1], 0.08], [0.12, 0.12, 0.08], CONCRETE, MATTE).tube([a[0], a[1], 0.1], [a[0], a[1], 2.02], 0.022, 0.022, [168, 172, 176], METAL, 6)
    }
    b.box([x1, y1, 0.08], [0.12, 0.12, 0.08], CONCRETE, MATTE).tube([x1, y1, 0.1], [x1, y1, 2.02], 0.022, 0.022, [168, 172, 176], METAL, 6)
  }
  run(-hu, -hv, -SITE.door, -hv); run(SITE.door, -hv, hu, -hv); run(hu, -hv, hu, hv); run(hu, hv, -hu, hv); run(-hu, hv, -hu, -hv)
  face(b, 'etap', 6.8, -hv - 0.03, 1.15, 5.6, 5.6 * 170 / 848); face(b, 'vote', -8.9, -hv - 0.03, 1.15, 1.2, 1.2 * 342 / 300); face(b, 'vote', -6.9, -hv - 0.03, 1.15, 1.2, 1.2 * 342 / 300)
  // the floor and the walls, course by course, unfinished
  const [u0, v0, u1, v1] = SITE.slab; b.box([(u0 + u1) / 2, (v0 + v1) / 2, 0.2], [(u1 - u0) / 2, (v1 - v0) / 2, 0.2], CONCRETE, MATTE)
  const wall = (x0: number, y0: number, x1: number, y1: number, h: number, gap?: [number, number, number, number]) => {
    const l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l
    for (let k = 0; k * 0.25 < h; k++) {
      const z = 0.4 + k * 0.25 + 0.125, parts: [number, number][] = gap && z > gap[2] && z < gap[3] ? [[0, gap[0]], [gap[1], l]] : [[0, l]]
      for (const [a, c] of parts) if (c - a > 0.05) b.box([x0 + dx * (a + c) / 2, y0 + dy * (a + c) / 2, z], [Math.abs(dx) * (c - a) / 2 + Math.abs(dy) * 0.15, Math.abs(dy) * (c - a) / 2 + Math.abs(dx) * 0.15, 0.12], BLOCK.map(q => q * (k % 2 ? 0.92 : 1.03)), MATTE)
    }
  }
  wall(u0, v1 - 0.15, u1, v1 - 0.15, 2.75); wall(u0 + 0.15, v0, u0 + 0.15, v1, 2.75, [3.6, 5.4, 1.4, 2.6]); wall(u1 - 0.15, v0, u1 - 0.15, 1, 1.5); wall(u1 - 0.15, 1, u1 - 0.15, 4, 0.75); wall(u1 - 0.15, 4, u1 - 0.15, v1, 2.25)
  wall(u0, v0 + 0.15, -5.6, v0 + 0.15, 2.0); wall(-4.4, v0 + 0.15, -0.6, v0 + 0.15, 1.25); wall(-0.6, v0 + 0.15, u1, v0 + 0.15, 0.5); wall(-3, v0, -3, v1, 1.5)
  for (const [x, y, h] of [[u0, v0, 2.4], [u0, v1, 2.75], [u1, v1, 2.25], [u1, v0, 0.9], [-3, v1, 1.5]]) for (const [p, q] of [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]]) b.tube([x + Math.sign(-x) * 0.15 + p, y + Math.sign(-y) * 0.15 + q, 0.4 + h], [x + Math.sign(-x) * 0.15 + p * 1.6, y + Math.sign(-y) * 0.15 + q * 1.6, 1.3 + h], 0.012, 0.012, RUST, METAL, 4)   // rebar out of the corners
  stick(b, 'three', [[-8.3, v0 - 0.02, 0.75], [-6.9, v0 - 0.02, 0.75], [-6.9, v0 - 0.02, 2.4], [-8.3, v0 - 0.02, 2.4]])
  for (const [x, y, z] of [[-1.8, v0 + 0.15, 1.8], [1.2, v0 + 0.15, 1.05], [u1 - 0.15, 2.4, 1.3]]) b.box([x, y, z], [0.2, 0.12, 0.12], BLOCK, MATTE)   // blocks left on top
  // scaffolding along the left wall
  for (let k = 0; k <= 4; k++) for (const x of [u0 - 0.35, u0 - 1.15]) b.tube([x, v0 + k * (v1 - v0) / 4, 0], [x, v0 + k * (v1 - v0) / 4, 3.4], 0.025, 0.025, [182, 186, 190], METAL, 6)
  for (const z of [1.3, 2.6]) { b.box([u0 - 0.75, (v0 + v1) / 2, z], [0.42, (v1 - v0) / 2, 0.025], WOOD, MATTE); for (const x of [u0 - 0.35, u0 - 1.15]) b.tube([x, v0, z + 0.9], [x, v1, z + 0.9], 0.022, 0.022, [182, 186, 190], METAL, 6) }
  // three pools to be: shuttering, blue sheet, rainwater
  for (const [x, y] of SITE.pits) {
    b.box([x, y, 0.01], [2.5, 1.15, 0.01], [96, 74, 52], MATTE).quad([[x - 2.3, y - 1, 0.05], [x + 1.2, y - 1, 0.05], [x + 0.6, y + 1, 0.05], [x - 2.3, y + 1, 0.05]], [40, 92, 180], CLOTH).quad([[x + 0.6, y - 0.4, 0.03], [x + 2.2, y - 0.4, 0.03], [x + 2.2, y + 0.9, 0.03], [x + 0.6, y + 0.9, 0.03]], [92, 116, 104], GLASS)
    for (const s of [-1, 1]) { b.box([x, y + s * 1.2, 0.2], [2.6, 0.05, 0.2], WOOD, MATTE); b.box([x + s * 2.55, y, 0.2], [0.05, 1.2, 0.2], WOOD, MATTE) }
  }
  // the skip: what came out of the schools
  const [sx, sy] = SITE.skip; b.add(new THREE.CylinderGeometry(1.1, 0.95, 1, 4, 1, true).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(2.65, 1.36, 1.2).translate(sx, sy, 0.62), [214, 110, 32], PAINT).box([sx, sy, 0.08], [1.7, 0.85, 0.06], [180, 92, 26], PAINT)
  face(b, 'skip', sx, sy - 1.04, 0.7, 2.4, 2.4 * 120 / 500)
  for (const [x, a] of [[-0.9, 0.3], [0.5, -0.25]]) { const q = new Builder(); q.box([0, 0, 0.72], [0.6, 0.2, 0.025], [168, 122, 70], MATTE); for (const s of [-1, 1]) q.tube([s * 0.5, 0, 0], [s * 0.5, 0, 0.7], 0.02, 0.02, [60, 90, 70], METAL, 6); b.put(q, sx + x, sy, 0.6, a) }   // old school desks
  b.add(new THREE.BoxGeometry(1.2, 0.06, 1.4).rotateX(-0.5).translate(sx + 1.2, sy + 0.4, 1.4), WHITE, PAINT).add(new THREE.BoxGeometry(1.05, 0.02, 1.25).rotateX(-0.5).translate(sx + 1.2, sy + 0.38, 1.4), [150, 180, 190], GLASS)   // an old school window
  b.add(new THREE.BoxGeometry(1.6, 0.05, 0.9).rotateX(0.55).translate(sx - 0.4, sy + 0.55, 1.35), [36, 74, 52], MATTE)   // a blackboard
  // the mixer, pallets of blocks, sand, and the board
  const [mx, my] = SITE.mixer; b.tube([mx, my, 0.9], [mx + 0.55, my + 0.2, 1.55], 0.42, 0.22, [230, 104, 26], PAINT, 14).tube([mx - 0.15, my - 0.05, 0.62], [mx, my, 0.9], 0.3, 0.42, [230, 104, 26], PAINT, 14)
  for (const s of [-1, 1]) b.tube([mx - 0.5, my + s * 0.45, 0.3], [mx + 0.5, my + s * 0.45, 0.3], 0.03, 0.03, [60, 60, 64], METAL, 6).tube([mx, my + s * 0.5, 0.25], [mx, my + s * 0.56, 0.25], 0.25, 0.25, [30, 30, 32], MATTE, 12)
  for (const [x, y] of SITE.pallets) { b.box([x, y, 0.07], [0.6, 0.5, 0.07], WOOD, MATTE); for (let k = 0; k < 3; k++) b.box([x, y, 0.27 + k * 0.25], [0.56, 0.46, 0.12], BLOCK.map(q => q * (k % 2 ? 0.95 : 1)), MATTE) }
  b.ball([SITE.sand[0], SITE.sand[1], 0], [1.3, 1.1, 0.7], [204, 178, 120], MATTE, 12)
  const [bx, by] = SITE.board; for (const s of [-1.1, 1.1]) b.tube([bx + s, by + 0.12, 0], [bx + s, by + 0.12, 2.5], 0.04, 0.04, [70, 72, 76], METAL, 6)
  b.box([bx, by + 0.06, 1.62], [1.28, 0.02, 0.7], [220, 220, 214], PAINT); face(b, 'site', bx, by + 0.03, 1.62, 2.5, 2.5 * 342 / 640)
  // a blue cabin with a heart in the door, for the workers who are never there
  b.box([-10.1, -6.9, 1.2], [0.6, 0.6, 1.2], [36, 96, 186], PAINT).box([-10.1, -6.9, 2.44], [0.66, 0.66, 0.05], [230, 232, 236], PAINT)
  return b
}

/** Dariusz Szelma: a beige trench coat with the collar up, a hat, grey stubble, eyes too wide open. Binoculars are the prop. */
function szelmaFigure() {
  const b = new Figure(), COAT = [176, 150, 104], skin = [222, 192, 170], hair = [132, 126, 120], HAT = [70, 62, 52]
  b.cloth([[-0.52, 0.24, 0.2], [-0.2, 0.22, 0.17], [0.1, 0.212, 0.16], [0.32, 0.222, 0.15], [0.46, 0.2, 0.12], [0.6, 0.11, 0.1]], COAT).box([0, 0, -0.02], [0.215, 0.165, 0.025], [120, 96, 64], CLOTH)   // the coat and its belt
  b.add(new THREE.CylinderGeometry(0.115, 0.1, 0.14, 12, 1, true).rotateX(Math.PI / 2).translate(0, -0.01, 0.6), COAT, CLOTH).joint(0)
  b.tube([0, 0, -0.06], [0, 0.008, 0.06], 0.052, 0.05, skin, CLOTH, 10, false).ball([0, 0.012, 0.145], [0.078, 0.094, 0.11], skin, CLOTH, 14).ball([0, 0.05, 0.075], [0.055, 0.058, 0.046], [190, 172, 160], CLOTH, 10).ball([0, 0.112, 0.128], [0.016, 0.022, 0.022], skin, CLOTH, 6)
  for (const s of [-1, 1]) {
    b.ball([s * 0.032, 0.088, 0.152], [0.018, 0.014, 0.016], [244, 244, 238], CLOTH, 8).ball([s * 0.032, 0.1, 0.152], [0.006, 0.006, 0.006], [20, 20, 22], CLOTH, 6)   // eyes too wide open
    b.add(new THREE.BoxGeometry(0.042, 0.01, 0.009).rotateY(s * 0.35).translate(s * 0.034, 0.1, 0.182), hair, CLOTH).ball([s * 0.078, 0.004, 0.135], [0.012, 0.02, 0.028], skin, CLOTH, 6)
  }
  b.ball([0, -0.03, 0.13], [0.083, 0.076, 0.078], hair, CLOTH, 10)
  b.tube([0, 0, 0.2], [0, 0, 0.21], 0.2, 0.2, HAT, CLOTH, 16).tube([0, -0.005, 0.2], [0, -0.005, 0.31], 0.098, 0.088, HAT, CLOTH, 14).tube([0, -0.005, 0.21], [0, -0.005, 0.24], 0.1, 0.098, [30, 26, 22], CLOTH, 14, false).joint(1)
  for (const [s, j] of [[-1, 2], [1, 3]] as const) {
    const { upper, fore } = ARM(s); b.ball([0, 0, 0], [0.075, 0.075, 0.075], COAT, CLOTH, 8).tube([0, 0, 0], [...upper], 0.07, 0.062, COAT, CLOTH, 8).joint(j)
    b.ball([0, 0, 0], [0.058, 0.058, 0.058], COAT, CLOTH, 8).tube([0, 0, 0], [fore[0], fore[1] * 0.8, fore[2] * 0.8], 0.058, 0.05, COAT, CLOTH, 8).ball([...fore], [0.033, 0.037, 0.05], skin, CLOTH, 8).joint(j + 6)
  }
  for (const j of [4, 6]) { b.tube([0, 0, 0.03], [0, 0, -0.44], 0.085, 0.07, [74, 70, 66], CLOTH, 10).joint(j); b.tube([0, 0, 0], [0, 0, -0.39], 0.066, 0.06, [74, 70, 66], CLOTH, 10).box([0, 0.045, -0.425], [0.046, 0.13, 0.034], [56, 36, 24], CLOTH, 0.85).joint(j + 1) }
  for (const s of [-1, 1]) b.tube([s * 0.036, -0.07, 0], [s * 0.036, 0.07, 0], 0.03, 0.026, [30, 30, 32], METAL, 10).tube([s * 0.036, 0.07, 0], [s * 0.036, 0.075, 0], 0.024, 0.024, [60, 110, 150], GLASS, 10)
  b.box([0, -0.02, 0], [0.022, 0.03, 0.012], [30, 30, 32], METAL).joint(10)
  return b
}

export function estateModel(e: Estate, world: World, mat: THREE.Material, depth: THREE.Material, shared: Uniforms, signs: THREE.IUniform) {
  const P = e.plan, group = new THREE.Group(), shadow = new THREE.Group(), all = new Builder()
  const G = P.gate, r = [Math.cos(G.heading), Math.sin(G.heading)], z0 = world.ground(G.x, G.y), za = world.ground(G.x - r[0] * G.span / 2, G.y - r[1] * G.span / 2), zb = world.ground(G.x + r[0] * G.span / 2, G.y + r[1] * G.span / 2)
  all.put(arch(G.span, za - z0, zb - z0), G.x, G.y, z0, G.heading)
  P.pools.forEach(([x, y], k) => all.put(pool(k), x, y, world.ground(x, y), P.site.a))
  const S = P.site, zs = world.ground(S.x, S.y); all.put(site(...S.half), S.x, S.y, zs, S.a)
  all.put(hedge(P.hedge.from, P.hedge.to, 0), 0, 0, world.ground(...P.hedge.from))
  const g = all.build(), m = new THREE.Mesh(g, mat), s = new THREE.Mesh(g, depth); group.add(m); shadow.add(s)
  const fig = new Puppet(szelmaFigure().build(), shared, signs, [1, 1]); group.add(fig.group); shadow.add(fig.shadow)
  const eyes = new THREE.Vector3(), chest = new THREE.Vector3(), q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), tmp = new THREE.Matrix4()
  return {
    group, shadow,
    draw(eye: { x: number; y: number }, t: number) {
      const d = Math.hypot(S.x - eye.x, S.y - eye.y) - 80; m.visible = d < 360; s.visible = d < 170
      const z = e.szelma, near = Math.hypot(z.x - eye.x, z.y - eye.y); fig.group.visible = near < 150; fig.shadow.visible = near < 60; if (!fig.group.visible) return
      fig.group.position.set(z.x, z.y, z.z); fig.group.rotation.z = z.heading; const u = z.lowered, twitch = Math.sin(t * 1.3) * Math.sin(t * 3.1) * 0.06 * (1 - u)
      fig.sit({ seat: 0.56, lean: 0.28 - 0.12 * u, turn: z.look + twitch, nod: 0.06 - 0.12 * u, knees: 0.15, apart: 0.22 }, (head, prop, left, right) => {
        eyes.set(0, 0.17, 0.152).applyMatrix4(head); chest.set(0, 0.3, 0.32); q.setFromRotationMatrix(tmp.extractRotation(head)); q0.identity(); q.slerp(q0, u)
        at.lerpVectors(eyes, chest, u); prop.compose(at, q, one); left.set(-0.06, -0.02, -0.03).applyMatrix4(prop); right.set(0.06, -0.02, -0.03).applyMatrix4(prop)
      })
    },
  }
}
