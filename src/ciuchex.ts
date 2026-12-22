/** Ciuchex: a courier firm that is really a gang. Two yellow vans that nobody drives past without being looked at. Rules only. */
import type { Bike } from './bike'
import { carry, type Fighter, FRESH, strike } from './fight'
import { clamp } from './frame'
import { CIUCHEX } from './quests'
import type { World } from './world'

export interface Van { x: number; y: number; z: number; heading: number; open: 'side' | 'back' }
/** `wake`: where Domel comes to after they beat him */
export interface CiuchexPlan { vans: Omit<Van, 'z'>[]; couriers: [number, number, number][]; ads: { x: number; y: number; heading: number; w: number; up: number }[]; wake: { x: number; y: number; heading: number } }
/** `rest`: where he looks when nobody is about; `look`: the head, turned from the body; `hp`: bullets he can still take */
export interface Courier extends Fighter { rest: number; look: number; van: number; state: 'stand' | 'aim' | 'down'; /** where he runs to, one of the places round the van */ spot: number; /** seconds until he has had enough of this place */ mood: number; /** which way round the van he likes to go */ way: 1 | -1; old: [number, number][] }
/** Something that happened to one of them. */
export interface Scuffle { kind: 'ram' | 'reload'; who: number }
/** A shot of theirs: from the muzzle to where the bullet ends, and whether it found Domel. */
export interface Shot { x0: number; y0: number; z0: number; x: number; y: number; z: number; hit: boolean; who: number }

/** Half the length and half the width of a van. */
export const VAN = { L: 2.8, W: 1.05 }
const WATCH = 22, HEARS = 16, PAUSE = 9, TURN = 2, TWIST = 1.4, NECK = 1.1, RANGE = 38, SHOUT = 3.5
/** bullets each of them takes: the first one is big */
const LIVES = [3, 2, 2, 2, 2]
const RUN = 3.7, DUCK = 1.7, LAG = 9   // steps by which the help with the aim is behind whoever runs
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
    this.people = plan.couriers.map(([x, y, van]) => { const v = this.vans[van], rest = toward(x - v.x, y - v.y); return { ...FRESH, x, y, z: world.ground(x, y), heading: rest, rest, look: 0, van, state: 'stand' as const, hp: 2, cool: 0, spot: -1, mood: 0, way: 1 as const, old: [] } })
    this.home = this.people.map(q => ({ x: q.x, y: q.y, z: q.z, heading: q.rest })); this.people.forEach((_, k) => this.stand(k, true))
    const v = this.vans[0], s = Math.sin(v.heading), c = Math.cos(v.heading), W = VAN.W + 1.0, L = VAN.L + 0.95; this.spots = ([[W, L], [W, 0], [W, -L], [0, -L - 0.2], [-W, -L], [-W, 0], [-W, L], [0, L + 0.2]] as const).map(([q, u]) => [v.x - s * u + c * q, v.y + c * u + s * q])
  }
  private home: { x: number; y: number; z: number; heading: number }[]; private taken: number[][] = []; /** places round the van, one after another: the way from one to the next is free */ private spots: [number, number][]; /** for whoever makes the noise */ events: Scuffle[] = []
  /** Whoever stands about is in the way of a motorbike; whoever fights is not. */
  private stand(k: number, on: boolean) { if (this.taken[k]) this.world.unblock(this.taken[k]); this.taken[k] = on ? this.world.block(this.people[k].x, this.people[k].y, 0.3) : [] }
  private send(k: number, state: Courier['state'], hp: number) { const q = this.people[k]; Object.assign(q, this.home[k], FRESH, { state, hp, spot: -1, old: [] }); this.stand(k, true) }

  private rnd() { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648 }
  private get gang() { return this.people.filter(q => q.van === 0) }
  /** They open fire; also after Domel has been beaten, from the start. */
  fight() { this.fighting = true; this.events = []; this.people.forEach((q, k) => { if (q.van) return; this.send(k, 'aim', LIVES[k]); this.stand(k, false); Object.assign(q, { cool: 0.8 + this.rnd() * 1.2, mood: 0.6 + k * 0.7, way: k === 1 ? -1 : 1, rounds: 3 + k }) }) }
  again() { this.fight() }
  /** Back to business, as if nothing happened: after Domel was beaten, or a new game. */
  calm() { this.fighting = false; this.people.forEach((q, k) => { if (!q.van) this.send(k, 'stand', LIVES[k]) }) }
  /** All three lie knocked out, as a saved story left them. */
  lieDown() { this.fighting = false; this.people.forEach((q, k) => { if (q.van || q.state === 'down') return; this.send(k, 'down', 0) }) }
  get won() { return this.fighting && this.gang.every(q => q.state === 'down') }
  /** Nothing solid between two points, apart from where they stand. */
  private clear(x0: number, y0: number, x1: number, y1: number) { const d = Math.hypot(x1 - x0, y1 - y0); for (let s = 0.6; s < d - 0.6; s += 0.25) if (this.world.solid(x0 + (x1 - x0) * s / d, y0 + (y1 - y0) * s / d)) return false; return true }

  /** They turn to whoever comes close and keep an eye on him; in a fight they shoot at him. `v`: how fast he goes. */
  step(b: Pick<Bike, 'x' | 'y' | 'z'>, dt: number, v = 0): Shot[] {
    const shots: Shot[] = []
    for (const [k, q] of this.people.entries()) {
      const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy), to = toward(dx, dy)
      if (q.state === 'down') { if (this.fighting || q.vx || q.vy || q.vz) carry(q, this.world, dt); continue }
      if (q.state === 'aim') {
        q.old.push([q.x, q.y]); if (q.old.length > LAG) q.old.shift(); if (this.meets(q, k, b, dx, dy, d, v, dt)) continue
        if (q.stun > 0) { q.stun -= dt; carry(q, this.world, dt); if (q.stun <= 0) { q.act = 'aim'; q.mood = Math.min(q.mood, 0.15) } continue }   // hit: he looks for another place
        if (q.act === 'duck') { if ((q.mood -= dt) <= 0) { q.act = 'aim'; q.rounds = 4; q.mood = 1.5 + this.rnd() } continue }
        if (q.act === 'run') { this.run(q, dt); continue }
        q.heading += clamp(wrap(to - q.heading), -2 * TURN * dt, 2 * TURN * dt); q.look *= Math.exp(-dt / 0.1); q.cool -= dt
        if ((q.mood -= dt) <= 0) { if (q.rounds <= 0) { q.act = 'duck'; q.mood = DUCK; this.events.push({ kind: 'reload', who: k }) } else this.off(q, b); continue }
        if (q.cool > 0 || d > RANGE) continue
        if (!this.clear(q.x, q.y, b.x, b.y)) { q.cool = 0.4; continue }
        q.cool = 1.1 + this.rnd() * 1.4; if (--q.rounds <= 0) q.mood = 0.25; const s = Math.sin(q.heading), c = Math.cos(q.heading), x0 = q.x - s * 0.45, y0 = q.y + c * 0.45, z0 = q.z + 1.35, hit = this.rnd() < clamp(0.62 - d / 80 - v / 25, 0.06, 0.6)
        const a = this.rnd() * 6.28, m = hit ? 0.2 : 1.2 + this.rnd() * 1.6; shots.push({ x0, y0, z0, x: b.x + Math.cos(a) * m, y: b.y + Math.sin(a) * m, z: b.z + (hit ? 1 : 0.2 + this.rnd() * 1.6), hit, who: k }); continue
      }
      const near = d < WATCH, body = near ? q.rest + clamp(wrap(to - q.rest), -TWIST, TWIST) : q.rest
      q.heading += clamp(wrap(body - q.heading), -TURN * dt, TURN * dt); q.look += ((near ? clamp(wrap(to - q.heading), -NECK, NECK) : 0) - q.look) * (1 - Math.exp(-dt / 0.2))
    }
    return shots
  }

  /** To the next place round the van that is free: behind it when he has been hit or has little left, otherwise to where he sees Domel, his own way round. */
  private off(q: Courier, b: Pick<Bike, 'x' | 'y'>) {
    const hide = q.hp < 2 || q.rounds < 2, sees = this.clear(q.x, q.y, b.x, b.y); if (hide && !sees && q.rounds < 4) { q.act = 'duck'; q.mood = DUCK; this.events.push({ kind: 'reload', who: this.people.indexOf(q) }); return } if (this.rnd() < 0.3) q.way = -q.way as 1 | -1; const n = this.spots.length, near = this.spots.map(([x, y], i) => [Math.hypot(x - q.x, y - q.y), i]).sort((a, b) => a[0] - b[0])[0][1], from = q.spot < 0 ? near : q.spot
    const far = (i: number) => { const [x, y] = this.spots[(from + i + n) % n]; return Math.hypot(x - b.x, y - b.y) }, turn = far(1) > far(-1) === (hide || sees && this.rnd() < 0.25) ? 1 : -1
    for (const step of q.spot < 0 && !hide ? [0, q.way, -q.way] : hide || !sees ? [turn, -turn] : [q.way, -q.way]) { const to = (from + step + n) % n, [x, y] = this.spots[to]; if (this.world.blocked(x, y, 0.28) || this.gang.some(o => o !== q && o.state === 'aim' && o.spot === to) || Math.hypot(x - q.x, y - q.y) < 0.4) continue; q.spot = to; q.act = 'run'; return }
    q.mood = 1 + this.rnd()
  }
  private run(q: Courier, dt: number) {
    const [x, y] = this.spots[q.spot], dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy), m = Math.min(d, RUN * dt), nx = q.x + dx / Math.max(d, 1e-6) * m, ny = q.y + dy / Math.max(d, 1e-6) * m
    if (d < 0.08 || this.world.blocked(nx, ny, 0.15)) { q.act = 'aim'; q.vx = q.vy = 0; q.mood = q.hp < 2 || q.rounds < 2 ? 0.05 : 1.3 + this.rnd() * 1.4; q.cool = Math.min(q.cool, 0.35 + this.rnd() * 0.4); return }
    q.vx = dx / d * RUN; q.vy = dy / d * RUN; q.x = nx; q.y = ny; q.z = this.world.floor(nx, ny); q.look = 0; q.heading += clamp(wrap(Math.atan2(-dx, dy) - q.heading), -12 * dt, 12 * dt)
  }
  /** A motorbike and a man in one place. True when that was the end of it for him. */
  private meets(q: Courier, k: number, b: Pick<Bike, 'x' | 'y' | 'z'> & Partial<Bike>, dx: number, dy: number, d: number, v: number, dt: number) {
    const reach = b.car ? 1.5 : 0.85; if (d > reach || Math.abs(b.z - q.z) > 1.4) return false
    if (v > 5) { const h = b.heading ?? toward(-dx, -dy); q.hp = 1; strike(q, [-Math.sin(h), Math.cos(h)]); this.events.push({ kind: 'ram', who: k }); return true }
    const l = d || 1, x = q.x - dx / l * 3 * dt, y = q.y - dy / l * 3 * dt; if (d < reach * 0.9 && !this.world.blocked(x, y, 0.2)) { q.x = x; q.y = y } return false
  }
  /** Where to aim to hit them: a little behind whoever runs, low at whoever ducks. */
  get targets() { return this.people.filter(q => q.state !== 'down').map(q => { const [x, y] = q.act === 'run' && q.old.length ? q.old[0] : [q.x, q.y]; return { x, y, z: q.z + (q.act === 'duck' ? 0.75 : 1.15) } }) }

  /** A bullet of Domel's at x, y, z, on its way along `dir`: 'hit', 'down' when that was one too many, or null when it missed them all. */
  shot(x: number, y: number, z: number, dir?: readonly [number, number]): 'hit' | 'down' | null {
    const q = this.people.find(q => q.state !== 'down' && Math.hypot(x - q.x, y - q.y) < (q.act === 'run' ? 0.38 : 0.55) && z > q.z + 0.2 && z < q.z + (q.act === 'duck' ? 1.2 : 1.9)); if (!q) return null
    if (q.state === 'stand' && q.van === 0 && !this.fighting) this.fight()
    if (this.fighting) this.crying = 'hurt'; return strike(q, dir)
  }

  /** What one of them says now to a rider near a van: the number of the courier and his words. `now` in seconds. */
  say(b: Pick<Bike, 'x' | 'y'>, now: number): { text: string; who: number } | null {
    if (this.fighting) { const up = this.gang.filter(q => q.state === 'aim'); if (!up.length) return null; const cry = this.crying ?? (up.some(q => q.act === 'duck') ? 'reload' : null); if (cry && now > this.next - SHOUT + 1.2 && this.cried !== cry) { this.cried = cry; this.crying = null; this.next = now + SHOUT; const who = up.find(q => cry === 'hurt' ? q.act === 'hit' : q.act === 'duck') ?? up[0]; return { text: CIUCHEX[cry][this.turn++ % CIUCHEX[cry].length], who: this.people.indexOf(who) } } if (now < this.next) return null; this.cried = null; this.next = now + SHOUT; return { text: CIUCHEX.fight[this.turn++ % CIUCHEX.fight.length], who: this.people.indexOf(up[this.turn % up.length]) } }
    if (this.hurt !== null) { const who = this.hurt; this.hurt = null; this.next = now + PAUSE; return { text: CIUCHEX.hit[this.hits++ % CIUCHEX.hit.length], who } }
    const v = this.vans.findIndex(v => Math.hypot(v.x - b.x, v.y - b.y) < HEARS); if (v < 0 || now < this.next) return null
    let who = -1, best = Infinity; for (const [k, q] of this.people.entries()) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (q.van === v && q.state !== 'down' && d < best) { best = d; who = k } } if (who < 0) return null
    this.next = now + PAUSE; return { text: CIUCHEX.near[this.turn++ % CIUCHEX.near.length], who }
  }

  /** what one of them wants to say about it, and what was said last */ private crying: 'hurt' | 'reload' | null = null; private cried: 'hurt' | 'reload' | null = null

  /** A bottle reached x, y, z. */
  struck(x: number, y: number, z: number) {
    const k = this.people.findIndex(q => q.state !== 'down' && Math.hypot(x - q.x, y - q.y) < 0.45 && z > q.z + 0.2 && z < q.z + 1.9); if (k < 0) return false
    this.hurt = k; return true
  }
}
