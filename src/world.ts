import type { Ramp } from './frame'

export const BOUNDS = { x0: -500, x1: 700, y0: -410, y1: 550 }
/** Mask and lift: 0.25 m cells, row 0 = north. Heights: 2.5 m points, row 0 = south. */
export const GRID = { rows: 3840, cols: 4800, cell: 0.25, hRows: 385, hCols: 481, step: 2.5 }
const BLOCKED = 1, PAVED = 2

/** Something round that can be ridden on: `h` is its height above the ground at a place. */
export interface Hull { x: number; y: number; r: number; h(x: number, y: number): number }

export class World {
  readonly hulls: Hull[] = []
  constructor(readonly h: Float32Array, private mask: Uint8Array, private lift: Uint8Array, readonly ramps: Ramp[] = []) {}

  private cell(x: number, y: number) {
    const i = Math.floor((BOUNDS.y1 - y) / GRID.cell), j = Math.floor((x - BOUNDS.x0) / GRID.cell)
    return i < 0 || j < 0 || i >= GRID.rows || j >= GRID.cols ? -1 : i * GRID.cols + j
  }

  inside(x: number, y: number) { return x > BOUNDS.x0 + 1 && x < BOUNDS.x1 - 1 && y > BOUNDS.y0 + 1 && y < BOUNDS.y1 - 1 }

  /** Same two triangles per cell as the drawn terrain, so wheels neither sink nor float. */
  ground(x: number, y: number) {
    const u = (x - BOUNDS.x0) / GRID.step, v = (y - BOUNDS.y0) / GRID.step
    const j = Math.min(GRID.hCols - 2, Math.max(0, Math.floor(u))), i = Math.min(GRID.hRows - 2, Math.max(0, Math.floor(v)))
    const b = Math.min(1, Math.max(0, u - j)), a = Math.min(1, Math.max(0, v - i)), k = i * GRID.hCols + j, h = this.h
    const p = h[k], q = h[k + 1], r = h[k + GRID.hCols], t = h[k + GRID.hCols + 1]
    return b >= a ? p + (q - p) * b + (t - q) * a : p + (t - r) * b + (r - p) * a
  }

  /** Height of a ramp or hull above the ground, 0 when not on one. */
  rampAt(x: number, y: number) {
    let best = 0
    for (const r of this.ramps) {
      const dx = x - r.x, dy = y - r.y, s = Math.sin(r.heading), c = Math.cos(r.heading), along = -s * dx + c * dy, across = c * dx + s * dy
      if (Math.abs(along) <= r.l / 2 && Math.abs(across) <= r.w / 2) best = Math.max(best, (along / r.l + 0.5) * r.h)
    }
    for (const q of this.hulls) if (Math.abs(x - q.x) < q.r && Math.abs(y - q.y) < q.r) best = Math.max(best, q.h(x, y))
    return best
  }

  /** Ground with kerbs, speed bumps and ramps. */
  floor(x: number, y: number) { const k = this.cell(x, y); return this.ground(x, y) + (k < 0 ? 0 : this.lift[k] / 100) + this.rampAt(x, y) }

  /** Makes a round spot solid, for things that only the game puts there. Returns the cells that were free before. */
  block(x: number, y: number, r: number) { const n = Math.ceil(r / GRID.cell), taken: number[] = []; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const k = this.cell(x + b * GRID.cell, y + a * GRID.cell); if (k >= 0 && Math.hypot(a, b) * GRID.cell <= r && !(this.mask[k] & BLOCKED)) { this.mask[k] |= BLOCKED; taken.push(k) } } return taken }
  /** Takes back what `block` did. */
  unblock(cells: number[]) { for (const k of cells) this.mask[k] &= ~BLOCKED }

  /** Adds a low round step of `h` metres. */
  raise(x: number, y: number, r: number, h: number) { const n = Math.ceil(r / GRID.cell); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const k = this.cell(x + b * GRID.cell, y + a * GRID.cell); if (k >= 0 && Math.hypot(a, b) * GRID.cell <= r) this.lift[k] = Math.max(this.lift[k], Math.round(h * 100)) } }

  solid(x: number, y: number) { const k = this.cell(x, y); return k < 0 || !this.inside(x, y) || (this.mask[k] & BLOCKED) > 0 }

  blocked(x: number, y: number, r = 0.35) {
    if (this.solid(x, y)) return true
    for (let k = 0; k < 8; k++) if (this.solid(x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4))) return true
    return false
  }

  paved(x: number, y: number) { const k = this.cell(x, y); return k >= 0 && (this.mask[k] & PAVED) > 0 || this.rampAt(x, y) > 0 }

  /** Unit vector from the nearest obstacle mass towards free space. */
  normal(x: number, y: number): [number, number] {
    let nx = 0, ny = 0
    for (const r of [0.3, 0.6, 0.9, 1.2]) for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, c = Math.cos(a), s = Math.sin(a); if (this.solid(x + r * c, y + r * s)) { nx -= c; ny -= s } }
    const l = Math.hypot(nx, ny)
    return l < 1e-6 ? [0, 0] : [nx / l, ny / l]
  }
}
