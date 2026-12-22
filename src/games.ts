/** Small things to do inside the story: a word to remember, tins to knock off a fence, a pair of binoculars, a case to prove, a van to follow. Rules only. */
import type { Bike } from './bike'
import { clamp } from './frame'
import type { World } from './world'

/** A word typed letter by letter. Nobody shows a list of answers: it was in a letter. */
export class Word {
  text = ''; wrong = 0
  constructor(readonly length: number, private right: string[]) {}
  /** a key: a letter, Backspace or Enter. What came of it, or null while it is being typed. */
  type(key: string): 'right' | 'wrong' | null {
    if (key === 'Backspace') { this.text = this.text.slice(0, -1); return null }
    if (/^[a-z]$/i.test(key)) { if (this.text.length < this.length) this.text += key.toUpperCase() } else if (key !== 'Enter') return null
    if (this.right.includes(this.text) && (this.text.length === this.length || key === 'Enter')) return 'right'
    if (this.text.length < this.length && !(key === 'Enter' && this.text)) return null
    this.wrong++; this.text = ''; return 'wrong'
  }
}

export interface Tin { x: number; y: number; z: number; vx: number; vy: number; vz: number; up: boolean; turn: number }
/** Tins on the fence. Whoever cannot throw is from the gas company. */
export class Tins {
  readonly list: Tin[]; on = false
  constructor(private at: [number, number, number][]) { this.list = at.map(([x, y, z]) => ({ x, y, z, vx: 0, vy: 0, vz: 0, up: true, turn: 0 })) }
  reset() { this.on = false; this.list.forEach((t, k) => { const [x, y, z] = this.at[k]; Object.assign(t, { x, y, z, vx: 0, vy: 0, vz: 0, up: true, turn: 0 }) }) }
  get left() { return this.list.filter(t => t.up).length }
  /** A bottle passes x, y, z. */
  struck(x: number, y: number, z: number, vx = 0, vy = 0): boolean {
    if (!this.on) return false; const t = this.list.find(t => t.up && Math.hypot(t.x - x, t.y - y) < 0.40 && Math.abs(t.z + 0.08 - z) < 0.42); if (!t) return false
    t.up = false; const l = Math.hypot(vx, vy) || 1; Object.assign(t, { vx: vx / l * 5 + 0.6, vy: vy / l * 5, vz: 4.2 }); return true
  }
  /** The tin a throw from x, y toward `heading` is meant for: the nearest to that line, within a quarter of a turn. */
  meant(x: number, y: number, heading: number, wide = 0.5): Tin | null { if (!this.on) return null; let best: Tin | null = null, off = wide; for (const t of this.list) { if (!t.up) continue; const a = Math.atan2(-(t.x - x), t.y - y) - heading, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d < off && Math.hypot(t.x - x, t.y - y) < 26) { off = d; best = t } } return best }
  step(dt: number, floor: (x: number, y: number) => number) { for (const t of this.list) { if (t.up || (!t.vx && !t.vy && !t.vz)) continue; t.vz -= 12 * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt; t.turn += 17 * dt; const f = floor(t.x, t.y); if (t.z < f) { t.z = f; t.vz = Math.abs(t.vz) * 0.35; t.vx *= 0.6; t.vy *= 0.6; if (t.vz < 0.5) t.vx = t.vy = t.vz = 0 } } }
}

export interface Clue { id: string; x: number; y: number; z: number }
/** Looking through binoculars. A clue is found when it stays in the middle for a moment. Angles: `yaw` as a heading, `pitch` up. */
export class Glass {
  yaw = 0; pitch = 0; readonly found: string[] = []
  /** 0 to 1: how long the clue has been in the middle */
  hold = 0
  private near: string | null = null
  constructor(readonly eye: { x: number; y: number; z: number }, readonly clues: Clue[], private range = { yaw: 0.75, pitch: 0.16 }, private middle = 0) { this.yaw = this.middle }
  private toward(c: Clue) { const dx = c.x - this.eye.x, dy = c.y - this.eye.y; return { yaw: Math.atan2(-dx, dy), pitch: Math.atan2(c.z - this.eye.z, Math.hypot(dx, dy)) } }
  /** How far off the middle a clue is, radians. */
  off(c: Clue) { const a = this.toward(c), y = a.yaw - this.yaw; return Math.hypot(Math.atan2(Math.sin(y), Math.cos(y)), a.pitch - this.pitch) }
  /** `x`, `y`: how far the hands turn, left and up. Returns the clue that has just been understood. */
  step(x: number, y: number, dt: number): Clue | null {
    const calm = this.near ? 0.45 : 1   // the hands grow steady over something interesting
    this.yaw = clamp(this.yaw + x * calm, this.middle - this.range.yaw, this.middle + this.range.yaw); this.pitch = clamp(this.pitch + y * calm, -this.range.pitch - 0.14, this.range.pitch)
    const c = this.clues.filter(c => !this.found.includes(c.id)).sort((a, b) => this.off(a) - this.off(b))[0], on = c && this.off(c) < 0.040; if (!on || this.near !== c.id) this.hold = 0; this.near = on ? c.id : null
    if (!on) return null; this.hold += dt / 0.9; if (this.hold < 1) return null; this.found.push(c.id); this.hold = 0; this.near = null; return c
  }
}

export interface Card { id: string; text: string }
/** Three questions, six papers. Only the number of right ones is told, and only when all three are answered: a guess proves nothing. */
export class Case {
  readonly slots: (string | null)[]; tries = 0
  constructor(readonly questions: { text: string; card: string }[], readonly cards: Card[]) { this.slots = questions.map(() => null) }
  /** Puts a card to a question; from another question it moves. The same again takes it back. */
  put(card: string, k: number) { const was = this.slots.indexOf(card); if (was >= 0) this.slots[was] = null; if (was !== k) this.slots[k] = card }
  get ready() { return this.slots.every(Boolean) }
  /** How many are right, or null while something is missing. */
  verify(): number | null { if (!this.ready) return null; this.tries++; return this.questions.filter((q, k) => q.card === this.slots[k]).length }
}

/** A van that knows its way. It waits for whoever falls behind and runs from whoever comes too close. */
export class Tail {
  x: number; y: number; z = 0; heading = 0; v = 0; on = false; arrived = false
  /** metres to the one behind it */
  gap = 0
  private k = 1; private honked = 0
  constructor(readonly path: [number, number][], private w: World) { [this.x, this.y] = path[0]; this.heading = Math.atan2(-(path[1][0] - this.x), path[1][1] - this.y); this.z = w.floor(this.x, this.y) }
  start() { this.on = true }
  reset() { const p = this.path; [this.x, this.y] = p[0]; this.heading = Math.atan2(-(p[1][0] - this.x), p[1][1] - this.y); this.z = this.w.floor(this.x, this.y); this.k = 1; this.v = 0; this.on = this.arrived = false }
  step(b: Pick<Bike, 'x' | 'y'>, dt: number): 'honk' | 'arrived' | null {
    this.gap = Math.hypot(b.x - this.x, b.y - this.y); if (!this.on || this.arrived) return null
    const want = this.gap > 75 ? 3 : this.gap > 40 ? 8.5 : this.gap < 13 ? 17 : 12.5; this.v += clamp(want - this.v, -7 * dt, 6 * dt); let go = this.v * dt
    while (go > 0 && this.k < this.path.length) { const [px, py] = this.path[this.k], d = Math.hypot(px - this.x, py - this.y), m = Math.min(go, d); if (d > 1e-6) { this.x += (px - this.x) / d * m; this.y += (py - this.y) / d * m } go -= m; if (d - m < 1e-6) this.k++; else break }
    if (this.k >= this.path.length) { this.arrived = true; this.v = 0; return 'arrived' }
    const [ax, ay] = this.path[Math.min(this.k + (Math.hypot(this.path[this.k][0] - this.x, this.path[this.k][1] - this.y) < 5 ? 1 : 0), this.path.length - 1)], a = Math.atan2(-(ax - this.x), ay - this.y) - this.heading; this.heading += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.5 * dt, 1.5 * dt); this.z += (this.w.floor(this.x, this.y) - this.z) * Math.min(1, dt * 12)
    this.honked = Math.max(0, this.honked - dt); if (this.gap < 8 && !this.honked) { this.honked = 5; return 'honk' } return null
  }
}
