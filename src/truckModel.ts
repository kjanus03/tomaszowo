/** A beer truck, what falls from it and where it comes down, the crate on the motorbike, a ciupaga, and the crates that stand at people's doors afterwards. Truck frame: x right, y forward, z up from the ground. */
import * as THREE from 'three'
import { TRUCK } from './heist'
import { Builder } from './shapes'
import { stick } from './stickers'

const MATTE = [0, 0.4, -1, 0], PAINT = [1, 0, 0, 0], GLASS = [2, 0, 0, 0], METAL = [0, 2.4, -1, 0], LAMP = [10, 0.5, 0, 0], SHINE = [0, 1.6, -1, 0]
const GREEN = [52, 98, 70], CREAM = [226, 216, 190], DARK = [26, 27, 30], IRON = [62, 62, 66], WOOD = [146, 106, 64], PLANK = [172, 130, 82], STEEL = [170, 172, 176], TINT = [20, 24, 28], YELLOW = [236, 200, 30], AMBER = [96, 50, 18], GOLD = [222, 176, 66]
const { L, W } = TRUCK, BED = 1.10

function wheel(b: Builder, x: number, y: number, r = 0.48) {
  const s = Math.sign(x); b.add(new THREE.TorusGeometry(r - 0.10, 0.10, 8, 22).rotateY(Math.PI / 2).scale(1.5, 1, 1).translate(x, y, r), [24, 24, 26], MATTE).tube([x - 0.13, y, r], [x + 0.13, y, r], r - 0.12, r - 0.12, [34, 34, 37], MATTE, 18, false)
  b.tube([x, y, r], [x + s * 0.12, y, r], 0.25, 0.21, [150, 40, 34], PAINT, 16).tube([x + s * 0.11, y, r], [x + s * 0.16, y, r], 0.08, 0.06, STEEL, METAL, 10)
}
/** Twelve bottles; only on top of a pile are their necks drawn. */
export function beerCrate(b: Builder, x: number, y: number, z: number, col: number[], necks = true) {
  b.box([x, y, z + 0.13], [0.195, 0.295, 0.13], col, MATTE).box([x, y, z + 0.235], [0.200, 0.300, 0.018], col.map(c => c * 1.25), MATTE)
  if (necks) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const p = [x - 0.125 + i * 0.125, y - 0.21 + j * 0.14]; b.tube([...p, z + 0.24], [...p, z + 0.345], 0.026, 0.016, AMBER, SHINE, 6, false).tube([...p, z + 0.335], [...p, z + 0.36], 0.020, 0.020, GOLD, METAL, 6) }
}

/** An old lorry from some brewery that has no money for a new one; `L` and `W` are in `heist.ts`. */
export function truckGeometry() {
  const b = new Builder(), at = 1.72   // where the cab begins
  b.box([0, -0.2, 0.72], [0.42, 3.2, 0.10], DARK, MATTE).box([0, -0.4, 0.92], [0.95, 0.06, 0.06], DARK, MATTE)
  for (const s of [-1, 1]) { wheel(b, s * 1.0, 2.5); wheel(b, s * 1.02, -2.05); wheel(b, s * 0.74, -2.05); b.box([s * 1.0, 2.5, 1.06], [0.2, 0.62, 0.05], GREEN, PAINT).box([s * 0.95, -2.78, 0.62], [0.22, 0.012, 0.24], DARK, MATTE).tube([s * 0.72, -0.3, 0.62], [s * 0.72, 0.8, 0.62], 0.2, 0.2, IRON, METAL, 14) }
  // the cab: tall, square, with a short nose; everything a little narrower at the top
  b.box([0, at + 0.72, 1.32], [W - 0.06, 0.72, 0.58], GREEN, PAINT).box([0, at + 0.66, 2.28], [W - 0.08, 0.66, 0.42], GREEN, PAINT, 0.93).box([0, at + 0.62, 2.71], [W - 0.15, 0.6, 0.04], CREAM, PAINT).box([0, at + 0.72, 1.60], [W - 0.052, 0.726, 0.085], CREAM, PAINT)
  b.box([0, L - 0.36, 1.14], [W - 0.18, 0.36, 0.40], GREEN, PAINT, 0.94).box([0, L - 0.004, 1.12], [0.62, 0.012, 0.25], DARK, MATTE); for (let k = 0; k < 5; k++) b.box([0, L + 0.012, 0.94 + k * 0.09], [0.6, 0.008, 0.014], STEEL, METAL)
  b.quad([[W - 0.18, at + 1.335, 1.92], [-W + 0.18, at + 1.335, 1.92], [-W + 0.22, at + 1.29, 2.58], [W - 0.22, at + 1.29, 2.58]], [44, 52, 58], GLASS); b.box([0, at + 1.335, 2.25], [0.022, 0.012, 0.33], GREEN, PAINT)
  for (const s of [-1, 1]) {
    b.quad(((q: number[][]) => s > 0 ? q : q.reverse())([[s * (W - 0.055), at + 0.22, 1.92], [s * (W - 0.055), at + 1.12, 1.92], [s * (W - 0.105), at + 1.06, 2.56], [s * (W - 0.105), at + 0.24, 2.56]]), TINT, GLASS).box([s * (W - 0.05), at + 0.32, 1.5], [0.012, 0.09, 0.014], STEEL, METAL)
    b.tube([s * 0.86, L + 0.0, 1.14], [s * 0.86, L + 0.05, 1.14], 0.135, 0.125, [240, 236, 214], LAMP, 18).tube([s * 0.86, L - 0.02, 1.14], [s * 0.86, L + 0.03, 1.14], 0.155, 0.150, STEEL, METAL, 18, false).box([s * 1.02, L - 0.02, 0.86], [0.07, 0.04, 0.04], [236, 140, 30], LAMP)
    b.tube([s * (W - 0.06), at + 1.2, 2.2], [s * (W + 0.20), at + 1.32, 2.2], 0.012, 0.012, DARK, MATTE, 5).box([s * (W + 0.23), at + 1.33, 2.12], [0.075, 0.02, 0.15], DARK, MATTE).box([s * 0.98, at + 0.7, 0.70], [0.16, 0.34, 0.03], IRON, METAL)
  }
  b.box([0, L + 0.09, 0.66], [W + 0.0, 0.07, 0.10], CREAM, PAINT); stick(b, 'tani', [[0.62, at + 1.33, 2.60], [-0.62, at + 1.33, 2.60], [-0.62, at + 1.31, 2.85], [0.62, at + 1.31, 2.85]]); b.box([0, at + 1.27, 2.73], [0.66, 0.04, 0.14], CREAM, PAINT)
  b.tube([W - 0.18, at - 0.06, 0.8], [W - 0.18, at - 0.06, 2.95], 0.05, 0.05, STEEL, METAL, 10)   // the exhaust goes up behind the cab
  // the bed, its boards, and what the brewery is called
  b.box([0, -1.02, BED - 0.06], [W - 0.02, 2.68, 0.06], PLANK, MATTE); for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) b.box([s * (W - 0.02), -1.02, BED + 0.08 + k * 0.145], [0.025, 2.68, 0.062], k === 1 ? PLANK : WOOD, MATTE); for (let k = 0; k < 6; k++) b.box([s * (W + 0.012), -3.6 + k * 1.03, BED + 0.2], [0.02, 0.04, 0.24], IRON, METAL); b.box([s * (W - 0.16), -L + 0.0, 0.78], [0.12, 0.02, 0.07], [190, 20, 18], LAMP) }
  b.box([0, -L + 0.02, BED + 0.22], [W, 0.028, 0.23], CREAM, PAINT).box([0, 1.66, BED + 0.72], [W, 0.03, 0.72], WOOD, MATTE); stick(b, 'tani', [[-1.06, -L - 0.012, BED + 0.0], [1.06, -L - 0.012, BED + 0.0], [1.06, -L - 0.012, BED + 0.44], [-1.06, -L - 0.012, BED + 0.44]]); stick(b, 'vplate', [[-0.27, -L - 0.03, 0.72], [0.27, -L - 0.03, 0.72], [0.27, -L - 0.03, 0.84], [-0.27, -L - 0.03, 0.84]]); b.box([0, -L - 0.0, 0.78], [0.3, 0.02, 0.08], DARK, MATTE).box([0, -L + 0.02, 0.56], [W - 0.1, 0.05, 0.06], IRON, METAL)
  for (const s of [-1, 1]) stick(b, 'tani', s > 0 ? [[W + 0.036, -2.5, BED + 0.03], [W + 0.036, 0.2, BED + 0.03], [W + 0.036, 0.2, BED + 0.45], [W + 0.036, -2.5, BED + 0.45]] : [[-W - 0.036, 0.2, BED + 0.03], [-W - 0.036, -2.5, BED + 0.03], [-W - 0.036, -2.5, BED + 0.45], [-W - 0.036, 0.2, BED + 0.45]])
  // the load: low at the back, where he stands, high behind the cab
  const cols = [[44, 92, 60], [128, 84, 44], [44, 92, 60], [150, 40, 34]]; for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) { if (r > 2 && r < 5 && c < 2) continue; const n = r < 4 ? 2 : 4 - (r === 7 && c === 3 ? 1 : 0) - (r === 4 && c === 3 ? 1 : 0); for (let k = 0; k < n; k++) beerCrate(b, -0.86 + c * 0.43, -3.36 + r * 0.625, BED + k * 0.27, cols[(r * 3 + c * 5 + k) % 4], k === n - 1) }
  b.box([0.2, TRUCK.back, TRUCK.up - 0.02], [0.75, 0.42, 0.018], PLANK, MATTE)   // a board to stand on
  // and the yellow ones: a block of cans in foil that he does not touch
  b.box([-0.64, -1.16, BED + 0.07], [0.44, 0.58, 0.07], WOOD, MATTE).box([-0.64, -1.16, BED + 0.64], [0.41, 0.55, 0.50], YELLOW, SHINE); for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const p = [-0.98 + i * 0.137, -1.64 + j * 0.137]; b.tube([...p, BED + 1.12], [...p, BED + 1.18], 0.055, 0.055, YELLOW, METAL, 8, false).tube([...p, BED + 1.178], [...p, BED + 1.186], 0.055, 0.044, STEEL, METAL, 8) }
  stick(b, 'zero', [[-1.0, -1.722, BED + 0.55], [-0.28, -1.722, BED + 0.55], [-0.28, -1.722, BED + 0.843], [-1.0, -1.722, BED + 0.843]]); stick(b, 'zero', [[-1.062, -0.72, BED + 0.52], [-1.062, -1.6, BED + 0.52], [-1.062, -1.6, BED + 0.878], [-1.062, -0.72, BED + 0.878]])
  for (const y of [-0.25, 1.05]) b.tube([-W, y, BED + 0.42], [-W + 0.1, y, BED + 1.16], 0.012, 0.012, [196, 176, 130], MATTE, 5).tube([-W + 0.1, y, BED + 1.16], [W - 0.1, y, BED + 1.2], 0.012, 0.012, [196, 176, 130], MATTE, 5).tube([W - 0.1, y, BED + 1.2], [W, y, BED + 0.42], 0.012, 0.012, [196, 176, 130], MATTE, 5)
  return b.build()
}

/** One bottle of the cheap kind, its middle at 0. */
export function bottle(b = new Builder(), x = 0, y = 0, z = 0) {
  b.tube([x, y, z - 0.13], [x, y, z + 0.03], 0.036, 0.036, AMBER, SHINE, 12).tube([x, y, z + 0.03], [x, y, z + 0.085], 0.036, 0.014, AMBER, SHINE, 12, false).tube([x, y, z + 0.085], [x, y, z + 0.135], 0.014, 0.013, AMBER, SHINE, 10, false).tube([x, y, z + 0.13], [x, y, z + 0.145], 0.017, 0.017, GOLD, METAL, 10)
  return b.tube([x, y, z - 0.10], [x, y, z + 0.005], 0.0372, 0.0372, [240, 226, 180], [0, 0.6, -1, 0], 12, false).tube([x, y, z - 0.068], [x, y, z - 0.030], 0.0378, 0.0378, [178, 34, 30], [0, 0.6, -1, 0], 12, false)
}
/** One of the yellow cans, 0,0%. */
export function zero(b = new Builder(), x = 0, y = 0, z = 0) { return b.tube([x, y, z - 0.085], [x, y, z + 0.075], 0.034, 0.034, YELLOW, SHINE, 14).tube([x, y, z + 0.075], [x, y, z + 0.086], 0.034, 0.027, STEEL, METAL, 14).tube([x, y, z - 0.03], [x, y, z + 0.025], 0.0347, 0.0347, [246, 246, 240], [0, 0.6, -1, 0], 14, false) }
/** Lies on the road: here it comes down. A ring for a beer, a cross for a yellow can: told apart by shape and by colour. */
export function ring(r = 0.95, w = 0.13, col = [255, 206, 84]) { const b = new Builder(), n = 32; for (let k = 0; k < n; k++) { const p = (i: number, q: number) => { const a = i / n * 2 * Math.PI; return [Math.cos(a) * q, Math.sin(a) * q, 0] }; b.quad([p(k, r - w), p(k, r), p(k + 1, r), p(k + 1, r - w)], col, [10, 0.9, 0, 0]) } return b.build() }
export function crossed() { const b = new Builder(); for (const a of [Math.PI / 4, -Math.PI / 4]) b.put(new Builder().box([0, 0, 0], [0.95, 0.11, 0.004], [255, 70, 40], [10, 0.9, 0, 0]), 0, 0, 0, a); return b.build() }
/** The crate behind the rider and ten places in it; the bottles come one after another, `each` indices for one. */
export function loadGeometry(n: number) {
  const b = new Builder(); b.box([0, 0, 0.02], [0.23, 0.17, 0.02], [44, 92, 60], MATTE); for (const s of [-1, 1]) b.box([s * 0.225, 0, 0.12], [0.012, 0.17, 0.10], [44, 92, 60], MATTE).box([0, s * 0.165, 0.12], [0.23, 0.012, 0.10], [44, 92, 60], MATTE); b.box([0, 0, 0.21], [0.004, 0.17, 0.02], [56, 116, 74], MATTE); const base = b.i.length
  let each = 0; for (let k = 0; k < n; k++) { const was = b.i.length; bottle(b, -0.176 + (k % 5) * 0.088, k < 5 ? 0.075 : -0.075, 0.17); each = b.i.length - was } return { geo: b.build(), base, each }
}
/** A ciupaga: a small brass axe on a long stick. The head is the handle and lies in the palm at 0, the stick goes down to the ground, `long` metres. */
export function ciupagaGeometry(long = 0.88) {
  const b = new Builder(); b.tube([0, 0, -long + 0.04], [0, 0, 0.03], 0.012, 0.017, [120, 74, 40], [0, 0.9, -1, 0], 10).tube([0, 0, -long], [0, 0, -long + 0.05], 0.005, 0.013, STEEL, METAL, 8); for (let k = 0; k < 6; k++) b.tube([0, 0, -0.10 - k * 0.035], [0, 0, -0.092 - k * 0.035], 0.0185, 0.0185, GOLD, METAL, 10)
  b.tube([0, 0, -0.03], [0, 0, 0.05], 0.025, 0.022, GOLD, METAL, 12); const p = [[0.015, -0.02], [0.10, -0.05], [0.160, -0.10], [0.178, 0.02], [0.166, 0.09], [0.10, 0.045], [0.015, 0.035]]; for (const s of [-1, 1]) for (let k = 1; k < p.length - 1; k++) { const q = [p[0], p[k], p[k + 1]].map(([y, z]) => [s * (0.015 - 0.07 * Math.max(0, y - 0.02)), y, z]); b.quad(s > 0 ? q : q.reverse(), GOLD, METAL) }
  return b.box([0, -0.055, 0.01], [0.014, 0.045, 0.024], GOLD, METAL).build()
}
/** The two lamps of the truck when they are on, much too bright. */
export function flares() { const b = new Builder(); for (const s of [-1, 1]) b.tube([s * 0.86, L + 0.052, 1.14], [s * 0.86, L + 0.06, 1.14], 0.125, 0.12, [255, 244, 214], [10, 9, 0, 0], 18); return b.build() }
/** The tall hat, off his head: black foam, a red ribbon, brass, a feather. The brim round 0, the top along +z. */
export function hatGeometry() {
  const b = new Builder(), F = [30, 30, 33]; b.tube([0, 0, 0], [0, 0, 0.12], 0.105, 0.107, F, MATTE, 22, false).tube([0, 0, 0.12], [0.012, -0.01, 0.31], 0.107, 0.103, F, MATTE, 22, false).tube([0.012, -0.01, 0.31], [0.014, -0.012, 0.335], 0.103, 0.088, F, MATTE, 22).tube([0, 0, 0.018], [0, 0, 0.062], 0.110, 0.110, [168, 28, 38], [0, 0.6, -1, 0], 22, false)
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832; b.ball([Math.cos(a) * 0.110, Math.sin(a) * 0.110, 0.04], [0.010, 0.010, 0.012], GOLD, METAL, 6) } b.quad([[0.10, 0.02, 0.07], [0.118, 0.05, 0.16], [0.125, 0.03, 0.31], [0.112, 0.0, 0.18]], [214, 206, 190], MATTE).quad([[0.112, 0.0, 0.18], [0.125, 0.03, 0.31], [0.118, 0.05, 0.16], [0.10, 0.02, 0.07]], [214, 206, 190], MATTE)
  // what it was cut out of shows underneath
  return b.tube([0, 0, 0.004], [0, 0, 0.008], 0.09, 0.09, [196, 176, 120], MATTE, 20).build()
}
/** What stands at people's doors the next time somebody looks: nobody knows from whom. */
export function giftGeometry() { const b = new Builder(); beerCrate(b, 0, 0, 0, [44, 92, 60]); stick(b, 'people', [[-0.19, -0.303, 0.045], [0.19, -0.303, 0.045], [0.19, -0.303, 0.125], [-0.19, -0.303, 0.125]]); stick(b, 'people', [[0.203, -0.28, 0.03], [0.203, 0.28, 0.03], [0.203, 0.28, 0.15], [0.203, -0.28, 0.15]]); return b.build() }
