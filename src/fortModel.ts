/** Draws the fortress: scrap metal, razor wire, steel over every door, cameras, and everything a man needs on 1 January 2000.
 *  Frame: u to the east across the house, v to the north along it, z from the foot of the house. */
import * as THREE from 'three'
import { type Fort, YARD } from './fort'
import { Builder } from './shapes'
import { stick, type Sticker, wallSticker } from './stickers'
import { rng } from './textures'
import type { World } from './world'

type P3 = number[]
const M = [0, 0, 0, 0], PAINT = [0, 0.55, 0, 0], STEEL = [0, 1.1, 0, 0], SHINY = [1, 0, 0, 0], MESH = [7, 1, 0, 0], SHEET = [9, 0, 0, 0], GLASS = [2, 0, 0, 0]
const ZINC = [146, 152, 156], IRON = [86, 92, 98], DARK = [44, 47, 50], RUST = [118, 70, 44], WOOD = [134, 104, 70], OLD = [98, 78, 56], SAND = [158, 140, 102], CONCRETE = [150, 148, 140], FOIL = [214, 218, 222]
const HALF_TURN = Math.PI, EAVE = 4.81, RIDGE = 8.34, rand = rng(1989), any = (a: number, b: number) => a + (b - a) * rand(), pick = <T>(a: readonly T[]) => a[Math.floor(rand() * a.length)], dim = (c: P3, k: number) => c.map(v => v * k)

/** A flat thing on a wall that is looked at along +y; x to the right, its back on the wall at y = 0. */
const slab = (b: Builder, x: number, z: number, w: number, h: number, t: number, col: P3, info = STEEL) => b.box([x, -t / 2, z], [w / 2, t / 2, h / 2], col, info)
const rivets = (b: Builder, x: number, z: number, w: number, h: number, y: number, step = 0.3) => { for (const s of [-1, 1]) { for (let k = 0; k <= Math.round(w / step); k++) b.ball([x - w / 2 + 0.06 + (w - 0.12) * k / Math.round(w / step), y, z + s * (h / 2 - 0.06)], [0.022, 0.014, 0.022], ZINC, STEEL, 6); for (let k = 1; k < Math.round(h / step); k++) b.ball([x + s * (w / 2 - 0.06), y, z - h / 2 + 0.06 + (h - 0.12) * k / Math.round(h / step)], [0.022, 0.014, 0.022], ZINC, STEEL, 6) } }

/** What he did to a garage door, 2.5 x 2.15 m with its middle at x and its foot at 0.32. */
function cover(b: Builder, x: number, how: 'steel' | 'planks' | 'blocks') {
  if (how === 'steel') {
    const a = any(-0.05, 0.05); slab(b, x - 0.68, 1.42, 1.4, 2.36, 0.05, dim(IRON, 0.92)); slab(b, x + 0.66, 1.42 + a, 1.34, 2.3, 0.07, dim([104, 96, 88], 0.95)); rivets(b, x - 0.68, 1.42, 1.4, 2.36, -0.055); rivets(b, x + 0.66, 1.42 + a, 1.34, 2.3, -0.075)
    for (const z of [0.75, 1.95]) b.box([x, -0.12, z], [1.42, 0.04, 0.075], DARK, STEEL); slab(b, x + 0.3, 1.3, 0.7, 0.5, 0.1, dim(RUST, 1.1)); rivets(b, x + 0.3, 1.3, 0.7, 0.5, -0.105, 0.2)
  } else if (how === 'planks') for (let k = 0; k < 9; k++) { const z = 0.42 + k * 0.245, t = any(-0.05, 0.05), l = any(1.3, 1.5), y = -0.04 - 0.03 * (k % 2); b.add(new THREE.BoxGeometry(l * 2, 0.035, 0.2).rotateY(t).translate(x + any(-0.08, 0.08), y, z), dim(rand() < 0.5 ? WOOD : OLD, any(0.8, 1.05)), M); for (const s of [-1, 1]) b.ball([x + s * 1.15, y - 0.02, z + s * -t * 1.15], [0.014, 0.01, 0.014], DARK, STEEL, 5) }
  else for (let r = 0; r < 10; r++) for (let k = 0; k < 6; k++) { const o = r % 2 ? 0.22 : 0; b.box([x - 1.12 + k * 0.45 + o - 0.11, -0.05 + any(-0.012, 0.012), 0.42 + r * 0.225], [0.215, 0.07, 0.1], dim(CONCRETE, any(0.78, 1.02)), M) }
}

/** Two fingers of steel, a wheel from a ship, four bolts and a slit to look through. */
function vault(b: Builder) {
  slab(b, 0, 1.35, 2.75, 2.7, 0.16, dim(CONCRETE, 0.9), M); slab(b, 0, 1.24, 1.66, 2.5, 0.24, dim(DARK, 1.1)); slab(b, 0, 1.22, 1.36, 2.28, 0.42, [100, 108, 112]); rivets(b, 0, 1.22, 1.36, 2.28, -0.425, 0.19)
  for (const z of [0.45, 1.22, 2.0]) b.tube([-0.74, -0.36, z - 0.16], [-0.74, -0.36, z + 0.16], 0.075, 0.075, DARK, STEEL, 12).box([-0.5, -0.43, z], [0.26, 0.02, 0.05], DARK, STEEL)
  b.add(new THREE.TorusGeometry(0.25, 0.024, 8, 28).rotateX(Math.PI / 2).translate(0.08, -0.56, 1.12), [176, 40, 32], PAINT).tube([0.08, -0.42, 1.12], [0.08, -0.58, 1.12], 0.045, 0.045, ZINC, STEEL, 10)
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.3; b.tube([0.08, -0.56, 1.12], [0.08 + Math.cos(a) * 0.25, -0.56, 1.12 + Math.sin(a) * 0.25], 0.013, 0.013, [176, 40, 32], PAINT, 6) }
  for (const z of [0.4, 0.8, 1.45, 2.05]) b.tube([0.46, -0.46, z], [0.94, -0.46, z], 0.032, 0.032, ZINC, STEEL, 10).box([0.82, -0.3, z], [0.05, 0.16, 0.06], DARK, STEEL).box([0.6, -0.5, z - 0.1], [0.05, 0.025, 0.055], [196, 158, 60], SHINY).add(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI).rotateX(Math.PI / 2).translate(0.6, -0.5, z - 0.045), ZINC, STEEL)
  slab(b, 0, 1.78, 0.5, 0.19, 0.46, DARK).box([0, -0.2, 2.95], [0.95, 0.34, 0.04], IRON, STEEL); for (const s of [-1, 1]) b.tube([s * 0.85, 0, 3.25], [s * 0.85, -0.5, 2.98], 0.014, 0.014, ZINC, STEEL, 6)
}

/** Coil of razor wire along a line, radius .24. */
function coil(b: Builder, p: P3, q: P3) {
  const d = p.map((v, k) => q[k] - v), l = Math.hypot(...d), n = Math.max(1, Math.round(l / 0.27)), N = 11, e = d.map(v => v / l), s = [-e[1], e[0], 0]; let last: P3 | null = null
  for (let i = 0; i <= n * N; i++) { const t = i / N, a = t * Math.PI * 2, r = 0.24 + 0.02 * Math.sin(t * 2.3), at = [0, 1, 2].map(k => p[k] + e[k] * t / n * l + s[k] * Math.cos(a) * r + (k === 2 ? Math.sin(a) * r + 0.24 : 0)); if (last) b.tube(last, at, 0.007, 0.007, [176, 182, 186], STEEL, 3, false); if (i % 4 === 0 && last) b.box(at, [0.006 + 0.016 * Math.abs(Math.cos(a)), 0.006 + 0.016 * Math.abs(Math.sin(a)), 0.014], [196, 200, 204], STEEL); last = at }
}

function bags(b: Builder, rows: number) { for (let r = 0; r < rows; r++) for (let k = 0; k < (r % 2 ? 2 : 3); k++) b.ball([(k - (r % 2 ? 0.5 : 1)) * 0.42 + any(-0.03, 0.03), any(-0.04, 0.04), 0.1 + r * 0.17], [0.25, 0.19, 0.11], dim(SAND, any(0.82, 1.05)), M, 10) }
function barrel(b: Builder, col: P3, name?: Sticker, turn = 0) {
  b.tube([0, 0, 0], [0, 0, 0.88], 0.29, 0.29, col, PAINT, 18); for (const z of [0.02, 0.3, 0.58, 0.86]) b.tube([0, 0, z - 0.014], [0, 0, z + 0.014], 0.302, 0.302, col, PAINT, 18); b.tube([0.15, 0, 0.88], [0.15, 0, 0.91], 0.035, 0.035, DARK, M, 8)
  if (name) { const w = 0.62, S = 6; for (let k = 0; k < S; k++) { const p = (i: number, z: number) => { const a = turn + (i / S - 0.5) * w / 0.31; return [Math.cos(a) * 0.306, Math.sin(a) * 0.306, z] }; const n0 = b.v.length; stick(b, name, [p(k, 0.34), p(k + 1, 0.34), p(k + 1, 0.54), p(k, 0.54)]); const u = [n0, n0 + 1, n0 + 2, n0 + 3].map(i => b.v[i][6]), [l, r] = [u[0], u[1]]; for (const [i, t] of [[0, k / S], [1, (k + 1) / S], [2, (k + 1) / S], [3, k / S]]) b.v[n0 + i][6] = l + (r - l) * t } }
}
/** Pallet with tins. He has counted them. */
function beans(b: Builder) { for (let k = 0; k < 5; k++) b.box([0, -0.5 + k * 0.25, 0.12], [0.6, 0.05, 0.015], OLD, M); for (const x of [-0.5, 0, 0.5]) b.box([x, 0, 0.05], [0.05, 0.55, 0.05], OLD, M); for (let z = 0; z < 3; z++) for (let y = 0; y < 2; y++) for (let x = 0; x < (z === 2 ? 1 : 2); x++) { const o = [(x - 0.5) * 0.52 + any(-0.02, 0.02), (y - 0.5) * 0.42, 0.14 + z * 0.33]; b.box([o[0], o[1], o[2] + 0.16], [0.25, 0.2, 0.155], [170, 132, 86], M); const name = (z * 2 + x + y) % 2 ? 'more' : 'beans'; stick(b, name, [[o[0] - 0.255, o[1] + 0.17, o[2] + 0.04], [o[0] - 0.255, o[1] - 0.17, o[2] + 0.04], [o[0] - 0.255, o[1] - 0.17, o[2] + 0.28], [o[0] - 0.255, o[1] + 0.17, o[2] + 0.28]]) } }
function generator(b: Builder) { b.box([0, 0, 0.42], [0.42, 0.26, 0.2], [196, 92, 30], PAINT, 0.94).box([0.1, 0, 0.7], [0.24, 0.2, 0.08], [60, 62, 64], PAINT).tube([-0.3, -0.1, 0.6], [-0.3, -0.1, 1.15], 0.035, 0.035, RUST, M, 8).tube([0.28, -0.28, 0.42], [0.28, -0.31, 0.42], 0.11, 0.11, DARK, STEEL, 14); for (const s of [-1, 1]) for (const e of [-1, 1]) b.tube([s * 0.5, e * 0.32, 0], [s * 0.5, e * 0.32, 0.85], 0.022, 0.022, DARK, PAINT, 6).tube([-0.5, e * 0.32, e > 0 ? 0.85 : 0.12], [0.5, e * 0.32, e > 0 ? 0.85 : 0.12], 0.022, 0.022, DARK, PAINT, 6) }
/** Concrete ring with a lid; the periscope comes out next to it. */
function hatch(b: Builder) { b.tube([0, 0, -0.1], [0, 0, 0.42], 0.86, 0.82, dim(CONCRETE, 0.9), M, 22).tube([0, 0, 0.42], [0, 0, 0.5], 0.62, 0.6, IRON, STEEL, 22).add(new THREE.TorusGeometry(0.2, 0.022, 8, 20).translate(0, 0, 0.66), [176, 40, 32], PAINT).tube([0, 0, 0.5], [0, 0, 0.66], 0.035, 0.035, ZINC, STEEL, 8); for (let k = 0; k < 4; k++) b.tube([0, 0, 0.66], [Math.cos(k * 1.571) * 0.2, Math.sin(k * 1.571) * 0.2, 0.66], 0.012, 0.012, [176, 40, 32], PAINT, 5); for (let k = 0; k < 10; k++) b.ball([Math.cos(k * 0.628) * 0.54, Math.sin(k * 0.628) * 0.54, 0.5], [0.025, 0.025, 0.016], ZINC, STEEL, 6) }
/** An old coat, a gas mask and a saucepan. From a distance it is a guard. */
function scarecrow(b: Builder) {
  b.tube([0, 0, -0.1], [0, 0, 1.5], 0.03, 0.03, OLD, M, 8).tube([0, 0, 0.45], [0, 0, 1.46], 0.33, 0.19, [72, 78, 56], M, 12, false).tube([0, -0.72, 1.34], [0, 0.72, 1.4], 0.075, 0.075, [72, 78, 56], M, 10)
  b.ball([0, 0, 1.66], [0.12, 0.11, 0.15], [58, 62, 52], PAINT, 14).tube([0.08, 0, 1.6], [0.22, 0, 1.55], 0.05, 0.055, [42, 44, 40], PAINT, 10); for (const s of [-1, 1]) b.tube([0.09, s * 0.05, 1.69], [0.122, s * 0.056, 1.69], 0.034, 0.034, [150, 168, 160], GLASS, 10).ball([0, s * 0.78, s > 0 ? 1.4 : 1.33], [0.06, 0.07, 0.05], [196, 172, 60], PAINT, 8)
  b.ball([0, 0, 1.74], [0.17, 0.17, 0.12], [150, 154, 158], SHINY, 14).box([-0.27, 0, 1.78], [0.12, 0.018, 0.012], DARK, PAINT)
}
/** Even the gnome has understood. */
function gnome(b: Builder) {   // faces +x
  const turned = (p: number[][], S = 22) => { const g = new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(r, z)), S); return g.rotateX(Math.PI / 2) }
  b.add(turned([[0.0, 0.035], [0.105, 0.035], [0.118, 0.06], [0.122, 0.11], [0.112, 0.17], [0.092, 0.225], [0.066, 0.262], [0.04, 0.275]]), [44, 84, 164], PAINT).add(turned([[0.119, 0.118], [0.1265, 0.121], [0.1255, 0.143], [0.117, 0.146]]), DARK, PAINT).box([0.124, 0, 0.132], [0.006, 0.02, 0.016], [222, 178, 60], SHINY)
  for (const y of [-1, 1]) {
    b.ball([0.055, y * 0.055, 0.03], [0.072, 0.044, 0.036], [58, 40, 30], SHINY, 14).ball([0.03, y * 0.108, 0.2], [0.046, 0.036, 0.05], [44, 84, 164], PAINT, 12).tube([0.04, y * 0.112, 0.19], [0.108, y * 0.052, 0.165], 0.032, 0.026, [44, 84, 164], PAINT, 12).ball([0.118, y * 0.04, 0.163], [0.024, 0.024, 0.022], [232, 176, 146], PAINT, 12)
    b.ball([0.058, y * 0.026, 0.345], [0.0115, 0.0125, 0.0145], [250, 250, 246], SHINY, 12).ball([0.0675, y * 0.026, 0.344], [0.0045, 0.006, 0.007], [16, 18, 22], SHINY, 8).ball([0.057, y * 0.03, 0.367], [0.016, 0.022, 0.0075], [240, 238, 230], PAINT, 10).ball([0.05, y * 0.046, 0.318], [0.02, 0.016, 0.016], [238, 142, 124], PAINT, 10).ball([-0.004, y * 0.072, 0.33], [0.014, 0.011, 0.02], [226, 168, 138], PAINT, 10)
  }
  b.ball([0, 0, 0.33], [0.068, 0.068, 0.07], [232, 180, 150], PAINT, 20).ball([0.078, 0, 0.326], [0.021, 0.019, 0.018], [232, 120, 104], SHINY, 14)
  for (let k = 0; k < 9; k++) { const y = (k - 4) / 4, r = 1 - Math.abs(y) * 0.5; b.tube([0.054 - 0.022 * Math.abs(y), y * 0.052, 0.305], [0.106 - 0.045 * Math.abs(y), y * 0.034, 0.295 - 0.105 * r], 0.0195, 0.005, k % 2 ? [246, 244, 238] : [232, 230, 222], PAINT, 9) } for (const y of [-1, 1]) b.tube([0.08, y * 0.004, 0.307], [0.062, y * 0.046, 0.296], 0.011, 0.004, [250, 248, 242], PAINT, 8)
  const hat = turned([[0.088, 0.366], [0.094, 0.372], [0.082, 0.40], [0.060, 0.455], [0.038, 0.51], [0.018, 0.555], [0.003, 0.585]], 20), v = hat.getAttribute('position'); for (let k = 0; k < v.count; k++) { const z = v.getZ(k), f = 1 + 0.07 * Math.sin(k * 5.3) * Math.sin(z * 90); v.setXYZ(k, v.getX(k) * f - 0.05 * Math.max(0, z - 0.46) * 6 * (z - 0.44), v.getY(k) * f, z) } hat.computeVertexNormals(); b.add(hat, FOIL, SHINY)
}
/** Televisions that will not listen to anybody any more. */
function sets(b: Builder) { for (const [x, y, z, a, c] of [[0, 0, 0, 0.1, 0], [0.05, 0.06, 0.5, -0.2, 1], [-0.02, 0, 1.0, 0.3, 2]]) { const t = new Builder().box([0, 0, 0.24], [0.2, 0.31, 0.235], [[92, 58, 36], [44, 44, 46], [150, 144, 130]][c], PAINT).box([0.205, 0.04, 0.26], [0.008, 0.2, 0.16], [30, 38, 38], GLASS); for (const s of [-1, 1]) t.add(new THREE.BoxGeometry(0.02, 0.5, 0.07).rotateX(s * 0.65).translate(0.225, 0.04, 0.26), WOOD, M); b.put(t, x, y, z, a) } }
function bigDish(b: Builder) { const S = 20, at = (r: number, k: number) => [Math.cos(k / S * 6.28318) * r, Math.sin(k / S * 6.28318) * r, r * r * 0.32], d = new Builder(); for (let i = 0; i < 5; i++) for (let k = 0; k < S; k++) d.quad([at(i * 0.22, k), at((i + 1) * 0.22, k), at((i + 1) * 0.22, k + 1), at(i * 0.22, k + 1)], dim(FOIL, any(0.78, 1)), [0, 1.2, 0, 0]); for (let k = 0; k < 3; k++) d.tube(at(1.05, k * 6.6), [0, 0, 0.95], 0.012, 0.012, DARK, STEEL, 5); d.tube([0, 0, 0.88], [0, 0, 1.04], 0.06, 0.05, DARK, PAINT, 8); for (const v of d.v) { const t = 0.75, turn = (o: number) => { const y = v[o + 1], z = v[o + 2]; v[o + 1] = y * Math.cos(t) - z * Math.sin(t); v[o + 2] = y * Math.sin(t) + z * Math.cos(t) }; turn(0); turn(3) } b.put(d, 0, 0, 1.25, 2.6).tube([0, 0, -0.1], [0, 0, 1.3], 0.06, 0.05, ZINC, STEEL, 10); for (let k = 0; k < 3; k++) b.tube([0, 0, 0.8], [Math.cos(k * 2.094) * 0.55, Math.sin(k * 2.094) * 0.55, 0], 0.022, 0.022, ZINC, STEEL, 6) }
function hedgehog(b: Builder) { for (const [x, y, z] of [[0.6, 0.35, 0.55], [-0.6, 0.35, 0.55], [0, -0.7, 0.5]]) b.tube([-x * 0.85, -y * 0.85, 0.5 - z * 0.95], [x * 0.85, y * 0.85, 0.5 + z * 0.95], 0.062, 0.062, dim(RUST, any(0.85, 1.1)), STEEL, 4) }
/** Television aerial that has been improved. */
function yagi(b: Builder, z: number, a: number, n: number) { const c = Math.cos(a), s = Math.sin(a); b.tube([-c * 0.4, -s * 0.4, z], [c * 1.1, s * 1.1, z], 0.014, 0.014, ZINC, STEEL, 5); for (let k = 0; k < n; k++) { const t = -0.35 + k * 1.4 / (n - 1), w = 0.52 - k * 0.03; b.tube([c * t - s * w, s * t + c * w, z], [c * t + s * w, s * t - c * w, z], 0.008, 0.008, ZINC, STEEL, 4) } }
const speaker = (b: Builder, x: number, y: number, z: number, a: number) => { const c = Math.cos(a), s = Math.sin(a); b.tube([x, y, z], [x + c * 0.3, y + s * 0.3, z], 0.05, 0.19, [186, 190, 186], PAINT, 16, false).tube([x - c * 0.12, y - s * 0.12, z], [x, y, z], 0.075, 0.06, DARK, PAINT, 12).tube([x + c * 0.04, y + s * 0.04, z], [x + c * 0.2, y + s * 0.2, z], 0.03, 0.05, DARK, PAINT, 10) }

/** The gate from its right end: `w` wide, hangs at x = 0 to -w. */
function gateLeaf(w: number) {
  const b = new Builder(), net = new Builder(), F = 0.045
  for (const z of [0.12, 1.3, 2.36]) b.box([-w / 2, 0, z], [w / 2, F, F], DARK, PAINT); for (const x of [0, w / 3, 2 * w / 3, w]) b.box([-x + (x ? x === w ? F : 0 : -F), 0, 1.24], [F, F, 1.14], DARK, PAINT)
  for (const [k, c] of [[0, IRON], [1, [120, 60, 42]], [2, [92, 100, 92]]] as [number, P3][]) { const x = -w + (k + 0.5) * w / 3, p = new Builder(); slab(p, 0, 0.71, w / 3 - 0.06, 1.16, 0.03, c); rivets(p, 0, 0.71, w / 3 - 0.06, 1.16, -0.034, 0.24); b.put(p, x, -F) }
  net.quad([[-w, 0, 1.3], [0, 0, 1.3], [0, 0, 2.36], [-w, 0, 2.36]], ZINC, MESH, [[0, 0], [w, 0], [w, 1.06], [0, 1.06]])
  for (let k = 0; k <= 22; k++) b.tube([-w * k / 22, 0, 2.38], [-w * k / 22, 0, 2.6], 0.018, 0.002, DARK, STEEL, 5, false)
  wallSticker(b, 'nobody', -w / 2 - 0.1, -F - 0.06, 1.5, 2.05, 0.02); b.box([-w / 2 - 0.1, -F - 0.03, 1.5], [1.03, 0.012, 0.29], OLD, M); for (const x of [0.5, w - 0.5]) b.tube([-x, -0.03, 0.05], [-x, 0.03, 0.05], 0.05, 0.05, DARK, STEEL, 12)
  return { solid: b.build(), net: net.build() }
}

/** Looks along +x. */
function cameraHead() { return new Builder().box([0.02, 0, 0], [0.19, 0.07, 0.065], [222, 222, 214], PAINT).box([0.05, 0, 0.075], [0.23, 0.085, 0.008], [198, 198, 190], PAINT).tube([0.2, 0, 0], [0.25, 0, 0], 0.052, 0.048, DARK, PAINT, 14).tube([0.245, 0, 0], [0.252, 0, 0], 0.037, 0.037, [20, 26, 44], GLASS, 14).box([-0.03, 0.074, 0.03], [0.012, 0.004, 0.012], [255, 40, 24], [10, 1.2, 0, 0]).box([0.214, 0.04, 0.045], [0.004, 0.01, 0.01], [255, 40, 24], [10, 1.4, 0, 0]).build() }

export function fortModel(f: Fort, world: World, mat: THREE.Material, depth: THREE.Material) {
  const { plan } = f, group = new THREE.Group(), shadow = new THREE.Group(), b = new Builder(), net = new Builder(), wire = new Builder(), [hu, hv] = plan.half, [u0, v0, u1, v1] = plan.fence, [g0, g1] = plan.gate
  for (const g of [group, shadow]) { g.position.set(plan.x, plan.y, plan.z); g.rotation.z = plan.a * Math.PI / 180 }
  const ground = (u: number, v: number) => world.ground(...f.at(u, v)) - plan.z, stand = (p: readonly number[], part: Builder, a = 0) => b.put(part, p[0], p[1], ground(p[0], p[1]), a), make = (draw: (b: Builder) => void) => { const q = new Builder(); draw(q); return q }

  // the house: four walls, each drawn as seen from outside
  const wall = (x: number, y: number, a: number, draw: (b: Builder) => void) => b.put(make(draw), x, y, 0, a)
  wall(hu, 0, Math.PI / 2, q => { cover(q, -3.2, 'steel'); vault(q); cover(q, 3.2, 'planks'); wallSticker(q, 'away', -2.1, -0.03, 3.55, 5.6, -0.015); wallSticker(q, 'smile', 1.28, -0.2, 2.05, 0.42); for (const x of [-5.4, 5.6]) { q.box([x, -0.1, 3.3], [0.16, 0.1, 0.12], DARK, PAINT).box([x, -0.205, 3.3], [0.14, 0.008, 0.1], [255, 244, 214], [10, 0.8, 0, 0]) } })
  wall(0, -hv, 0, q => { for (const x of [-1.6, 1.6]) cover(q, x, 'steel'); wallSticker(q, 'eye', 0, -0.03, 3.75, 3.5, 0.02); slab(q, 0, 6.11, 1.5, 1.6, 0.05, IRON); rivets(q, 0, 6.11, 1.5, 1.6, -0.055); slab(q, 0, 6.3, 0.8, 0.24, 0.09, DARK); q.box([0, -0.092, 6.3], [0.3, 0.004, 0.03], [255, 60, 30], [10, 0.9, 0, 0]) })
  wall(0, hv, HALF_TURN, q => { for (const x of [-1.6, 1.6]) cover(q, x, 'planks'); wallSticker(q, 'side', 0, -0.05, 3.5, 3.1, -0.03); slab(q, 0, 3.5, 3.16, 0.78, 0.03, OLD, M); for (let k = 0; k < 24; k++) q.quad([[-0.66 + k % 6 * 0.22, -0.03 - any(0, 0.05), 5.4 + Math.floor(k / 6) * 0.36], [-0.44 + k % 6 * 0.22, -0.03 - any(0, 0.05), 5.4 + Math.floor(k / 6) * 0.36], [-0.44 + k % 6 * 0.22, -0.03 - any(0, 0.05), 5.76 + Math.floor(k / 6) * 0.36], [-0.66 + k % 6 * 0.22, -0.03 - any(0, 0.05), 5.76 + Math.floor(k / 6) * 0.36]], FOIL, SHINY) })
  wall(-hu, 0, -Math.PI / 2, q => { for (const x of [-3.2, 0, 3.2]) cover(q, x, x ? 'blocks' : 'steel') })
  for (const s of [-1, 1]) coil(wire, [s * (hu + 0.42), -hv - 0.2, EAVE - 0.28], [s * (hu + 0.42), hv + 0.2, EAVE - 0.28])

  // on the roof
  const roof = (u: number) => RIDGE - (RIDGE - EAVE) / hu * Math.abs(u) + 0.12, mast = (v: number, h: number) => b.tube([0, v, RIDGE - 0.4], [0, v, RIDGE + h], 0.045, 0.03, ZINC, STEEL, 8)
  mast(-3.4, 4.4); for (const [z, a, n] of [[4.2, 0.4, 9], [3.5, 2.3, 7], [2.9, -1.1, 8], [2.3, 4, 6]]) b.put(make(q => yagi(q, RIDGE + z, a, n)), 0, -3.4); for (const [u, v] of [[3, -6], [-3, -6], [3, -1], [-3, -1]]) b.tube([0, -3.4, RIDGE + 3.2], [u, v, roof(u)], 0.006, 0.006, DARK, STEEL, 3, false)
  speaker(b, 0.12, -3.4, RIDGE + 1.3, 0); speaker(b, 0, -3.52, RIDGE + 1.3, -Math.PI / 2); speaker(b, -0.12, -3.4, RIDGE + 1.3, HALF_TURN); mast(3.1, 1.15); mast(0.4, 3); b.put(make(q => yagi(q, RIDGE + 2.9, 1.2, 6)), 0, 0.4)
  for (const [u, v, a] of [[2.2, -5.2, 0.9], [2.6, 1.6, 0.5], [2.1, 4.8, 1.2]]) { const z = roof(u); b.tube([u, v, z - 0.1], [u, v, z + 0.45], 0.03, 0.03, ZINC, STEEL, 8); const d = new Builder(); d.add(new THREE.SphereGeometry(0.75, 18, 5, 0, 6.2832, 0, 0.6).rotateX(Math.PI).translate(0, 0, 0.66), [216, 216, 210], PAINT).tube([0, -0.3, 0.06], [0, 0, 0.5], 0.01, 0.01, DARK, STEEL, 4).ball([0, 0, 0.5], [0.045, 0.045, 0.06], DARK, PAINT, 8); for (const q of d.v) for (const o of [0, 3]) { const x = q[o], k = q[o + 2], t = 1.05; q[o] = x * Math.cos(t) + k * Math.sin(t); q[o + 2] = k * Math.cos(t) - x * Math.sin(t) } b.put(d, u, v, z + 0.45, a - 1.4) }

  // the fence: posts, mesh, three strands of wire, a coil on top, and whatever sheet metal there was
  const sides: [P3, P3, number][] = [[[u0, v0], [g0, v0], 0.5], [[g1, v0], [u1, v0], 0], [[u1, v0], [u1, v1], 0.42], [[u1, v1], [u0, v1], 0.55], [[u0, v1], [u0, v0], 0.6]], TINS = [[104, 118, 112], [126, 84, 58], [148, 148, 142], [72, 96, 118], [136, 112, 64], [92, 60, 48]]
  for (const [p, q, scrap] of sides) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 2.5), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = [e[1], -e[0]], a = Math.atan2(e[1], e[0]), at = (k: number, z: number, o = 0) => { const u = p[0] + (q[0] - p[0]) * k / n, v = p[1] + (q[1] - p[1]) * k / n; return [u + out[0] * o, v + out[1] * o, ground(u, v) + z] }
    for (let k = 0; k <= n; k++) { b.tube(at(k, -0.2), at(k, 2.42), 0.036, 0.036, ZINC, STEEL, 8).tube(at(k, 2.4), at(k, 2.76, 0.34), 0.024, 0.02, ZINC, STEEL, 6); if (!k) continue
      const A = at(k - 1, 0), B = at(k, 0), w = Math.hypot(B[0] - A[0], B[1] - A[1]), up = (c: P3, z: number) => [c[0], c[1], c[2] + z]; net.quad([up(A, 0.04), up(B, 0.04), up(B, 2.36), up(A, 2.36)], ZINC, MESH, [[0, 0], [w, 0], [w, 2.32], [0, 2.32]]); b.tube(up(A, 2.38), up(B, 2.38), 0.018, 0.018, ZINC, STEEL, 6, false)
      for (const t of [0.15, 0.58, 1]) { const c = at(k - 1, 2.4 + 0.36 * t, 0.34 * t), d = at(k, 2.4 + 0.36 * t, 0.34 * t); wire.tube(c, d, 0.005, 0.005, [150, 150, 150], STEEL, 3, false); for (let j = 1; j < 9; j++) { const m = c.map((v, i) => v + (d[i] - v) * j / 9); wire.tube([m[0] - 0.02, m[1] + 0.012, m[2] - 0.026], [m[0] + 0.02, m[1] - 0.012, m[2] + 0.026], 0.004, 0.004, [168, 168, 168], STEEL, 3, false) } }
      coil(wire, at(k - 1, 2.36, 0.05), at(k, 2.36, 0.05))
      if (rand() < scrap) { const s = new Builder(), h = any(1.3, 2.15), c = pick(TINS), x = w / 2 + any(-0.08, 0.08), lean = any(-0.025, 0.025), hw = w / 2 - any(0, 0.18), y = -0.06; s.quad([[x - hw, y, 0.02], [x + hw, y, 0.02], [x + hw, y, h + lean * hw], [x - hw, y, h - lean * hw]], c, SHEET, [[0, 0], [hw * 8, 0], [hw * 8, h], [0, h]]); if (rand() < 0.45) { const j = any(-0.5, 0.3), t = pick(TINS); slab(s, x + j, any(0.5, 1.1), any(0.6, 1), any(0.5, 0.8), 0.1, t, PAINT) } if (rand() < 0.4) s.add(new THREE.BoxGeometry(w * 0.95, 0.03, 0.14).rotateY(any(-0.25, 0.25)).translate(x, -0.11, h * 0.6), WOOD, M); b.put(s, A[0], A[1], A[2], a) }
      else if (rand() < 0.35) { const s = new Builder(); for (let j = 0; j < 9; j++) s.box([0.5 + j * 0.15, -0.07, 0.62], [0.06, 0.012, 0.58], dim(OLD, any(0.8, 1.1)), M); for (const z of [0.2, 0.95]) s.box([1.1, -0.045, z], [0.68, 0.014, 0.05], OLD, M); b.put(s, A[0], A[1], A[2], a) }
    }
  }
  // tins on a string: whoever touches it, he hears it
  for (let u = u0 + 0.4; u < g0 - 0.3; u += 0.42) { const z = ground(u, v0) + 0.36; b.tube([u, v0 - 0.2, z - 0.1], [u, v0 - 0.2, z], 0.036, 0.036, pick([ZINC, [176, 60, 44], [196, 170, 70]]), STEEL, 9) } b.tube([u0, v0 - 0.2, ground(u0, v0) + 0.38], [g0, v0 - 0.2, ground(g0, v0) + 0.38], 0.004, 0.004, DARK, M, 3, false)

  // boards on the fence, the post with the buzzer
  const board = (name: Sticker, u: number, z: number, w: number, h: number, tilt = 0) => { const q = new Builder(); slab(q, 0, 0, w, h, 0.03, OLD, M); wallSticker(q, name, 0, -0.036, 0, w, 0); for (const v of q.v) for (const o of [0, 3]) { const x = v[o], k = v[o + 2]; v[o] = x * Math.cos(tilt) - k * Math.sin(tilt); v[o + 2] = x * Math.sin(tilt) + k * Math.cos(tilt) } b.put(q, u, v0 - 0.16, ground(u, v0) + z) }
  board('y2k', 5.35, 1.42, 1.7, 1.38, 0.02); board('visitors', 2.6, 1.5, 1.45, 0.86, -0.04); board('dog', 12.5, 1.45, 1.3, 0.77, 0.03); b.put(make(q => { slab(q, 0, 0, 2.6, 0.6, 0.03, OLD, M); wallSticker(q, 'side', 0, -0.036, 0, 2.6) }), u1 + 0.1, 3, 1.6 + ground(u1, 3), Math.PI / 2)
  { const z = ground(g1 + 0.3, v0), x = g1 + 0.28, y = v0 - 0.06; b.box([x, y, z + 1.5], [0.13, 0.13, 1.75], dim(IRON, 0.85), STEEL); b.box([g0 - 0.1, v0, z + 1.35], [0.1, 0.1, 1.5], dim(IRON, 0.85), STEEL); b.box([x, y - 0.17, z + 1.3], [0.11, 0.05, 0.19], [196, 196, 188], PAINT).tube([x, y - 0.22, z + 1.22], [x, y - 0.245, z + 1.22], 0.036, 0.036, [206, 30, 22], SHINY, 12); for (let k = 0; k < 4; k++) b.box([x, y - 0.222, z + 1.34 + k * 0.026], [0.07, 0.003, 0.006], DARK, M); speaker(b, x, y - 0.1, z + 2.75, -Math.PI / 2); b.box([x, y, z + 3.28], [0.15, 0.15, 0.03], DARK, STEEL) }
  for (const [u, v] of [[u1, v0], [u0, v0], [u1, v1]]) { const z = ground(u, v), a = Math.atan2(v, u); b.tube([u, v, z], [u, v, z + 4.1], 0.05, 0.04, ZINC, STEEL, 8); for (const t of [-0.35, 0.35]) { const q = new Builder().box([0.1, 0, 0], [0.09, 0.19, 0.14], DARK, PAINT).box([0.194, 0, 0], [0.006, 0.165, 0.115], [255, 246, 220], [10, 0.85, 0, 0]); b.put(q, u, v, z + 4, a + t) } }

  // the yard
  const Y = YARD; Y.bags.forEach((p, k) => stand(p, make(q => bags(q, k < 2 ? 5 : 4)), k < 2 ? Math.PI / 2 : 0))
  Y.barrels.forEach((p, k) => stand(p, make(q => barrel(q, k === 2 ? [150, 52, 36] : [34, 78, 148], k < 3 ? (k === 2 ? 'not' : 'water') : undefined, HALF_TURN + 0.2)))); stand(Y.beans, make(beans)); stand(Y.generator, make(generator), 0.2); stand(Y.hatch, make(hatch)); stand(Y.scarecrow, make(scarecrow), -2.3); stand(Y.gnome, make(gnome), 2.2); stand(Y.dish, make(bigDish)); stand(Y.sets, make(sets)); for (const p of Y.hedgehogs) stand(p, make(hedgehog), any(0, 2))
  { let p = [12.3, 4.5]; for (const q of [[11.2, 4.1], [9.8, 4.7], [8.2, 4.0], [6.4, 3.4], [hu, 2.2]]) { b.tube([...p, ground(p[0], p[1]) + 0.03], [...q, ground(q[0], q[1]) + 0.03], 0.018, 0.018, [196, 84, 24], M, 6, false); p = q } }
  for (let r = 0; r < 5; r++) for (let k = 0; k < 24 - r; k++) { const v = -4.2 + k * 0.27 + r * 0.13, z = ground(Y.wood[0], v) + 0.12 + r * 0.22, R = any(0.1, 0.135), c = dim(WOOD, any(0.85, 1.15)); b.tube([Y.wood[0] - 0.36, v, z], [Y.wood[0] + 0.36, v, z], R, R, dim(OLD, 0.8), M, 8, false); for (const s of [-1, 1]) b.ball([Y.wood[0] + s * 0.36, v, z], [0.004, R, R], c, M, 8) }
  for (const c of f.cameras) { const in4 = Math.abs(c.u) < 6, s = Math.sign(c.u); if (in4) b.tube([s * hu, c.v, c.z + 0.16], [c.u, c.v, c.z + 0.16], 0.022, 0.022, DARK, STEEL, 6).tube([c.u, c.v, c.z + 0.16], [c.u, c.v, c.z + 0.05], 0.022, 0.022, DARK, STEEL, 6); else b.tube([c.u, c.v, c.z - 0.75], [c.u, c.v, c.z - 0.05], 0.028, 0.022, DARK, STEEL, 6) }

  const pair = (g: THREE.BufferGeometry, cast = true) => { const m = [new THREE.Mesh(g, mat)]; group.add(m[0]); if (cast) { m.push(new THREE.Mesh(g, depth)); shadow.add(m[1]) } return m }
  pair(b.build()); pair(net.build(), false); const wires = pair(wire.build(), false)[0]
  const leaf = gateLeaf(g1 - g0 + 0.1), gate = [...pair(leaf.solid), ...pair(leaf.net, false)], gz = ground(8.8, v0), eye = cameraHead(), heads = f.cameras.map(c => { const m = pair(eye); for (const k of m) { k.position.set(c.u, c.v, c.z); k.rotation.order = 'ZYX' } return m })
  const radar = pair(make(q => { q.box([0, 0, 0], [0.09, 0.09, 0.1], DARK, PAINT).box([0, 0, 0.16], [0.95, 0.07, 0.055], [222, 222, 214], PAINT).box([0, -0.072, 0.16], [0.9, 0.004, 0.02], [190, 40, 30], PAINT) }).build()); for (const m of radar) m.position.set(0, 3.1, RIDGE + 1.2)
  const scope = pair(make(q => { q.tube([0, 0, -1.2], [0, 0, 0.42], 0.05, 0.05, IRON, STEEL, 10).box([0.05, 0, 0.5], [0.13, 0.075, 0.085], IRON, STEEL).tube([0.17, 0, 0.5], [0.19, 0, 0.5], 0.055, 0.055, [120, 160, 190], GLASS, 12) }).build())
  const slit = new THREE.Mesh(make(q => { q.box([0, 0, 0], [0.006, 0.2, 0.045], [255, 168, 72], [10, 1, 0, 0]) }).build(), mat), lamp = new THREE.Mesh(make(q => { q.ball([0, 0, 0], [0.11, 0.11, 0.13], [255, 40, 20], [10, 1.6, 0, 0], 12) }).build(), mat), dull = new Builder().ball([0, 0, 0], [0.1, 0.1, 0.12], [120, 24, 18], SHINY, 12).build()
  const screens = new THREE.Mesh(make(q => { for (const [x, y, z, a] of [[0, 0, 0, 0.1], [0.05, 0.06, 0.5, -0.2], [-0.02, 0, 1.0, 0.3]]) q.put(new Builder().box([0.214, 0.04, 0.26], [0.003, 0.18, 0.14], [150, 210, 255], [10, 1.5, 0, 0]), x, y, z, a) }).build(), mat); screens.position.set(Y.sets[0], Y.sets[1], ground(Y.sets[0], Y.sets[1])); group.add(screens)
  slit.position.set(hu + 0.47, 0, 1.78); group.add(slit, lamp); const beacons = [[g1 + 0.28, v0 - 0.06, ground(g1, v0) + 3.4], [hu + 0.3, 0, 3.12]].map(([x, y, z]) => { const m = new THREE.Mesh(dull, mat), l = lamp.clone(); for (const k of [m, l]) { k.position.set(x, y, z); group.add(k) } return l }); group.remove(lamp)
  for (const m of [...group.children, ...shadow.children]) m.updateMatrix()
  return {
    group, shadow,
    draw(view: { x: number; y: number }, t: number) {
      const d = Math.hypot(view.x - plan.x, view.y - plan.y); group.visible = d < 600; shadow.visible = d < 130; wires.visible = d < 130; if (d > 260) return
      const e = f.gate * f.gate * (3 - 2 * f.gate); for (const m of gate) m.position.set(g1 + 0.05 - e * (g1 - g0 + 0.1), v0 + 0.14, gz + (f.gate > 0 && f.gate < 1 ? 0.004 * Math.sin(t * 60) : 0))
      f.cameras.forEach((c, k) => { for (const m of heads[k]) m.rotation.set(0, -c.pitch, c.yaw) }); for (const m of radar) m.rotation.z = t * 1.7
      for (const m of scope) { m.position.set(Y.hatch[0] + 0.1, Y.hatch[1] - 0.72, ground(Y.hatch[0], Y.hatch[1]) + 0.85 - f.scope.duck * 1.05); m.rotation.z = f.scope.yaw }
      screens.visible = f.tv && Math.sin(t * 47) * Math.sin(t * 13.7) > -0.55; slit.visible = f.slit > 0.03; slit.scale.z = f.slit; for (const l of beacons) l.visible = f.flash > 0.5
    },
  }
}
