import { clamp } from './frame'
import type { Loose } from './loose'
import { TUNE as T } from './tune'
import type { World } from './world'

export const DT = 1 / 120
export interface Controls { throttle: number; steer: number; slide: boolean }
export interface Hit { kind: 'wall' | 'land' | 'loose' | 'person' | 'shift' | 'throw' | 'recover'; force: number; x: number; y: number; nx: number; ny: number; mass?: number }
export interface Bike {
  x: number; y: number; z: number; heading: number
  /** forward and sideways (left) speed */
  vf: number; vs: number; vz: number
  lean: number; leanRate: number; pitch: number; squash: number; squashRate: number
  gear: number; rpm: number; accel: number
  airborne: boolean; sliding: boolean
  /** seconds left of a crash, 0 while riding */
  thrown: number
  shiftLeft: number; catchLeft: number; hitLeft: number; crashHeading: number
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Nearest free place, searched in rings. */
export function spawn(w: World, x: number, y: number, heading: number): Bike {
  let px = x, py = y
  search: for (let r = 0; r < 40; r += 0.5) for (let k = 0; k < (r ? 16 : 1); k++) {
    const qx = x + r * Math.cos(k * Math.PI / 8), qy = y + r * Math.sin(k * Math.PI / 8)
    if (!w.blocked(qx, qy, 0.7)) { px = qx; py = qy; break search }
  }
  return { x: px, y: py, z: w.floor(px, py), heading, vf: 0, vs: 0, vz: 0, lean: 0, leanRate: 0, pitch: 0, squash: 0, squashRate: 0, gear: 1, rpm: 0.2, accel: 0, airborne: false, sliding: false, thrown: 0, shiftLeft: 0, catchLeft: 0, hitLeft: 0, crashHeading: heading }
}

/** Turns frame time into a number of fixed steps. */
export class Clock {
  private rest = 0
  /** fraction of a step left over, for drawing between two states */
  get alpha() { return this.rest / DT }
  advance(dt: number) {
    this.rest += dt; let n = Math.floor(this.rest / DT + 1e-9)
    if (n > 12) { n = 12; this.rest = 0 } else this.rest = Math.max(0, this.rest - n * DT)
    return n
  }
}

function drive(b: Bike, c: Controls, paved: boolean, hits: Hit[]) {
  const d = T.drive, v = b.vf, top = paved ? d.top : d.offTop
  b.shiftLeft = Math.max(0, b.shiftLeft - DT)
  if (b.gear <= T.gears.at.length && v >= T.gears.at[b.gear - 1]) { b.gear++; b.shiftLeft = T.gears.time; hits.push({ kind: 'shift', force: 0, x: b.x, y: b.y, nx: 0, ny: 0 }) }
  while (b.gear > 1 && v < T.gears.at[b.gear - 2] - 1.5) b.gear--
  let a = 0
  if (c.throttle > 0 && v < top) a = c.throttle * d.push * (paved ? 1 : d.offPush) * (1 - (Math.max(0, v) / top) ** 2) * (b.shiftLeft > 0 ? T.gears.cut : 1)
  else if (c.throttle < 0) a = v > 0.1 ? d.brake * c.throttle : v > -d.reverse ? d.reversePush * c.throttle : 0
  else if (c.throttle === 0) a = -Math.sign(v) * Math.min(d.coast, Math.abs(v) / DT)
  if (v > top) a = Math.min(a, 0) - d.offDrag
  b.vf = Math.max(-d.reverse, v + a * DT)
  b.accel += (a - b.accel) * DT / 0.06
}

function turn(b: Bike, c: Controls, paved: boolean) {
  const L = T.lean, v = Math.abs(b.vf), slideNow = c.slide && v > T.grip.slideMin && !b.airborne
  if (b.sliding && !slideNow && Math.abs(b.vs) > T.grip.slideMin) b.catchLeft = T.grip.catch
  b.sliding = slideNow; b.catchLeft = Math.max(0, b.catchLeft - DT)
  b.leanRate += (L.stiff * (c.steer * Math.min(L.max, v * L.perSpeed) - b.lean) - L.damp * b.leanRate) * DT
  b.lean += b.leanRate * DT
  if (v < 0.3) return
  let rate = T.turn.rate * 9.81 * Math.tan(clamp(b.lean, -1.2, 1.2)) / Math.max(v, T.turn.minSpeed)
  if (b.sliding) rate = (rate + T.turn.slide * c.steer) * clamp(1 - (Math.atan2(Math.abs(b.vs), v) / T.turn.slipMax) ** 2, 0.1, 1)
  if (b.airborne) rate *= T.turn.air
  const dh = rate * Math.sign(b.vf) * DT, cs = Math.cos(dh), sn = Math.sin(dh), f = b.vf, s = b.vs
  b.heading += dh
  // The world velocity stays, the bike turns under it: part of the speed becomes sideways speed.
  b.vf = f * cs + s * sn; b.vs = s * cs - f * sn
  if (b.airborne) return
  const full = paved ? T.grip.road : T.grip.off, g = b.sliding ? T.grip.slide : full + (T.grip.slide - full) * (b.catchLeft / T.grip.catch), after = b.vs * Math.exp(-g * DT)
  b.vf = Math.sign(b.vf) * Math.sqrt(b.vf * b.vf + T.grip.keep * (b.vs * b.vs - after * after)); b.vs = after
}

/** Ground velocity, east and north. */
export const velocity = (b: Bike): [number, number] => { const s = Math.sin(b.heading), c = Math.cos(b.heading); return [-s * b.vf - c * b.vs, c * b.vf - s * b.vs] }
export const setVelocity = (b: Bike, vx: number, vy: number) => { const s = Math.sin(b.heading), c = Math.cos(b.heading); b.vf = -s * vx + c * vy; b.vs = -c * vx - s * vy }

function hitWall(b: Bike, nx: number, ny: number, vx: number, vy: number, hits: Hit[]) {
  if (!nx && !ny) { const l = Math.hypot(vx, vy) || 1; nx = -vx / l; ny = -vy / l }
  const into = -(vx * nx + vy * ny)
  if (into <= 0) { setVelocity(b, vx * 0.5, vy * 0.5); return }
  if (into >= T.wall.hard && b.thrown === 0) {
    setVelocity(b, (vx + nx * into * 1.6) * T.crash.keep, (vy + ny * into * 1.6) * T.crash.keep)
    const side = -Math.sin(b.heading) * -ny + Math.cos(b.heading) * nx >= 0 ? 1 : -1   // get back on facing along the wall
    b.crashHeading = Math.atan2(ny * side, nx * side); b.thrown = T.crash.time
    hits.push({ kind: 'throw', force: into, x: b.x, y: b.y, nx, ny }); return
  }
  const keep = 1 - (1 - T.wall.keep) * clamp(into / 4, 0, 1), tx = (vx + nx * into) * keep, ty = (vy + ny * into) * keep
  if (Math.hypot(tx, ty) > 2 && b.vf > 0) b.heading += wrap(Math.atan2(-tx, ty) - b.heading) * T.wall.deflect
  setVelocity(b, tx + nx * into * T.wall.bounce, ty + ny * into * T.wall.bounce)
  if (into > 1 && b.hitLeft === 0) { b.hitLeft = T.wall.again; hits.push({ kind: 'wall', force: into * (1 + T.wall.bounce), x: b.x, y: b.y, nx, ny }) }
}

function move(b: Bike, w: World, hits: Hit[]) {
  let [vx, vy] = velocity(b); const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) * DT / 0.2))
  for (let i = 0; i < n; i++) {
    const x = b.x + vx * DT / n, y = b.y + vy * DT / n
    if (!w.inside(x, y) || !w.inside(x + Math.sign(vx), y + Math.sign(vy))) {  // the edge of the map: a soft stop
      if (!w.inside(x + Math.sign(vx), b.y)) vx = 0
      if (!w.inside(b.x, y + Math.sign(vy))) vy = 0
      setVelocity(b, vx, vy); return
    }
    if (w.blocked(x, y)) { const [nx, ny] = w.normal(x, y); hitWall(b, nx, ny, vx, vy, hits); return }
    if (w.floor(x, y) - b.z > T.wall.climb) { hitWall(b, 0, 0, vx, vy, hits); return }
    b.x = x; b.y = y
  }
}

function height(b: Bike, w: World, f0: number, wasOnRamp: boolean, hits: Hit[]) {
  const A = T.air, f = w.floor(b.x, b.y)
  if (b.airborne) {
    b.vz -= A.gravity * DT; b.z += b.vz * DT
    if (b.z <= f) {
      const force = Math.max(0, -b.vz); b.z = f; b.airborne = false; b.vz = 0
      b.squashRate += force * T.spring.land
      if (force > A.landForce) hits.push({ kind: 'land', force, x: b.x, y: b.y, nx: 0, ny: 0 })
    }
    return
  }
  const rise = f - f0, up = b.vz, onRamp = w.rampAt(b.x, b.y) > 0
  if (rise > A.popRise && !onRamp && !wasOnRamp && b.vf > A.popSpeed) { b.airborne = true; b.vz = A.pop * b.vf; b.z = Math.max(b.z, f); return }
  const gap = f0 + up * DT - f
  if (gap > A.drop || (gap > 0.03 && up > A.minUp)) { b.airborne = true; b.vz = Math.max(0, up); return }
  if (Math.abs(rise) < A.popRise || onRamp) b.vz += (rise / DT - b.vz) * Math.min(1, DT / 0.03)
  b.z += (f - b.z) * (onRamp ? 1 : Math.min(1, DT / 0.02))
}

function suspension(b: Bike) {
  const S = T.spring
  b.squashRate += (-S.stiff * b.squash - S.damp * b.squashRate + Math.abs(b.accel) * S.throttle * 0.1) * DT
  b.squash = clamp(b.squash + b.squashRate * DT, -S.max, S.max)
  const want = b.airborne ? clamp(b.vz * 0.05, -0.35, 0.35) : clamp(b.accel * 0.011, -0.2, 0.14)
  b.pitch += (want - b.pitch) * DT / 0.09
}

/** One step of 1/120 s. Returns what happened, for sound and effects. */
export function step(b: Bike, c: Controls, w: World, loose?: Loose): Hit[] {
  const hits: Hit[] = [], f0 = w.floor(b.x, b.y), ramp0 = w.rampAt(b.x, b.y) > 0
  b.hitLeft = Math.max(0, b.hitLeft - DT)
  if (b.thrown > 0) {
    b.thrown = Math.max(0, b.thrown - DT)
    const v = Math.hypot(b.vf, b.vs), k = v > 0 ? Math.max(0, v - T.crash.slideDrag * DT) / v : 0
    b.vf *= k; b.vs *= k; b.lean += (1.45 * (b.lean < 0 ? -1 : 1) - b.lean) * DT / 0.08
    const quiet: Hit[] = []; move(b, w, quiet); loose?.collide(b); height(b, w, f0, ramp0, quiet); suspension(b)
    if (b.thrown === 0) { Object.assign(b, spawn(w, b.x, b.y, b.crashHeading)); hits.push({ kind: 'recover', force: 0, x: b.x, y: b.y, nx: 0, ny: 0 }) }
    return hits
  }
  const paved = w.paved(b.x, b.y)
  if (!b.airborne) drive(b, c, paved, hits); else b.accel *= 0.95
  turn(b, c, paved)
  move(b, w, hits)
  if (loose) hits.push(...loose.collide(b))
  height(b, w, f0, ramp0, hits)
  suspension(b)
  const g = T.gears.at, lo = b.gear > 1 ? g[b.gear - 2] : 0, hi = g[b.gear - 1] ?? T.drive.top
  b.rpm = clamp((Math.abs(b.vf) - lo) / (hi - lo), 0, 1)
  return hits
}
