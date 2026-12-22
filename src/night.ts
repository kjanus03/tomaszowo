/** Kamil on foot in the night before, and whoever is behind him: Domel, ghosts, three dogs, three couriers and their van, the eyes of the man with the cameras. Rules only. */
import { clamp } from './frame'
import type { World } from './world'

type XY = [number, number]
/** Where each part of the night begins and ends (`night:` in overrides/gra.yaml). */
export interface NightPlan {
  flee: { from: XY; to: XY; way: XY[] }; jurek: { from: XY; to: XY; stands: XY; hens: XY; way: XY[] }; kids: { from: XY; meet: XY; to: XY; lamps: XY[] }; rockyta: { from: XY; to: XY; stands: XY; dogs: XY[] }
  skinder: { house: XY; heading: number; van: [number, number, number]; hides: XY; from: XY; to: XY; men: XY[]; way: XY[] }; trail: { from: XY; garage: XY; to: XY; way: XY[]; cameras: [number, number, number, number, number][] }
}
export interface Keys { turn: number; go: number; run: boolean }
/** m/s on foot */
export const WALK = 2.9, RUN = 5.4
const BODY = 0.32, near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (dx: number, dy: number) => Math.atan2(-dx, dy)

/** Two rings of points, so that a thin post cannot get between them. */
const stuck = (w: World, x: number, y: number) => w.blocked(x, y, BODY) || w.blocked(x, y, BODY / 2)
const ASIDE = [0.4, 0.8, 1.2, 1.57, 2, 2.4, 2.8]
/** One step on foot: straight on, or along what is in the way, always round the same side of it. Returns how far it really went. */
function pace(w: World, q: { x: number; y: number; bend?: number }, dx: number, dy: number) {
  const l = Math.hypot(dx, dy); if (l < 1e-6) return 0; if (stuck(w, q.x, q.y)) { q.x += dx; q.y += dy; return l }   // somebody put there by the story gets out first
  const b = Math.abs(q.bend ?? 0) < 0.05 ? 0 : q.bend! * 0.86, e = Math.sign(b)   // turned aside a moment ago: it takes a third of a second to turn back, or a post would hold him for good
  for (const a of b ? [b, ...ASIDE.map(a => a * e), ...ASIDE.map(a => -a * e)] : [0, ...ASIDE.flatMap(a => [a, -a])]) { if (Math.abs(a) < Math.abs(b) && a * e > 0) continue; const c = Math.cos(a), n = Math.sin(a), k = Math.max(0.45, c), x = q.x + (dx * c - dy * n) * k, y = q.y + (dx * n + dy * c) * k; if (!stuck(w, x, y)) { q.x = x; q.y = y; q.bend = a; return l * k } }
  return 0
}

export class Walker {
  v = 0; bend = 0; /** seconds for which he is held back */ held = 0
  constructor(private w: World, public x: number, public y: number, public heading: number) {}
  place(x: number, y: number, heading: number) { this.x = x; this.y = y; this.heading = heading; this.v = this.held = this.bend = 0 }
  step(k: Keys, dt: number) {
    this.held = Math.max(0, this.held - dt); const top = (k.go > 0 ? (k.run ? RUN : WALK) : k.go < 0 ? -1.5 : 0) * (this.held ? 0.35 : 1); this.v += clamp(top - this.v, -26 * dt, 17 * dt)
    this.heading += k.turn * (2.9 - 0.12 * Math.abs(this.v)) * dt; const s = this.v * dt, went = pace(this.w, this, -Math.sin(this.heading) * s, Math.cos(this.heading) * s); if (Math.abs(s) > 1e-5 && went < Math.abs(s) * 0.2) this.v *= 0.6
  }
}

/** Points to pass one after another. */
export class Way {
  private k = 0
  constructor(readonly points: XY[], private reach = 3) {}
  get next(): XY | null { return this.points[this.k] ?? null }
  get left() { return this.points.length - this.k }
  step(x: number, y: number): 'next' | 'done' | null { const p = this.next; if (!p || Math.hypot(p[0] - x, p[1] - y) > this.reach) return null; this.k++; return this.k === this.points.length ? 'done' : 'next' }
}

export interface Mover { x: number; y: number; heading: number; v: number; bend?: number }
function run(w: World | null, m: Mover, x: number, y: number, v: number, dt: number) {
  const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); m.v += clamp(v - m.v, -14 * dt, 10 * dt); if (d < 1e-3) return d; m.heading += clamp(near(toward(dx, dy) - m.heading), -6 * dt, 6 * dt); const s = Math.min(m.v * dt, d)
  if (w) pace(w, m, dx / d * s, dy / d * s); else { m.x += dx / d * s; m.y += dy / d * s } return d
}

/** Domel, drunk, behind Kamil. */
export class Flight implements Mover {
  heading = 0; v = 0; down = false; private far = 0; private age = 0
  constructor(private w: World, public x: number, public y: number) {}
  step(k: Walker, dt: number): 'fell' | null {
    if (this.down) return null; this.age += dt; const d = Math.hypot(k.x - this.x, k.y - this.y), want = d < 1.5 ? 0 : Math.min(4.9, 1.4 + d * 0.75), x0 = this.x, y0 = this.y, off = d < 2.5 ? 0 : 1.7, c = Math.cos(k.heading), s = Math.sin(k.heading); run(this.w, this, k.x - c * off + Math.sin(this.age * 3.1) * 0.7, k.y - s * off + Math.cos(this.age * 2.3) * 0.7, want, dt);   // a little to the left, where he can be seen past the back of Kamil
    this.far += Math.hypot(this.x - x0, this.y - y0)
    if (this.far > 27) { this.down = true; this.v = 0; return 'fell' } return null
  }
}

/** The dead of the hill. They cannot stand street lamps. */
export class Haunt {
  readonly ghosts: (Mover & { age: number })[]; private rest = 0
  static LIGHT = 6
  constructor(readonly lamps: XY[], n = 6) { this.ghosts = Array.from({ length: n }, (_, k) => { const [x, y] = lamps[k % lamps.length], a = k * 2.3 + 0.8, r = 11 + 2.5 * (k % 3); return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, heading: 0, v: 0, age: k * 1.7 } }) }
  /** The lamp nearest to a place. */
  lamp(x: number, y: number) { return this.lamps.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a) }
  step(k: Walker, dt: number): 'touched' | null {
    this.rest = Math.max(0, this.rest - dt); let hit = false
    this.ghosts.forEach((g, i) => {
      g.age += dt; const d = Math.hypot(k.x - g.x, k.y - g.y), a = g.age * 0.7 + i * 2.1, lead = Math.min(1.5, d * 0.12); run(null, g, k.x + Math.cos(a) * lead, k.y + Math.sin(a) * lead, this.rest ? -1.2 : clamp(1.7 + d * 0.16, 2, 5), dt)
      for (const [x, y] of this.lamps) { const q = Math.hypot(g.x - x, g.y - y); if (q < Haunt.LIGHT && q > 1e-3) { g.x = x + (g.x - x) / q * Haunt.LIGHT; g.y = y + (g.y - y) / q * Haunt.LIGHT } }
      for (const o of this.ghosts) { const q = Math.hypot(g.x - o.x, g.y - o.y); if (o !== g && q < 1.6 && q > 1e-3) { g.x += (g.x - o.x) / q * dt * 1.6; g.y += (g.y - o.y) / q * dt * 1.6 } }
      if (d < 1 && !this.rest) hit = true
    })
    if (hit) { this.rest = 2.6; k.held = 1.1; return 'touched' } return null
  }
}

export interface Dog extends Mover { home: XY; calm: boolean; age: number; look: XY }
/** Rockyta's three. */
export class Pack {
  readonly dogs: Dog[]; private next = 0.6
  constructor(homes: XY[], private w: World | null) { this.dogs = homes.map((home, k) => ({ x: home[0], y: home[1], heading: k * 2, v: 0, home, calm: false, age: k * 1.9, look: home })) }
  get left() { return this.dogs.filter(d => !d.calm).length }
  /** The dog within reach of a hand, stroked. */
  stroke(x: number, y: number): Dog | null { const d = this.dogs.filter(d => !d.calm && Math.hypot(d.x - x, d.y - y) < 2.1).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (d) d.calm = true; return d ?? null }
  reachable(x: number, y: number) { return this.dogs.some(d => !d.calm && Math.hypot(d.x - x, d.y - y) < 2.1) }
  step(k: { x: number; y: number }, dt: number) {
    let barks = 0; if (this.left && (this.next -= dt) <= 0) { barks = 1; this.next = 0.35 + 0.35 * this.left % 1 + (Math.sin(this.dogs[0].age * 7) + 1) * 0.3 }
    this.dogs.forEach((d, i) => {
      d.age += dt; if (d.calm) { const a = i * 2.1 + 2.6, x = k.x + Math.cos(a) * 1.5, y = k.y + Math.sin(a) * 1.5, q = Math.hypot(x - d.x, y - d.y); run(this.w, d, x, y, q < 0.35 ? 0 : Math.min(4.6, q * 1.8), dt); if (q < 0.35) d.heading += clamp(near(toward(k.x - d.x, k.y - d.y) - d.heading), -3 * dt, 3 * dt); return }
      // round its place in bursts, with stops: that is when it can be reached
      const c = d.age % 5.2, go = c < 3.1, a = Math.floor(d.age / 5.2) * 2.4 + i * 1.3 + c * 0.9, x = d.home[0] + Math.cos(a) * 4, y = d.home[1] + Math.sin(a) * 4; run(this.w, d, x, y, go ? 3.4 : 0, dt); if (!go) d.heading += clamp(near(toward(k.x - d.x, k.y - d.y) - d.heading), -5 * dt, 5 * dt)
    })
    return { barks }
  }
}

/** Three couriers on foot and the van behind them. */
export class Hunt {
  readonly men: Mover[]; readonly van: Mover; private line: { x: number; y: number; s: number }[] = []; private at = 0
  constructor(private w: World, private starts: XY[], way: XY[], private behind = 16) {
    let s = 0; way.forEach(([x, y], k) => { if (k) s += Math.hypot(x - way[k - 1][0], y - way[k - 1][1]); this.line.push({ x, y, s }) }); this.men = starts.map(([x, y]) => ({ x, y, heading: 0, v: 0 })); this.van = { x: way[0][0], y: way[0][1], heading: toward(way[1][0] - way[0][0], way[1][1] - way[0][1]), v: 0 }; this.again()
  }
  /** Everybody where the hunt began. */
  again() { this.men.forEach((m, k) => { [m.x, m.y] = this.starts[k]; m.v = 0 }); this.at = -this.behind; this.drive(0) }
  private point(s: number) { const L = this.line, k = Math.max(1, L.findIndex(p => p.s >= s)), a = L[(L.at(-1)!.s < s ? L.length - 1 : k) - 1], b = L[L.at(-1)!.s < s ? L.length - 1 : k], q = (s - a.s) / (b.s - a.s || 1); return { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, h: toward(b.x - a.x, b.y - a.y) } }
  /** How far along the way a place is. */
  along(x: number, y: number) { let best = 1e9, at = 0; for (let k = 1; k < this.line.length; k++) { const a = this.line[k - 1], b = this.line[k], l = b.s - a.s || 1, q = clamp(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (l * l), 0, 1), d = Math.hypot(a.x + (b.x - a.x) * q - x, a.y + (b.y - a.y) * q - y); if (d < best) { best = d; at = a.s + l * q } } return at }
  private drive(dt: number) { const p = this.point(this.at); this.van.x = p.x; this.van.y = p.y; this.van.heading = dt ? this.van.heading + clamp(near(p.h - this.van.heading), -1.6 * dt, 1.6 * dt) : p.h }
  step(k: Walker, dt: number): 'caught' | null {
    let least = 1e9; this.men.forEach((m, i) => { const d = Math.hypot(k.x - m.x, k.y - m.y); least = Math.min(least, d); run(this.w, m, k.x + Math.sin(i * 2.4) * Math.min(1.4, d * 0.1), k.y + Math.cos(i * 2.4) * Math.min(1.4, d * 0.1), clamp(4.55 + (d - 7) * 0.12 - i * 0.12, 3.9, 6.2), dt) })
    const want = this.along(k.x, k.y) - this.behind, v = clamp((want - this.at) * 0.9, 0, 7); this.van.v = v; this.at += v * dt; this.drive(dt); return least < 0.95 ? 'caught' : null
  }
}

/** His cameras: x, y, height, and the place each looks at. */
export class Eyes {
  now = -1; private since = 9
  constructor(private w: World, readonly list: [number, number, number, number, number][]) {}
  private sees(k: number, x: number, y: number) { const [cx, cy] = this.list[k], d = Math.hypot(x - cx, y - cy); for (let s = 2.2; s < d - 0.6; s += 0.4) if (this.w.solid(cx + (x - cx) * s / d, cy + (y - cy) * s / d)) return Infinity; const [, , , tx, ty] = this.list[k]; return d + 0.7 * Math.hypot(tx - x, ty - y) }
  /** Which camera shows him now. */
  step(x: number, y: number, dt: number) { this.since += dt; let best = this.now < 0 ? Infinity : this.sees(this.now, x, y) * 0.8, to = this.now; this.list.forEach((_, k) => { const s = this.sees(k, x, y); if (s < best) { best = s; to = k } }); if (to < 0) to = 0; if (to !== this.now && (this.now < 0 || this.since > 1.2)) { this.now = to; this.since = 0 } return this.now }
}
