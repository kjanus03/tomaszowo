/** Riding with style. A slide, a post missed by a hand, a jump, a bin hit with a bottle: one after another they make a chain. The chain is paid only
 *  if nothing goes wrong for a moment after the last one, and what is paid fills a can of Ciuchex Soda. The can is a boost. Rules only.
 *  (Feedback that depends on success is what makes it feel good, not louder feedback: Kao et al., CHI 2024.) */
import type { Bike, Hit } from './bike'
import { clamp } from './frame'
import { tune } from './tune'
import type { World } from './world'

export type Trick = 'slide' | 'close' | 'air' | 'smash' | 'bottle' | 'beer'
export interface Chain { points: number; times: number; list: { trick: Trick; text: string; points: number }[]; left: number }
export type Best = { slide: number; air: number; chain: number; speed: number }
export type FlowEvent = { kind: 'trick'; trick: Trick; points: number; text: string; times: number } | { kind: 'paid'; points: number; text: string; full: boolean } | { kind: 'lost'; points: number } | { kind: 'best'; what: keyof Best; value: number }

export const HOLD = 2.3
const FAST = 11, SIP = 0.1, DRINK = 0.31, FULL = 1000, SEE = 1.15
const WORDS: Record<Trick, [number, string][]> = {
  slide: [[34, 'POŚLIZG BEZ KOŃCA'], [18, 'DŁUGI POŚLIZG'], [0, 'POŚLIZG']], air: [[1.7, 'LOT DO BUKOWINY'], [1.05, 'WIELKI SKOK'], [0, 'SKOK']],
  close: [[0.8, 'O WŁOS'], [0.5, 'ZA BLISKO'], [0, 'BLISKO']], smash: [[0, 'ROZWAŁKA']], bottle: [[14, 'CO ZA RZUT'], [0, 'PROSTO W CEL']], beer: [[6, 'HARNAŚ PŁACZE ZE SZCZĘŚCIA'], [4, 'ZBÓJNICKA KREW'], [2, 'JEST NASTĘPNE'], [0, 'MAM PIWO']],
}
const PRAISE: [number, string][] = [[1600, 'LEGENDA TOMASZOWA'], [900, 'KAMIL POWINIEN TO ZOBACZYĆ'], [450, 'KTO GO TEGO NAUCZYŁ?'], [160, 'NIEŹLE, MŁODY'], [0, 'ŁADNIE']]
const say = (l: [number, string][], x: number) => l.find(([a]) => x >= a)![1]

export class Flow {
  /** the can, 0 to 1 */
  fuel = 0
  chain: Chain | null = null
  drinking = false
  best: Best = { slide: 0, air: 0, chain: 0, speed: 0 }
  private out: FlowEvent[] = []; private slid = 0; private flown = 0; private free = 0; private quiet = 0; private sides = [-1, 1].map(s => ({ s, run: 0, gone: 9, gap: 9 })); private met = new Map<number, boolean>()
  constructor(saved?: string | null) { try { const q = JSON.parse(saved || 'null'); for (const k of ['slide', 'air', 'chain', 'speed'] as const) if (typeof q?.[k] === 'number' && q[k] >= 0) this.best[k] = q[k] } catch { /* starts from nothing */ } }
  get saved() { return JSON.stringify(this.best) }

  private top(what: keyof Best, value: number) { if (value > this.best[what]) { if (what !== 'speed' && this.best[what] && value > this.best[what] * 1.03) this.out.push({ kind: 'best', what, value }); this.best[what] = value } }
  /** Something went well. `size`: metres, seconds or how close, for the name of it. */
  trick(trick: Trick, points: number, size = 0, text = say(WORDS[trick], size)) {
    const c = this.chain ??= { points: 0, times: 1, list: [], left: HOLD }, again = c.list.filter(q => q.trick === trick).length, p = Math.max(1, Math.round(points * 0.62 ** again))
    c.points += p; c.list.push({ trick, text, points: p }); c.left = HOLD; c.times = Math.min(6, new Set(c.list.map(q => q.trick)).size + (c.list.length > 7 ? 1 : 0)); if (trick === 'slide' || trick === 'air') this.top(trick, size)
    const e: FlowEvent = { kind: 'trick', trick, points: p, text, times: c.times }; this.out.push(e); return e
  }
  private lose() { if (this.chain) this.out.push({ kind: 'lost', points: this.chain.points * this.chain.times }); this.chain = null; this.slid = this.flown = this.free = 0 }
  /** Shift: true while he drinks. */
  drink(want: boolean, b: Pick<Bike, 'thrown'>, dt: number) {
    this.drinking = want && !b.thrown && (this.drinking ? this.fuel > 0 : this.fuel >= SIP); if (this.drinking) this.fuel = Math.max(0, this.fuel - DRINK * dt); return this.drinking
  }
  /** Somebody on foot, number `k`, `d` metres from the middle of the bike. */
  person(k: number, d: number, b: Bike) { const half = tune(b).body.half, near = d < half + 0.95; if (near && !this.met.get(k) && Math.abs(b.vf) > 9 && this.quiet <= 0) this.trick('close', 55, 0, 'SORRY!'); if (near || d > 5) this.met.set(k, near) }

  /** One step after the bike's own; `hits` is what the bike ran into. */
  step(b: Bike, w: World, hits: Hit[], dt: number): FlowEvent[] {
    const T = tune(b), v = Math.hypot(b.vf, b.vs); this.quiet = Math.max(0, this.quiet - dt)
    for (const h of hits) {
      if (h.kind === 'throw' || (h.kind === 'wall' && h.force > 9)) this.lose()
      if (h.kind === 'wall' || h.kind === 'throw' || h.kind === 'person') { this.quiet = 0.45; for (const q of this.sides) q.run = 0 }
      if (h.kind === 'loose' && h.force > 3) this.trick('smash', 30 + Math.min(40, h.force * 2), h.force)
    }
    if (b.thrown > 0) return this.flush()
    this.top('speed', Math.round(v * 3.6))
    // in the air
    if (b.airborne) { this.flown += dt; if (b.free > 0.6) this.free += dt }
    else if (this.flown) {
      const t = this.flown, free = this.free; this.flown = this.free = 0
      if (b.free > 0.35 && t > 0.3) { this.chain ??= { points: 0, times: 1, list: [], left: HOLD }; this.lose() }
      else if (t > 0.42) this.trick('air', 90 * t ** 1.3 * (free > 0.12 ? 2.2 : 1), Math.round(t * 100) / 100, free > 0.12 ? 'PATRZ, BEZ RĄK' : undefined)
    }
    // sideways
    if (!b.airborne && Math.abs(b.vs) > 2.6 && v > 6) this.slid += v * dt * Math.min(1, Math.abs(b.vs) / 6)
    else if (this.slid && Math.abs(b.vs) < 1.6) { const m = this.slid; this.slid = 0; if (m > 7) this.trick('slide', 5.5 * m, Math.round(m)) }
    // things that go past: seen at the side, gone again within a few metres, and never touched
    if (!b.airborne) {
      const s = Math.sin(b.heading), c = Math.cos(b.heading), go = v * dt
      for (const q of this.sides) {
        let gap = 9; for (let o = 0.08; o < SEE; o += 0.14) { const r = (T.body.half + o) * q.s; if (w.solid(b.x + c * r, b.y + s * r)) { gap = o; break } }
        if (gap < 9) { if (q.gone > 0.8) { q.run = 0; q.gap = 9 } q.run += go; q.gone = 0; q.gap = Math.min(q.gap, gap); continue }
        const was = q.gone; q.gone += go; if (was <= 0.8 && q.gone > 0.8 && q.run > 0) { const run = q.run; q.run = 0; if (run < 7 && v > FAST && this.quiet <= 0) { const k = 1 - q.gap / SEE; this.trick('close', (28 + 70 * k) * clamp(v / 20, 0.6, 1.5), k) } }
      }
    }
    const ch = this.chain
    if (ch) {
      if (!b.airborne && !this.slid) ch.left -= dt
      if (ch.left <= 0) { const sum = ch.points * ch.times; this.chain = null; const before = this.fuel; this.fuel = Math.min(1, this.fuel + sum / FULL); this.top('chain', sum); this.out.push({ kind: 'paid', points: sum, text: say(PRAISE, sum), full: this.fuel === 1 && before < 1 }) }
    }
    return this.flush()
  }
  private flush() { return this.out.splice(0) }
}
