/** Kamil's watch: on his wrist, in the wrong hand, through the air, in the grass. Its rules and its shape. */
import { Builder } from './shapes'

/** how fast it leaves the hand: along the ground and up, m/s */
const FAR = 13.5, UP = 7.2, G = 9.81
export class Watch {
  where: 'none' | 'worn' | 'wrist' | 'hand' | 'air' | 'grass' | 'laid' = 'none'
  /** the red hand moves */ runs = false
  x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0; spin = 0
  private flash = 0; private due = 0
  wear() { this.where = 'wrist'; this.spin = 0 }
  take() { this.where = 'hand' }
  /** Domel has put it on himself. */
  put() { this.where = 'worn'; this.spin = 0 }
  drop() { this.where = 'none' }
  /** On the ground, the dial up, for everybody to see. */
  lay(x: number, y: number, z: number) { this.where = 'laid'; this.x = x; this.y = y; this.z = z }
  /** Thrown toward (nx, ny), from where it is now. */
  hurl(nx: number, ny: number) { this.where = 'air'; this.vx = nx * FAR; this.vy = ny * FAR; this.vz = UP; this.flash = 0; this.due = 0 }
  /** Thrown so that it is at that point after `secs` seconds. */
  aim(x: number, y: number, z: number, secs: number) { this.where = 'air'; this.vx = (x - this.x) / secs; this.vy = (y - this.y) / secs; this.vz = (z - this.z) / secs + G * secs / 2; this.flash = 0; this.due = secs }
  /** Its glass catches the light once in every half turn. */
  step(dt: number, ground: (x: number, y: number) => number): 'glint' | 'lost' | 'hit' | null {
    if (this.where !== 'air') return null
    this.vz -= G * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.spin += 15 * dt
    if (this.due > 0 && (this.due -= dt) <= 0) { this.due = 0; this.vx *= -0.12; this.vy *= -0.12; this.vz = 2.4; return 'hit' }
    if (this.z <= ground(this.x, this.y) + 0.05) { this.where = 'grass'; return 'lost' }
    const k = Math.floor(this.spin / Math.PI); if (k > this.flash) { this.flash = k; return 'glint' } return null
  }
}

/** The red hand, from the middle of the dial toward z. */
export function secondsGeometry() { return new Builder().box([0, 0, 0.007], [0.0007, 0.0004, 0.0115], [226, 40, 30], [0, 0, 0, 0]).box([0, 0, 0], [0.0018, 0.0006, 0.0018], [226, 40, 30], [0, 0, 0, 0]).build() }
/** A gold case on a gold bracelet, with a dial that glows in the dark, that is closed round z, the face toward y. A little bigger than life: it has to be seen. */
export function watchGeometry() {
  const b = new Builder(), R = 0.047, steel = [255, 214, 120], strap = [236, 190, 96]
  for (let k = 0; k < 14; k++) { const p = (i: number, z: number) => { const a = Math.PI / 2 + 0.42 + i / 14 * (2 * Math.PI - 0.84); return [Math.cos(a) * R, Math.sin(a) * R, z] }; b.quad([p(k, -0.014), p(k + 1, -0.014), p(k + 1, 0.014), p(k, 0.014)], strap, [0, 1.4, -1, 0]).quad([p(k + 1, -0.014), p(k, -0.014), p(k, 0.014), p(k + 1, 0.014)], strap, [0, 1.4, -1, 0]) }
  b.tube([0, R - 0.006, 0], [0, R + 0.008, 0], 0.029, 0.029, steel, [0, 1.6, -1, 0], 20).tube([0, R + 0.008, 0], [0, R + 0.0095, 0], 0.025, 0.025, [120, 255, 214], [10, 0.4, 0, 0], 20)
  b.box([0, R + 0.0102, 0.006], [0.0012, 0.0006, 0.007], [20, 20, 24], [0, 0, 0, 0]).box([0.005, R + 0.0102, 0], [0.006, 0.0006, 0.0012], [20, 20, 24], [0, 0, 0, 0]).box([0.027, R + 0.001, 0], [0.004, 0.003, 0.003], steel, [0, 1.6, -1, 0])
  return b.build()
}
