/** One simple gun: six rounds, a reload, a little help with the aim. Bullets knock people out, nobody bleeds. Rules only. */
import { clamp } from './frame'
import type { World } from './world'

/** rounds, seconds to reload, seconds between shots, metres a bullet flies, half the angle the aim helps within */
export const GUN = { mag: 6, reload: 1.4, every: 0.28, range: 60, cone: 0.42 }
const AIM_RANGE = 45, SAFE = 1.2, HEARTS = 3

export class Gun {
  ammo = GUN.mag
  private wait = 0; private load = 0
  get loading() { return this.load > 0 }
  /** Pulls the trigger: true if a round went off. An empty gun starts to reload. */
  pull() {
    if (this.wait > 0 || this.load > 0) return false
    if (this.ammo === 0) { this.load = GUN.reload; return false }
    this.ammo--; this.wait = GUN.every; if (this.ammo === 0) this.load = GUN.reload; return true
  }
  step(dt: number) { this.wait = Math.max(0, this.wait - dt); if (this.load > 0) { this.load -= dt; if (this.load <= 0) { this.load = 0; this.ammo = GUN.mag } } }
}

/** The target to help the aim to: in front within the cone and in range, the nearest one; null when there is none. */
export function aim(me: { x: number; y: number; heading: number }, targets: { x: number; y: number }[]): number | null {
  let best: number | null = null, score = Infinity
  for (const [k, t] of targets.entries()) {
    const dx = t.x - me.x, dy = t.y - me.y, d = Math.hypot(dx, dy), off = Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, dy) - me.heading), Math.cos(Math.atan2(-dx, dy) - me.heading)))
    if (d > AIM_RANGE || d < 0.5 || off > GUN.cone) continue; const s = d * (1 + off * 2); if (s < score) { score = s; best = k }
  }
  return best
}

export interface Trace { x: number; y: number; z: number; hit: 'wall' | 'ground' | 'air' | 'target' }
/** Where a bullet from x0, y0, z0 along the direction dx, dy, dz stops. `struck` says whether somebody is at a point. */
export function trace(w: World, x0: number, y0: number, z0: number, dx: number, dy: number, dz: number, range: number, struck: (x: number, y: number, z: number) => boolean): Trace {
  const l = Math.hypot(dx, dy, dz) || 1, ux = dx / l, uy = dy / l, uz = dz / l
  for (let s = 0.4; s <= range; s += 0.2) {
    const x = x0 + ux * s, y = y0 + uy * s, z = z0 + uz * s
    if (struck(x, y, z)) return { x, y, z, hit: 'target' }
    if (w.solid(x, y) && z < w.ground(x, y) + 12) return { x, y, z, hit: 'wall' }
    if (z < w.floor(x, y)) return { x, y, z: w.floor(x, y), hit: 'ground' }
  }
  return { x: x0 + ux * range, y: y0 + uy * range, z: z0 + uz * range, hit: 'air' }
}

/** How much more Domel can take; a moment of grace after every hit. */
export class Life {
  hearts = HEARTS
  private safe = -Infinity
  /** A bullet reached him at `now` seconds. */
  hit(now: number): 'hurt' | 'beaten' | null {
    if (now < this.safe || this.hearts === 0) return null
    this.hearts = clamp(this.hearts - 1, 0, HEARTS); this.safe = now + SAFE; return this.hearts ? 'hurt' : 'beaten'
  }
  heal() { this.hearts = HEARTS; this.safe = -Infinity }
}
