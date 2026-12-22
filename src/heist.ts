/** Harnaś on a beer truck: he throws, Domel catches on the move. The truck waits for whoever falls behind, and nothing here can be lost, only repeated. Rules only.
 *  Where a beer comes down is shown as soon as it is thrown. Along the road it comes to the rider; left and right he has to go for it himself. */
import type { Bike } from './bike'
import { clamp } from './frame'
import { tune } from './tune'
import type { World } from './world'

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export interface Place { x: number; y: number; heading: number }
/** A road with round corners, measured from its beginning; `side` is counted to the right. */
export class Way {
  private p: [number, number][]; private l: number[]; readonly length: number
  constructor(path: [number, number][], round = 6) {
    const out: [number, number][] = [path[0]], n = path.length
    for (let k = 1; k < n - 1; k++) {
      const [ax, ay] = path[k - 1], [x, y] = path[k], [bx, by] = path[k + 1], da = Math.hypot(ax - x, ay - y), db = Math.hypot(bx - x, by - y), r = Math.min(round, da / 2, db / 2), p = [x + (ax - x) / da * r, y + (ay - y) / da * r], q = [x + (bx - x) / db * r, y + (by - y) / db * r]
      for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * x + t * t * q[0], u * u * p[1] + 2 * u * t * y + t * t * q[1]]) }
    }
    out.push(path[n - 1]); this.p = out.filter((q, k) => !k || Math.hypot(q[0] - out[k - 1][0], q[1] - out[k - 1][1]) > 1e-3); this.l = [0]; for (let k = 1; k < this.p.length; k++) this.l.push(this.l[k - 1] + Math.hypot(this.p[k][0] - this.p[k - 1][0], this.p[k][1] - this.p[k - 1][1])); this.length = this.l.at(-1)!
  }
  /** Before its beginning and after its end it goes straight on. */
  at(s: number, side = 0): Place {
    let k = 1; while (k < this.p.length - 1 && this.l[k] < s) k++; const [ax, ay] = this.p[k - 1], [bx, by] = this.p[k], d = this.l[k] - this.l[k - 1], ux = (bx - ax) / d, uy = (by - ay) / d, t = s - this.l[k - 1]; return { x: ax + ux * t + uy * side, y: ay + uy * t - ux * side, heading: Math.atan2(-ux, uy) }
  }
  near(x: number, y: number): { s: number; side: number } {
    let best = Infinity, out = { s: 0, side: 0 }
    for (let k = 1; k < this.p.length; k++) { const [ax, ay] = this.p[k - 1], [bx, by] = this.p[k], d = this.l[k] - this.l[k - 1], ux = (bx - ax) / d, uy = (by - ay) / d, raw = (x - ax) * ux + (y - ay) * uy, t = clamp(raw, k === 1 ? -Infinity : 0, k === this.p.length - 1 ? Infinity : d), e = Math.hypot(x - ax - ux * t, y - ay - uy * t); if (e < best) { best = e; out = { s: this.l[k - 1] + t, side: (x - ax) * uy - (y - ay) * ux } } }
    return out
  }
}

/** half the length and the width of the truck; how high Harnaś stands, and how far behind the middle */
export const TRUCK = { L: 3.75, W: 1.2, up: 1.80, back: -2.15 }
/** s from the first move of his arm to the moment the beer leaves the hand */
export const WIND = 0.42
/** `s`, `side`: where it comes down; `t` of `T` seconds in the air */
export interface Beer { x: number; y: number; z: number; turn: number; yellow: boolean; s: number; side: number; t: number; T: number; from: [number, number, number]; id: number }
export type HeistEvent = { kind: 'wind' } | { kind: 'throw'; yellow: boolean } | { kind: 'catch'; streak: number; x: number; y: number; z: number } | { kind: 'miss' | 'headache'; yellow: boolean; x: number; y: number; z: number } | { kind: 'behind' } | { kind: 'lap' } | { kind: 'done' }
type Rider = Pick<Bike, 'x' | 'y' | 'vf' | 'vs' | 'thrown' | 'heading' | 'car'>

/** s until the screen is black */
export const DARK = 0.42
const NEED = 10, FIRST = 6, EVERY = [1.15, 1.6], LANE = 2.1, ARC = 1.5, HIGH = 2.2, REACH = 2.8, WIDE = 0.55
export class Heist {
  readonly way: Way; readonly need = NEED; on = false; caught = 0; streak = 0; beers: Beer[] = []; s = FIRST; v = 0; z = 0
  /** metres from the rider to the truck, along the road */ gap = 0; /** and all in all */ far = 0
  private wait = 1.2; private wind = 0; private n = 0; private seed = 11; private called = 0; /** the end of the road: it goes straight on until the screen is black */ private dark = 0; /** he calls less and less often */ private calls = 0; private next: { yellow: boolean } = { yellow: false }
  /** `back`: where the truck comes out again when the road has ended before the crate is full */
  constructor(path: [number, number][], private w: World, private back = 0.42) { this.way = new Way(path); this.settle() }
  private rnd() { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648 }
  /** Between its axles, so that the tail swings round a corner. */
  get pose(): Place & { z: number } { const a = this.way.at(this.s + 2.3), b = this.way.at(this.s - 2.3); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, heading: Math.atan2(-(a.x - b.x), a.y - b.y), z: this.z } }
  private settle() { const p = this.pose; this.z = this.w.ground(p.x, p.y) }
  /** A place on the truck: right, forward, up from the ground under it. */
  on2(u: number, f: number, h: number): [number, number, number] { const p = this.pose, s = Math.sin(p.heading), c = Math.cos(p.heading); return [p.x + c * u - s * f, p.y + s * u + c * f, p.z + h] }
  /** Waits by the road before anything has happened, or where it stopped after it. */
  park(end: boolean) { this.on = false; this.beers = []; this.v = 0; this.s = end ? this.way.length : FIRST; this.settle() }
  /** where the truck comes out again */ get again() { return this.back < 1 ? this.way.length * this.back : this.back }
  start() { this.park(false); this.dark = 0; this.on = true; this.caught = this.streak = this.n = 0; this.wait = 1.6; this.wind = 0; this.seed = 11 }

  step(b: Rider, dt: number): HeistEvent[] {
    if (!this.on) return []; const out: HeistEvent[] = [], W = this.way, p = W.near(b.x, b.y), here = W.at(p.s), along = b.vf * Math.cos(wrap(b.heading - here.heading)) + b.vs * Math.sin(wrap(b.heading - here.heading)); this.gap = this.s - p.s
    // the truck: never out of sight, never run over, slower round corners
    const bend = Math.abs(wrap(W.at(Math.min(W.length, this.s + 13)).heading - W.at(this.s).heading)), far = this.far = Math.hypot(this.gap, p.side), want = far > 70 ? 0 : Math.min(far > 34 ? 6.5 : this.gap < 8 ? 14.5 : 11, bend > 0.5 ? 7 : 20)
    this.v += clamp(want - this.v, -6 * dt, 4.5 * dt); this.s += this.v * dt; this.settle(); this.called -= dt; if (far < 30) this.calls = 0; if (far > 45 && this.called <= 0) { this.called = 9 * 2 ** this.calls++; out.push({ kind: 'behind' }) }
    // he throws when there is somebody to catch it
    if (this.wind > 0) { this.wind -= dt; if (this.wind <= 0) out.push(this.toss(p, along)) }
    else if ((this.wait -= dt) <= 0 && this.v > 4 && this.gap > 5 && this.gap < 34 && Math.abs(p.side) < 9 && !b.thrown) { this.n++; this.next = { yellow: this.n > 3 && this.n % 5 === 0 }; this.wind = this.next.yellow ? 0.01 : WIND; this.wait = EVERY[0] + (EVERY[1] - EVERY[0]) * this.rnd(); if (!this.next.yellow) out.push({ kind: 'wind' }) }
    const half = tune(b).body.half + WIDE
    this.beers = this.beers.filter(q => {
      q.t += dt; const left = Math.max(0, q.T - q.t), k = Math.min(1, q.t / q.T), to = clamp(p.s + Math.max(2, along) * left, p.s, this.s - TRUCK.L - 1.5); q.s += clamp(to - q.s, -7 * dt, 7 * dt)
      const g = W.at(q.s, q.side), floor = this.w.floor(g.x, g.y), x = q.from[0] + (g.x - q.from[0]) * k, y = q.from[1] + (g.y - q.from[1]) * k; Object.assign(q, { x, y, z: q.from[2] + (floor - q.from[2]) * k + 4 * ARC * k * (1 - k), turn: q.turn + (q.yellow ? 6 : 9) * dt })
      const now = W.near(x, y); if (q.z < floor + HIGH && !b.thrown && Math.abs(now.s - p.s) < REACH && Math.abs(now.side - p.side) < half) {
        if (q.yellow) { this.caught = Math.max(0, this.caught - 1); this.streak = 0; out.push({ kind: 'headache', yellow: true, x, y, z: q.z }) } else { this.caught++; this.streak++; out.push({ kind: 'catch', streak: this.streak, x, y, z: q.z }) } return false
      }
      if (q.t < q.T) return true; if (!q.yellow) this.streak = 0; out.push({ kind: 'miss', yellow: q.yellow, x: g.x, y: g.y, z: floor }); return false
    })
    if (this.caught >= this.need) { this.on = false; this.beers = []; out.push({ kind: 'done' }) }
    else if (this.dark > 0) { if ((this.dark -= dt) <= 0) { this.s = this.again; this.beers = []; this.wind = 0; this.wait = 1.6; this.settle() } }
    else if (this.s > W.length - 4) { this.dark = DARK; out.push({ kind: 'lap' }) }
    return out
  }
  /** To the side of where he rides now, but within reach; the first ones are easy. A yellow can falls where he is. */
  private toss(p: { s: number; side: number }, along: number): HeistEvent {
    const { yellow } = this.next, T = this.n < 4 ? 1.75 : 1.45, from = this.on2(yellow ? -0.7 : 0.35, TRUCK.back - (yellow ? 1.2 : 0.3), yellow ? 2.2 : TRUCK.up + 1.75), me = clamp(p.side, -LANE, LANE), off = this.n < 4 ? 1.0 + 0.4 * this.rnd() : 1.4 + 1.5 * this.rnd(); let way = this.rnd() < 0.5 ? -1 : 1; if (Math.abs(me + way * off) > LANE) way = -way
    const side = yellow ? me : clamp(me + way * off, -LANE, LANE); this.beers.push({ x: from[0], y: from[1], z: from[2], turn: this.rnd() * 6, yellow, s: Math.min(p.s + Math.max(2, along) * T, this.s - TRUCK.L - 1.5), side, t: 0, T, from, id: this.n }); return { kind: 'throw', yellow }
  }
  /** Whoever rides into the truck is put beside it again, slower. */
  bump(b: { x: number; y: number; vf: number; vs: number }, r = 0.45): boolean {
    const p = this.pose, s = Math.sin(p.heading), c = Math.cos(p.heading), dx = b.x - p.x, dy = b.y - p.y, u = c * dx + s * dy, f = -s * dx + c * dy, W = TRUCK.W + r, L = TRUCK.L + r; if (Math.abs(u) >= W || Math.abs(f) >= L) return false
    let nu = u, nf = f; if (W - Math.abs(u) < L - Math.abs(f)) nu = Math.sign(u || 1) * W; else nf = Math.sign(f || -1) * L; b.x = p.x + c * nu - s * nf; b.y = p.y + s * nu + c * nf; b.vf = Math.min(b.vf, Math.max(0, this.v * 0.9)); b.vs *= 0.6; return true
  }
}
