/** Bottles in the air: thrown at any time while riding, broken by the first thing they meet. */
import { type Bike, DT, velocity } from './bike'
import type { Loose } from './loose'
import { TUNE } from './tune'
import type { World } from './world'

const T = TUNE.bottle, G = 9.81, HAND = 1.35
type Ring = [number, number][]
export interface Bottle { x: number; y: number; z: number; vx: number; vy: number; vz: number; turn: number }
export interface Smash { x: number; y: number; z: number; vx: number; vy: number; on: 'ground' | 'wall' | 'loose' | 'person' }
export interface Target { x: number; y: number; z: number }
/** Anything that can tell whether a bottle has met someone. */
export interface Crowd { struck(x: number, y: number, z: number, vx?: number, vy?: number): boolean }

export class Bottles {
  list: Bottle[] = []
  /** seconds until the next throw */
  wait = 0
  private tall: { ring: Ring; x0: number; x1: number; y0: number; y1: number }[]
  /** Outlines of houses: a bottle does not fly through them, however high. */
  constructor(buildings: Ring[] = []) { this.tall = buildings.map(ring => { const x = ring.map(p => p[0]), y = ring.map(p => p[1]); return { ring, x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) } }) }

  private ready(b: Bike) { return this.wait <= 0 && b.thrown === 0 && this.list.length < T.max }
  private launch(b: Bike, vx: number, vy: number, vz: number) { const v = Math.hypot(vx, vy) || 1; this.list.push({ x: b.x + vx / v * 0.5, y: b.y + vy / v * 0.5, z: b.z + HAND, vx, vy, vz, turn: 0 }); this.wait = T.pause; return true }

  /** Throws ahead or towards `heading`; the bottle keeps the speed of the bike. */
  throwFrom(b: Bike, heading = b.heading) { if (!this.ready(b)) return false; const [vx, vy] = velocity(b); return this.launch(b, vx - Math.sin(heading) * T.speed, vy + Math.cos(heading) * T.speed, T.up) }
  /** Throws so that the bottle comes down at `t` after `time` seconds. */
  throwAt(b: Bike, t: Target, time: number) { if (!this.ready(b)) return false; const dx = t.x - b.x, dy = t.y - b.y, d = Math.hypot(dx, dy) || 1; return this.launch(b, dx * (1 - 0.5 / Math.max(d, 1)) / time, dy * (1 - 0.5 / Math.max(d, 1)) / time, (t.z - b.z - HAND) / time + G * time / 2) }

  /** Somebody else throws one, from there to there in `time` seconds. */
  fly(from: Target, to: Target, time: number) { this.list.push({ ...from, vx: (to.x - from.x) / time, vy: (to.y - from.y) / time, vz: (to.z - from.z) / time + G * time / 2, turn: 0 }) }

  private house(x: number, y: number) {
    for (const h of this.tall) {
      if (x < h.x0 || x > h.x1 || y < h.y0 || y > h.y1) continue
      let inside = false; for (let i = 0, j = h.ring.length - 1; i < h.ring.length; j = i++) { const [ax, ay] = h.ring[i], [bx, by] = h.ring[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside }
      if (inside) return true
    }
    return false
  }

  step(w: World, loose?: Loose, crowd?: Crowd): Smash[] {
    const out: Smash[] = []; this.wait = Math.max(0, this.wait - DT)
    this.list = this.list.filter(q => {
      const n = Math.max(1, Math.ceil(Math.hypot(q.vx, q.vy) * DT / 0.2)), t = DT / n, smash = (on: Smash['on'], x = q.x, y = q.y, z = q.z) => { out.push({ x, y, z, vx: q.vx, vy: q.vy, on }); return false }
      for (let k = 0; k < n; k++) {
        q.vz -= G * t; const x = q.x + q.vx * t, y = q.y + q.vy * t, z = q.z + q.vz * t, f = w.inside(x, y) ? w.floor(x, y) : w.ground(x, y)
        if (z <= f) return smash('ground', x, y, f)
        if (w.solid(x, y) && z < f + (this.house(x, y) ? T.house : T.fence)) return smash('wall')
        q.x = x; q.y = y; q.z = z; q.turn += 14 * t
        if (crowd?.struck(x, y, z, q.vx, q.vy)) return smash('person')
        const i = loose?.items.find(i => Math.hypot(i.x - x, i.y - y) < i.radius + 0.12 && z > i.z && z < i.z + i.half[1] * 2 + 0.1)
        if (i) { loose!.push(i, q.vx * T.knock / i.mass, q.vy * T.knock / i.mass, 1.2); return smash('loose') }
      }
      return true
    })
    return out
  }
}
