/** Objects that can be knocked over, and the jump ramps. Origin on the ground, +y is the front. */
import * as THREE from 'three'
import { DECAL } from './decals'
import type { Bottle } from './bottles'
import type { LooseItem, Ramp } from './frame'
import type { Item } from './loose'
import { Builder } from './shapes'
import type { World } from './world'

const ATLAS = ['D-6', 'A-11a', 'D-15', 'tyl', 'D-18', 'lustro', 'B-1'], M = [0, 0, 0, 0], POST = [150, 152, 154]

function sign(face: string, top: number) {
  const b = new Builder().tube([0, 0, -0.3], [0, 0, top], 0.03, 0.03, POST, [0, 0.5, 0, 0], 8), k = ATLAS.indexOf(face), h = ({ 'A-11a': 0.42, lustro: 0.46 } as Record<string, number>)[face] ?? 0.31, c = top - h - 0.02
  const at = face === 'A-11a' ? [[-1, -0.8], [1, -0.8], [0, 1]] : [[-1, -1], [1, -1], [1, 1], [-1, 1]]   // u runs from the reader's left, which is +x seen from the front
  b.quad(at.map(([u, v]) => [-u * h, 0.045, c + v * h]), [255, 255, 255], [4, 0, 0, 0], at.map(([u, v]) => [(k % 4 + (u + 1) / 2) / 4, 1 - (Math.floor(k / 4) + (1 - v) / 2) / 4]))
  return b.quad([...at].reverse().map(([u, v]) => [-u * h, 0.035, c + v * h]), POST, [0, 0.4, 0, 0], at.map(() => [0.875, 0.5])).build()
}
const bin = (face?: string | null) => {
  const b = new Builder(), small = ({ zielony: [36, 92, 52], pomaranczowy: [206, 84, 40] } as Record<string, number[]>)[face ?? '']
  if (small) return b.tube([0, 0, 0.15], [0, 0, 0.8], 0.19, 0.19, small, M, 12).tube([0, 0, 0.86], [0, 0, 0.92], 0.24, 0.24, [150, 146, 140], M, 12).tube([0, 0, 0], [0, 0, 0.9], 0.03, 0.03, [60, 60, 60], M, 6).build()
  b.box([0, 0, 0.5], [0.21, 0.24, 0.43], [44, 46, 48], M, 1.16).box([0, 0.01, 0.955], [0.26, 0.3, 0.025], [196, 168, 36], [0, 0.6, 0, 0], 0.9).box([0, -0.3, 0.9], [0.2, 0.02, 0.02], [34, 35, 37], M)
  for (const s of [-1, 1]) b.tube([s * 0.17, -0.2, 0.1], [s * 0.22, -0.2, 0.1], 0.1, 0.1, [24, 24, 26], M, 10)
  return b.build()
}
function bench() {
  const b = new Builder(), wood = [142, 104, 66], steel = [60, 60, 62]
  for (const x of [-0.7, 0.7]) b.box([x, 0, 0.21], [0.03, 0.2, 0.21], steel, M).box([x, -0.2, 0.62], [0.03, 0.025, 0.22], steel, M)
  for (const y of [-0.12, 0.02, 0.16]) b.box([0, y, 0.45], [0.9, 0.06, 0.022], wood, M)
  for (const z of [0.6, 0.76]) b.box([0, -0.16, z], [0.9, 0.018, 0.06], wood, M)
  return b.build()
}
function cone() { return new Builder().box([0, 0, 0.02], [0.19, 0.19, 0.02], [30, 30, 32], M).tube([0, 0, 0.04], [0, 0, 0.26], 0.14, 0.096, [226, 78, 24], M, 14, false).tube([0, 0, 0.26], [0, 0, 0.4], 0.096, 0.065, [240, 238, 232], M, 14, false).tube([0, 0, 0.4], [0, 0, 0.6], 0.065, 0.025, [226, 78, 24], M, 14).build() }
function crate() {
  const b = new Builder().box([0, 0, 0.4], [0.36, 0.36, 0.36], [112, 84, 52], M), p = [166, 130, 84]
  for (const z of [0.07, 0.4, 0.73]) b.box([0, 0, z], [0.4, 0.4, 0.07], p, M)
  for (const x of [-1, 1]) for (const y of [-1, 1]) b.box([x * 0.37, y * 0.37, 0.4], [0.045, 0.045, 0.4], p, M)
  return b.build()
}

export function looseModels(items: LooseItem[], mat: THREE.Material, depth: THREE.Material) {
  const group = new THREE.Group(), shadow = new THREE.Group(), made = new Map<string, THREE.BufferGeometry>()
  const shape = (q: LooseItem) => { switch (q.kind) { case 'sign': case 'mirror': return sign(q.face!, q.top ?? 2.5); case 'bin': return bin(q.face); case 'bench': return bench(); case 'cone': return cone(); case 'crate': return crate() } }
  const meshes = items.map(q => {
    const key = `${q.kind}${q.face ?? ''}${q.top ?? ''}`, g = made.get(key) ?? shape(q); made.set(key, g)
    const a = new THREE.Mesh(g, mat), s = new THREE.Mesh(g, depth); a.matrixAutoUpdate = s.matrixAutoUpdate = false; group.add(a); shadow.add(s); return [a, s]
  })
  const m = new THREE.Matrix4(), t = new THREE.Matrix4(), axis = new THREE.Vector3()
  /** Turns the object about its middle and keeps its lowest side on the ground. */
  const place = (i: Item, k: number) => {
    const [w, h] = i.half, up = Math.abs(Math.cos(i.tilt)) * h + Math.abs(Math.sin(i.tilt)) * w
    m.makeRotationAxis(axis.set(i.ax, i.ay, 0).normalize(), i.tilt).setPosition(i.x, i.y, i.z + up); m.multiply(t.makeRotationZ(i.heading).setPosition(0, 0, -h))
    for (const q of meshes[k]) { q.matrix.copy(m); q.matrixWorldNeedsUpdate = true }
  }
  return { group, shadow, place }
}

/** Green glass, thrown by hand. */
export function bottleModels(mat: THREE.Material, depth: THREE.Material) {
  const glass = [58, 112, 56], G = [2, 0, 0, 0], g = new Builder().tube([0, 0, -0.14], [0, 0, 0.04], 0.042, 0.042, glass, G, 10).tube([0, 0, 0.04], [0, 0, 0.09], 0.042, 0.016, glass, G, 10, false).tube([0, 0, 0.09], [0, 0, 0.16], 0.016, 0.016, glass, G, 8).tube([0, 0, -0.1], [0, 0, 0.0], 0.0435, 0.0435, [236, 226, 196], [0, 0, -1, 0], 10, false).build()
  const group = new THREE.Group(), shadow = new THREE.Group(), all = Array.from({ length: 12 }, () => [new THREE.Mesh(g, mat), new THREE.Mesh(g, depth)]); for (const [a, s] of all) { a.visible = s.visible = false; group.add(a); shadow.add(s) }
  return { group, shadow, draw(list: Bottle[]) { all.forEach((pair, k) => { const q = list[k]; for (const m of pair) { m.visible = !!q; if (!q) continue; m.position.set(q.x, q.y, q.z); m.rotation.set(-q.turn, 0, Math.atan2(-q.vx, q.vy), 'ZXY'); m.scale.setScalar(1.35) } }) } }
}

/** Plywood on pallets, bent to the ground so that the drawn and the ridden surface agree. */
export function rampGeometry(ramps: Ramp[], w: World) {
  const b = new Builder(), ply = [186, 152, 104], dark = [120, 92, 60], N = 6
  for (const r of ramps) {
    const s = Math.sin(r.heading), c = Math.cos(r.heading), P = (u: number, v: number, top: number) => { const a = (v - 0.5) * r.l, e = (u - 0.5) * r.w, x = r.x - s * a + c * e, y = r.y + c * a + s * e; return [x, y, w.ground(x, y) + (top ? v * r.h + 0.02 : -0.2)] }
    for (let k = 0; k < N; k++) {
      const a = k / N, e = (k + 1) / N, col = k % 2 ? ply : ply.map(q => q * 0.93)
      b.quad([P(0, a, 1), P(1, a, 1), P(1, e, 1), P(0, e, 1)], col, M)
      b.quad([P(1, a, 0), P(1, e, 0), P(1, e, 1), P(1, a, 1)], dark, M).quad([P(0, e, 0), P(0, a, 0), P(0, a, 1), P(0, e, 1)], dark, M)
    }
    b.quad([P(1, 1, 0), P(0, 1, 0), P(0, 1, 1), P(1, 1, 1)], dark, M)
    for (const v of [0.8, 0.9]) for (let k = 0; k < 5; k++) { const u = k / 5 + 0.02, lift = (p: number[]) => [p[0], p[1], p[2] + 0.012]; b.quad([P(u, v - 0.07, 1), P(u + 0.09, v - 0.07, 1), P(u + 0.16, v, 1), P(u + 0.07, v, 1)].map(lift), [214, 62, 30], M) }  // sprayed arrows
  }
  return b.build()
}

/** The cross on the lawn by the church. Origin on the ground, +y faces the street. */
export function crossGeometry(h: number) {
  const b = new Builder(), wood = [50, 39, 34], z = h * 0.77, stone = [132, 128, 120]
  b.box([0, 0, h / 2], [0.13, 0.12, h / 2], wood, M).box([0, 0.01, z], [h * 0.225, 0.13, 0.125], wood, M).decal([[1.35, 0.143, z - 0.14], [-1.35, 0.143, z - 0.14], [-1.35, 0.143, z + 0.14], [1.35, 0.143, z + 0.14]], DECAL.cross, [0.42, 0.58])
  for (const [x, y, a] of [[-0.5, 0.45, 0.3], [0.1, 0.55, 0.34], [0.6, 0.4, 0.26]]) b.box([x, y, 0.03], [a, 0.22, 0.04], stone, M)
  b.tube([-0.15, 0.5, 0.06], [-0.15, 0.5, 0.22], 0.09, 0.13, [150, 84, 56], M, 10)
  for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.03 * Math.sqrt(k); b.ball([-0.15 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.29 + 0.05 * ((k * 7) % 5) / 5], [0.045, 0.045, 0.035], k % 3 ? [206, 44, 40] : [238, 236, 228], M, 6) }
  for (const [x, c] of [[0.42, [216, 214, 206]], [0.6, [186, 40, 36]], [-0.55, [216, 214, 206]]] as [number, number[]][]) b.tube([x, 0.48, 0.07], [x, 0.48, 0.22], 0.045, 0.045, c, [2, 0, 0, 0], 8).tube([x, 0.48, 0.22], [x, 0.48, 0.26], 0.05, 0.02, [190, 160, 70], M, 8)
  return b.build()
}
