import { clamp, lerp, smooth } from './frame'
import type { Loose } from './loose'
import { tune } from './tune'
import type { World } from './world'

export const DT = 1 / 120
/** `boost`: soda. In the air `slide` takes the hands off the bars. */
export interface Controls { throttle: number; steer: number; slide: boolean; boost?: boolean }
export interface Hit { kind: 'wall' | 'land' | 'loose' | 'person' | 'shift' | 'throw' | 'recover'; force: number; x: number; y: number; nx: number; ny: number; mass?: number }
/** Whatever is being driven: the bike, or the blue car once Domel has it. */
export interface Bike {
  car: boolean
  x: number; y: number; z: number; heading: number
  /** forward and sideways (left) speed */
  vf: number; vs: number; vz: number
  lean: number; leanRate: number; pitch: number; squash: number; squashRate: number
  gear: number; rpm: number; accel: number
  airborne: boolean; sliding: boolean
  /** seconds left of a crash, 0 while riding */
  thrown: number
  shiftLeft: number; catchLeft: number; hitLeft: number; crashHeading: number
  /** turn still to make after glancing off something, radians */
  veer: number
  /** seconds of pushing without getting anywhere */
  stuck: number
  /** 1 with both hands in the air */
  free: number
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

type Pose = Pick<Bike, 'x' | 'y' | 'heading' | 'car'>
/** The first part of the body that is inside something, as a point to look for the wall from; null when the way is free. */
function clash(b: Pose, w: World, x = b.x, y = b.y, heading = b.heading): [number, number] | null {
  const { at, rings } = tune(b).body, s = -Math.sin(heading), c = Math.cos(heading)
  for (const o of at) for (const r of rings) if (w.blocked(x + s * o, y + c * o, r)) return [x + s * o, y + c * o]
  return null
}
export const fits = (b: Pose, w: World) => !clash(b, w)

/** Nearest free place, searched in rings. */
export function spawn(w: World, x: number, y: number, heading: number, car = false): Bike {
  let px = x, py = y
  search: for (let r = 0; r < 40; r += 0.5) for (let k = 0; k < (r ? 16 : 1); k++) {
    const qx = x + r * Math.cos(k * Math.PI / 8), qy = y + r * Math.sin(k * Math.PI / 8)
    if (!w.blocked(qx, qy, 0.7) && (!car || !clash({ x: qx, y: qy, heading, car }, w))) { px = qx; py = qy; break search }
  }
  return { car, x: px, y: py, z: w.floor(px, py), heading, vf: 0, vs: 0, vz: 0, lean: 0, leanRate: 0, pitch: 0, squash: 0, squashRate: 0, gear: 1, rpm: 0.2, accel: 0, airborne: false, sliding: false, thrown: 0, shiftLeft: 0, catchLeft: 0, hitLeft: 0, crashHeading: heading, veer: 0, stuck: 0, free: 0 }
}

/** From the bike into the car or back, on the move. False when the car has no room here. */
export function swap(b: Bike, w: World): boolean {
  if (b.thrown > 0) return false
  if (!b.car) {
    const way = (dx: number, dy: number, r: number) => { for (let q = 0.2; q < r; q += 0.2) if (w.solid(b.x + dx * q, b.y + dy * q)) return false; return true }   // never across a fence
    let found: Pose | null = null
    search: for (let r = 0; r < 2.6; r += 0.2) for (const turn of [0, 0.15, -0.15, 0.4, -0.4]) for (let k = 0; k < (r ? 16 : 1); k++) { const dx = Math.cos(k * Math.PI / 8), dy = Math.sin(k * Math.PI / 8), p = { car: true, x: b.x + dx * r, y: b.y + dy * r, heading: b.heading + turn }; if (!clash(p, w) && way(dx, dy, r)) { found = p; break search } }
    if (!found) return false; Object.assign(b, found)
  } else b.car = false
  Object.assign(b, { vf: b.vf * 0.8, vs: b.vs * 0.4, lean: 0, leanRate: 0, veer: 0, stuck: 0, gear: 1, shiftLeft: 0, catchLeft: 0, sliding: false, z: b.airborne ? b.z : w.floor(b.x, b.y) }); return true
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
  const T = tune(b), d = T.drive, v = b.vf, more = c.boost && c.throttle > 0, top = (paved ? d.top : d.offTop) * (more ? T.boost.top : 1)
  b.shiftLeft = Math.max(0, b.shiftLeft - DT)
  if (b.gear <= T.gears.at.length && v >= T.gears.at[b.gear - 1]) { b.gear++; b.shiftLeft = T.gears.time; hits.push({ kind: 'shift', force: 0, x: b.x, y: b.y, nx: 0, ny: 0 }) }
  while (b.gear > 1 && v < T.gears.at[b.gear - 2] - 1.5) b.gear--
  let a = 0
  if (c.throttle > 0 && v < top) a = c.throttle * d.push * (more ? T.boost.push : 1) * (paved ? 1 : d.offPush) * (1 - (Math.max(0, v) / top) ** 2) * (b.shiftLeft > 0 && !more ? T.gears.cut : 1)
  else if (c.throttle < 0) a = v > 0.1 ? d.brake * c.throttle : v > -d.reverse ? d.reversePush * c.throttle : 0
  else if (c.throttle === 0) a = -Math.sign(v) * Math.min(d.coast, Math.abs(v) / DT)
  if (v > top) a = Math.min(a, 0) - (paved ? Math.min(d.offDrag, 1 + (v - top) * 1.6) : d.offDrag)   // on asphalt the speed of a boost fades, it does not stop
  b.vf = Math.max(-d.reverse, v + a * DT)
  b.accel += (a - b.accel) * DT / 0.06
}

/** Which way to lean to miss what lies ahead: -1 to 1, left positive, 0 when the way is free or there is no way round. */
function dodge(b: Bike, w: World) {
  const T = tune(b), D = T.dodge, v = b.vf; if (v < D.from || b.airborne) return 0
  const far = v * D.ahead, reach = (a: number) => { const s = -Math.sin(b.heading + a), c = Math.cos(b.heading + a); for (let r = D.near; r < far; r += 0.45) if (w.blocked(b.x + s * r, b.y + c * r, D.wide)) return r; return far }
  const ahead = reach(0); if (ahead >= far) return 0
  for (const a of [0.07, 0.14, 0.22, 0.32, 0.45]) { const l = reach(a), r = reach(-a); if (l >= far || r >= far) return (l > r ? 1 : l < r ? -1 : b.lean < 0 ? -1 : 1) * lerp(1, 0.45, ahead / far) }
  return 0
}

function turn(b: Bike, c: Controls, w: World, paved: boolean) {
  const T = tune(b), L = T.lean, v = Math.abs(b.vf), slideNow = c.slide && v > T.grip.slideMin && !b.airborne
  if (b.sliding && !slideNow && Math.abs(b.vs) > T.grip.slideMin) b.catchLeft = T.grip.catch
  b.sliding = slideNow; b.catchLeft = Math.max(0, b.catchLeft - DT)
  b.leanRate += (L.stiff * (c.steer * Math.min(L.max, v * L.perSpeed) - b.lean) - L.damp * b.leanRate) * DT
  b.lean += b.leanRate * DT
  const veer = Math.sign(b.veer) * Math.min(Math.abs(b.veer), T.wall.veer * DT); b.veer = c.steer * b.veer < 0 ? 0 : b.veer - veer
  if (v < 0.3 && !veer) return
  const R = T.turn, full = Math.max(0.05, Math.min(L.max, v * L.perSpeed))
  let rate = clamp(b.lean / full, -1.2, 1.2) * lerp(R.slow, R.fast, smooth(R.from, T.drive.top, v)) * Math.min(1, v / R.full)
  if (!b.sliding) { const d = dodge(b, w); if (d * c.steer >= 0) rate += d * T.dodge.rate * (c.steer ? 0.5 : 1) }
  if (b.sliding) rate = (rate + T.turn.slide * c.steer) * clamp(1 - (Math.atan2(Math.abs(b.vs), v) / T.turn.slipMax) ** 2, 0.1, 1)
  if (b.airborne) rate *= T.turn.air
  const dh = rate * Math.sign(b.vf) * DT + veer, cs = Math.cos(dh), sn = Math.sin(dh), f = b.vf, s = b.vs
  if (b.car && clash(b, w, b.x, b.y, b.heading + dh)) {   // the corners of a car need room: it is pushed off the wall, or does not turn
    const at = clash(b, w, b.x, b.y, b.heading + dh)!, [nx, ny] = w.normal(...at), far = [0.02, 0.05, 0.1].find(q => !clash(b, w, b.x + nx * q, b.y + ny * q, b.heading + dh)); if (far === undefined) return
    b.x += nx * far; b.y += ny * far
  }
  b.heading += dh
  // The world velocity stays, the bike turns under it: part of the speed becomes sideways speed.
  b.vf = f * cs + s * sn; b.vs = s * cs - f * sn
  if (b.airborne) return
  const hold = paved ? T.grip.road : T.grip.off, g = b.sliding ? T.grip.slide : hold + (T.grip.slide - hold) * (b.catchLeft / T.grip.catch), after = b.vs * Math.exp(-g * DT)
  b.vf = (b.vf < 0 ? -1 : 1) * Math.sqrt(b.vf * b.vf + T.grip.keep * (b.vs * b.vs - after * after)); b.vs = after
}

/** Ground velocity, east and north. */
export const velocity = (b: Bike): [number, number] => { const s = Math.sin(b.heading), c = Math.cos(b.heading); return [-s * b.vf - c * b.vs, c * b.vf - s * b.vs] }
export const setVelocity = (b: Bike, vx: number, vy: number) => { const s = Math.sin(b.heading), c = Math.cos(b.heading); b.vf = -s * vx + c * vy; b.vs = -c * vx - s * vy }

function hitWall(b: Bike, nx: number, ny: number, vx: number, vy: number, steer: number, hits: Hit[]) {
  const T = tune(b)
  if (!nx && !ny) { const l = Math.hypot(vx, vy) || 1; nx = -vx / l; ny = -vy / l }
  const into = -(vx * nx + vy * ny)
  if (into <= 0) { setVelocity(b, vx * 0.5, vy * 0.5); return }
  if (into >= T.wall.hard && b.thrown === 0) {
    setVelocity(b, (vx + nx * into * 1.6) * T.crash.keep, (vy + ny * into * 1.6) * T.crash.keep)
    const side = -Math.sin(b.heading) * -ny + Math.cos(b.heading) * nx >= 0 ? 1 : -1   // get back on facing along the wall
    b.crashHeading = Math.atan2(ny * side, nx * side); b.thrown = T.crash.time
    hits.push({ kind: 'throw', force: into, x: b.x, y: b.y, nx, ny }); return
  }
  const keep = 1 - (1 - T.wall.keep) * clamp(into / 10, 0, 1), tx = (vx + nx * into) * keep, ty = (vy + ny * into) * keep
  if (b.vf > 0) {   // come round to ride along the wall, the way the bike was going or steering
    const along = Math.hypot(tx, ty) > 1 ? 1 : -1, dir = along > 0 ? [tx, ty] : [ny, -nx], d = wrap(Math.atan2(-dir[0], dir[1]) - b.heading); let to = d
    if (along < 0) { const other = wrap(d + Math.PI); to = steer ? (d * steer > 0 ? d : other) : Math.abs(d) < Math.abs(other) ? d : other }
    b.veer = to
  }
  setVelocity(b, tx + nx * into * T.wall.bounce, ty + ny * into * T.wall.bounce)
  if (into > 1 && b.hitLeft === 0) { b.hitLeft = T.wall.again; hits.push({ kind: 'wall', force: into * (1 + T.wall.bounce), x: b.x - nx * T.body.half * (b.car ? 2 : 0), y: b.y - ny * T.body.half * (b.car ? 2 : 0), nx, ny }) }
}

/** Trees, posts and corners: the sideways step that leads past them, 0 when there is none. */
function wayRound(b: Bike, w: World, dx: number, dy: number) {
  const T = tune(b)
  for (let o = 0.1; o <= T.wall.round; o += 0.1) for (const side of b.lean < 0 ? [-1, 1] : [1, -1]) {
    const x = b.x - dy * o * side, y = b.y + dx * o * side; let free = true
    for (let q = 0.1; q <= o && free; q += 0.1) free = !clash(b, w, b.x - dy * q * side, b.y + dx * q * side)
    for (let r = 0.2; r <= 2 && free; r += 0.2) free = !clash(b, w, x + dx * r, y + dy * r)
    if (free) return side
  }
  return 0
}

function slip(b: Bike, w: World, vx: number, vy: number, hits: Hit[]) {
  const T = tune(b)
  const v = Math.hypot(vx, vy); if (v < 0.02) return false
  const dx = vx / v, dy = vy / v, side = wayRound(b, w, dx, dy); if (!side) return false
  const q = side * Math.max(v, 5) * DT, x = b.x - dy * q, y = b.y + dx * q; if (clash(b, w, x, y)) return false
  b.x = x; b.y = y
  if (b.hitLeft === 0) { b.hitLeft = T.wall.again; b.vf *= T.wall.slip; b.vs *= T.wall.slip; b.leanRate += side * 2.5; hits.push({ kind: 'wall', force: v * 0.35, x: b.x, y: b.y, nx: -dx, ny: -dy }) }
  return true
}

function move(b: Bike, w: World, steer: number, hits: Hit[]) {
  const T = tune(b)
  let [vx, vy] = velocity(b); const n = Math.max(1, Math.ceil(Math.hypot(vx, vy) * DT / 0.2))
  for (let i = 0; i < n; i++) {
    const x = b.x + vx * DT / n, y = b.y + vy * DT / n
    if (!w.inside(x, y) || !w.inside(x + Math.sign(vx), y + Math.sign(vy))) {  // the edge of the map: a soft stop
      if (!w.inside(x + Math.sign(vx), b.y)) vx = 0
      if (!w.inside(b.x, y + Math.sign(vy))) vy = 0
      setVelocity(b, vx, vy); return
    }
    const at = clash(b, w, x, y)
    if (at) { if (slip(b, w, vx, vy, hits)) return; const [nx, ny] = w.normal(...at); hitWall(b, nx, ny, vx, vy, steer, hits); return }
    if (w.floor(x, y) - b.z > T.wall.climb) { hitWall(b, 0, 0, vx, vy, steer, hits); return }
    b.x = x; b.y = y
  }
}

function height(b: Bike, w: World, f0: number, wasOnRamp: boolean, hits: Hit[]) {
  const T = tune(b), A = T.air, f = w.floor(b.x, b.y)
  if (b.airborne) {
    b.vz -= A.gravity * DT; b.z += b.vz * DT
    if (b.z <= f) {
      const force = Math.max(0, -b.vz); b.z = f; b.airborne = false; b.vz = 0
      b.squashRate += force * T.spring.land; if (b.free > 0.35) { b.leanRate += (b.lean < 0 ? -1 : 1) * 13; b.vf *= 0.72; b.vs += (b.lean < 0 ? 1 : -1) * 3 }   // no hands: the bars go their own way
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
  const T = tune(b), S = T.spring
  b.squashRate += (-S.stiff * b.squash - S.damp * b.squashRate + Math.abs(b.accel) * S.throttle * 0.1) * DT
  b.squash = clamp(b.squash + b.squashRate * DT, -S.max, S.max)
  const want = b.airborne ? clamp(b.vz * 0.05, -0.35, 0.35) : clamp(b.accel * 0.011, -0.2, 0.14)
  b.pitch += (want - b.pitch) * DT / 0.09
}

/** Sets a wedged bike or car on open ground close by, facing the freest way that is not far off its own. */
function release(b: Bike, w: World) {
  if (b.car) {
    let best: { score: number; x: number; y: number; heading: number } | null = null
    for (let r = 0; r < 6 && !best; r += 0.25) for (let k = 0; k < (r ? 16 : 1); k++) { const x = b.x + r * Math.cos(k * Math.PI / 8), y = b.y + r * Math.sin(k * Math.PI / 8); for (let j = -8; j < 8; j++) { const a = j * Math.PI / 8, h = b.heading + a; let q = 0; while (q < 10 && !clash(b, w, x - Math.sin(h) * q, y + Math.cos(h) * q, h)) q += 0.5; const score = q - Math.abs(a) * 1.2; if (q > 1 && score > (best?.score ?? -Infinity)) best = { score, x, y, heading: h } } }
    if (best) { Object.assign(b, spawn(w, best.x, best.y, best.heading, true)); return }
  }
  let x = b.x, y = b.y
  search: for (let r = 0.25; r < 6; r += 0.25) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, u = b.x + r * Math.cos(a), v = b.y + r * Math.sin(a); if (!w.blocked(u, v, 0.8) && !w.blocked(u, v, 0.4)) { x = u; y = v; break search } }
  let heading = b.heading, best = -Infinity
  for (let k = -8; k < 8; k++) { const a = k * Math.PI / 8; let r = 0; while (r < 10 && !w.blocked(x - Math.sin(b.heading + a) * r, y + Math.cos(b.heading + a) * r, 0.5)) r += 0.5; const score = r - Math.abs(a) * 1.2; if (score > best) { best = score; heading = b.heading + a } }
  Object.assign(b, spawn(w, x, y, heading, b.car))
}

/** One step of 1/120 s. Returns what happened, for sound and effects. */
export function step(b: Bike, c: Controls, w: World, loose?: Loose): Hit[] {
  const T = tune(b)
  const hits: Hit[] = [], x0 = b.x, y0 = b.y, f0 = w.floor(b.x, b.y), ramp0 = w.rampAt(b.x, b.y) > 0
  b.hitLeft = Math.max(0, b.hitLeft - DT)
  if (b.thrown > 0) {
    b.thrown = Math.max(0, b.thrown - DT)
    const v = Math.hypot(b.vf, b.vs), k = v > 0 ? Math.max(0, v - T.crash.slideDrag * DT) / v : 0
    b.vf *= k; b.vs *= k; b.lean += (1.45 * (b.lean < 0 ? -1 : 1) - b.lean) * DT / 0.08
    const quiet: Hit[] = []; move(b, w, 0, quiet); loose?.collide(b); height(b, w, f0, ramp0, quiet); suspension(b)
    if (b.thrown === 0) { Object.assign(b, spawn(w, b.x, b.y, b.crashHeading, b.car)); hits.push({ kind: 'recover', force: 0, x: b.x, y: b.y, nx: 0, ny: 0 }) }
    return hits
  }
  const paved = w.paved(b.x, b.y); b.free = clamp(b.free + (b.airborne && c.slide && !b.car ? DT / 0.13 : -DT / 0.16), 0, 1)
  if (!b.airborne) drive(b, c, paved, hits); else b.accel *= 0.95
  turn(b, c, w, paved)
  move(b, w, c.steer, hits)
  if (loose) hits.push(...loose.collide(b))
  height(b, w, f0, ramp0, hits)
  suspension(b)
  b.stuck = c.throttle && !b.airborne && Math.hypot(b.x - x0, b.y - y0) < 0.8 * DT ? b.stuck + DT : Math.max(0, b.stuck - DT)
  if (b.stuck > T.wall.free) { release(b, w); hits.push({ kind: 'recover', force: 0, x: b.x, y: b.y, nx: 0, ny: 0 }) }
  const g = T.gears.at, lo = b.gear > 1 ? g[b.gear - 2] : 0, hi = g[b.gear - 1] ?? T.drive.top
  b.rpm = clamp((Math.abs(b.vf) - lo) / (hi - lo), 0, 1)
  return hits
}
