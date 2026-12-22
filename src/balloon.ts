/** The yellow weather balloon that is a balloon after all, and the two men who stay on the roof to guard it. Rules only. */
import { clamp } from './frame'
import { carry, type Fighter, FRESH, strike } from './fight'
import type { Deck, World } from './world'

export class Balloon {
  static R = 5.2; static HIGH = 5.9; /** from the middle down to the floor of the basket */ static DROP = 10.4
  x = 0; y = 0; z = 0; phase: 'moored' | 'sinks' | 'rises' | 'gone' = 'moored'; t = 0
  private sacks = 0
  constructor(readonly deck: Deck) { this.moor() }
  get basket() { return this.z - Balloon.DROP }
  /** Tied to the edge of the roof, the basket a step above it. */
  moor() { this.phase = 'moored'; this.t = this.sacks = 0; this.put(4.6, 0.9 + Balloon.DROP) }
  private out = 0
  private put(out: number, up: number) { this.out = out; const p = this.deck.plan;[this.x, this.y] = this.deck.at(p.half[0] + out, p.ramp.side + 0.6); this.z = this.deck.z + up }
  cut() { this.phase = 'sinks'; this.t = 0 }
  step(dt: number): 'pepper' | null {
    this.t += dt; if (this.phase === 'moored' || this.phase === 'gone') return null; const up = this.z - this.deck.z
    if (this.phase === 'sinks') { this.put(this.out + (15.6 - this.out) * (1 - Math.exp(-dt / 1.3)), up + (1.2 - up) * (1 - Math.exp(-dt / 1.1))); if (this.t < 4.6) return null; this.phase = 'rises'; this.t = 0; return 'pepper' }
    this.put(this.out + 0.05 * dt, up + 0.21 * dt); if (up > 7.6) this.phase = 'gone'; if (this.t > (this.sacks + 1) * 3.4) { this.sacks++; return 'pepper' } return null
  }
  /** Something at x, y, z hangs in the net now. */
  caught(x: number, y: number, z: number) { return this.phase !== 'moored' && Math.hypot((x - this.x) / (Balloon.R + 0.7), (y - this.y) / (Balloon.R + 0.7), (z + 0.7 - this.z) / (Balloon.HIGH + 0.7)) < 1 }
}

export interface Guard extends Fighter { state: 'aim' | 'down'; who: number; /** m/s, while he runs from one chimney to the next */ pace: number }
/** where each of the two stands in turn: along the roof, to the right of its middle */
const POSTS: [number, number][][] = [[[2, 2.6], [9, -2.4], [-7, -2.9], [-6, 3.4]], [[22, -1.2], [30, 2.6], [15, -3.0], [14, 3.0]]], RUN = 4.2, STAY = [2.2, 4.2]
export interface GuardShot { x0: number; y0: number; z0: number; x: number; y: number; z: number; hit: boolean; who: number }
/** The two Pats who stay on the roof. */
export class Guards {
  readonly men: Guard[]; private seed = 7; private posts: [number, number][][]; private at = [0, 0]; private stay = [3, 2]
  constructor(deck: Deck, private w: World) { this.posts = POSTS.map(p => p.map(([a, s]) => deck.at(a, s))); this.men = this.posts.map(([[x, y]], k) => ({ ...FRESH, x, y, z: deck.z, heading: deck.heading + Math.PI, state: 'aim' as const, hp: 2, cool: 1 + k * 0.6, who: 4 + k, pace: 0 })); this.home = this.men.map(m => ({ x: m.x, y: m.y, z: m.z, heading: m.heading })); this.edge = (x, y) => deck.on(x, y) }
  private home: { x: number; y: number; z: number; heading: number }[]; private edge: (x: number, y: number) => boolean
  again() { this.men.forEach((m, k) => Object.assign(m, this.home[k], FRESH, { state: 'aim', hp: 2, cool: 1 + k * 0.6, pace: 0 })); this.at = [0, 0]; this.stay = [3, 2] }
  private rnd() { this.seed = this.seed * 1103515245 + 12345 & 0x7fffffff; return this.seed / 0x7fffffff }
  private clear(m: Guard, x: number, y: number) { const d = Math.hypot(x - m.x, y - m.y); for (let s = 0.6; s < d - 0.6; s += 0.25) if (this.w.solid(m.x + (x - m.x) * s / d, m.y + (y - m.y) * s / d)) return false; return true }
  step(b: { x: number; y: number; z: number; vf: number; vs: number; heading?: number }, dt: number): GuardShot[] {
    const out: GuardShot[] = []; for (const [k, m] of this.men.entries()) {
      m.pace = 0
      if (m.state === 'down' || m.stun > 0) { if (m.state === 'down' || (m.stun -= dt) > 0) { carry(m, this.w, dt, this.edge); continue } m.act = 'aim' } const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy), v = Math.hypot(b.vf, b.vs), a = Math.atan2(-dx, dy) - m.heading; m.heading += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -5 * dt, 5 * dt)
      // from one place to the next, if nothing stands between
      if ((this.stay[k] -= dt) < 0) { const [x, y] = this.posts[k][this.at[k]], l = Math.hypot(x - m.x, y - m.y); if (l < 0.25) { this.stay[k] = STAY[0] + (STAY[1] - STAY[0]) * this.rnd(); const free = this.posts[k].map((_, i) => i).filter(i => i !== this.at[k] && this.clear(m, ...this.posts[k][i])); if (free.length) this.at[k] = free[Math.floor(this.rnd() * free.length)] } else if (d > 1) { const go = Math.min(l, RUN * dt); m.x += (x - m.x) / l * go; m.y += (y - m.y) / l * go; m.pace = RUN; m.heading = Math.atan2(-(x - m.x), y - m.y); m.cool = Math.max(m.cool, 0.35) } }
      if (d < 1 && v > 5) { m.hp = 1; strike(m, [dx * -1, dy * -1]); this.rammed++; continue } m.cool -= dt; if (m.cool > 0) continue; if (!this.clear(m, b.x, b.y)) { m.cool = 0.4; continue }
      m.cool = 1.1 + this.rnd() * 1.3; const hit = this.rnd() < clamp(0.42 - d / 130 - v / 45, 0.05, 0.4), r = hit ? 0.2 : 1 + this.rnd() * 1.4, q = this.rnd() * 6.28, s = Math.sin(m.heading), c = Math.cos(m.heading); out.push({ x0: m.x - s * 0.45, y0: m.y + c * 0.45, z0: m.z + 1.35, x: b.x + Math.cos(q) * r, y: b.y + Math.sin(q) * r, z: b.z + (hit ? 1 : 0.3 + this.rnd() * 1.5), hit, who: m.who })
    } return out
  }
  /** A bullet of Domel's. */
  shot(x: number, y: number, z: number, dir?: readonly [number, number]): 'hit' | 'down' | null { const m = this.men.find(m => m.state !== 'down' && Math.hypot(x - m.x, y - m.y) < 0.55 && z > m.z + 0.2 && z < m.z + 1.9); if (!m) return null; return strike(m, dir) }
  /** how many he has ridden down since somebody looked */ rammed = 0
}

/** A sack of pepper on its way down, then a cloud: whoever rides through it sneezes. `t`: s since it was thrown */
export interface Bomb { x: number; y: number; t: number; hit: boolean }
export const DROP = 1.25, CLOUD = 3.4, WIDE = 1.7
/** Bundles of money that lie on the roof: along, side. */
const CASH: [number, number][] = [[-22, 1.6], [-9, -3.5], [6, -2.8], [16, 3.4], [22, -4.2], [30.5, -4.3]]
export type RoofEvent = { kind: 'bomb' | 'burst' | 'sneeze' | 'cash'; x: number; y: number }
/** One try after another: the balloon has been cut loose, two men shoot, Domel has to be in the net before it is out of reach. */
export class RoofRun {
  on = false; t = 0; readonly balloon: Balloon; readonly guards: Guards; bombs: Bomb[] = []; readonly cash: { x: number; y: number; on: boolean }[]; private next = 0; private sore = 0
  constructor(readonly deck: Deck, w: World) { this.balloon = new Balloon(deck); this.guards = new Guards(deck, w); this.cash = CASH.map(([a, s]) => { const [x, y] = deck.at(a, s); return { x, y, on: true } }) }
  /** Where the bike starts: at the far end, on the side without planks, so that he has to find a way between the chimneys. */
  get start(): [number, number] { return this.deck.at(3.3 - this.deck.plan.half[0], 1.9) }
  begin() { this.on = true; this.t = 0; this.balloon.moor(); this.balloon.cut(); this.guards.again(); this.bombs = []; this.next = 1.5; this.sore = 0; for (const c of this.cash) c.on = true }
  /** What comes down and what he rides through. Nothing falls on the last metres before the planks. */
  private rain(b: { x: number; y: number; vf: number; heading?: number }, dt: number): RoofEvent[] {
    const out: RoofEvent[] = []; this.sore -= dt; if ((this.next -= dt) < 0 && this.balloon.phase !== 'gone') { this.next = 2.1; const h = b.heading ?? this.deck.heading, ahead = Math.max(0, b.vf) * DROP, x = b.x - Math.sin(h) * ahead, y = b.y + Math.cos(h) * ahead, [a] = this.deck.local(x, y); if (this.deck.on(x, y) && a < 17) { this.bombs.push({ x, y, t: 0, hit: false }); out.push({ kind: 'bomb', x, y }) } }
    for (const q of this.bombs) { const was = q.t; q.t += dt; if (was < DROP && q.t >= DROP) out.push({ kind: 'burst', x: q.x, y: q.y }); if (q.t > DROP && !q.hit && this.sore < 0 && Math.hypot(b.x - q.x, b.y - q.y) < WIDE) { q.hit = true; this.sore = 1.5; out.push({ kind: 'sneeze', x: q.x, y: q.y }) } } this.bombs = this.bombs.filter(q => q.t < DROP + CLOUD)
    for (const c of this.cash) if (c.on && Math.hypot(b.x - c.x, b.y - c.y) < 1.15) { c.on = false; out.push({ kind: 'cash', x: c.x, y: c.y }) } return out
  }
  step(b: { x: number; y: number; z: number; vf: number; vs: number; heading?: number }, dt: number): { shots: GuardShot[]; event: 'pepper' | 'landed' | 'fell' | 'gone' | null; more: RoofEvent[] } {
    if (!this.on) return { shots: [], event: null, more: [] }; this.t += dt; const pepper = this.balloon.step(dt), shots = this.t > 1.5 ? this.guards.step(b, dt) : [], end = this.balloon.caught(b.x, b.y, b.z) ? 'landed' : this.deck.fell(b) ? 'fell' : this.balloon.phase === 'gone' && this.deck.on(b.x, b.y) ? 'gone' : null
    const more = end ? [] : this.rain(b, dt); if (end) this.on = false; return { shots, event: end ?? pepper, more }
  }
}
