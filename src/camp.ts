/** Seven teenagers round a campfire under the birches: one plays the guitar, six drink orange soda from glass bottles. Rules only. */
import { type Bike, velocity } from './bike'
import { clamp, type Place, smooth } from './frame'
import type { Look } from './people'
import type { World } from './world'

export interface Seat {
  x: number; y: number; z: number; heading: number
  on: 'log' | 'crate' | 'stump' | 'tyre'; role: 'guitar' | 'drink'; look: Look
  /** 0 bottle on the knee, 1 at the mouth */
  sip: number
  /** turn of the head, radians, left positive */
  turn: number
}
const R = 2.25, HEARD = 60, STARTLED = 3.5, NECK = 1.25, TURN = 2 * Math.PI / 7
const look = (kind: Look['kind'], height: number, wide: number, skin: number, hair: number, top: number, legs: number, hat: number): Look => ({ kind, height, wide, skin, hair, top, legs, hat, squats: false })
/** who sits where, going round to the left; always the same people */
const WHO: [Seat['on'], Look][] = [
  ['log', look('grunge', 0.98, 0.94, 0, 2, 0, 0, 0)], ['crate', look('hoodie', 0.93, 0.88, 2, 3, 1, 1, 0)], ['stump', look('skater', 0.95, 0.94, 1, 0, 2, 1, 0)], ['log', look('hoodie', 0.96, 0.92, 0, 1, 3, 2, 3)],
  ['tyre', look('tracksuit', 0.96, 0.96, 3, 0, 4, 0, 1)], ['crate', look('hoodie', 0.92, 0.88, 2, 5, 0, 0, 1)], ['stump', look('grunge', 0.97, 0.92, 1, 1, 4, 2, 0)],
]

/** One sip in every `period` seconds: up, a long swallow, down. */
export function sip(t: number, period: number) { const k = ((t % period) + period) % period; return smooth(0.5, 1.2, k) * (1 - smooth(2.5, 3.3, k)) }

export class Camp {
  readonly seats: Seat[]
  /** loudness of the guitar, 0 to 1 */
  near = 0
  private t = 0; private quiet = 0; private hit = false; private again = 0

  constructor(readonly at: Place, w: World) {
    this.seats = WHO.map(([on, look], k) => {
      const a = at.heading + k * TURN, r = R + 0.12 * Math.sin(k * 2.4), x = at.x - Math.sin(a) * r, y = at.y + Math.cos(a) * r
      w.block(x, y, 0.4); return { x, y, z: w.ground(x, y), heading: a + Math.PI, on, look, role: k ? 'drink' : 'guitar', sip: 0, turn: 0 }
    })
    w.block(at.x, at.y, 0.55); const q = at.rock, r = q.l / 2; for (const k of [-1, 0, 1]) { const o = k * (q.w / 2 - r); w.block(q.x + Math.cos(q.heading) * o, q.y + Math.sin(q.heading) * o, r) }
  }

  get playing() { return this.quiet <= 0 }

  /** A bottle has reached somebody. The circle of reach is wider than their seat, which would break it first. */
  struck(x: number, y: number, z: number) { if (!this.seats.some(s => Math.hypot(x - s.x, y - s.y) < 0.65 && z < s.z + 1.5)) return false; this.hit = true; return true }

  step(b: Bike, dt: number): 'hey' | null {
    this.t += dt; this.quiet = Math.max(0, this.quiet - dt); this.again = Math.max(0, this.again - dt)
    const d = Math.hypot(b.x - this.at.x, b.y - this.at.y), [vx, vy] = velocity(b); this.near = 1 - smooth(3, HEARD, d)
    if (d > 90) return null
    const seen = d < 18
    this.seats.forEach((s, k) => {
      if (s.role === 'drink') { const want = this.playing ? sip(this.t + k * 2.9, 11 + k * 1.7) : 0; s.sip += clamp(want - s.sip, -4 * dt, 4 * dt) }
      // the rider, or else now the fire and now somebody in the circle
      const other = this.seats[(k + 1 + Math.floor(this.t / (3.1 + k * 0.37)) * 2) % 7], to = seen ? b : Math.floor(this.t / (3.1 + k * 0.37)) % 3 ? other : this.at
      const a = Math.atan2(-(to.x - s.x), to.y - s.y) - s.heading; s.turn += (clamp(Math.atan2(Math.sin(a), Math.cos(a)), -NECK, NECK) - s.turn) * (1 - Math.exp(-dt / (this.playing ? 0.45 : 0.15)))
    })
    if ((this.hit || d < 5 && Math.hypot(vx, vy) > 5) && this.again <= 0) { this.hit = false; this.quiet = STARTLED; this.again = STARTLED + 1; return 'hey' }
    this.hit = false; return null
  }
}
