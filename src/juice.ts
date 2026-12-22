/** Turns hits into freezes, shakes, particles and skid marks. Holds no drawing code. */
import type { Bike, Hit } from './bike'
import { clamp, lerp } from './frame'
import { TUNE, tune } from './tune'
import type { World } from './world'

export interface Feel { stop: number; trauma: number; volume: number }
const ORDER = { shift: 0, recover: 0, land: 1, loose: 1, person: 1, wall: 1, throw: 1 }

export function feel(h: Hit, o: { reduced?: boolean } = {}): Feel {
  const f = TUNE.feel[h.kind], t = clamp(h.force / 20, 0, 1), at = ([a, b]: number[]) => lerp(a, b, t)
  return { stop: o.reduced ? 0 : at(f.stop), trauma: o.reduced ? 0 : at(f.trauma), volume: at(f.volume) }
}

export const SPARK = 0, DUST = 1, SMOKE = 2, GLASS = 3, SOOT = 4, EMBER = 5, GLOW = 6, LEAF = 7, FLAME = 8, PEPPER = 9, SODA = 10, /** a banknote */ NOTE = 11, /** smoke high up, in the light of the moon, that stays */ TRAIL = 12
export class Particles {
  static readonly MAX = 600
  alive = 0
  readonly p: Float32Array; readonly v: Float32Array; readonly age: Float32Array; readonly life: Float32Array; readonly size: Float32Array; readonly kind: Uint8Array
  constructor(readonly max = Particles.MAX) { this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.age = new Float32Array(max); this.life = new Float32Array(max); this.size = new Float32Array(max); this.kind = new Uint8Array(max) }

  add(kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number) {
    const k = this.alive < this.max ? this.alive++ : Math.floor(Math.random() * this.max)
    this.p.set([x, y, z], k * 3); this.v.set([vx, vy, vz], k * 3); this.age[k] = 0; this.life[k] = life; this.size[k] = size; this.kind[k] = kind
  }
  burst(kind: number, n: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, spread: number, life: number, size: number) {
    for (let k = 0; k < n; k++) { const r = () => (Math.random() + Math.random() - 1) * spread; this.add(kind, x, y, z, dx + r(), dy + r(), dz + Math.abs(r()) * 0.8, life * (0.5 + Math.random() * 0.7), size * (0.6 + Math.random() * 0.8)) }
  }
  step(dt: number, floor: (x: number, y: number) => number) {
    for (let k = 0; k < this.alive; k++) {
      this.age[k] += dt
      if (this.age[k] >= this.life[k]) { const l = --this.alive, c = k * 3, e = l * 3; if (k !== l) { this.p.copyWithin(c, e, e + 3); this.v.copyWithin(c, e, e + 3); for (const a of [this.age, this.life, this.size, this.kind]) a[k] = a[l] } k--; continue }
      const i = k * 3, t = this.kind[k], soft = t === DUST || t === SMOKE || t >= SOOT, drag = Math.exp(-dt * (t === LEAF || t === NOTE ? 1.9 : t === TRAIL ? 0.3 : soft ? 2.6 : 0.5))
      this.v[i] *= drag; this.v[i + 1] *= drag; this.v[i + 2] = soft ? this.v[i + 2] * drag + (t === SMOKE ? 0.9 : t === SOOT ? 1.5 : t === EMBER ? 3.2 : t === LEAF || t === NOTE ? -2.6 : t === PEPPER ? -1.7 : t === SODA ? -9 : 0.15) * dt : this.v[i + 2] - 12 * dt
      if (t === LEAF || t === NOTE) { this.v[i] += Math.sin(this.age[k] * 9 + k) * 5 * dt; this.v[i + 1] += Math.cos(this.age[k] * 7 + k * 2) * 5 * dt }
      for (let c = 0; c < 3; c++) this.p[i + c] += this.v[i + c] * dt
      if (!soft) { const f = floor(this.p[i], this.p[i + 1]) + 0.02; if (this.p[i + 2] < f) { this.p[i + 2] = f; this.v[i + 2] = Math.abs(this.v[i + 2]) * 0.35; this.v[i] *= 0.6; this.v[i + 1] *= 0.6 } }
    }
  }
}

/** Ribbon behind the rear wheel: one entry per 0.2 m, the oldest is overwritten. */
export class Skid {
  static readonly MAX = 600
  length = 0
  /** x, y, z, half width vector x, y, strength; strength 0 starts a new strip */
  readonly data = new Float32Array(Skid.MAX * 6)
  head = 0; dirty = false
  private last: [number, number] | null = null
  mark(x: number, y: number, z: number, hx: number, hy: number, dark: number) {
    if (this.last && Math.hypot(x - this.last[0], y - this.last[1]) < 0.2) return
    this.put(x, y, z, hx, hy, this.last ? dark : 0); this.last = [x, y]
  }
  lift() { this.last = null }
  private put(...q: number[]) { this.data.set(q, this.head * 6); this.head = (this.head + 1) % Skid.MAX; this.length = Math.min(Skid.MAX, this.length + 1); this.dirty = true }
}

export class Juice {
  readonly particles = new Particles()
  /** left and right wheel of the car; the bike uses only the first */
  readonly skids = [new Skid(), new Skid()]; readonly skid = this.skids[0]
  /** 1 right after a hit, fading: for the picture */
  flash = 0
  private stop = 0; private slow = 0; private puff = 0
  constructor(private o: { reduced?: boolean } = {}) {}

  /** Time runs slower for a moment: a good one. */
  savour(seconds: number, scale = 0.45) { if (!this.o.reduced && this.stop <= 0) { this.slow = Math.max(this.slow, seconds); this.pace = scale } }
  private pace = TUNE.slow.scale
  freeze(ms: number) { if (!this.o.reduced) this.stop = Math.max(this.stop, ms / 1000) }

  /** Returns how much the camera should shake. */
  on(h: Hit, b: Bike, w: World): number {
    const f = feel(h, this.o), p = this.particles, t = clamp(h.force / 20, 0, 1), s = Math.sin(b.heading), c = Math.cos(b.heading), z = b.z
    this.freeze(f.stop); if (ORDER[h.kind]) this.flash = Math.max(this.flash, f.trauma)
    if (h.kind === 'throw' && !this.o.reduced) { this.slow = TUNE.slow.time; this.pace = TUNE.slow.scale }
    const x = h.x - h.nx * 0.5, y = h.y - h.ny * 0.5, back = 1 + h.force * 0.22
    if (h.kind === 'wall' || h.kind === 'throw') { p.burst(SPARK, 10 + 26 * t, x, y, z + 0.6, h.nx * back, h.ny * back, 1.5, 4, 0.5, 0.035); p.burst(DUST, 6 + 12 * t, x, y, z + 0.5, h.nx * back * 0.5, h.ny * back * 0.5, 0.6, 1.6, 0.9, 0.5) }
    if (h.kind === 'loose') { p.burst(SPARK, 6 + 14 * t, h.x, h.y, z + 0.5, -h.nx * h.force * 0.4, -h.ny * h.force * 0.4, 1.5, 3, 0.4, 0.03); p.burst(DUST, 4 + 6 * t, h.x, h.y, z + 0.2, -h.nx * 2, -h.ny * 2, 0.4, 1.4, 0.7, 0.4) }
    if (h.kind === 'person') p.burst(DUST, 10, h.x, h.y, z + 0.4, -h.nx * h.force * 0.3, -h.ny * h.force * 0.3, 0.6, 1.5, 0.7, 0.4)
    if (h.kind === 'land') for (let k = 0; k < 8 + 14 * t; k++) { const a = Math.random() * 6.283, v = 1.5 + 3 * t; p.add(DUST, b.x + Math.cos(a) * 0.3, b.y + Math.sin(a) * 0.3, w.floor(b.x, b.y) + 0.1, Math.cos(a) * v, Math.sin(a) * v, 0.5, 0.5 + 0.4 * Math.random(), 0.35 + 0.3 * t) }
    if (h.kind === 'shift') p.burst(SMOKE, 3, b.x + s * 0.95, b.y - c * 0.95, z + 0.62, s * 1.5, -c * 1.5, 0.2, 0.5, 0.5, 0.16)
    return f.trauma
  }

  /** Advances effects by `dt` real seconds and returns the speed of time: 0 frozen, 1 normal. */
  update(b: Bike, w: World, dt: number): number {
    this.flash *= Math.exp(-dt / 0.12)
    let scale = 1
    if (this.stop > 0) { this.stop = Math.max(0, this.stop - dt); if (this.stop < 1e-6) this.stop = 0; scale = 0 }
    else if (this.slow > 0) { this.slow = Math.max(0, this.slow - dt); scale = this.pace }
    const t = dt * scale; if (!t) return 0
    this.particles.step(t, (x, y) => w.ground(x, y)); this.trail(b, w, t)
    return scale
  }

  /** Embers rise all round a point, soot only behind it (so that it frames whoever stands there). `strength` 0 to 1. */
  smoulder(x: number, y: number, z: number, heading: number, strength: number, dt: number) {
    this.ash += strength * dt * 34
    for (; this.ash > 1; this.ash--) { const e = Math.random() < 0.55, a = e ? Math.random() * 6.283 : heading - Math.PI * Math.random(), r = (e ? 0.4 : 0.75) + Math.random() * 1.3, s = (Math.random() - 0.5) * (e ? 1 : 0.3), q = e ? 0.5 : 0.1; this.particles.add(e ? EMBER : SOOT, x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.05, -Math.sin(a) * q + s, Math.cos(a) * q + s, 0.4 + Math.random() * 0.7, e ? 1.6 + Math.random() : 1.5 + Math.random(), e ? 0.02 + 0.018 * Math.random() : 0.3 + 0.25 * Math.random()) }
  }
  private ash = 0
  /** Fire out of the exhausts, `side` metres from the middle on each side, for as long as the can lasts. */
  burn(b: Bike, t: number, side: number[], back: number, up: number) { const s = Math.sin(b.heading), c = Math.cos(b.heading), vx = -s * b.vf - c * b.vs, vy = c * b.vf - s * b.vs; this.gas += t * 70; for (; this.gas > 1; this.gas--) for (const o of side) { const r = () => (Math.random() - 0.5) * 0.8; this.particles.add(FLAME, b.x + s * back + c * o, b.y - c * back + s * o, b.z + up, vx * 0.80 + s * 2.4 + r(), vy * 0.80 - c * 2.4 + r(), 0.3 + r() * 0.4, 0.10 + 0.12 * Math.random(), 0.13 + 0.05 * Math.random()) } }
  private gas = 0
  /** Leaves off whatever was brushed past. */
  leaves(x: number, y: number, z: number, vx: number, vy: number, n = 12) { for (let k = 0; k < n; k++) this.particles.add(LEAF, x + (Math.random() - 0.5), y + (Math.random() - 0.5), z + Math.random() * 1.6, vx * (0.2 + 0.4 * Math.random()) + (Math.random() - 0.5) * 3, vy * (0.2 + 0.4 * Math.random()) + (Math.random() - 0.5) * 3, 1.5 * Math.random(), 1.2 + Math.random(), 0.020 + 0.016 * Math.random()) }

  private trail(b: Bike, w: World, t: number) {
    const { rear, track } = tune(b).body, s = Math.sin(b.heading), c = Math.cos(b.heading), x = b.x + s * rear, y = b.y - c * rear, v = Math.hypot(b.vf, b.vs), paved = w.paved(x, y)
    const slipping = !b.airborne && (Math.abs(b.vs) > 2.6 || (b.sliding && v > 3) || b.accel < -14 && v > 3 || b.thrown > 0 && v > 1)
    this.skids.forEach((m, k) => { const o = (k * 2 - 1) * track, p = x + c * o, q = y + s * o, wide = track ? 0.09 : 0.07; if (slipping && (track || !k) && w.paved(p, q)) m.mark(p, q, w.floor(p, q) + 0.012, c * wide, s * wide, clamp(0.35 + Math.abs(b.vs) * 0.09, 0, 0.8)); else m.lift() })
    this.puff += t * (b.airborne ? 0 : slipping && paved ? (track ? 52 : 34) : !paved && v > 4 ? v * 2.2 : 0)
    for (; this.puff > 1; this.puff--) {
      const side = (Math.random() - 0.5) * 1.4, up = Math.random(), o = Math.random() < 0.5 ? -track : track, p = x + c * o, q = y + s * o
      if (paved) this.particles.add(SMOKE, p, q, b.z + 0.1, s * 0.8 + c * side, -c * 0.8 + s * side, 0.5 + 0.5 * up, 0.8 + 0.5 * up, 0.4)
      else this.particles.add(DUST, p, q, b.z + 0.1, s * v * 0.2 + c * side, -c * v * 0.2 + s * side, 1 + 1.4 * up, 0.6 + 0.4 * up, 0.35)
    }
  }
}
