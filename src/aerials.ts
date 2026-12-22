/** Three big aerials on the roof that Domel turns toward the airfield, so that somebody can have it on tape at last. Whoever rides up to one and slows down turns it. Rules only. */
import type { Deck } from './world'

export interface Aerial { x: number; y: number; along: number; side: number; /** 0: anywhere, 1: at the airfield */ turn: number; done: boolean }
/** Along the roof and to the right of its middle: one in each part, on alternate sides, so that he has to go round the chimneys. */
export const AERIAL_AT: [number, number][] = [[-19, -3.6], [9.5, 3.7], [28, -3.3]]
/** m from it, m/s, s it takes */
export const NEAR = 3.2, SLOW = 7, TURN = 1.1
export class Aerials {
  readonly list: Aerial[]; on = false; /** s since he came up */ t = 0
  constructor(readonly deck: Deck) { this.list = AERIAL_AT.map(([along, side]) => { const [x, y] = deck.at(along, side); return { x, y, along, side, turn: 0, done: false } }) }
  get left() { return this.list.filter(a => !a.done).length }
  begin() { this.on = true; this.t = 0; for (const a of this.list) { a.turn = 0; a.done = false } }
  /** The one he turns now, or null. */ now: Aerial | null = null
  /** 'turned' for each of them, once; 'all' instead for the last one. */
  step(b: { x: number; y: number; vf: number; vs: number }, dt: number): 'turned' | 'all' | null {
    this.now = null; if (!this.on) return null; this.t += dt; const v = Math.hypot(b.vf, b.vs)
    for (const a of this.list) { if (a.done) continue; const near = Math.hypot(a.x - b.x, a.y - b.y) < NEAR; if (near && v < SLOW) { this.now = a; a.turn += dt / TURN; if (a.turn >= 1) { a.turn = 1; a.done = true; this.now = null; if (this.left) return 'turned'; this.on = false; return 'all' } } else if (!near) a.turn = Math.max(0, a.turn - dt * 0.5) } return null
  }
  /** The clock of that night, from 3:29 on, and never 3:33 before the last one is turned. */
  get clock() { return `3:${String(Math.min(32, 29 + Math.floor(this.t / 9))).padStart(2, '0')}` }
}
