/** The yard behind the garages: a fence, a gate that opens for one word, cameras that follow, a man nobody has ever seen. Rules only. */
import type { Bike } from './bike'
import { clamp, type FortPlan, smooth } from './frame'
import { FORT_LINES } from './quests'
import type { World } from './world'

export interface Camera { u: number; v: number; z: number; yaw: number; pitch: number }
/** Things in the yard that stop a car: u, v, radius. The model draws them at the same places. */
export const YARD = {
  bags: [[5.9, -1.5], [5.9, 1.5], [1.4, -7.1], [2.5, -7.3], [3.6, -7.1]], barrels: [[13.1, -6.4], [13.15, -5.6], [13.05, -4.8], [12.35, -5.95], [12.3, -5.15]], beans: [12.9, 0.9], generator: [12.6, 4.6], hatch: [7.4, 7.2],
  scarecrow: [12.6, 7.9], gnome: [12.1, -7.5], wood: [-5, -1], dish: [4.9, 7.9], sets: [5.1, 4.6], hedgehogs: [[5.2, -9.6], [12.6, -9.6]],
} as const
const SEES = 45, TURN = 1.9, HEARS = 14, PAUSE = 17, AGAIN = 12, HARD = 5, ALARM = 4.5, OPENS = 2.8
const near = (from: number, to: number, step: number) => from + clamp(Math.atan2(Math.sin(to - from), Math.cos(to - from)), -step, step)

export class Fort {
  /** 0 shut, 1 open */
  gate = 0
  /** light in the slit of the steel door, 0 when somebody looks at it */
  slit = 1
  /** seconds of siren left */
  alarm = 0
  /** he is not at home any more, only his voice is */
  calm = false
  /** the three televisions are on */
  tv = false
  readonly cameras: Camera[]
  /** the periscope on the hatch: where it looks, and how far it has ducked */
  scope = { yaw: 0, duck: 0 }
  /** direction of a car that stands facing the gate */
  readonly south: number
  private s: number; private c: number; private lock: number[] = []; private opening = false; private t = 0; private next = 0; private there = false; private turn: Record<string, number> = {}

  constructor(readonly plan: FortPlan, private w: World) {
    const a = plan.a * Math.PI / 180; this.s = Math.sin(a); this.c = Math.cos(a); this.south = a - Math.PI
    const [u0, v0, u1, v1] = plan.fence, [hu, hv] = plan.half, [g0, g1] = plan.gate
    const wall = (a: number, b: number, c: number, d: number) => this.wall(a, b, c, d)
    wall(u0, v0, g0, v0); wall(g1, v0, u1, v0); wall(u1, v0, u1, v1); wall(u1, v1, u0, v1); wall(u0, v1, u0, v0); this.lock = this.bar()
    const put = (p: readonly number[], r: number) => { w.block(...this.at(p[0], p[1]), r) }, Y = YARD
    for (const p of Y.bags) put(p, 0.55); for (const p of Y.barrels) put(p, 0.3); for (const p of Y.hedgehogs) put(p, 0.4)
    put(Y.beans, 0.7); put(Y.generator, 0.6); put(Y.hatch, 0.85); put(Y.scarecrow, 0.2); put(Y.dish, 0.4); put(Y.sets, 0.45); for (let v = -4; v <= 2; v += 0.5) put([Y.wood[0], v], 0.4)
    this.cameras = ([[hu + 0.35, -hv - 0.2, 4.1], [hu + 0.35, hv + 0.2, 4.1], [-hu - 0.35, -hv - 0.2, 4.1], [-hu - 0.35, hv + 0.2, 4.1], [g1 + 0.5, v0 + 0.1, 3.3], [u1 - 0.1, v1 - 0.1, 3.1]] as const).map(([u, v, z], k) => ({ u, v, z, yaw: Math.atan2(v, u) + k * 0.3, pitch: -0.3 }))
  }

  private wall(a: number, b: number, c: number, d: number) { const l = Math.hypot(c - a, d - b), n = Math.ceil(l / 0.15), cells: number[] = []; for (let k = 0; k <= n; k++) cells.push(...this.w.block(...this.at(a + (c - a) * k / n, b + (d - b) * k / n), 0.18)); return cells }
  private bar() { const { gate: [a, b], fence: [, v] } = this.plan; return this.wall(a, v, b, v) }
  at(u: number, v: number): [number, number] { return [this.plan.x + u * this.c - v * this.s, this.plan.y + u * this.s + v * this.c] }
  local(x: number, y: number): [number, number] { const dx = x - this.plan.x, dy = y - this.plan.y; return [dx * this.c + dy * this.s, dy * this.c - dx * this.s] }
  /** Metres outside the fence, negative inside. */
  private outside(u: number, v: number) { const [u0, v0, u1, v1] = this.plan.fence, a = Math.max(u0 - u, u - u1), b = Math.max(v0 - v, v - v1); return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b) }

  open(now = false) { this.opening = true; if (now) { this.gate = 1; this.w.unblock(this.lock.splice(0)) } }

  shut() { if (this.gate === 1 || this.opening) { this.opening = false; this.gate = 0; if (!this.lock.length) this.lock = this.bar() } }
  get opened() { return this.opening }

  step(b: Bike, dt: number): { clank: boolean } {
    this.t += dt; this.alarm = Math.max(0, this.alarm - dt); const [u, v] = this.local(b.x, b.y), d = Math.hypot(u, v); let clank = false
    if (this.opening && this.gate < 1) { this.gate = Math.min(1, this.gate + dt / OPENS); if (this.gate === 1) { clank = true; this.w.unblock(this.lock.splice(0)) } }
    for (const [k, c] of this.cameras.entries()) {
      const du = u - c.u, dv = v - c.v, see = d < SEES, l = Math.hypot(du, dv)
      c.yaw = near(c.yaw, see ? Math.atan2(dv, du) : Math.atan2(c.v, c.u) + Math.sin(this.t * 0.45 + k * 1.9) * 1.1, (see ? TURN : 0.5) * dt); c.pitch += ((see ? Math.atan2(1 - c.z, Math.max(l, 1)) : -0.25) - c.pitch) * Math.min(1, dt * 4)
    }
    const look = Math.hypot(u - this.plan.half[0], v) < 13; this.slit += ((look ? 0 : 1) - this.slit) * Math.min(1, dt / (look ? 0.12 : 0.7))
    const hu = u - YARD.hatch[0], hv = v - YARD.hatch[1]; this.scope.yaw = near(this.scope.yaw, Math.atan2(hv, hu), 1.3 * dt); this.scope.duck += ((Math.hypot(hu, hv) < 6.5 ? 1 : 0) - this.scope.duck) * Math.min(1, dt * 5)
    return { clank }
  }
  /** how bright a warning light is now, 0 to 1 */
  get flash() { return this.alarm > 0 ? smooth(0.2, 0.7, Math.sin(this.t * 11)) : 0 }

  /** the rider knows about the wrecks, and the man can tell */
  knows = false
  private line(kind: keyof typeof FORT_LINES) { const l = FORT_LINES[kind], n = this.turn[kind] ?? 0; this.turn[kind] = n + 1; return l[n % l.length] }
  /** What the loudspeaker says to whoever is about; `now` in seconds. */
  say(b: Pick<Bike, 'x' | 'y'>, now: number): string | null {
    const d = this.outside(...this.local(b.x, b.y)), here = d < HEARS; if (!here) { if (this.there) this.next = Math.min(this.next, now + AGAIN); this.there = false; return null }
    this.there = true; if (now < this.next) return null
    this.next = now + PAUSE; if (this.calm && d >= -0.5) return this.line('calm'); if (this.knows && (this.turn.seen ?? 0) < FORT_LINES.seen.length) return this.line('seen')
    return this.line(d < -0.5 ? 'yard' : 'near')
  }
  /** The rider hit something at x, y. */
  bump(x: number, y: number, force: number): string | null { if (force < HARD || Math.abs(this.outside(...this.local(x, y))) > 1.2) return null; this.alarm = ALARM; return this.line('fence') }
  /** A bottle broke at x, y. */
  glass(x: number, y: number): string | null { if (this.outside(...this.local(x, y)) > 0.8) return null; this.alarm = ALARM; return this.line('glass') }
}
