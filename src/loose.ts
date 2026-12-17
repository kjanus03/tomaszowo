/** Bins, benches, signs, cones and crates: stand still until something hits them, then fly, bounce and stay where they fall. */
import { type Bike, DT, type Hit, setVelocity, velocity } from './bike'
import { clamp, lerp, type LooseItem } from './frame'
import { rng } from './textures'
import { TUNE, tune } from './tune'
import type { World } from './world'

const T = TUNE.loose, HALF = Math.PI / 2
/** Half width and half height, radius in plan. */
const SIZE: Record<LooseItem['kind'], [number, number, number]> = { bin: [0.25, 0.49, 0.3], bench: [0.22, 0.42, 0.7], sign: [0.05, 1.25, 0.12], mirror: [0.05, 1.25, 0.12], cone: [0.15, 0.3, 0.2], crate: [0.4, 0.4, 0.45] }
const STAND = 0.3

export interface Item extends LooseItem {
  z: number; vx: number; vy: number; vz: number
  /** turn about the horizontal axis (ax, ay), radians and radians per second */
  ax: number; ay: number; tilt: number; spin: number
  half: [number, number]; radius: number; resting: boolean; again: number; age: number
}
export interface Knock { kind: LooseItem['kind']; force: number; x: number; y: number; z: number }

export class Loose {
  readonly items: Item[]
  /** bounces since the last look, for sound */
  knocks: Knock[] = []
  private rand = rng(7)

  constructor(items: LooseItem[], w: World) {
    this.items = items.map(q => ({ ...q, z: w.floor(q.x, q.y), vx: 0, vy: 0, vz: 0, ax: 1, ay: 0, tilt: 0, spin: 0, half: [SIZE[q.kind][0], SIZE[q.kind][1]], radius: SIZE[q.kind][2], resting: true, again: 0, age: 0 }))
  }

  /** Gives an object a push of `vx, vy`; above walking pace it also leaves the ground and spins. */
  push(i: Item, vx: number, vy: number, up: number) {
    const v = Math.hypot(vx, vy); i.vx += vx; i.vy += vy; i.resting = false; i.age = 0; i.again = 0.3
    if (v > 0.01) { i.ax = -vy / v; i.ay = vx / v }   // rolls over in the direction of flight
    if (up > 0) { i.vz = Math.max(i.vz, up); i.spin = T.spin * (0.6 + 0.8 * this.rand()) * clamp(v / 14, 0.35, 1.2) }
  }

  collide(b: Bike): Hit[] {
    const hits: Hit[] = [], [vx, vy] = velocity(b), s = Math.sin(b.heading), c = Math.cos(b.heading), { reach, half } = tune(b).body, mass = tune(b).loose.bikeMass, near = reach[1] + 1.4
    for (const i of this.items) {
      const dx = i.x - b.x, dy = i.y - b.y; if (Math.abs(dx) > near || Math.abs(dy) > near || i.again > 0 || Math.abs(i.z - b.z) > 1.2) continue
      const along = clamp(-s * dx + c * dy, reach[0], reach[1]), ox = dx + s * along, oy = dy - c * along, d = Math.hypot(ox, oy)
      if (d > half + i.radius) continue
      const v = Math.hypot(vx, vy), gx = d > 1e-3 ? ox / d : -s, gy = d > 1e-3 ? oy / d : c
      let nx = gx * 0.35 + (v > 0.1 ? vx / v : -s) * 0.65, ny = gy * 0.35 + (v > 0.1 ? vy / v : c) * 0.65; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
      const into = (vx - i.vx) * nx + (vy - i.vy) * ny; if (into < 0.2 || gx * vx + gy * vy <= 0) continue
      const j = (1 + T.bounce * Math.min(1, into / T.upFrom)) * into / (1 / mass + 1 / i.mass), t = clamp(into / 20, 0, 1)
      this.push(i, nx * j / i.mass, ny * j / i.mass, into > T.upFrom ? lerp(T.up[0], T.up[1], t) : 0)
      setVelocity(b, vx - nx * j / mass, vy - ny * j / mass); b.leanRate += (gx * c + gy * s) * t * i.mass * 0.12
      hits.push({ kind: 'loose', force: into * (0.55 + 0.45 * Math.min(1, i.mass / 40)), x: i.x, y: i.y, nx: -nx, ny: -ny, mass: i.mass })
    }
    return hits
  }

  step(w: World) {
    for (const i of this.items) {
      if (i.again > 0) i.again -= DT
      if (i.resting) continue
      i.age += DT; const stuck = w.blocked(i.x, i.y), x = i.x + i.vx * DT, y = i.y + i.vy * DT
      if (stuck) { const [nx, ny] = w.normal(i.x, i.y); i.x += (nx || 0.5) * DT * 2; i.y += (ny || 0.5) * DT * 2 }
      else if (w.blocked(x, y)) {
        const [nx, ny] = w.normal(x, y), into = -(i.vx * nx + i.vy * ny)
        if (into > 0) { i.vx += nx * into * (1 + T.bounce); i.vy += ny * into * (1 + T.bounce); i.spin *= -0.6; this.knock(i, into) } else { i.vx *= -T.bounce; i.vy *= -T.bounce }
      } else { i.x = x; i.y = y }
      this.fall(i, w); this.domino(i)
      if (i.age > 5.5 && !stuck) { i.vx = i.vy = i.vz = 0; i.z = w.floor(i.x, i.y); i.tilt = this.lying(i); i.resting = true }
    }
  }

  private knock(i: Item, force: number) { if (force > 1.2 && this.knocks.length < 8) this.knocks.push({ kind: i.kind, force, x: i.x, y: i.y, z: i.z }) }
  /** The nearest way this object can lie still. */
  private lying(i: Item) { return Math.abs(i.tilt) < STAND ? 0 : i.half[1] > 1 ? Math.floor(i.tilt / Math.PI) * Math.PI + HALF : Math.round(i.tilt / HALF) * HALF }

  private fall(i: Item, w: World) {
    i.vz -= 9.81 * DT; i.z += i.vz * DT; i.tilt += i.spin * DT; const f = w.floor(i.x, i.y)
    if (i.z > f) return
    i.z = f
    if (i.vz < -1.4) { this.knock(i, -i.vz); i.vz *= -T.bounce; i.vx *= 0.78; i.vy *= 0.78; i.spin *= 0.6; return }
    i.vz = 0
    const v = Math.hypot(i.vx, i.vy), k = v > 0 ? Math.max(0, v - T.friction * DT) / v : 0, to = this.lying(i)
    i.vx *= k; i.vy *= k; i.spin = 0; i.tilt += (to - i.tilt) * DT / 0.07
    if (v < 0.1 && Math.abs(to - i.tilt) < 0.02 && !w.blocked(i.x, i.y)) { i.tilt = to; i.vx = i.vy = 0; i.resting = true }
  }

  private domino(i: Item) {
    const v = Math.hypot(i.vx, i.vy); if (v < 2) return
    for (const o of this.items) {
      const dx = o.x - i.x, dy = o.y - i.y, d = Math.hypot(dx, dy)
      if (o === i || o.again > 0 || d > i.radius + o.radius || d < 1e-3 || Math.abs(o.z - i.z) > 1 || dx * i.vx + dy * i.vy <= 0) continue
      const k = 1.3 * i.mass / (i.mass + o.mass); this.push(o, i.vx * k, i.vy * k, v > T.upFrom ? 1.6 : 0); this.knock(o, v * 0.5); i.vx *= 1 - k * 0.7; i.vy *= 1 - k * 0.7
    }
  }
}
