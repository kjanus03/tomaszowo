/** Villagers: invented people who walk along the streets, jump out of the way, fall over and complain. */
import { type Bike, type Hit, setVelocity, velocity } from './bike'
import { clamp, type MapData } from './frame'
import { rng } from './textures'
import { TUNE, tune } from './tune'
import type { World } from './world'

const T = TUNE.people
export type Kind = 'hoodie' | 'tracksuit' | 'skater' | 'gran' | 'dad' | 'grunge' | 'football' | 'girl'
export interface Look { kind: Kind; height: number; wide: number; skin: number; hair: number; top: number; legs: number; hat: number; squats: boolean }
export interface Person {
  x: number; y: number; z: number; heading: number; speed: number; pace: number
  state: 'walk' | 'stand' | 'dodge' | 'down' | 'angry'
  /** seconds left in this state */
  timer: number
  /** delay before noticing a bike, seconds */
  reaction: number; notice: number
  vx: number; vy: number; vz: number; phase: number; look: Look
  /** place on the street: which one, how far along, which way, how far from the middle */
  road: number; s: number; dir: number; off: number
}
interface Spot { road: number; s: number; off: number; x: number; y: number }
/** kind, how common, pace m/s, height, width */
const KINDS: [Kind, number, number, number, number][] = [['tracksuit', 6, 1.2, 1.0, 1.05], ['skater', 5, 1.4, 0.97, 0.95], ['gran', 4, 0.7, 0.9, 1.15], ['dad', 4, 1.0, 1.0, 1.25], ['grunge', 3, 1.2, 1.02, 0.95], ['football', 3, 1.6, 0.98, 1], ['girl', 4, 1.35, 0.94, 0.88]]

export class People {
  list: Person[]
  /** people who have just become angry, for voices and subtitles */
  shouts: Person[] = []
  private spots: Spot[] = []; private length: number[]; private rand: () => number

  constructor(private w: World, private roads: MapData['roads'], o: { count: number; seed: number; x: number; y: number }) {
    this.rand = rng(o.seed); this.length = roads.map(r => r.xy.slice(1).reduce((a, p, k) => a + Math.hypot(p[0] - r.xy[k][0], p[1] - r.xy[k][1]), 0))
    roads.forEach((r, road) => {
      if (!r.name && r.width < 5) return   // not on forest tracks
      for (let s = 1; s < this.length[road]; s += 2) for (const side of [-1, 1]) { const off = side * (r.width / 2 + 1.1), [x, y] = this.at(road, s, off); if (w.inside(x, y) && !w.blocked(x, y, 0.4)) this.spots.push({ road, s, off, x, y }) }
    })
    this.list = Array.from({ length: this.spots.length ? o.count : 0 }, () => this.person())
    for (const q of this.list) this.place(q, o.x, o.y, d => d > 12 && d < T.near)
  }

  private at(road: number, s: number, off: number): [number, number, number] {
    const p = this.roads[road].xy; let k = 1
    for (; k < p.length - 1; k++) { const l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); if (s <= l) break; s -= l }
    const ex = p[k][0] - p[k - 1][0], ey = p[k][1] - p[k - 1][1], l = Math.hypot(ex, ey) || 1, t = s / l
    return [p[k - 1][0] + ex * t - ey / l * off, p[k - 1][1] + ey * t + ex / l * off, Math.atan2(-ex, ey)]
  }

  private person(): Person {
    const r = this.rand; let n = r() * KINDS.reduce((a, k) => a + k[1], 0); const [kind, , pace, height, wide] = KINDS.find(k => (n -= k[1]) < 0) ?? KINDS[0], pick = (m: number) => Math.floor(r() * m)
    return { x: 0, y: 0, z: 0, heading: 0, speed: 0, pace: pace * (0.85 + 0.3 * r()), state: r() < 0.3 ? 'stand' : 'walk', timer: 2 + 8 * r(), reaction: r() ** 2 * 0.4, notice: 0, vx: 0, vy: 0, vz: 0, phase: r() * 6.28, road: 0, s: 0, dir: r() < 0.5 ? -1 : 1, off: 0, look: { kind, height: height * (0.95 + 0.1 * r()), wide: wide * (0.94 + 0.12 * r()), skin: pick(4), hair: pick(6), top: pick(6), legs: pick(5), hat: pick(4), squats: kind === 'tracksuit' && r() < 0.7 } }
  }

  /** Puts a person on a random free spot that passes the test. */
  private place(q: Person, x: number, y: number, ok: (d: number, dx: number, dy: number) => boolean) {
    for (let k = 0; k < 200; k++) {
      const s = this.spots[Math.floor(this.rand() * this.spots.length)], dx = s.x - x, dy = s.y - y
      if (ok(Math.hypot(dx, dy), dx, dy)) { Object.assign(q, { road: s.road, s: s.s, off: s.off, x: s.x, y: s.y, z: this.w.floor(s.x, s.y), heading: this.at(s.road, s.s, 0)[2] + (q.dir < 0 ? Math.PI : 0), vx: 0, vy: 0, vz: 0, speed: 0 }); if (q.state !== 'stand') q.state = 'walk'; return true }
    }
    return false
  }

  /** Everyone within `radius` jumps away from here. */
  scare(x: number, y: number, radius: number) { for (const q of this.list) if ((q.state === 'walk' || q.state === 'stand') && Math.hypot(q.x - x, q.y - y) < radius) this.jump(q, q.x - x, q.y - y, 3) }
  /** A bottle meets someone. It makes them angry, nothing worse. */
  struck(x: number, y: number, z: number) { const q = this.list.find(q => q.state !== 'down' && Math.hypot(q.x - x, q.y - y) < 0.4 && z > q.z && z < q.z + 1.8 * q.look.height); if (q) this.mad(q); return !!q }
  /** A bullet at x, y, z knocks the one it meets off their feet for a while. */
  shot(x: number, y: number, z: number) { const q = this.list.find(q => q.state !== 'down' && Math.hypot(q.x - x, q.y - y) < 0.4 && z > q.z && z < q.z + 1.8 * q.look.height); if (!q) return false; Object.assign(q, { state: 'down', timer: T.down, vx: 0, vy: 0, vz: 1.2 }); return true }
  private mad(q: Person) { q.state = 'angry'; q.timer = T.angry; if (this.shouts.length < 8) this.shouts.push(q) }

  private jump(q: Person, dx: number, dy: number, v: number) {
    const l = Math.hypot(dx, dy); if (l < 1e-3) { dx = 1; dy = 0 } else { dx /= l; dy /= l }
    if (this.w.blocked(q.x + dx * 1.2, q.y + dy * 1.2, 0.2)) { dx = -dx; dy = -dy }
    q.state = 'dodge'; q.timer = T.dodge; q.vx = dx * v; q.vy = dy * v; q.vz = 2.2; q.heading = Math.atan2(-dx, dy)
  }

  step(b: Bike, dt: number): Hit[] {
    const hits: Hit[] = [], [vx, vy] = velocity(b), v = Math.hypot(vx, vy)
    for (const q of this.list) {
      const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy)
      if (d > T.far) { const s = -Math.sin(b.heading), c = Math.cos(b.heading); this.place(q, b.x, b.y, (d, dx, dy) => d > 60 && d < T.near && (d > 100 || (dx * s + dy * c) / d < 0.6)); continue }
      if (d < 14 && q.state !== 'down') this.meet(q, b, dx, dy, d, vx, vy, v, dt, hits)
      this.act(q, b, dt)
    }
    return hits
  }

  private meet(q: Person, b: Bike, dx: number, dy: number, d: number, vx: number, vy: number, v: number, dt: number, hits: Hit[]) {
    if (v > 0.5) {
      const along = (dx * vx + dy * vy) / v, side = (dx * -vy + dy * vx) / v
      if (Math.abs(along) < (b.car ? 2.3 : 1.05) && Math.abs(side) < (b.car ? 1.05 : 0.55) && Math.abs(q.z - b.z) < 1.4 && b.thrown === 0) {
        if (v < 3) { q.vx = vx; q.vy = vy; const k = side < 0 ? -1 : 1; this.shift(q, -vy / v * k * 2 * dt, vx / v * k * 2 * dt); return }   // a gentle push
        const n = side < 0 ? -1 : 1, give = T.mass / (T.mass + tune(b).loose.bikeMass)
        Object.assign(q, { state: 'down', timer: T.down, vx: vx * 0.62 - vy / v * n * 1.6, vy: vy * 0.62 + vx / v * n * 1.6, vz: clamp(v * 0.16, 1, 3.4), heading: Math.atan2(vx, -vy) })   // falls on their back, facing the bike
        setVelocity(b, vx * (1 - give), vy * (1 - give)); b.leanRate -= n * 1.5
        hits.push({ kind: 'person', force: v * 0.7, x: q.x, y: q.y, nx: -vx / v, ny: -vy / v, mass: T.mass }); return
      }
      const t = along / v
      if (v > T.scary && d < 9 + v * 0.15 && t > 0 && t < 1 && Math.abs(side) < (b.car ? 1.7 : 1.1) && q.state !== 'dodge') { q.notice += dt; if (q.notice > q.reaction) { q.notice = 0; const k = side < 0 ? -1 : 1; this.jump(q, -vy / v * k, vx / v * k, T.leap) } return }
    }
    q.notice = 0
  }

  private shift(q: Person, dx: number, dy: number) { if (this.w.blocked(q.x + dx, q.y + dy, 0.2)) return false; q.x += dx; q.y += dy; return true }

  private act(q: Person, b: Bike, dt: number) {
    const w = this.w; q.timer -= dt; let want = 0
    if (q.state === 'dodge' || q.state === 'down') {
      q.vz -= 9.81 * dt; q.z += q.vz * dt; const f = w.floor(q.x, q.y); if (q.z <= f) { q.z = f; if (q.vz < -2) q.vz *= -0.25; else q.vz = 0; const k = Math.exp(-dt * (q.state === 'down' ? 3 : 5)); q.vx *= k; q.vy *= k }
      if (!this.shift(q, q.vx * dt, q.vy * dt)) { q.vx *= -0.2; q.vy *= -0.2 }
      if (q.timer <= 0) this.mad(q)
    } else {
      q.z += (w.floor(q.x, q.y) - q.z) * Math.min(1, dt * 12)
      if (q.state === 'angry') { this.face(q, Math.atan2(-(b.x - q.x), b.y - q.y), dt * 6); if (q.timer <= 0) { q.state = 'walk'; q.timer = 5 + 10 * this.rand() } }
      else if (q.state === 'stand') { if (Math.hypot(b.x - q.x, b.y - q.y) < 25 && !q.look.squats) this.face(q, Math.atan2(-(b.x - q.x), b.y - q.y), dt * 2); if (q.timer <= 0) { q.state = 'walk'; q.timer = 8 + 20 * this.rand() } }
      else { if (q.timer <= 0) { q.state = 'stand'; q.timer = 3 + 7 * this.rand() } else want = q.pace }
    }
    q.speed += (want - q.speed) * Math.min(1, dt * 5); if (q.state !== 'walk' || q.speed < 0.05) return
    // walk towards a point a little further along the street
    const L = this.length[q.road]; q.s += q.dir * q.speed * dt; if (q.s < 1 || q.s > L - 1) { q.dir *= -1; q.s = clamp(q.s, 1, L - 1) }
    const [tx, ty] = this.at(q.road, clamp(q.s + q.dir * 1.2, 0, L), q.off)
    if (!w.inside(tx, ty)) { q.dir *= -1; return }
    this.face(q, Math.atan2(-(tx - q.x), ty - q.y), dt * 5); const far = Math.hypot(tx - q.x, ty - q.y); if (far > 3) q.s -= q.dir * q.speed * dt   // wait for someone who is still on the way back
    if (!this.shift(q, -Math.sin(q.heading) * q.speed * dt, Math.cos(q.heading) * q.speed * dt)) { const side = Math.abs(q.off) > 1 ? Math.sign(q.off) : 0; q.off -= side * dt * 3; if (!side || !this.shift(q, (tx - q.x) * dt, (ty - q.y) * dt)) { const [nx, ny] = w.normal(q.x, q.y); this.shift(q, nx * dt, ny * dt); if (this.rand() < dt) { q.dir *= -1 } } }
  }
  private face(q: Person, to: number, k: number) { const d = to - q.heading; q.heading += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k) }
}
