/** The yellow weather balloon that is a balloon after all, and the two men who stay on the roof to guard it. Rules only. */
import { clamp } from './frame'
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

export interface Guard { x: number; y: number; z: number; heading: number; state: 'aim' | 'down'; hp: number; cool: number; who: number }
export interface GuardShot { x0: number; y0: number; z0: number; x: number; y: number; z: number; hit: boolean; who: number }
/** Romek and Janusz. */
export class Guards {
  readonly men: Guard[]; private seed = 7
  constructor(deck: Deck, private w: World) { this.men = [[2, 2.6], [22, -1.2]].map(([a, s], k) => { const [x, y] = deck.at(a, s); return { x, y, z: deck.z, heading: deck.heading + Math.PI, state: 'aim' as const, hp: 2, cool: 1 + k * 0.6, who: 4 + k } }) }
  again() { this.men.forEach((m, k) => Object.assign(m, { state: 'aim', hp: 2, cool: 1 + k * 0.6 })) }
  private rnd() { this.seed = this.seed * 1103515245 + 12345 & 0x7fffffff; return this.seed / 0x7fffffff }
  private clear(m: Guard, x: number, y: number) { const d = Math.hypot(x - m.x, y - m.y); for (let s = 0.6; s < d - 0.6; s += 0.25) if (this.w.solid(m.x + (x - m.x) * s / d, m.y + (y - m.y) * s / d)) return false; return true }
  step(b: { x: number; y: number; z: number; vf: number; vs: number; heading?: number }, dt: number): GuardShot[] {
    const out: GuardShot[] = []; for (const m of this.men) {
      if (m.state === 'down') continue; const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy), v = Math.hypot(b.vf, b.vs), a = Math.atan2(-dx, dy) - m.heading; m.heading += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -5 * dt, 5 * dt)
      if (d < 1 && v > 5) { m.state = 'down'; m.hp = 0; continue } m.cool -= dt; if (m.cool > 0) continue; if (!this.clear(m, b.x, b.y)) { m.cool = 0.4; continue }
      m.cool = 1.1 + this.rnd() * 1.3; const hit = this.rnd() < clamp(0.42 - d / 130 - v / 45, 0.05, 0.4), r = hit ? 0.2 : 1 + this.rnd() * 1.4, q = this.rnd() * 6.28, s = Math.sin(m.heading), c = Math.cos(m.heading); out.push({ x0: m.x - s * 0.45, y0: m.y + c * 0.45, z0: m.z + 1.35, x: b.x + Math.cos(q) * r, y: b.y + Math.sin(q) * r, z: b.z + (hit ? 1 : 0.3 + this.rnd() * 1.5), hit, who: m.who })
    } return out
  }
  /** A bullet of Domel's. */
  shot(x: number, y: number, z: number): 'hit' | 'down' | null { const m = this.men.find(m => m.state !== 'down' && Math.hypot(x - m.x, y - m.y) < 0.55 && z > m.z + 0.2 && z < m.z + 1.9); if (!m) return null; if (--m.hp > 0) { m.cool = Math.max(m.cool, 0.6); return 'hit' } m.state = 'down'; return 'down' }
}

/** One try after another: the balloon has been cut loose, two men shoot, Domel has to be in the net before it is out of reach. */
export class RoofRun {
  on = false; t = 0; readonly balloon: Balloon; readonly guards: Guards
  constructor(readonly deck: Deck, w: World) { this.balloon = new Balloon(deck); this.guards = new Guards(deck, w) }
  /** Where the bike starts: at the far end, on the side without planks, so that he has to find a way between the chimneys. */
  get start(): [number, number] { return this.deck.at(3.3 - this.deck.plan.half[0], 1.9) }
  begin() { this.on = true; this.t = 0; this.balloon.moor(); this.balloon.cut(); this.guards.again() }
  step(b: { x: number; y: number; z: number; vf: number; vs: number }, dt: number): { shots: GuardShot[]; event: 'pepper' | 'landed' | 'fell' | 'gone' | null } {
    if (!this.on) return { shots: [], event: null }; this.t += dt; const pepper = this.balloon.step(dt), shots = this.t > 1.5 ? this.guards.step(b, dt) : [], end = this.balloon.caught(b.x, b.y, b.z) ? 'landed' : this.deck.fell(b) ? 'fell' : this.balloon.phase === 'gone' && this.deck.on(b.x, b.y) ? 'gone' : null
    if (end) this.on = false; return { shots, event: end ?? pepper }
  }
}
