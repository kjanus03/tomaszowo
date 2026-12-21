/** Ciuchex: a courier firm that is really a gang. Two yellow vans that nobody drives past without being looked at. Rules only. */
import type { Bike } from './bike'
import { clamp } from './frame'
import { CIUCHEX } from './quests'
import type { World } from './world'

export interface Van { x: number; y: number; z: number; heading: number; open: 'side' | 'back' }
export interface CiuchexPlan { vans: Omit<Van, 'z'>[]; couriers: [number, number, number][]; ads: { x: number; y: number; heading: number; w: number; up: number }[] }
/** `rest`: where he looks when nobody is about; `look`: the head, turned from the body */
export interface Courier { x: number; y: number; z: number; heading: number; rest: number; look: number; van: number }

/** Half the length and half the width of a van. */
export const VAN = { L: 2.8, W: 1.05 }
const WATCH = 22, HEARS = 16, PAUSE = 9, TURN = 2, TWIST = 1.4, NECK = 1.1
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (dx: number, dy: number) => Math.atan2(-dx, dy)

export class Couriers {
  readonly vans: Van[]
  readonly people: Courier[]
  private next = 0; private turn = 0; private hurt: number | null = null; private hits = 0

  constructor(readonly plan: CiuchexPlan, world: World) {
    this.vans = plan.vans.map(v => ({ ...v, z: world.ground(v.x, v.y) }))
    for (const v of this.vans) {
      const s = Math.sin(v.heading), c = Math.cos(v.heading); for (let u = -VAN.L + 0.15; u <= VAN.L - 0.14; u += 0.25) for (let q = -VAN.W + 0.15; q <= VAN.W - 0.14; q += 0.25) world.block(v.x - s * u + c * q, v.y + c * u + s * q, 0.25)
      if (v.open === 'back') for (const side of [-1, 1]) for (let k = 0; k <= 1; k += 0.1) { const q = side * (VAN.W - 0.03 + 0.17 * k), u = -VAN.L - 0.98 * k; world.block(v.x - s * u + c * q, v.y + c * u + s * q, 0.15) }
    }
    this.people = plan.couriers.map(([x, y, van]) => { const v = this.vans[van], rest = toward(x - v.x, y - v.y); world.block(x, y, 0.3); return { x, y, z: world.ground(x, y), heading: rest, rest, look: 0, van } })
  }

  /** They turn to whoever comes close and keep an eye on him. */
  step(b: Pick<Bike, 'x' | 'y'>, dt: number) {
    for (const q of this.people) {
      const dx = b.x - q.x, dy = b.y - q.y, near = Math.hypot(dx, dy) < WATCH, to = toward(dx, dy), body = near ? q.rest + clamp(wrap(to - q.rest), -TWIST, TWIST) : q.rest
      q.heading += clamp(wrap(body - q.heading), -TURN * dt, TURN * dt); q.look += ((near ? clamp(wrap(to - q.heading), -NECK, NECK) : 0) - q.look) * (1 - Math.exp(-dt / 0.2))
    }
  }

  /** What one of them says now to a rider near a van: the number of the courier and his words. `now` in seconds. */
  say(b: Pick<Bike, 'x' | 'y'>, now: number): { text: string; who: number } | null {
    if (this.hurt !== null) { const who = this.hurt; this.hurt = null; this.next = now + PAUSE; return { text: CIUCHEX.hit[this.hits++ % CIUCHEX.hit.length], who } }
    const v = this.vans.findIndex(v => Math.hypot(v.x - b.x, v.y - b.y) < HEARS); if (v < 0 || now < this.next) return null
    let who = -1, best = Infinity; for (const [k, q] of this.people.entries()) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (q.van === v && d < best) { best = d; who = k } }
    this.next = now + PAUSE; return { text: CIUCHEX.near[this.turn++ % CIUCHEX.near.length], who }
  }

  /** A bottle reached x, y, z. */
  struck(x: number, y: number, z: number) {
    const k = this.people.findIndex(q => Math.hypot(x - q.x, y - q.y) < 0.45 && z > q.z + 0.2 && z < q.z + 1.9); if (k < 0) return false
    this.hurt = k; return true
  }
}
