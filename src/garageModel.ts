/** Garage 14: two doors that give way to a boot, and the room behind them. Frame: x right and y inward as seen from outside, z above the datum. */
import * as THREE from 'three'
import type { GarageDoor } from './frame'
import { Builder } from './shapes'
import { stick, wallSticker } from './stickers'

const M = [0, 0, 0, 0], PAINT = [0, 0.55, 0, 0], STEEL = [0, 1.1, 0, 0], GLASS = [2, 0, 0, 0], SHEET = [9, 0, 0, 0]
const DOOR = [222, 222, 216], FRAME = [188, 184, 174], WALL = [214, 208, 194], OIL = [112, 136, 112], LIME = [188, 184, 168], FLOOR = [104, 102, 96], WOOD = [128, 92, 58], DARK = [44, 46, 48]
const DEEP = 5.2

/** A wall of the room with the light of one bulb on it. */
function lit(b: Builder, p: number[], q: number[], r: number[], col: number[], info = M) {
  const N = 7, at = (u: number, v: number) => p.map((c, k) => c + (q[k] - c) * u + (r[k] - c) * v); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const m = at((i + 0.5) / N, (j + 0.5) / N), d = Math.hypot(m[0] + 0.2, m[1] - 2.5, m[2] - 1.2), k = 0.42 + 0.95 / (1 + 0.5 * d * d); b.quad([at(i / N, j / N), at((i + 1) / N, j / N), at((i + 1) / N, (j + 1) / N), at(i / N, (j + 1) / N)], col.map(c => Math.min(255, c * k)), info) }
}

function room(g: GarageDoor) {
  const b = new Builder(), x0 = g.left - 0.15, x1 = g.right + 0.14, z0 = g.bottom, z1 = g.top + 0.06, S = z0 + 1.35
  lit(b, [x0, 0.05, z0], [x1, 0.05, z0], [x0, DEEP, z0], FLOOR); lit(b, [x0, 0.05, z1], [x0, DEEP, z1], [x1, 0.05, z1], LIME)
  for (const [lo, hi, c] of [[z0, S, OIL], [S, z1, LIME]] as [number, number, number[]][]) { lit(b, [x0, 0.05, lo], [x0, DEEP, lo], [x0, 0.05, hi], c); lit(b, [x1, DEEP, lo], [x1, 0.05, lo], [x1, DEEP, hi], c); lit(b, [x0, DEEP, lo], [x1, DEEP, lo], [x0, DEEP, hi], c) }
  // the back window is open, and somebody moved a crate under it
  const wx = 0.42, wz = z0 + 1.72, y = DEEP - 0.01; b.box([wx, y, wz], [0.5, 0.03, 0.42], [226, 224, 214], PAINT).quad([[wx - 0.43, y - 0.04, wz - 0.35], [wx + 0.43, y - 0.04, wz - 0.35], [wx + 0.43, y - 0.04, wz + 0.35], [wx - 0.43, y - 0.04, wz + 0.35]], [186, 208, 226], [10, 0.85, 0, 0])
  { const q = new Builder(); for (const [x, z, a, c] of [[0.21, 0, 0.21, 0.02], [0.21, 0.68, 0.21, 0.02], [0, 0.34, 0.02, 0.34], [0.42, 0.34, 0.02, 0.34]]) q.box([x, 0, z], [a, 0.018, c], [226, 224, 214], PAINT); q.quad([[0.02, 0, 0.02], [0.4, 0, 0.02], [0.4, 0, 0.66], [0.02, 0, 0.66]], [150, 176, 190], GLASS); b.put(q, wx + 0.43, y - 0.05, wz - 0.34, -1.9) }
  b.box([wx, DEEP - 0.35, z0 + 0.24], [0.34, 0.26, 0.24], WOOD, M); for (const z of [0.1, 0.24, 0.38]) b.box([wx, DEEP - 0.615, z0 + z], [0.34, 0.006, 0.05], [152, 112, 72], M); b.ball([wx - 0.05, DEEP - 0.36, z0 + 0.485], [0.06, 0.12, 0.008], [70, 60, 48], M, 8)
  // bulb on a wire
  b.tube([-0.2, 2.5, z1], [-0.2, 2.5, z1 - 0.42], 0.006, 0.006, DARK, M, 5).ball([-0.2, 2.5, z1 - 0.5], [0.045, 0.045, 0.06], [255, 222, 150], [10, 1.5, 0, 0], 12)
  // mattress with a blanket, shelf with jars and oil, map on the back wall, tyres
  b.box([x1 - 0.42, 3.5, z0 + 0.09], [0.38, 0.95, 0.085], [186, 176, 158], M).ball([x1 - 0.42, 3.2, z0 + 0.2], [0.36, 0.62, 0.07], [96, 44, 40], M, 14).ball([x1 - 0.42, 4.2, z0 + 0.22], [0.28, 0.17, 0.08], [206, 204, 196], M, 12)
  for (const z of [1.15, 1.6]) { b.box([x0 + 0.15, 2.9, z0 + z], [0.15, 0.75, 0.015], WOOD, M); for (let k = 0; k < 8; k++) { const h = 0.08 + 0.05 * Math.sin(k * 2.1 + z * 7); b.tube([x0 + 0.15, 2.26 + k * 0.18, z0 + z + 0.015], [x0 + 0.15, 2.26 + k * 0.18, z0 + z + 0.03 + h * 1.6], 0.045, 0.045, [[170, 60, 40], [196, 160, 60], [92, 120, 70], [150, 150, 146], [60, 84, 130]][(k * 3 + Math.round(z * 9)) % 5], k % 3 ? PAINT : GLASS, 9) } }
  wallSticker(b, 'map', x0 + 0.95, DEEP - 0.012, z0 + 1.72, 1.1, -0.03); for (let k = 0; k < 3; k++) b.add(new THREE.TorusGeometry(0.22, 0.085, 8, 20).translate(x0 + 0.4, 4.6, z0 + 0.09 + k * 0.17), [30, 30, 32], M)
  // table
  const t = [-0.2, 2.35], h = z0 + 0.74; b.box([t[0], t[1], h], [0.52, 0.32, 0.018], [150, 108, 68], PAINT); for (const s of [-1, 1]) for (const e of [-1, 1]) b.box([t[0] + s * 0.46, t[1] + e * 0.27, z0 + 0.37], [0.022, 0.022, 0.36], [120, 84, 52], M)
  b.tube([t[0] + 0.36, t[1] + 0.12, h + 0.018], [t[0] + 0.36, t[1] + 0.12, h + 0.11], 0.04, 0.042, [206, 204, 196], PAINT, 12).box([t[0] - 0.36, t[1] + 0.14, h + 0.025], [0.08, 0.05, 0.008], [176, 40, 32], PAINT)
  return b
}
/** The letter and the keys; gone once he has read it. */
function left(g: GarageDoor) {
  const b = new Builder(), z = g.bottom + 0.762, n = new Builder(); stick(n, 'paper', [[-0.14, -0.19, 0], [0.14, -0.19, 0], [0.14, 0.19, 0.05], [-0.14, 0.19, 0.05]]); b.put(n, -0.24, 2.28, z + 0.004, 0.12)
  return b.add(new THREE.TorusGeometry(0.032, 0.005, 6, 16).translate(0.04, 2.2, z + 0.006), [196, 198, 200], STEEL).box([0.085, 2.17, z + 0.006], [0.035, 0.011, 0.004], [176, 178, 182], STEEL).box([0.02, 2.14, z + 0.008], [0.018, 0.034, 0.006], [24, 70, 196], PAINT).build()
}
/** One leaf with its foot on z; runs from the hinge along x by `w`. */
function leaf(w: number, g: GarageDoor, number: boolean) {
  const b = new Builder(), h = g.top - g.bottom, s = Math.sign(w), a = Math.min(0, w), c = Math.max(0, w); b.quad([[a, -0.014, 0], [c, -0.014, 0], [c, -0.014, h], [a, -0.014, h]], DOOR, SHEET, [[a, 0], [c, 0], [c, h], [a, h]])
  b.box([w / 2, 0.004, h / 2], [Math.abs(w) / 2, 0.016, h / 2], [176, 174, 166], PAINT); for (const z of [0.25, h / 2, h - 0.25]) b.box([w / 2, 0.035, z], [Math.abs(w) / 2 - 0.03, 0.02, 0.045], WOOD, M); b.box([w - s * 0.012, -0.018, h / 2], [0.012, 0.006, h / 2], [133, 133, 130], PAINT)
  if (number) wallSticker(b, 'n14', w / 2, -0.02, 1.95 - g.bottom - 1.12, 0.62); else b.box([w - s * 0.12, -0.04, 1.05], [0.025, 0.02, 0.09], DARK, STEEL).box([w - s * 0.16, 0.075, 1.35], [0.2, 0.014, 0.035], DARK, STEEL)
  return b.build()
}

export function garageModel(g: GarageDoor, mat: THREE.Material, depth: THREE.Material) {
  const group = new THREE.Group(), shadow = new THREE.Group(), rim = new Builder(); for (const q of [group, shadow]) { q.position.set(g.x, g.y, 0); q.rotation.z = g.heading + Math.PI }
  // frame, the strip of wall above it, and the depth of the wall
  rim.quad([[g.left - 0.06, 0.04, g.top + 0.1], [g.right + 0.07, 0.04, g.top + 0.1], [g.right + 0.07, 0.04, g.wall], [g.left - 0.06, 0.04, g.wall]], WALL, [6, 0, 0, 0], [[0, 2], [2.8, 2], [2.8, 2.2], [0, 2.2]])
  for (const [x, w] of [[g.left - 0.06, 0.06], [g.right + 0.06, 0.06]]) rim.box([x, 0.045, (g.bottom + g.top) / 2 + 0.04], [w, 0.03, (g.top - g.bottom) / 2 + 0.08], FRAME, M); rim.box([(g.left + g.right) / 2, 0.045, g.top + 0.06], [(g.right - g.left) / 2 + 0.12, 0.03, 0.06], FRAME, M).box([(g.left + g.right) / 2, 0.04, g.bottom - 0.03], [(g.right - g.left) / 2 + 0.1, 0.05, 0.03], [120, 118, 110], M)
  const add = (geo: THREE.BufferGeometry, cast = false) => { const m = [new THREE.Mesh(geo, mat)]; group.add(m[0]); if (cast) { m.push(new THREE.Mesh(geo, depth)); shadow.add(m[1]) } return m }
  add(rim.build()); const inside = add(room(g).build())[0], letter = add(left(g))[0], doors = [add(leaf(g.gap - g.left, g, false), true), add(leaf(g.gap - g.right, g, true), true)]; doors.forEach((d, k) => { for (const m of d) m.position.set(k ? g.right : g.left, 0, g.bottom) })
  let open = false, since = 0
  return {
    group, shadow,
    /** `now`: it has been open for a long time. */
    kick(now = false) { if (!open) since = now ? 9 : 0; open = true }, shut() { open = false },
    get open() { return open },
    draw(view: { x: number; y: number }, dt: number, taken: boolean) {
      const d = Math.hypot(view.x - g.x, view.y - g.y); group.visible = d < 260; shadow.visible = d < 110; if (!group.visible) return
      since += dt; const s = open ? 1 - Math.exp(-since * 5.5) * Math.cos(since * 13) : 0; for (const m of doors[0]) m.rotation.z = Math.min(1.72, 1.62 * s); for (const m of doors[1]) { m.rotation.z = -Math.min(1.55, 1.28 * s); m.rotation.y = open ? -0.035 * Math.min(1, since * 4) : 0 }
      inside.visible = open && d < 120; letter.visible = inside.visible && !taken
    },
  }
}
