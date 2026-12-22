/** The balloon of Ciuchex with its net, basket and sacks of pepper; what stands on the roof; what stands on Wzgórze Kammlera. */
import * as THREE from 'three'
import { Balloon } from './balloon'
import { Builder, CLOTH } from './shapes'
import { crate } from './ciuchexModel'
import { roundSticker, stick, type Sticker } from './stickers'

const M = [0, 0, -1, 0], STEEL = [0, 1.8, -1, 0], SILK = [0, 0.7, -1, 0], LAMP = (k: number) => [10, k, 0, 0], YELLOW = [244, 200, 32], DARK = [32, 32, 36], CHROME = [200, 204, 208], WOOD = [134, 96, 60], ROPE = [172, 146, 104], WICKER = [176, 128, 74]
/** Where the skin is at height `k` from -1 (mouth) to 1 (top). */
const bulge = (k: number) => k > -0.15 ? Math.sqrt(Math.max(0, 1 - ((k + 0.15) / 1.15) ** 2)) : Math.max(0.12, Math.cos((k + 0.15) * 1.52))
/** `lit`: how brightly the flame shines through the silk. */
export function balloonGeometry(lit: number) {
  const b = new Builder(), R = Balloon.R, H = Balloon.HIGH, S = 24, N = 18, at = (i: number, k: number, o = 1) => { const a = i / S * Math.PI * 2, r = bulge(k) * R * o * (1 + 0.012 * Math.cos(i * Math.PI)); return [Math.cos(a) * r, Math.sin(a) * r, k * H] }
  for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { const k0 = -1 + 2 * j / N, k1 = -1 + 2 * (j + 1) / N, dark = j < 2 || i % 6 === 0; b.quad([at(i, k0), at(i + 1, k0), at(i + 1, k1), at(i, k1)], dark ? [206, 132, 14] : YELLOW, SILK) }
  for (let k = 0; k < b.v.length; k++) { const v = b.v[k], x = v[0], y = v[1], z = v[2] + 0.15 * H, l = Math.hypot(x / R / R, y / R / R, z / H / H) || 1; v[3] = x / R / R / l; v[4] = y / R / R / l; v[5] = z / H / H / l }   // one round skin, not flat gores
  for (const v of b.v) { const k = v[2] / H; v[12] = 10; v[13] = lit * (0.30 + 0.95 * Math.max(0, 0.55 - 0.5 * k) ** 1.5); v[14] = v[15] = 0 }
  // the net that a robber was once caught in
  for (let i = 0; i < S; i += 2) for (let j = 3; j < N; j++) { const f = (n: number) => -1 + 2 * n / N; b.tube(at(i, f(j), 1.012), at(i + 1, f(j + 1), 1.012), 0.018, 0.018, ROPE, M, 4, false).tube(at(i + 1, f(j), 1.012), at(i, f(j + 1), 1.012), 0.018, 0.018, ROPE, M, 4, false) }
  // basket, ropes, burner, and bags of cash and pepper over the side
  const z = -Balloon.DROP; for (let i = 0; i < S; i += 3) { const a = i / S * Math.PI * 2; b.tube(at(i, -0.62, 1.01), [Math.cos(a) * 0.95, Math.sin(a) * 0.95, z + 1.15], 0.014, 0.014, ROPE, M, 4, false) }
  for (let k = 0; k < 7; k++) b.add(new THREE.TorusGeometry(1.0 - 0.012 * (k % 2), 0.085, 6, 28).translate(0, 0, z + 0.12 + k * 0.165), WICKER.map(q => q * (k % 2 ? 0.86 : 1.05)), M); b.add(new THREE.CylinderGeometry(0.98, 0.98, 0.06, 24).rotateX(Math.PI / 2).translate(0, 0, z + 0.03), WICKER, M).add(new THREE.TorusGeometry(1.02, 0.07, 8, 28).translate(0, 0, z + 1.24), [92, 58, 36], M)
  b.tube([0, 0, z + 3.0], [0, 0, z + 3.5], 0.10, 0.16, CHROME, STEEL, 14, false).add(new THREE.TorusGeometry(0.22, 0.025, 6, 18).translate(0, 0, z + 3.05), CHROME, STEEL); for (const a of [0.7, 2.27, 3.84, 5.41]) b.tube([Math.cos(a) * 0.9, Math.sin(a) * 0.9, z + 1.25], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, z + 3.05], 0.018, 0.018, CHROME, STEEL, 6)
  for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3; sack(b, [Math.cos(a) * 1.22, Math.sin(a) * 1.22, z + 0.55], k % 2 ? [196, 178, 142] : [120, 112, 96]) }
  // WEATHER BALLOON, by hand, and under it the firm, which nobody thought of painting over
  for (const turn of [0, Math.PI]) { const on = (low: number, off: number) => (u: number, v: number): [number[], number[]] => { const z = low + v, k = z / H, r = bulge(k) * R + off, a = turn + u / R, n = [Math.sin(a), -Math.cos(a), 0.25 * k]; return [[Math.sin(a) * r, -Math.cos(a) * r, z], n] }; roundSticker(b, 'ciuchex', 4.2, on(-1.5, 0.11)); roundSticker(b, 'weather', 8.4, on(0.9, 0.12)) }
  return b.build()
}
const sack = (b: Builder, [x, y, z]: number[], c: number[]) => b.ball([x, y, z], [0.19, 0.19, 0.25], c, CLOTH, 12).tube([x, y, z + 0.2], [x, y, z + 0.34], 0.05, 0.09, c, CLOTH, 8, false).tube([x, y, z + 0.22], [x, y, z + 0.25], 0.062, 0.062, ROPE, M, 8, false)
export const sackGeometry = () => sack(new Builder(), [0, 0, 0], [196, 178, 142]).build()
/** The flame of the burner, drawn when it roars. */
export const flameGeometry = () => new Builder().tube([0, 0, 0], [0, 0, 0.9], 0.13, 0.20, [90, 140, 255], LAMP(1.4), 12, false).tube([0, 0, 0.5], [0, 0, 2.3], 0.17, 0.01, [255, 150, 40], LAMP(2.2), 12, false).build()

/** Aerials, a hatch, somebody's deck chair, and planks at the end: in the frame of the run, x to the right, y ahead, 0 on the roof. */
export function roofGeometry(ramp: { at: number; side: number; l: number; w: number; h: number }) {
  const b = new Builder(), r = ramp, aerial = (x: number, y: number, h: number, a: number) => { b.tube([x, y, 0], [x, y, h], 0.025, 0.018, CHROME, STEEL, 6); const c = Math.cos(a), s = Math.sin(a), z = h - 0.15; b.tube([x - c * 0.9, y - s * 0.9, z], [x + c * 0.9, y + s * 0.9, z], 0.012, 0.012, CHROME, STEEL, 5); for (let k = 0; k < 8; k++) { const o = -0.85 + k * 0.24, w = 0.42 - 0.03 * k; b.tube([x + c * o + s * w, y + s * o - c * w, z], [x + c * o - s * w, y + s * o + c * w, z], 0.007, 0.007, CHROME, STEEL, 4) } }
  for (const [x, y, h, a] of [[4.6, -30, 3.2, 0.4], [-0.9, -21.5, 2.6, 0.9], [4.9, -8, 3.6, 0.2], [2.4, 6.5, 2.8, 1.2], [5.1, 15, 3.3, 0.7], [2.2, 27, 3.0, 0.1], [0.4, 32, 2.4, 1.0]]) aerial(x, y, h, a)
  b.box([2.6, -33.5, 0.45], [0.7, 0.9, 0.45], [150, 146, 138], M).box([2.6, -33.5, 0.93], [0.78, 0.98, 0.04], [96, 100, 104], STEEL).put(new Builder().box([0, 0.9, 0], [0.75, 0.9, 0.03], [96, 100, 104], STEEL), 2.6, -32.6, 0.95, 0)
  { const q = new Builder(); for (const x of [-0.3, 0.3]) q.tube([x, -0.55, 0.05], [x, 0.55, 0.95], 0.018, 0.018, WOOD, M, 6).tube([x, 0.45, 0.05], [x, -0.5, 0.45], 0.018, 0.018, WOOD, M, 6); q.quad([[-0.28, -0.45, 0.38], [0.28, -0.45, 0.38], [0.28, 0.05, 0.42], [-0.28, 0.05, 0.42]], [206, 60, 52], CLOTH).quad([[-0.28, 0.05, 0.42], [0.28, 0.05, 0.42], [0.28, 0.52, 0.92], [-0.28, 0.52, 0.92]], [240, 236, 224], CLOTH); b.put(q, 4.2, 3, 0, 2.2) }
  // planks on crates
  const deep = 0.05; for (let k = 0; k < 7; k++) { const x = r.side - r.w / 2 + (k + 0.5) * r.w / 7, w = r.w / 14 - 0.012, c = WOOD.map(q => q * (0.8 + 0.07 * (k * 5 % 6))), p = [[x - w, r.at, 0.01], [x + w, r.at, 0.01], [x + w, r.at + r.l, r.h], [x - w, r.at + r.l, r.h]]; b.quad(p, c, M).quad([p[3], p[2], [x + w, r.at + r.l, r.h - deep], [x - w, r.at + r.l, r.h - deep]], c.map(q => q * 0.8), M) }
  for (const s of [-1, 1]) b.quad([[r.side + s * r.w / 2, r.at, 0], [r.side + s * r.w / 2, r.at + r.l, 0], [r.side + s * r.w / 2, r.at + r.l, r.h], [r.side + s * r.w / 2, r.at, 0.02]], WOOD.map(q => q * 0.6), M); b.box([r.side, r.at + r.l - 0.5, r.h / 2 - 0.05], [r.w / 2 - 0.1, 0.35, r.h / 2 - 0.08], YELLOW, M)
  // ropes of the mooring
  for (const s of [-1.6, 2.6]) b.tube([r.side + s, 39.6, 0], [r.side + s, 39.6, 0.5], 0.05, 0.04, DARK, STEEL, 8)
  return b.build()
}

/** The rocks on top, and a hole in them that goes under two rivers. It opens toward -y. */
export function caveGeometry() {
  const q = new Builder(); q.add(new THREE.CircleGeometry(1.45, 24, 0, Math.PI).rotateX(Math.PI / 2), [5, 5, 7], M).add(new THREE.PlaneGeometry(2.9, 1.2).rotateX(Math.PI / 2).translate(0, 0, -0.6), [5, 5, 7], M)
  for (let row = 0; row < 5; row++) for (let k = 0; k < 13; k++) { const a = Math.PI * (k + (row % 2) * 0.5) / 12.5, r = (1.72 + 0.14 * Math.sin(k * 5 + row)) * (1 - 0.055 * row * row), g = 98 + 16 * Math.sin(k * 9 + row * 4); q.ball([Math.cos(a) * r, 0.1 + row * 0.55 + 0.1 * Math.sin(k * 3 + row), Math.sin(a) * r - 0.1], [0.42 + 0.10 * Math.sin(k * 7 + row), 0.44, 0.38 + 0.08 * Math.cos(k * 4 + row)], [g, g - 3, g - 9], [0, 0.2, 0, 0], 9) }
  for (const [x, y, r] of [[-2.6, -0.5, 0.5], [2.5, -0.3, 0.62], [-3.3, 0.4, 0.34], [3.2, 0.9, 0.42], [1.9, -1.0, 0.24]]) q.ball([x, y, r * 0.35], [r, r * 0.8, r * 0.7], [104, 102, 96], [0, 0.2, 0, 0], 9)
  return q.build()
}
/** The Bóbr takes in the Kwisa at the foot of the hill: two ribbons of water seen from above. `z`: height of the ground at x, y. */
export function riversGeometry(z: (x: number, y: number) => number) {
  const b = new Builder(), way = (p: number[][], w: number) => { for (let k = 0; k < p.length - 1; k++) for (let n = 0; n < 6; n++) { const at = (t: number) => { const i = Math.min(p.length - 2, Math.floor(t)), f = t - i, P = (j: number) => p[Math.max(0, Math.min(p.length - 1, j))], a = P(i - 1), c = P(i), d = P(i + 1), e = P(i + 2); return [0, 1].map(q => 0.5 * (2 * c[q] + (d[q] - a[q]) * f + (2 * a[q] - 5 * c[q] + 4 * d[q] - e[q]) * f * f + (3 * c[q] - a[q] - 3 * d[q] + e[q]) * f * f * f)) }, o = (t: number, s: number) => { const [x, y] = at(t), [u, v] = at(t + 0.02), l = Math.hypot(u - x, v - y) || 1, X = x - (v - y) / l * s * w / 2, Y = y + (u - x) / l * s * w / 2; return [X, Y, z(x, y) + 0.32] }, t0 = Math.min(p.length - 1.03, k + n / 6), t1 = Math.min(p.length - 1.02, k + (n + 1) / 6); b.quad([o(t0, -1), o(t0, 1), o(t1, 1), o(t1, -1)], [30, 42, 54], [0, 1.3, -1, 0]) } }
  way([[-150, 60], [-88, 34], [-66, -14], [-40, -62], [14, -80], [70, -96], [150, -92]], 19); way([[-170, -110], [-118, -84], [-74, -72], [-34, -64]], 12); return b.build()
}

/** Old Skinder's television, home again: the screen toward -y, the evening news on it. */
export function televisionGeometry() { const b = new Builder(); b.box([0, 0, 0.24], [0.30, 0.22, 0.235], [92, 84, 72], [0, 0.7, -1, 0]).box([-0.045, -0.222, 0.25], [0.225, 0.004, 0.185], [20, 22, 24], STEEL).quad([[-0.245, -0.230, 0.085], [0.155, -0.230, 0.085], [0.155, -0.230, 0.415], [-0.245, -0.230, 0.415]], [150, 190, 255], LAMP(1.1)).box([-0.045, -0.232, 0.17], [0.09, 0.002, 0.085], [40, 44, 70], CLOTH).ball([-0.045, -0.234, 0.30], [0.045, 0.004, 0.055], [226, 178, 150], CLOTH, 12); for (const z of [0.36, 0.28]) b.tube([0.235, -0.222, z], [0.235, -0.246, z], 0.024, 0.020, [40, 36, 32], STEEL, 12); return b.build() }
/** Ropes of the net round a motorbike and its rider: in the frame of the bike. */
export function tangleGeometry() {
  const b = new Builder(), rope = (p: number[][]) => { for (let i = 0; i + 1 < p.length; i++) b.tube(p[i], p[i + 1], 0.010, 0.010, ROPE, M, 5, false) }; for (let k = 0; k < 6; k++) { const y = -1.05 + k * 0.40, front = k > 2, out = 0.60 + 0.06 * Math.sin(k * 2); rope(front ? [[-1.3, y, 0.55], [-0.2, y + 0.03, 0.36], [0.45, y + 0.05, 0.30], [0.28, y + 0.08, -0.12], [-1.7, y + 0.1, -0.6]] : [[-0.9, y - 0.2, 2.5], [out * 0.7, y, 1.5], [out, y + 0.05, 0.7], [0.28, y + 0.08, -0.12], [-1.7, y + 0.1, -0.6]]) }
  for (const [z, o, n] of [[0.02, 0.36, 6], [0.72, 0.60, 3], [1.3, 0.50, 3]]) for (let k = 0; k + 1 < n; k++) b.tube([o, -1.05 + k * 0.40, z], [o, -1.05 + (k + 1) * 0.40, z + 0.04 * Math.sin(k * 3)], 0.009, 0.009, ROPE, M, 5, false); return b.build()
}
/** A label on a side of a box that looks along -y: middle, width. */
const label = (b: Builder, n: Sticker, x: number, y: number, z: number, w: number) => { const h = w * 110 / 270 / 2; stick(b, n, [[x - w / 2, y, z - h], [x + w / 2, y, z - h], [x + w / 2, y, z + h], [x - w / 2, y, z + h]]) }
/** Smoke for a school disco. The nozzle toward -y. */
export function smokeGeometry() { const b = new Builder(); b.box([0, 0, 0.24], [0.36, 0.24, 0.16], [34, 34, 38], STEEL).box([0, 0, 0.42], [0.30, 0.03, 0.025], [60, 60, 64], STEEL).tube([-0.22, -0.24, 0.30], [-0.22, -0.42, 0.33], 0.05, 0.08, CHROME, STEEL, 14, false).ball([0.28, -0.245, 0.35], [0.022, 0.012, 0.022], [255, 60, 40], LAMP(2.4), 8); for (const x of [-0.3, 0.3]) b.box([x, 0, 0.04], [0.04, 0.2, 0.04], [20, 20, 22], M); label(b, 'school', 0.06, -0.246, 0.24, 0.46); return b.build() }
/** A motor that shakes a chain. */
export function chainGeometry() {
  const b = new Builder(); for (const s of [-1, 1]) b.tube([s * 0.7, -0.35, 0], [s * 0.15, 0, 2.1], 0.035, 0.03, [120, 90, 70], STEEL, 8).tube([s * 0.7, 0.35, 0], [s * 0.15, 0, 2.1], 0.035, 0.03, [120, 90, 70], STEEL, 8); b.tube([-0.3, 0, 2.1], [0.3, 0, 2.1], 0.03, 0.03, CHROME, STEEL, 8)
  b.box([0.55, -0.1, 0.95], [0.24, 0.18, 0.17], [208, 172, 40], STEEL).tube([0.28, -0.1, 0.95], [0.10, -0.1, 0.95], 0.13, 0.13, DARK, STEEL, 16); label(b, 'gas', 0.55, -0.286, 0.95, 0.44); for (let k = 0; k < 17; k++) b.add(new THREE.TorusGeometry(0.055, 0.014, 6, 12).scale(1, 1.35, 1).rotateX(Math.PI / 2).rotateZ(k % 2 ? Math.PI / 2 : 0).translate(-0.02 + 0.03 * Math.sin(k), 0, 2.0 - k * 0.112), CHROME, STEEL); return b.build()
}
/** Two horns on a pole and the tape they play. */
export function hornsGeometry() {
  const b = new Builder(); b.tube([0, 0, 0], [0, 0, 2.7], 0.04, 0.035, [150, 154, 150], STEEL, 10); for (const s of [-1, 1]) b.tube([s * 0.10, -0.06, 2.5], [s * 0.36, -0.42, 2.46], 0.06, 0.24, [196, 200, 194], [0, 0.6, -1, 0], 20, false).tube([s * 0.04, 0.02, 2.5], [s * 0.12, -0.08, 2.5], 0.075, 0.065, DARK, STEEL, 12)
  b.box([0.05, -0.28, 0.30], [0.34, 0.22, 0.12], [92, 70, 50], [0, 0.7, -1, 0]).box([0.05, -0.28, 0.09], [0.3, 0.2, 0.09], WOOD, M); for (const x of [-0.11, 0.21]) { b.tube([x, -0.28, 0.42], [x, -0.28, 0.435], 0.13, 0.13, [40, 34, 30], STEEL, 22).tube([x, -0.28, 0.435], [x, -0.28, 0.445], 0.035, 0.035, CHROME, STEEL, 12); for (let k = 0; k < 3; k++) b.box([x + 0.08 * Math.cos(k * 2.094), -0.28 + 0.08 * Math.sin(k * 2.094), 0.438], [0.02, 0.02, 0.003], CHROME, STEEL) } label(b, 'meteo', 0.05, -0.506, 0.30, 0.5); return b.build()
}
/** One orange cable for all of them, and its plug in the grass. `z`: height of the ground at x, y from the top of the hill; the plug lies at `end`. */
export function cableGeometry(from: [number, number][], end: [number, number], z: (x: number, y: number) => number) {
  const b = new Builder(), C = [236, 110, 30], knot: [number, number] = [0.6, -1.2], run = (a: number[], c: number[], bend: number) => { const n = 26, at = (k: number) => { const t = k / n, w = Math.sin(t * Math.PI) * bend * Math.sin(t * 9), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = a[0] + (c[0] - a[0]) * t - (c[1] - a[1]) / l * w, y = a[1] + (c[1] - a[1]) * t + (c[0] - a[0]) / l * w; return [x, y, z(x, y) + 0.05] }; for (let k = 0; k < n; k++) b.tube(at(k), at(k + 1), 0.022, 0.022, C, [0, 0.8, -1, 0], 6, false) }
  for (const [k, p] of from.entries()) run(p, knot, 0.5 + 0.2 * k); run(knot, end, 0.7); const h = z(...knot), e = z(...end); b.box([knot[0], knot[1], h + 0.07], [0.22, 0.08, 0.05], [238, 236, 228], [0, 0.8, -1, 0]); b.box([end[0], end[1] - 0.05, e + 0.07], [0.055, 0.085, 0.045], [30, 30, 32], [0, 0.8, -1, 0]); for (const s of [-1, 1]) b.tube([end[0] + s * 0.02, end[1] - 0.13, e + 0.075], [end[0] + s * 0.02, end[1] - 0.20, e + 0.075], 0.006, 0.006, CHROME, STEEL, 6); return b.build()
}
/** Cans in, money out: crates in the grass. */
export function cratesGeometry() { const b = new Builder(); for (const [x, y, z] of [[0, 0, 0], [0.45, 0.05, 0], [0.9, -0.05, 0], [0.2, 0, 0.3], [0.68, 0.02, 0.3]]) crate(b, x, y, z); sack(b, [-0.5, -0.1, 0.24], [120, 112, 96]); sack(b, [-0.62, 0.35, 0.24], [120, 112, 96]); label(b, 'zero', 0.45, -0.30, 0.15, 0.32); return b.build() }
/** The pile behind the man who counts. */
export function pileGeometry() { const b = new Builder(); b.box([0.65, 0, 0.07], [1.05, 0.42, 0.07], WOOD, M); for (let row = 0; row < 5; row++) for (let k = 0; k < 5 - row; k++) crate(b, 0.43 * k + 0.215 * row - 0.2, 0.03 * ((row + k) % 2), 0.14 + row * 0.31); label(b, 'zero', 0.66, -0.30, 0.32, 0.5); return b.build() }
/** The big aerials: a mast on a concrete foot, held by three wires. The head turns and is drawn on its own, `MAST` metres up. */
export const MAST = 2.55
export function mastsGeometry(at: [number, number][]) { const b = new Builder(); for (const [along, side] of at) { b.box([side, along, 0.12], [0.32, 0.32, 0.12], [150, 146, 138], M).tube([side, along, 0.2], [side, along, MAST], 0.05, 0.04, CHROME, STEEL, 10); for (let k = 0; k < 3; k++) { const a = 0.5 + k * 2.094; b.tube([side, along, 1.9], [side + Math.cos(a) * 1.05, along + Math.sin(a) * 1.05, 0.02], 0.007, 0.007, DARK, STEEL, 4) } } return b.build() }
/** A boom with eleven rods that points along +y, and a lamp: red, and green when it looks the right way. */
export function headGeometry(right: boolean) {
  const b = new Builder(); b.tube([0, -1.5, 0.1], [0, 1.7, 0.1], 0.026, 0.026, CHROME, STEEL, 8).box([0, 0, 0.02], [0.07, 0.10, 0.09], DARK, STEEL); for (let k = 0; k < 11; k++) { const y = -1.35 + k * 0.29, w = 0.92 - k * 0.055; b.tube([-w, y, 0.13], [w, y, 0.13], 0.012, 0.012, CHROME, STEEL, 6) } for (const s of [-1, 1]) b.tube([0, -1.42, 0.1], [0, -1.62, 0.1 + s * 0.62], 0.014, 0.014, CHROME, STEEL, 5); for (let k = 0; k < 7; k++) { const z = -0.48 + k * 0.193; b.tube([-0.8, -1.62, z], [0.8, -1.62, z], 0.009, 0.009, CHROME, STEEL, 5) }
  return b.ball([0, 0, 0.26], [0.10, 0.10, 0.10], right ? [70, 255, 110] : [255, 40, 26], LAMP(right ? 2.4 : 2.0), 12).build()
}
/** Bundles of banknotes that somebody has not picked up yet. */
export function notesGeometry() { const b = new Builder(); for (const [x, y, a, z] of [[-0.24, 0.05, 0.3, 0], [0.18, -0.14, 1.2, 0], [0.05, 0.24, -0.5, 0], [0.0, 0.03, 0.8, 0.115]]) b.put(new Builder().box([0, 0, 0.055], [0.17, 0.085, 0.055], [122, 152, 104], CLOTH).box([0, 0, 0.056], [0.03, 0.088, 0.058], [238, 226, 190], CLOTH), x, y, z, a); return b.build() }
export const stoolGeometry = () => new Builder().box([0, 0, 0.19], [0.24, 0.22, 0.19], WOOD, M).box([0, 0, 0.385], [0.27, 0.25, 0.015], WOOD.map(q => q * 1.15), M).build()
/** What is in every hand in the village: 0,0%. The middle of a palm at 0, the top along +z. */
export const canGeometry = () => new Builder().tube([0, 0, -0.062], [0, 0, 0.055], 0.034, 0.034, [255, 210, 30], [0, 1.4, -1, 0], 16).tube([0, 0, 0.055], [0, 0, 0.063], 0.034, 0.027, CHROME, STEEL, 16).tube([0, 0, -0.012], [0, 0, 0.024], 0.0346, 0.0346, [212, 30, 40], [0, 1.4, -1, 0], 16, false).build()
/** What is in his: kompot. */
export const jarGeometry = () => new Builder().tube([0, 0, -0.10], [0, 0, 0.07], 0.058, 0.058, [150, 24, 40], [2, 0.9, 0, 0], 18).tube([0, 0, 0.07], [0, 0, 0.095], 0.056, 0.046, [214, 226, 224], [2, 0.9, 0, 0], 18, false).tube([0, 0, 0.09], [0, 0, 0.115], 0.066, 0.056, [222, 48, 54], CLOTH, 18).tube([0, 0, -0.045], [0, 0, 0.025], 0.0588, 0.0588, [246, 240, 222], CLOTH, 18, false).build()
