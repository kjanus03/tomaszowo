/** The yellow vans of Ciuchex, the couriers in yellow, and Ciuchex Soda painted on two gable walls. Van frame: x right, y forward, z up from the ground. */
import * as THREE from 'three'
import { type Couriers, VAN, type Van } from './ciuchex'
import { CLOTH, Figure, Puppet, SKIN } from './peopleModel'
import type { Uniforms } from './scene'
import { Builder } from './shapes'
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

const crate = (b: Builder, x: number, y: number, z: number) => { b.box([x, y, z + 0.14], [0.2, 0.28, 0.14], [178, 28, 30], MATTE); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b.tube([x - 0.13 + i * 0.13, y - 0.21 + j * 0.14, z + 0.06], [x - 0.13 + i * 0.13, y - 0.21 + j * 0.14, z + 0.3], 0.055, 0.055, [236, 200, 30], METAL, 10) }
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

/** The couriers: yellow tee and yellow cap with the logo, dark track trousers. 0 has a bat, 1 counts money, 2 carries something in his belt, 3 drinks the soda, 4 has the sunglasses. */
export function courierFigure(k: number) {
  const b = new Figure(), Y = [238, 196, 28], skin = SKIN[[0, 3, 1, 2, 0][k % 5]], hair = [[58, 42, 32], [34, 28, 26], [104, 74, 46], [34, 28, 26], [88, 46, 30]][k % 5], pants = [[24, 24, 28], [44, 52, 74], [24, 24, 28], [58, 60, 66], [24, 24, 28]][k % 5], w = [1.18, 0.95, 1.08, 1.05, 1.1][k % 5]
  b.cloth([[-0.13, 0.215 * w, 0.15 * w], [0.1, 0.205 * w, 0.148 * w, 2.3, 0.02 * (w - 0.95)], [0.32, 0.212 * w, 0.136], [0.46, 0.2, 0.114], [0.54, 0.075, 0.065]], Y)
  stick(b, 'ciuchex', [[-0.085, 0.152, 0.25], [0.085, 0.152, 0.25], [0.085, 0.152, 0.306], [-0.085, 0.152, 0.306]])
  if (k === 1) b.box([0, 0.16, -0.08], [0.11, 0.035, 0.05], [22, 22, 26], CLOTH)   // bum bag
  if (k === 2) b.box([0.07, 0.165, -0.1], [0.018, 0.022, 0.06], [18, 18, 20], MATTE).box([0.07, 0.15, -0.05], [0.02, 0.05, 0.016], [18, 18, 20], MATTE)   // the grip of something that is not a hair dryer
  if (k === 0 || k === 2) b.add(new THREE.TorusGeometry(0.075, 0.006, 5, 18).scale(1, 0.95, 1).rotateX(0.28).translate(0, 0.02, 0.5), [222, 178, 60], METAL)   // gold chain
  b.joint(0)
  // head: face, a cap pulled down, the logo on the front
  const face = (moustache: boolean) => {
    b.tube([0, 0, -0.06], [0, 0.008, 0.06], 0.052, 0.05, skin, CLOTH, 10, false).ball([0, 0.012, 0.145], [0.077, 0.094, 0.108], skin, CLOTH, 14).ball([0, 0.046, 0.076], [0.052, 0.056, 0.044], skin, CLOTH, 10).ball([0, 0.112, 0.128], [0.014, 0.019, 0.02], skin, CLOTH, 6)
    for (const s of [-1, 1]) { b.ball([s * 0.078, 0.004, 0.135], [0.012, 0.02, 0.028], skin, CLOTH, 6).ball([s * 0.03, 0.097, 0.151], [0.0085, 0.006, 0.009], [34, 28, 26], CLOTH, 6); b.box([s * 0.031, 0.1, 0.172], [0.02, 0.005, 0.005], hair, CLOTH) }
    if (moustache) b.ball([0, 0.106, 0.094], [0.038, 0.012, 0.012], hair, CLOTH, 8); b.ball([0, 0.07, 0.06], [0.06, 0.05, 0.03], skin.map(c => c * 0.88), CLOTH, 8)   // stubble
  }
  face(k === 0 || k === 3); b.ball([0, -0.03, 0.135], [0.081, 0.074, 0.08], hair, CLOTH, 10)
  const back = k === 1; b.add(new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, 0, 1.5).rotateX(Math.PI / 2).scale(0.094, 0.112, 0.084).translate(0, 0, 0.19), Y, CLOTH).box([0, (back ? -1 : 1) * 0.148, 0.197], [0.066, 0.052, 0.006], Y.map(c => c * 0.82), CLOTH)
  if (!back) stick(b, 'ciuchex', [[-0.05, 0.108, 0.205], [0.05, 0.108, 0.205], [0.05, 0.108, 0.238], [-0.05, 0.108, 0.238]])
  if (k === 2 || k === 4) for (const s of [-1, 1]) b.box([s * 0.033, 0.104, 0.152], [0.03, 0.006, 0.017], [12, 12, 14], GLASS).box([0, 0.105, 0.158], [0.02, 0.004, 0.005], [12, 12, 14], MATTE)
  b.joint(1)
  // arms in short sleeves; what is in the hands goes with the forearms
  for (const [s, j] of [[-1, 2], [1, 3]] as const) {
    const el = [s * 0.02, 0.01, -0.27], hand = [-s * 0.005, 0.075, -0.25]
    b.ball([0, 0, 0], [0.072 * w, 0.074 * w, 0.072 * w], Y, CLOTH, 8).tube([0, 0, 0], el.map(q => q * 0.6), 0.07 * w, 0.064 * w, Y, CLOTH, 8).tube([0, 0, 0], el, 0.046 * w, 0.04, skin, CLOTH, 8).joint(j)
    b.ball([0, 0, 0], [0.05, 0.05, 0.05], skin, CLOTH, 8).tube([0, 0, 0], hand, 0.04, 0.031, skin, CLOTH, 8).ball([hand[0], hand[1] + 0.008, hand[2] - 0.035], [0.033, 0.037, 0.05], skin, CLOTH, 8)
    if (k === 0 && s > 0) b.tube([hand[0], hand[1] + 0.01, hand[2] + 0.04], [hand[0], hand[1] + 0.09, hand[2] - 0.72], 0.018, 0.038, [150, 108, 64], MATTE, 8)   // the bat, resting on the ground
    if (k === 1 && s < 0) b.box([hand[0], hand[1] + 0.04, hand[2] - 0.05], [0.04, 0.07, 0.012], [150, 168, 140], CLOTH)   // a wad of notes
    if (k === 3 && s > 0) b.tube([hand[0], hand[1] + 0.03, hand[2] - 0.1], [hand[0], hand[1] + 0.03, hand[2] + 0.02], 0.033, 0.033, [236, 200, 30], METAL, 10)   // a can of the soda
    b.joint(j + 6)
  }
  for (const [s, j] of [[-1, 4], [1, 6]]) {
    b.tube([0, 0, 0.03], [0, 0, -0.44], 0.09, 0.074, pants, CLOTH, 10); for (let q = 0; q < 2; q++) b.box([s * 0.088, -0.01 + q * 0.018, -0.21], [0.005, 0.004, 0.22], [236, 236, 230], CLOTH); b.joint(j)
    b.ball([0, 0, 0], [0.072, 0.072, 0.072], pants, CLOTH, 8).tube([0, 0, 0], [0, 0, -0.39], 0.07, 0.066, pants, CLOTH, 10); for (let q = 0; q < 2; q++) b.box([s * 0.072, -0.01 + q * 0.016, -0.19], [0.005, 0.0035, 0.18], [236, 236, 230], CLOTH)
    b.box([0, 0.045, -0.425], [0.046, 0.128, 0.034], [236, 236, 232], CLOTH, 0.85).box([0, 0.045, -0.463], [0.05, 0.133, 0.012], [60, 60, 64], CLOTH).joint(j + 1)
  }
  return b
}

/** A painted advert on a wall: the middle of its bottom edge on the wall line, `up` the middle above the ground. */
function mural(b: Builder, t: { x: number; y: number; heading: number; w: number; up: number }, world: World) {
  const s = Math.sin(t.heading), c = Math.cos(t.heading), n = [-s, c], r = [-c, -s], z = world.ground(t.x + n[0] * 2, t.y + n[1] * 2) + t.up, h = t.w * 1000 / 760 / 2, at = (u: number, v: number) => [t.x + r[0] * u + n[0] * 0.05, t.y + r[1] * u + n[1] * 0.05, z + v]
  stick(b, 'soda', [at(-t.w / 2, -h), at(t.w / 2, -h), at(t.w / 2, h), at(-t.w / 2, h)])
}

export function ciuchexModel(c: Couriers, world: World, mat: THREE.Material, depth: THREE.Material, shared: Uniforms, signs: THREE.IUniform) {
  const group = new THREE.Group(), shadow = new THREE.Group(), vans: THREE.Object3D[][] = []
  for (const v of c.vans) {
    const b = vanGeometry(v.open); (v.open === 'side' ? loot : stall)(b); const geo = b.build(), m = new THREE.Mesh(geo, mat), s = new THREE.Mesh(geo, depth)
    for (const o of [m, s]) { o.position.set(v.x, v.y, v.z); o.rotation.z = v.heading } group.add(m); shadow.add(s); vans.push([m, s])
  }
  const ads = new Builder(); for (const t of c.plan.ads) mural(ads, t, world); group.add(new THREE.Mesh(ads.build(), mat))
  const people = c.people.map((_, k) => { const p = new Puppet(courierFigure(k).build(), shared, signs, [1, [1.04, 0.98, 1.0, 1.02, 1.03][k % 5]]); group.add(p.group); shadow.add(p.shadow); return p })
  // the pistols come out only in a fight: held in the right hand, along the forearm
  const gun = new Builder(), H = [-0.005, 0.075, -0.25]; gun.box([H[0], H[1] + 0.012, H[2] - 0.1], [0.016, 0.022, 0.085], [22, 22, 24], METAL).box([H[0], H[1] - 0.03, H[2] - 0.035], [0.014, 0.032, 0.02], [36, 30, 26], MATTE)
  const pistol = gun.build(), pistols = c.people.map(() => { const m = new THREE.Mesh(pistol, mat); m.matrixAutoUpdate = false; m.visible = false; group.add(m); return m })
  return {
    group, shadow,
    draw(eye: { x: number; y: number }, t: number, dt: number) {
      c.vans.forEach((v, k) => { const d = Math.hypot(v.x - eye.x, v.y - eye.y); vans[k][0].visible = d < 320; vans[k][1].visible = d < 110 })
      c.people.forEach((q, k) => { const p = people[k], d = Math.hypot(q.x - eye.x, q.y - eye.y); p.group.visible = d < 170; p.shadow.visible = d < 70; pistols[k].visible = false; if (!p.group.visible) return; p.group.position.set(q.x, q.y, q.z); p.group.rotation.z = q.heading; p.pose({ state: q.state, t: t + k * 1.7, phase: k, stride: 0, squat: false, look: q.look, timer: 0 }, dt); const g = pistols[k]; g.visible = q.state === 'aim'; if (g.visible) g.matrix.multiplyMatrices(p.group.matrixWorld, p.bone(9)) })
    },
  }
}
