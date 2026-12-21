/** Ciuchex: a courier firm that is really a gang. Two yellow vans that nobody drives past without being looked at. Rules only. */
import type { Bike } from './bike'
import { clamp } from './frame'
import { CIUCHEX } from './quests'
import type { World } from './world'

export interface Van { x: number; y: number; z: number; heading: number; open: 'side' | 'back' }
/** `wake`: where Domel comes to after they beat him */
export interface CiuchexPlan { vans: Omit<Van, 'z'>[]; couriers: [number, number, number][]; ads: { x: number; y: number; heading: number; w: number; up: number }[]; wake: { x: number; y: number; heading: number } }
/** `rest`: where he looks when nobody is about; `look`: the head, turned from the body; `hp`: bullets he can still take */
export interface Courier { x: number; y: number; z: number; heading: number; rest: number; look: number; van: number; state: 'stand' | 'aim' | 'down'; hp: number; cool: number }
/** A shot of theirs: from the muzzle to where the bullet ends, and whether it found Domel. */
export interface Shot { x0: number; y0: number; z0: number; x: number; y: number; z: number; hit: boolean; who: number }

/** Half the length and half the width of a van. */
export const VAN = { L: 2.8, W: 1.05 }
const WATCH = 22, HEARS = 16, PAUSE = 9, TURN = 2, TWIST = 1.4, NECK = 1.1, RANGE = 38, HP = 2, SHOUT = 3.5
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (dx: number, dy: number) => Math.atan2(-dx, dy)

export class Couriers {
  readonly vans: Van[]
  readonly people: Courier[]
  /** the three at the first van are shooting */
  fighting = false
  private next = 0; private turn = 0; private hurt: number | null = null; private hits = 0; private seed = 7

  constructor(readonly plan: CiuchexPlan, private world: World) {
    this.vans = plan.vans.map(v => ({ ...v, z: world.ground(v.x, v.y) }))
    for (const v of this.vans) {
      const s = Math.sin(v.heading), c = Math.cos(v.heading); for (let u = -VAN.L + 0.15; u <= VAN.L - 0.14; u += 0.25) for (let q = -VAN.W + 0.15; q <= VAN.W - 0.14; q += 0.25) world.block(v.x - s * u + c * q, v.y + c * u + s * q, 0.25)
      if (v.open === 'back') for (const side of [-1, 1]) for (let k = 0; k <= 1; k += 0.1) { const q = side * (VAN.W - 0.03 + 0.17 * k), u = -VAN.L - 0.98 * k; world.block(v.x - s * u + c * q, v.y + c * u + s * q, 0.15) }
    }
    this.people = plan.couriers.map(([x, y, van]) => { const v = this.vans[van], rest = toward(x - v.x, y - v.y); world.block(x, y, 0.3); return { x, y, z: world.ground(x, y), heading: rest, rest, look: 0, van, state: 'stand' as const, hp: HP, cool: 0 } })
  }

  private rnd() { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648 }
  private get gang() { return this.people.filter(q => q.van === 0) }
  /** They open fire; also after Domel has been beaten, from the start. */
  fight() { this.fighting = true; for (const q of this.gang) Object.assign(q, { state: 'aim', hp: HP, cool: 0.8 + this.rnd() * 1.2 }) }
  again() { this.fight() }
  /** Back to business, as if nothing happened: after Domel was beaten, or a new game. */
  calm() { this.fighting = false; for (const q of this.gang) Object.assign(q, { state: 'stand', hp: HP }) }
  /** All three lie knocked out, as a saved story left them. */
  lieDown() { this.fighting = false; for (const q of this.gang) Object.assign(q, { state: 'down', hp: 0 }) }
  get won() { return this.fighting && this.gang.every(q => q.state === 'down') }
  /** Nothing solid between two points, apart from where they stand. */
  private clear(x0: number, y0: number, x1: number, y1: number) { const d = Math.hypot(x1 - x0, y1 - y0); for (let s = 0.6; s < d - 0.6; s += 0.25) if (this.world.solid(x0 + (x1 - x0) * s / d, y0 + (y1 - y0) * s / d)) return false; return true }

  /** They turn to whoever comes close and keep an eye on him; in a fight they shoot at him. `v`: how fast he goes. */
  step(b: Pick<Bike, 'x' | 'y' | 'z'>, dt: number, v = 0): Shot[] {
    const shots: Shot[] = []
    for (const [k, q] of this.people.entries()) {
      const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy), to = toward(dx, dy)
      if (q.state === 'down') continue
      if (q.state === 'aim') {
        q.heading += clamp(wrap(to - q.heading), -2 * TURN * dt, 2 * TURN * dt); q.look *= Math.exp(-dt / 0.1); q.cool -= dt
        if (q.cool > 0 || d > RANGE) continue
        if (!this.clear(q.x, q.y, b.x, b.y)) { q.cool = 0.4; continue }
        q.cool = 1.1 + this.rnd() * 1.4; const s = Math.sin(q.heading), c = Math.cos(q.heading), x0 = q.x - s * 0.45, y0 = q.y + c * 0.45, z0 = q.z + 1.35, hit = this.rnd() < clamp(0.62 - d / 80 - v / 25, 0.06, 0.6)
        const a = this.rnd() * 6.28, m = hit ? 0.2 : 1.2 + this.rnd() * 1.6; shots.push({ x0, y0, z0, x: b.x + Math.cos(a) * m, y: b.y + Math.sin(a) * m, z: b.z + (hit ? 1 : 0.2 + this.rnd() * 1.6), hit, who: k }); continue
      }
      const near = d < WATCH, body = near ? q.rest + clamp(wrap(to - q.rest), -TWIST, TWIST) : q.rest
      q.heading += clamp(wrap(body - q.heading), -TURN * dt, TURN * dt); q.look += ((near ? clamp(wrap(to - q.heading), -NECK, NECK) : 0) - q.look) * (1 - Math.exp(-dt / 0.2))
    }
    return shots
  }

  /** A bullet of Domel's at x, y, z: 'hit', 'down' when that was one too many, or null when it missed them all. */
  shot(x: number, y: number, z: number): 'hit' | 'down' | null {
    const q = this.people.find(q => q.state !== 'down' && Math.hypot(x - q.x, y - q.y) < 0.55 && z > q.z + 0.2 && z < q.z + 1.9); if (!q) return null
    if (q.state === 'stand' && q.van === 0 && !this.fighting) this.fight()
    q.hp--; if (q.hp > 0) { q.cool = Math.max(q.cool, 0.6); return 'hit' }
    q.state = 'down'; return 'down'
  }

  /** What one of them says now to a rider near a van: the number of the courier and his words. `now` in seconds. */
  say(b: Pick<Bike, 'x' | 'y'>, now: number): { text: string; who: number } | null {
    if (this.fighting) { const up = this.gang.filter(q => q.state === 'aim'); if (!up.length || now < this.next) return null; this.next = now + SHOUT; return { text: CIUCHEX.fight[this.turn++ % CIUCHEX.fight.length], who: this.people.indexOf(up[this.turn % up.length]) } }
    if (this.hurt !== null) { const who = this.hurt; this.hurt = null; this.next = now + PAUSE; return { text: CIUCHEX.hit[this.hits++ % CIUCHEX.hit.length], who } }
    const v = this.vans.findIndex(v => Math.hypot(v.x - b.x, v.y - b.y) < HEARS); if (v < 0 || now < this.next) return null
    let who = -1, best = Infinity; for (const [k, q] of this.people.entries()) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (q.van === v && d < best) { best = d; who = k } }
    this.next = now + PAUSE; return { text: CIUCHEX.near[this.turn++ % CIUCHEX.near.length], who }
  }

  /** A bottle reached x, y, z. */
  struck(x: number, y: number, z: number) {
    const k = this.people.findIndex(q => q.state !== 'down' && Math.hypot(x - q.x, y - q.y) < 0.45 && z > q.z + 0.2 && z < q.z + 1.9); if (k < 0) return false
    this.hurt = k; return true
  }
}
