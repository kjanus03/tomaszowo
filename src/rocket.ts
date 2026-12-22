/** What was under the slab that said it was a cesspit: a shaft, and in it a rocket of a hundred and twenty washing machines. How the ground opens, how it comes up, how it flies and what it loses on the way. Rules only. */
import { clamp, smooth } from './frame'
import type { World } from './world'

export interface RocketPlan { x: number; y: number; /** degrees from east */ a: number; /** half a side of the slab */ half: number; /** where the last piece comes down: on the way out of the warehouse */ wash: { x: number; y: number } }
/** m: how tall it is, how deep the shaft goes */
export const TALL = 27.4, DEEP = 30
/** s: the slab slides apart, the rocket comes up, he counts */
export const OPENS = 3.4, RISES = 7.5, COUNTS = 12
/** m from the middle of the slab: from here on the eyebrows are safe */
export const SAFE = 34
/** s after ignition before it moves, until it has left the ground for good, until he finds the right way */
const HOLDS = 1.5, STRAIGHT = 8.5, WRONG = 27
/** where the Moon is on that night */
const MOON = [0.45, -0.5, 0.74]
export type Piece = 'bath' | 'dish' | 'wash'
export interface Drop { kind: Piece; from: [number, number, number]; x: number; y: number; z: number; t: number; T: number; down: boolean; turn: number }
export type RocketEvent = { kind: 'shed'; drop: Drop } | { kind: 'crash'; drop: Drop }
/** `ride`: where the bike is, when it is ridden */
type Rider = { x: number; y: number; heading: number; vf: number }

export class Rocket {
  /** shut: nobody knows. open: the slab slides, the rocket rises. ready: it stands there. counts: he counts. flies. away: a star, or nothing. */
  phase: 'shut' | 'open' | 'ready' | 'counts' | 'flies' | 'away' = 'shut'
  /** s in this phase */ t = 0
  /** 0 shut, 1 the slab is all the way open */ gap = 0
  /** its lowest point, and which way it leans */ x: number; y: number; z: number; readonly dir = { x: 0, y: 0, z: 1 }
  drops: Drop[] = []; /** the washing machine lies where it fell */ get landed() { return this.lies.length > 0 }
  private lies: number[] = []; private land(on: boolean) { if (on && !this.lies.length) this.lies = this.w.block(this.plan.wash.x, this.plan.wash.y, 1.7); else if (!on) this.w.unblock(this.lies.splice(0)) }
  readonly floor: number; private v = { x: 0, y: 0, z: 0 }; private walls: number[] = []; private to: [number, number]; private next = 0; private shed = 0; private c: number; private s: number
  constructor(readonly plan: RocketPlan, private w: World, field: { x: number; y: number }) { const a = plan.a * Math.PI / 180; this.c = Math.cos(a); this.s = Math.sin(a); this.floor = w.ground(plan.x, plan.y); this.x = plan.x; this.y = plan.y; this.z = this.floor - DEEP; const dx = field.x - plan.x, dy = field.y - plan.y, d = Math.hypot(dx, dy); this.to = [dx / d, dy / d] }
  at(u: number, v: number): [number, number] { return [this.plan.x + u * this.c - v * this.s, this.plan.y + u * this.s + v * this.c] }
  private set(p: Rocket['phase']) { this.phase = p; this.t = 0 }
  /** Nobody rides into the shaft. */
  private fence(on: boolean) { if (on === !!this.walls.length) return; if (!on) { this.w.unblock(this.walls.splice(0)); return } const h = this.plan.half + 0.3; for (let k = -h; k <= h + 1e-6; k += 0.25) for (const [u, v] of [[k, -h], [k, h], [-h, k], [h, k]]) this.walls.push(...this.w.block(...this.at(u, v), 0.3)) }
  /** As the story has it: nobody has touched the gnome yet; he has; it flew, just now or long ago. */
  settle(s: 'before' | 'now' | 'after') { if (s === 'before' && this.phase !== 'shut') this.reset(); if (s === 'after' && this.phase !== 'flies' && this.phase !== 'away') { this.reset(); this.set('away'); this.land(true) } }
  private reset() { this.set('shut'); this.gap = 0; this.fence(false); this.drops = []; this.land(false); this.shed = 0; this.v = { x: 0, y: 0, z: 0 }; Object.assign(this.dir, { x: 0, y: 0, z: 1 }); this.x = this.plan.x; this.y = this.plan.y; this.z = this.floor - DEEP }
  open() { this.reset(); this.set('open'); this.fence(true) }
  /** It stands on the slab and waits. */
  ready() { if (this.phase === 'shut') this.open(); this.gap = 1; this.z = this.floor; this.set('ready') }
  count() { this.ready(); this.set('counts') }
  /** s left, rounded up */ get left() { return Math.max(0, Math.ceil(COUNTS - this.t)) }
  fly() { this.ready(); this.set('flies'); this.next = 5; this.shed = 0 }
  /** 0 to 1: how much of the sky is on fire. */
  get glow() { return this.phase !== 'flies' ? 0 : smooth(0, 0.5, this.t) * (1 - smooth(14, 30, this.t)) }
  get burning() { return this.phase === 'flies' }
  near(x: number, y: number) { return Math.hypot(x - this.plan.x, y - this.plan.y) }

  /** Drops a piece: it comes down at x, y after `T` seconds. */
  lose(kind: Piece, x: number, y: number, T: number): Drop { const d: Drop = { kind, from: [this.x, this.y, Math.max(this.z, this.w.ground(x, y) + 60)], x: this.x, y: this.y, z: this.z, t: 0, T, down: false, turn: 0 }; this.drops.push(d); this.aim.set(d, [x, y]); return d }
  private aim = new Map<Drop, [number, number]>()
  /** where a piece will come down */ target(d: Drop) { return this.aim.get(d)! }

  /** One frame. `b`: null while a scene is on, so that nothing falls on anybody. */
  step(dt: number, b: Rider | null): RocketEvent[] {
    const out: RocketEvent[] = []; this.t += dt
    if (this.phase === 'open') { this.gap = smooth(0, OPENS, this.t); const k = clamp((this.t - OPENS * 0.8) / RISES, 0, 1); this.z = this.floor - DEEP * (1 - k * k * (3 - 2 * k)); if (this.t > OPENS + RISES) this.set('ready') }
    if (this.phase === 'flies') {
      const u = this.t, want = u < HOLDS ? [0, 0, 0] : u < STRAIGHT ? [0, 0, 30] : u < WRONG ? [this.to[0] * 26, this.to[1] * 26, 40] : MOON.map(q => q * 75), k = 1 - Math.exp(-dt * (u < STRAIGHT ? 0.16 : 0.32)), v = this.v
      v.x += (want[0] - v.x) * k; v.y += (want[1] - v.y) * k; v.z += (want[2] - v.z) * k; this.x += v.x * dt; this.y += v.y * dt; this.z += v.z * dt
      const l = Math.hypot(v.x, v.y, v.z), q = 1 - Math.exp(-dt * 0.8); if (l > 1) { const d = this.dir; d.x += (v.x / l - d.x) * q; d.y += (v.y / l - d.y) * q; d.z += (v.z / l - d.z) * q; const m = Math.hypot(d.x, d.y, d.z); d.x /= m; d.y /= m; d.z /= m }
      if (u > 4 && this.gap > 0) { this.gap = Math.max(0, this.gap - dt / OPENS); if (!this.gap) this.fence(false) }
      if (u > 95) this.set('away')
    }
    // a bath and a dish beside the road in front of whoever follows; the washing machine only where it belongs
    if (b && this.phase === 'flies') {
      const W = this.plan.wash, d = Math.hypot(W.x - b.x, W.y - b.y), falls = this.landed || this.drops.some(q => q.kind === 'wash'); if (d < 130 && !falls) out.push({ kind: 'shed', drop: this.lose('wash', W.x, W.y, 2.6) })
      else if (this.shed < 2 && d > 260 && b.vf > 8 && (this.next -= dt) < 0) { const p = this.beside(b); if (p) { this.next = 9; out.push({ kind: 'shed', drop: this.lose((['bath', 'dish'] as const)[this.shed++], p[0], p[1], 2.3) }) } }
    }
    for (const q of this.drops) { if (q.down) continue; q.t += dt; q.turn += dt * 4.2; const k = Math.min(1, q.t / q.T), [x, y] = this.target(q); q.x = q.from[0] + (x - q.from[0]) * k; q.y = q.from[1] + (y - q.from[1]) * k; const g = this.w.ground(x, y); q.z = g + (q.from[2] - g) * (1 - k * k); if (k === 1) { q.down = true; if (q.kind === 'wash') this.land(true); out.push({ kind: 'crash', drop: q }) } }
    return out
  }
  /** Ahead of the rider and to the side, where nothing stands; never on the road itself. */
  private beside(b: Rider): [number, number] | null { const s = Math.sin(b.heading), c = Math.cos(b.heading); for (const ahead of [2.3 * b.vf + 12, 2.3 * b.vf + 6, 2.3 * b.vf + 18]) for (const side of [6, -6, 8.5, -8.5]) { const x = b.x - s * ahead + c * side, y = b.y + c * ahead + s * side; let free = !this.w.paved(x, y); for (let a = 0; a < 6.28 && free; a += 0.8) free = !this.w.solid(x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4); if (free) return [x, y] } return null }
}
