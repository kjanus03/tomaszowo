/** Pigeons on a tower or a roof that take off when something is loud. Where they are and how they look. */
import * as THREE from 'three'
import { Builder } from './shapes'

interface Bird { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; wait: number; beat: number }
const LAST = 9, MANY = 16
export class Birds {
  readonly list: Bird[] = []
  constructor(private rand: () => number = Math.random) {}
  /** `n` of them, one after another, each its own way. */
  flush(x: number, y: number, z: number, n: number) { const way = this.rand() * 6.28; for (let k = 0; k < n && this.list.length < MANY; k++) { const a = way + (this.rand() - 0.5) * 1.6, v = 5 + this.rand() * 3; this.list.push({ x: x + (this.rand() - 0.5) * 2.4, y: y + (this.rand() - 0.5) * 2.4, z: z + this.rand() * 1.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 2.6 + this.rand() * 1.8, age: 0, wait: this.rand() * 0.7, beat: 5.5 + this.rand() * 2.5 }) } }
  step(dt: number) { for (let k = this.list.length - 1; k >= 0; k--) { const b = this.list[k]; if ((b.wait -= dt) > 0) continue; b.age += dt; const turn = Math.sin(b.age * 0.9 + k) * 0.7 * dt, c = Math.cos(turn), s = Math.sin(turn), vx = b.vx * c - b.vy * s; b.vy = b.vx * s + b.vy * c; b.vx = vx; b.vz *= Math.exp(-dt * 0.35); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.age > LAST) this.list.splice(k, 1) } }
}
/** Two wings and a body; the wings beat because the whole thing is turned upside down and back. */
function geometry() { const b = new Builder(), c = [132, 136, 148], M = [0, 0.2, -1, 0]; b.ball([0, 0, 0], [0.05, 0.15, 0.05], [104, 108, 122], M, 6).ball([0, 0.15, 0.03], [0.034, 0.045, 0.034], [86, 92, 110], M, 6); for (const s of [-1, 1]) { const q = [[0, 0.08, 0], [s * 0.32, 0.02, 0.16], [s * 0.30, -0.10, 0.15], [0, -0.08, 0]]; b.quad(s > 0 ? q : [...q].reverse(), c, M).quad(s > 0 ? [...q].reverse() : q, c, M) } b.quad([[-0.04, -0.12, 0], [0.04, -0.12, 0], [0.07, -0.25, 0.01], [-0.07, -0.25, 0.01]], [90, 94, 106], M); return b.build() }
export function birdsModel(birds: Birds, kit: THREE.Material) {
  const group = new THREE.Group(), g = geometry(), all = Array.from({ length: MANY }, () => { const m = new THREE.Mesh(g, kit); m.visible = false; group.add(m); return m })
  return { group, draw() { all.forEach((m, k) => { const b = birds.list[k]; m.visible = !!b && b.wait <= 0; if (!m.visible) return; m.position.set(b.x, b.y, b.z); m.rotation.set(Math.atan2(b.vz, Math.hypot(b.vx, b.vy)) * 0.5, 0, Math.atan2(-b.vx, b.vy), 'ZXY'); const w = Math.sin(b.age * b.beat * 6.28); m.scale.set(1.15 - 0.2 * Math.abs(w), 1.15, 1.5 * w) }) } }
}
