/** Things that belong to those who saw Kamil: bicycles, a camera, a small cloud, the cottage of old Skinder, what is left of a fire on a hill. */
import * as THREE from 'three'
import { sculpt } from './sculpt'
import { Builder, CLOTH, geometry } from './shapes'

type RGB = number[]
const M = [0, 0, -1, 0], STEEL = [0, 1.8, -1, 0], GLOSS = [0, 1.3, -1, 0], LAMP = (k: number) => [10, k, 0, 0], RUBBER = [30, 30, 32], CHROME = [206, 210, 214], WOOD = [126, 88, 56]
/** where a child holds and treads: from the hips, which are at SEAT over the ground */
/** What Binladen had on his tail until that morning: long and black, hanging down. From the root of the tail. */
export function tuftGeometry() { const b = new Builder(); for (let k = 0; k < 13; k++) { const u = k / 12, y = -0.05 - 0.13 * u, z = 0.03 + 0.07 * u, x = 0.035 * Math.sin(k * 2.4), l = 0.13 + 0.05 * Math.sin(k * 1.7); b.tube([x * 0.3, y, z], [x, y - 0.03, z - l * 0.55], 0.017, 0.013, [30, 25, 24], CLOTH, 5, false).tube([x, y - 0.03, z - l * 0.55], [x * 1.2, y - 0.035, z - l], 0.013, 0.002, [24, 20, 19], CLOTH, 5, false) } return b.build() }
export const BICYCLE = { seat: 0.80, grips: [[-0.23, 0.46, 0.12], [0.23, 0.46, 0.12]], crank: [0, 0.13, -0.52], arm: 0.13 }
/** A small bicycle, front toward +y, the middle under the saddle. */
export function bicycleGeometry(col: RGB) {
  const b = new Builder(), wheel = (y: number) => { b.add(new THREE.TorusGeometry(0.255, 0.022, 8, 28).rotateY(Math.PI / 2).translate(0, y, 0.277), RUBBER, M).add(new THREE.TorusGeometry(0.228, 0.008, 6, 28).rotateY(Math.PI / 2).translate(0, y, 0.277), CHROME, STEEL).tube([-0.045, y, 0.277], [0.045, y, 0.277], 0.022, 0.022, CHROME, STEEL, 10); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; b.tube([0.012 * (k % 2 ? 1 : -1), y, 0.277], [0, y + Math.cos(a) * 0.226, 0.277 + Math.sin(a) * 0.226], 0.002, 0.002, CHROME, STEEL, 3, false) } }
  wheel(0.62); wheel(-0.36); const t = (p: number[], q: number[], r = 0.016, c = col) => b.tube(p, q, r, r, c, GLOSS, 10)
  t([0, 0.42, 0.72], [0, 0.10, 0.28], 0.019); t([0, 0.41, 0.66], [0, -0.13, 0.62], 0.013); t([0, -0.16, 0.74], [0, 0.10, 0.28], 0.016); for (const s of [-1, 1]) { t([s * 0.042, -0.36, 0.277], [s * 0.022, 0.09, 0.28], 0.010); t([s * 0.042, -0.36, 0.277], [s * 0.016, -0.14, 0.64], 0.009); t([s * 0.046, 0.62, 0.277], [s * 0.042, 0.50, 0.54], 0.012) } t([0, 0.51, 0.54], [0, 0.40, 0.80], 0.017)
  t([0, 0.40, 0.80], [0, 0.40, 0.88], 0.012, CHROME); for (const s of [-1, 1]) { t([0, 0.40, 0.88], [s * 0.17, 0.42, 0.95], 0.011, CHROME); t([s * 0.17, 0.42, 0.95], [s * 0.25, 0.31, 0.93], 0.011, CHROME); t([s * 0.20, 0.36, 0.94], [s * 0.26, 0.28, 0.925], 0.018, [186, 44, 38]) }
  b.ball([0, -0.19, 0.775], [0.066, 0.115, 0.026], [36, 30, 28], CLOTH, 16).ball([0, -0.06, 0.770], [0.026, 0.09, 0.020], [36, 30, 28], CLOTH, 12); t([0, -0.16, 0.72], [0, -0.18, 0.76], 0.012, CHROME)
  b.add(new THREE.TorusGeometry(0.075, 0.009, 6, 20).rotateY(Math.PI / 2).translate(0.03, 0.10, 0.28), CHROME, STEEL).box([0, -0.40, 0.58], [0.055, 0.14, 0.006], CHROME, STEEL).box([0, 0.70, 0.62], [0.03, 0.018, 0.02], CHROME, STEEL).tube([0, 0.72, 0.66], [0, 0.76, 0.66], 0.034, 0.040, CHROME, STEEL, 12).tube([0, 0.755, 0.66], [0, 0.762, 0.66], 0.035, 0.035, [255, 236, 190], LAMP(0.8), 12)
  return b.build()
}
/** Two pedals on their arms; turns about x. */
export function crankGeometry() { const b = new Builder(), a = BICYCLE.arm; for (const s of [-1, 1]) b.tube([s * 0.035, 0, 0], [s * 0.045, 0, s * a], 0.009, 0.009, CHROME, STEEL, 8).box([s * 0.085, 0, s * a], [0.042, 0.032, 0.010], RUBBER, M); return b.build() }

/** An old mirror reflex with a round flash; the lens toward +y. */
export function cameraGeometry() {
  return new Builder().box([0, 0, 0], [0.068, 0.022, 0.040], [26, 26, 28], M).box([0, 0, 0.034], [0.070, 0.023, 0.008], CHROME, STEEL).box([0, 0, 0.052], [0.024, 0.020, 0.014], CHROME, STEEL).tube([0, 0.02, -0.004], [0, 0.062, -0.004], 0.030, 0.028, [22, 22, 24], GLOSS, 18).tube([0, 0.062, -0.004], [0, 0.064, -0.004], 0.023, 0.023, [60, 70, 120], [2, 0, 0, 0], 18)
    .box([0.052, 0.004, 0.085], [0.016, 0.018, 0.030], [30, 30, 32], M).tube([0.052, 0.02, 0.130], [0.052, 0.045, 0.130], 0.018, 0.048, CHROME, STEEL, 20, false).ball([0.052, 0.030, 0.130], [0.013, 0.012, 0.013], [255, 250, 236], LAMP(0.12), 10).tube([0.045, 0, 0.040], [0.045, 0, 0.050], 0.010, 0.010, CHROME, STEEL, 10).build()
}
/** The cloud that has not finished with one of the children. */
export function cloudGeometry() { const s = sculpt([[0, 0, 0, 0.20], [0.22, 0.03, -0.03, 0.15], [-0.22, -0.02, -0.02, 0.16], [0.08, -0.12, 0.06, 0.15], [-0.09, 0.12, 0.08, 0.15], [0.34, 0, -0.05, 0.09], [-0.35, 0, -0.05, 0.10]].map(([x, y, z, r]) => ({ a: [x, y, z], b: [x, y, z], ra: r, rb: r, col: [0, 0, 0], bone: 0 })), 0.035, 0.08); return geometry(s.v.map(q => { const g = 0.40 + 0.40 * Math.max(0, q.n[2] * 0.5 + 0.5); return [...q.p, ...q.n, 0, 0, g, g * 1.02, g * 1.08, 1, ...CLOTH] }), s.i) }

/** The cottage of old Skinder, 6 by 5 metres, the door toward +y. The television is gone; its table, its doily and its aerial are not. */
export function cottageGeometry() {
  const b = new Builder(), W = [226, 214, 188], H = 2.55, X = 3.1, Y = 2.5, wall = (x: number, y: number, w: number, d: number, z0 = 0, z1 = H) => b.box([x, y, (z0 + z1) / 2], [w / 2, d / 2, (z1 - z0) / 2], W, [0, 0.1, 0, 0])
  b.box([0, 0, 0.12], [X + 0.06, Y + 0.06, 0.16], [118, 112, 104], M); wall(0, -Y + 0.12, 2 * X, 0.24); wall(-X + 0.12, 0, 0.24, 2 * Y); wall(X - 0.12, 0, 0.24, 2 * Y)
  wall(-2.55, Y - 0.12, 1.1, 0.24); wall(-1.4, Y - 0.12, 1.2, 0.24, 0, 0.95); wall(-1.4, Y - 0.12, 1.2, 0.24, 2.05, H); wall(-0.35, Y - 0.12, 0.9, 0.24); wall(0.65, Y - 0.12, 1.1, 0.24, 2.08, H); wall(2.15, Y - 0.12, 1.9, 0.24)
  // roof: two slopes of old tiles, boarded gables, a chimney that leans
  const top = 4.15, o = 0.42, R = [128, 62, 46]; for (const s of [-1, 1]) { const n = 11; for (let k = 0; k < n; k++) { const f = k / n, g = (k + 1) / n, y0 = s * (Y + o) * (1 - f), y1 = s * (Y + o) * (1 - g), z0 = H - 0.12 + (top - H + 0.12) * f, z1 = H - 0.12 + (top - H + 0.12) * g, c = R.map(q => q * (0.86 + 0.2 * ((k * 7 + (s > 0 ? 3 : 0)) % 5) / 5)); const p = [[-X - o, y0, z0 + 0.05], [X + o, y0, z0 + 0.05], [X + o, y1, z1 + 0.02], [-X - o, y1, z1 + 0.02]]; b.quad(s > 0 ? [p[1], p[0], p[3], p[2]] : p, c, M).quad(s > 0 ? [[-X - o, y0, z0], [X + o, y0, z0], [X + o, y0, z0 + 0.05], [-X - o, y0, z0 + 0.05]].reverse() : [[-X - o, y0, z0], [X + o, y0, z0], [X + o, y0, z0 + 0.05], [-X - o, y0, z0 + 0.05]], c.map(q => q * 0.8), M) } }
  for (const s of [-1, 1]) for (let k = 0; k < 12; k++) { const y = -Y + (k + 0.5) * 2 * Y / 12, h = (top - H) * (1 - Math.abs(y) / (Y + o)) - 0.02; b.box([s * (X - 0.02), y, H + h / 2], [0.03, Y / 12 - 0.008, h / 2], [122, 86, 58].map(q => q * (0.85 + 0.05 * (k * 5 % 6))), M) }
  b.box([1.5, -0.6, 4.2], [0.22, 0.22, 0.75], [150, 84, 66], M).box([1.5, -0.6, 4.98], [0.27, 0.27, 0.05], [120, 116, 110], M)
  // window with a cross and a flower pot, a door left open, light behind both
  const F = [244, 242, 234]; b.box([-1.4, Y - 0.16, 1.5], [0.6, 0.01, 0.55], [255, 214, 140], [8, 0.2, 0, 0]); for (const x of [-1.98, -1.4, -0.82]) b.box([x, Y - 0.02, 1.5], [0.035, 0.04, 0.56], F, M); for (const z of [0.96, 1.62, 2.04]) b.box([-1.4, Y - 0.02, z], [0.6, 0.04, 0.035], F, M); b.box([-1.4, Y + 0.10, 0.93], [0.68, 0.12, 0.025], F, M)
  for (const [x, c] of [[-1.75, [206, 40, 60]], [-1.4, [240, 120, 160]], [-1.05, [206, 40, 60]]] as [number, RGB][]) { b.tube([x, Y + 0.12, 0.955], [x, Y + 0.12, 1.07], 0.045, 0.060, [176, 92, 60], M, 12).ball([x, Y + 0.12, 1.17], [0.10, 0.09, 0.10], [58, 104, 48], M, 10); for (let k = 0; k < 6; k++) b.ball([x + 0.07 * Math.cos(k * 1.9), Y + 0.12 + 0.07 * Math.sin(k * 1.9), 1.20 + 0.03 * (k % 3)], [0.026, 0.026, 0.026], c, M, 6) }
  b.box([0.65, Y - 0.35, 1.2], [0.55, 0.01, 0.95], [255, 206, 128], [8, 0.2, 0, 0]); for (const x of [0.12, 1.18]) b.box([x, Y - 0.02, 1.14], [0.045, 0.05, 0.96], [94, 116, 84], M); b.box([0.65, Y - 0.02, 2.09], [0.57, 0.05, 0.045], [94, 116, 84], M).put(new Builder().box([0.45, 0, 0.95], [0.45, 0.022, 0.93], [94, 116, 84], M).box([0.45, 0.026, 1.35], [0.3, 0.008, 0.36], [78, 98, 70], M).box([0.45, 0.026, 0.5], [0.3, 0.008, 0.34], [78, 98, 70], M).ball([0.82, 0.05, 0.98], [0.022, 0.03, 0.022], CHROME, STEEL, 8), 1.16, Y, 0.22, 1.9)
  b.box([0.65, Y + 0.35, 0.06], [0.75, 0.4, 0.06], [140, 134, 126], M).box([0.65, Y + 0.28, 0.16], [0.6, 0.26, 0.05], [150, 144, 136], M)
  // aerial on the roof
  b.tube([-1.7, 0, top - 0.1], [-1.66, 0.04, top + 1.7], 0.02, 0.018, CHROME, STEEL, 6).tube([-2.3, 0.04, top + 1.55], [-1.0, 0.04, top + 1.62], 0.012, 0.012, CHROME, STEEL, 5); for (let k = 0; k < 6; k++) b.tube([-2.2 + k * 0.22, -0.36 + 0.03 * k, top + 1.555 + k * 0.012], [-2.2 + k * 0.22, 0.44 - 0.03 * k, top + 1.555 + k * 0.012], 0.007, 0.007, CHROME, STEEL, 4)
  // what stands in front: a bench, and the place of the television
  const V = (x: number, y: number) => [x, Y + y]; { const [x, y] = V(-2.3, 1.0); for (const s of [-0.62, 0.62]) b.box([x + s, y, 0.21], [0.05, 0.17, 0.21], WOOD, M); b.box([x, y, 0.44], [0.8, 0.2, 0.025], WOOD.map(q => q * 1.1), M) }
  { const [x, y] = V(-2.3, 2.75); for (const [p, q] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) b.tube([x + p * 1.1, y + q * 1.1, 0], [x + p, y + q, 0.55], 0.016, 0.022, [92, 58, 36], GLOSS, 8); b.box([x, y, 0.565], [0.40, 0.25, 0.018], [104, 66, 40], GLOSS); b.add(new THREE.CircleGeometry(0.21, 18).translate(x, y, 0.587), [250, 248, 240], CLOTH); for (let k = 0; k < 18; k++) { const a = k / 18 * 6.2832; b.add(new THREE.CircleGeometry(0.026, 8).translate(x + Math.cos(a) * 0.21, y + Math.sin(a) * 0.21, 0.5865), [250, 248, 240], CLOTH) } b.ball([x + 0.02, y, 0.60], [0.05, 0.05, 0.02], [30, 30, 32], GLOSS, 10); for (const s of [-1, 1]) b.tube([x + 0.02, y, 0.61], [x + 0.02 + s * 0.24, y - 0.02, 1.02], 0.004, 0.003, CHROME, STEEL, 5) }
  for (let k = 0; k < 9; k++) if (k !== 5) b.box([-X - 1.2 + k * 0.18, Y + 4.4, 0.42], [0.035, 0.012, 0.42], WOOD.map(q => q * (0.8 + 0.06 * (k * 3 % 5))), M); b.box([-X - 0.48, Y + 4.42, 0.6], [0.8, 0.01, 0.03], WOOD, M)
  return b.build()
}
/** On top of Wzgórze Kammlera: a drowned fire and three sausages on sticks. */
export function pyreGeometry() {
  const b = new Builder(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; b.ball([Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.05], [0.13, 0.11, 0.09], [96, 94, 92], M, 8) } for (let k = 0; k < 6; k++) { const a = k * 1.05; b.tube([Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.04], [-Math.cos(a) * 0.1, -Math.sin(a) * 0.1, 0.24], 0.045, 0.03, [26, 23, 22], M, 8) }
  b.add(new THREE.CircleGeometry(0.95, 24).translate(0.2, 0.1, 0.02), [40, 46, 52], [2, 0, 0, 0]); for (let k = 0; k < 3; k++) { const a = 0.6 + k * 1.9, x = Math.cos(a), y = Math.sin(a), p = [x * 1.25, y * 1.25, 0], q = [x * 0.45, y * 0.45, 0.95]; b.tube(p, q, 0.012, 0.007, WOOD, M, 6).tube([q[0] + x * 0.06, q[1] + y * 0.06, 0.88], [q[0] - x * 0.05, q[1] - y * 0.05, 1.0], 0.024, 0.022, [150, 62, 40], GLOSS, 10) }
  return b.build()
}
