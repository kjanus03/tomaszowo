/** Two wrecks that are not weather balloons, and somebody small behind a pine. Rules only. */
import type { Bike } from './bike'
import { clamp, smooth, type UfoPlan } from './frame'
import type { World } from './world'

/** The craft on the airfield: radius, nose down, height of its middle. */
export const CRAFT = { R: 5.2, tilt: 0.3, up: 0.5, dome: 1.75 }
/** Outline from the middle of the belly over the rim to the foot of the dome: radius, height. */
export const PROFILE = [[0.01, -0.78], [1.5, -0.74], [1.54, -0.74], [3.1, -0.4], [3.14, -0.39], [4.75, -0.06], [5.08, 0], [5.2, 0.08], [5.12, 0.17], [4.8, 0.24], [4.76, 0.25], [3.55, 0.56], [3.51, 0.57], [2.3, 0.86], [1.75, 0.95]]
const TOP = PROFILE.slice(7).reverse(), HEARD = 46, CLOSE = 9, TOUCH = 11.5, AWAY = 45, REMARK = 20
const top = (r: number) => { for (let k = 1; k < TOP.length; k++) if (r <= TOP[k][0]) { const [a, p] = TOP[k - 1], [c, q] = TOP[k]; return p + (q - p) * clamp((r - a) / (c - a), 0, 1) } return 0 }

export interface Site { x: number; y: number; z: number; heading: number }
export class Ufos {
  readonly sites: [Site, Site]
  /** 0 to 1: how close the nearest wreck is */
  hum = 0
  /** the nearest wreck */
  at: Site
  /** `out`: 0 behind the trunk, 1 leaning out */
  small = { x: 0, y: 0, z: 0, heading: 0, out: 0, here: true }
  seen = false
  private told = { field: false, wood: false }; private t = 0; private hit = false

  constructor(readonly plan: UfoPlan, private world: World) {
    const site = (p: { x: number; y: number; heading: number }): Site => ({ x: p.x, y: p.y, z: world.ground(p.x, p.y), heading: p.heading }); this.sites = [site(plan.field), site(plan.wood)]; this.at = this.sites[0]
    const [f, w] = this.sites, s = Math.sin(f.heading), c = Math.cos(f.heading), sin = Math.sin(CRAFT.tilt), cos = Math.cos(CRAFT.tilt)
    world.hulls.push({ x: f.x, y: f.y, r: CRAFT.R, h: (x, y) => { const dx = x - f.x, dy = y - f.y, u = dx * c + dy * s, q = (-s * dx + c * dy) / cos, r = Math.hypot(u, q); return r > CRAFT.R ? 0 : Math.max(0, CRAFT.up + f.z - world.ground(x, y) + top(r) * cos - q * sin) } })
    world.block(f.x - s * 0.3, f.y + c * 0.3, 1.5)
    const a = Math.sin(w.heading), b = Math.cos(w.heading); for (let v = -3.3; v <= 3.31; v += 0.6) world.block(w.x + b * 0.5 - a * v, w.y + a * 0.5 + b * v, 0.9)
  }

  step(b: Pick<Bike, 'x' | 'y'>, dt: number): 'gone' | null {
    this.t += dt; const [f, w] = this.sites.map(p => Math.hypot(p.x - b.x, p.y - b.y)); this.at = this.sites[w < f ? 1 : 0]
    const want = smooth(HEARD, CLOSE, Math.min(f, w)); this.hum += (want - this.hum) * (1 - Math.exp(-dt / 0.6)); if (!want && this.hum < 0.001) this.hum = 0
    const q = this.small, [tx, ty, r] = this.plan.wood.hide, dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1
    if (!q.here) { if (d > AWAY) q.here = true; else return null }
    q.out += ((d < AWAY * 0.9 && this.t % 4.4 < 2.7 ? 1 : 0) - q.out) * (1 - Math.exp(-dt / 0.14))
    const turn = 0.25 + 1.0 * q.out, far = r + 0.24, ax = dx / d, ay = dy / d; q.x = tx + (ax * Math.cos(turn) - ay * Math.sin(turn)) * far; q.y = ty + (ay * Math.cos(turn) + ax * Math.sin(turn)) * far; q.z = this.world.ground(q.x, q.y); q.heading = Math.atan2(dx, -dy)
    if (d < TOUCH || this.hit) { q.here = this.hit = false; q.out = 0; return 'gone' }
    return null
  }
  /** A bottle has reached him. */
  struck(x: number, y: number, z: number) { const q = this.small; if (!q.here || this.hit || Math.hypot(x - q.x, y - q.y) > 0.45 || z > q.z + 1.3) return false; return this.hit = true }
  /** The first time a rider is near one of them. */
  remark(b: Pick<Bike, 'x' | 'y'>): 'field' | 'wood' | null {
    for (const [k, id] of (['field', 'wood'] as const).entries()) if (!this.told[id] && Math.hypot(this.sites[k].x - b.x, this.sites[k].y - b.y) < REMARK) { this.told[id] = this.seen = true; return id }
    return null
  }
}
