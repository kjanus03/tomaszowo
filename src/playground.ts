/** The playground by the church: swings that swing, a carousel that turns, empty bottles that break. Rules only. */
import { type Bike, velocity } from './bike'
import type { Smash } from './bottles'
import { clamp, type Plan, smooth } from './frame'
import type { World } from './world'

/** One seat. `x, y` is the place under the bar, `a` the direction of the bar; a positive angle swings it to the left of `a`. */
export interface SwingSeat { x: number; y: number; z: number; a: number; angle: number; rate: number; set: number }
export interface Empty { x: number; y: number; z: number; turn: number; lying: boolean; kind: 'soda' | 'green'; broken: boolean }

export const BAR = 2.25, CHAIN = 1.74, SEATS = [-1.05, 1.05], RIM = 1.15
const HEARD = 26, TOP = 2.6, DRAG = 0.2, rad = (a: number) => a * Math.PI / 180

/** Steps along a line of points. */
export function along(p: [number, number][], step: number, each: (x: number, y: number, a: number) => void) {
  for (let i = 1; i < p.length; i++) { const [x, y] = p[i - 1], dx = p[i][0] - x, dy = p[i][1] - y, l = Math.hypot(dx, dy), n = Math.max(1, Math.round(l / step)); for (let k = i > 1 ? 1 : 0; k <= n; k++) each(x + dx * k / n, y + dy * k / n, Math.atan2(dy, dx)) }
}

export class Playground {
  readonly seats: SwingSeat[] = []
  readonly empties: Empty[] = []
  /** the carousel: angle and turning speed */
  turn = 0; spin = 0
  private t = 0

  constructor(readonly plan: Plan, w: World) {
    plan.swings.forEach((q, set) => {
      const a = rad(q.a), c = Math.cos(a), s = Math.sin(a)
      SEATS.forEach((o, k) => { if (k !== q.snapped) this.seats.push({ x: q.x + c * o, y: q.y + s * o, z: w.ground(q.x, q.y), a, angle: 0, rate: 0, set }) })
      for (const e of [-2.4, 2.4]) for (const f of [-0.7, 0.7]) w.block(q.x + c * e - s * f, q.y + s * e + c * f, 0.15)
      if (set !== plan.empties.swing) return
      // a golden-angle scatter keeps them apart
      const o = SEATS[plan.empties.seat]; for (let k = 0; k < 9; k++) { const t = k * 2.4 + 0.5, r = 0.26 + 0.3 * Math.sqrt(k), x = q.x + c * o + Math.cos(t) * r, y = q.y + s * o + Math.sin(t) * r; this.empties.push({ x, y, z: w.ground(x, y), turn: k * 1.9, lying: k % 3 !== 1, kind: k % 4 === 2 ? 'green' : 'soda', broken: false }) }
    })
    for (const f of plan.fence) along(f, 0.3, (x, y) => w.block(x, y, 0.2))
    for (const q of plan.slides) { const a = rad(q.a); for (let k = -0.5; k < 3.2; k += 0.35) w.block(q.x + Math.cos(a) * k, q.y + Math.sin(a) * k, 0.3) }
    w.block(plan.carousel.x, plan.carousel.y, RIM); w.block(plan.rocket.x, plan.rocket.y, 0.95)
    for (const k of [-1.3, -0.65, 0, 0.65, 1.3]) { const a = rad(plan.seesaw.a); w.block(plan.seesaw.x + Math.cos(a) * k, plan.seesaw.y + Math.sin(a) * k, 0.25) }
    for (const k of [-0.95, 0.95]) { const a = rad(plan.rug.a); w.block(plan.rug.x + Math.cos(a) * k, plan.rug.y + Math.sin(a) * k, 0.15) }
    for (let k = 0; k < plan.tyres.n; k++) { const { from: p, to: q, n } = plan.tyres, u = k / (n - 1); w.block(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 0.3) }
    const { from, to } = plan.castle; along([from, to], 0.4, (x, y) => w.block(x, y, 0.45)); for (const [x, y] of [from, to]) w.block(x, y, 0.8)
    const a = Math.atan2(from[1] - to[1], from[0] - to[0]); for (let k = 0.8; k < 3.5; k += 0.35) w.block(from[0] + Math.cos(a) * k, from[1] + Math.sin(a) * k, 0.45)
    const P = plan.sandpit, c = Math.cos(rad(P.a)), s = Math.sin(rad(P.a)); along([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]], 0.1, (u, v) => w.raise(P.x + (u * c - v * s) * P.half, P.y + (u * s + v * c) * P.half, 0.15, 0.16))
  }

  /** Where the seat hangs now. */
  at(s: SwingSeat) { const k = Math.sin(s.angle) * CHAIN; return { x: s.x - Math.sin(s.a) * k, y: s.y + Math.cos(s.a) * k } }

  /** Pushes the nearest seat away from the bike and returns its number. */
  push(b: Bike) {
    let best = 0, d = Infinity; this.seats.forEach((s, k) => { const q = Math.hypot(s.x - b.x, s.y - b.y); if (q < d) { d = q; best = k } })
    const s = this.seats[best]; s.rate = TOP * (-Math.sin(s.a) * (s.x - b.x) + Math.cos(s.a) * (s.y - b.y) < 0 ? -1 : 1); return best
  }

  step(b: Bike, dt: number): { smashed: Smash[]; creak: number } {
    const [vx, vy] = velocity(b), v = Math.hypot(vx, vy), { x: cx, y: cy } = this.plan.carousel, smashed: Smash[] = []; let creak = 0; this.t += dt
    this.turn += this.spin * dt; this.spin *= Math.exp(-dt * 0.3)
    this.seats.forEach((s, k) => {
      const was = s.rate, wind = 0.05 * Math.sin(this.t * 2.37 + k * 2.1) * (0.6 + 0.4 * Math.sin(this.t * 0.21 + k))
      s.rate += (-9.81 / CHAIN * Math.sin(s.angle) - DRAG * s.rate + wind) * dt; s.angle += s.rate * dt
      const p = this.at(s), d = Math.hypot(p.x - b.x, p.y - b.y)
      if (d < 0.8 && Math.abs(b.z - s.z) < 1) { const u = clamp((-Math.sin(s.a) * vx + Math.cos(s.a) * vy) / CHAIN, -TOP, TOP); if (Math.abs(u) > Math.abs(s.rate) || u * s.rate < 0 && Math.abs(u) > 0.5) s.rate = u }
      else if (was * s.rate < 0 && Math.abs(s.angle) > 0.1) creak = Math.max(creak, (1 - smooth(4, HEARD, d)) * Math.min(1, 0.25 + Math.abs(s.angle)))
    })
    const rx = b.x - cx, ry = b.y - cy, r = Math.hypot(rx, ry)
    if (r < RIM + 0.95 && v > 1) this.spin += (clamp((rx * vy - ry * vx) / (r * r), -4, 4) - this.spin) * Math.min(1, dt * 8)
    if (v > 1 && !b.airborne) for (const e of this.empties) {
      if (e.broken) continue
      const dx = e.x - b.x, dy = e.y - b.y, s = Math.sin(b.heading), c = Math.cos(b.heading); if (Math.abs(-s * dx + c * dy) > 0.9 || Math.abs(c * dx + s * dy) > 0.3) continue
      e.broken = true; smashed.push({ x: e.x, y: e.y, z: e.z, vx, vy, on: 'ground' })
    }
    return { smashed, creak }
  }
}
