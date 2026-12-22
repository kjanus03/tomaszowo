import type { Bike } from './bike'
import { clamp, lerp } from './frame'
import { CAR, TUNE } from './tune'
import type { World } from './world'

const T = TUNE.camera, C = CAR.camera
export interface View { pos: [number, number, number]; look: [number, number, number]; fov: number; roll: number }

/** Chase camera with its own weight: lags behind turns, drops and widens with speed, shakes on hits. */
export class ChaseCamera {
  trauma = 0
  /** 0 to 1: the soda works, everything rushes */
  rush = 0
  private ready = false
  private heading = 0; private headingRate = 0
  private z = 0; private speed = 0; private back = T.back[0]; private car = 0; private push = 0; private roll = 0; private time = 0; private dip = 0; private hurry = 0

  constructor(private o: { reduced?: boolean } = {}) {}

  snap(b: Bike) { this.car = b.car ? 1 : 0; this.heading = b.heading; this.headingRate = 0; this.z = b.z; this.ready = true }
  kick(amount: number) { this.dip = Math.max(this.dip, amount) }

  update(b: Bike, w: World, dt: number): View {
    if (!this.ready) this.snap(b)
    dt = Math.min(Math.max(dt, 0), 0.1); this.time += dt
    const v = Math.hypot(b.vf, b.vs), ease = (tc: number) => 1 - Math.exp(-dt / tc)
    this.speed += (v - this.speed) * ease(T.fovTime)
    const k = clamp(this.speed / TUNE.drive.top, 0, 1); this.car += ((b.car ? 1 : 0) - this.car) * ease(0.25); const mix = (a: number[], c: number[]) => lerp(lerp(a[0], a[1], k), lerp(c[0], c[1], k), this.car), far = lerp(T.ahead, C.ahead, this.car)

    // Critically damped, exact for any frame time. While sliding, look partly along the movement.
    const slip = v > 3 && b.vf > 0 ? Math.atan2(-b.vs, b.vf) * -0.45 : 0
    let d = this.heading - (b.heading + slip); d = Math.atan2(Math.sin(d), Math.cos(d)); this.heading = b.heading + slip + d
    const om = 2 / T.follow, e = Math.exp(-om * dt), q = (this.headingRate + om * d) * dt
    this.headingRate = (this.headingRate - om * q) * e; this.heading = b.heading + slip + (d + q) * e

    this.z += (b.z - this.z) * ease(b.airborne ? 0.22 : 0.09)
    this.push += (clamp(b.accel, -16, 11) * T.accel - this.push) * ease(0.16)
    this.roll += ((this.o.reduced ? 0 : -b.lean * (b.car ? C : T).roll * (b.thrown > 0 ? 0 : 1)) - this.roll) * ease(0.1)
    this.dip *= Math.exp(-dt / 0.12)

    const s = Math.sin(this.heading), c = Math.cos(this.heading), want = mix(T.back, C.back) + this.push + 0.35 * this.hurry
    let free = want
    for (let r = 1; r <= want + 0.4; r += 0.25) {
      const x = b.x + s * r, y = b.y - c * r
      if (w.solid(x, y) && w.solid(x + c * 0.5, y + s * 0.5) && w.solid(x - c * 0.5, y - s * 0.5)) { free = Math.max(1.2, r - 0.5); break }
    }
    this.back = free < this.back ? Math.min(this.back, lerp(this.back, free, ease(0.04))) : lerp(this.back, free, ease(0.35))
    if (free < want) this.back = Math.min(this.back, free)
    const up = mix(T.up, C.up) + (want - this.back) * lerp(0.12, 0.5, this.car) - (this.o.reduced ? 0 : this.dip)

    const ahead = far * lerp(1, clamp(this.back / want, 0, 1) ** 1.5, this.car)   // no room behind the car: from above

    this.trauma = Math.max(0, this.trauma - T.fade * dt); this.hurry += (this.rush - this.hurry) * ease(this.rush > this.hurry ? 0.12 : 0.45)
    const a = this.o.reduced ? 0 : this.trauma ** 2 + 0.035 * this.hurry, n = (p: number, f: number) => Math.sin(this.time * f + p) * 0.6 + Math.sin(this.time * f * 1.83 + p * 2.7 + 1.1) * 0.4
    const jx = a * T.shake[0] * n(1, 61), jy = a * T.shake[0] * n(2, 73), jz = a * T.shake[0] * n(3, 67)
    const x = b.x + s * this.back + c * jx, y = b.y - c * this.back + s * jx, z = Math.max(this.z + up, w.ground(b.x + s * this.back, b.y - c * this.back) + 0.5) + jz
    return {
      pos: [x, y, z], look: [b.x - s * ahead + c * jy, b.y + c * ahead + s * jy, this.z + 0.95 + jz * 0.5],
      fov: this.o.reduced ? T.fixedFov : lerp(T.fov[0], T.fov[1], k) + 11 * this.hurry, roll: this.o.reduced ? 0 : this.roll + a * T.shake[1] * n(4, 57),
    }
  }
}
