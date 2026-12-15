/** Somebody stands in front of the cross by the church. Rules only. */
import type { Bike } from './bike'
import { clamp, smooth } from './frame'

const FELT = 32, FULL = 6, TOUCH = 2.5, AWAY = 45

export class Dark {
  /** 0 nothing, 1 right next to him */
  aura = 0
  here = true
  /** turn of the head, radians, left positive */
  look = 0
  private hit = false
  constructor(readonly at: { x: number; y: number; z: number; heading: number }) {}

  /** A bottle has reached him. */
  struck(x: number, y: number, z: number) { if (!this.here || this.hit || Math.hypot(x - this.at.x, y - this.at.y) > 0.5 || z > this.at.z + 2) return false; this.hit = true; return true }

  step(b: Bike, dt: number): 'vanish' | 'return' | null {
    const dx = b.x - this.at.x, dy = b.y - this.at.y, d = Math.hypot(dx, dy), want = this.here ? smooth(FELT, FULL, d) : 0
    this.aura += (want - this.aura) * (1 - Math.exp(-dt / 0.7)); if (want === 0 && this.aura < 0.001) this.aura = 0
    const a = Math.atan2(-dx, dy) - this.at.heading; this.look += (clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.2, 1.2) - this.look) * (1 - Math.exp(-dt / 0.5))
    if (this.here && (this.hit || d < TOUCH)) { this.here = this.hit = false; return 'vanish' }
    if (!this.here && d > AWAY) { this.here = true; return 'return' }
    return null
  }
}
