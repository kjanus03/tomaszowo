import type { Ramp } from './frame'

export const BOUNDS = { x0: -500, x1: 700, y0: -410, y1: 550 }
/** Mask and lift: 0.25 m cells, row 0 = north. Heights: 2.5 m points, row 0 = south. */
export const GRID = { rows: 3840, cols: 4800, cell: 0.25, hRows: 385, hCols: 481, step: 2.5 }
const BLOCKED = 1, PAVED = 2

/** Something round that can be ridden on: `h` is its height above the ground at a place. */
export interface Hull { x: number; y: number; r: number; h(x: number, y: number): number }

/** A flat roof with chimneys, high over everything else. `boxes`: from, to along the run and across it; `ramp`: where the planks begin. */
export interface RoofPlan { x: number; y: number; heading: number; half: [number, number]; z: number; boxes: [number, number, number, number][]; ramp: { at: number; side: number; l: number; w: number; h: number } }
export class Deck {
  readonly heading: number; readonly z: number; private s: number; private c: number
  constructor(readonly plan: RoofPlan) { this.heading = plan.heading; this.z = plan.z; this.s = Math.sin(plan.heading); this.c = Math.cos(plan.heading) }
  /** The place `along` metres from the middle in the direction of the run and `side` metres to its right. */
  at(along: number, side: number): [number, number] { return [this.plan.x - this.s * along + this.c * side, this.plan.y + this.c * along + this.s * side] }
  local(x: number, y: number): [number, number] { const dx = x - this.plan.x, dy = y - this.plan.y; return [-this.s * dx + this.c * dy, this.c * dx + this.s * dy] }
  on(x: number, y: number) { const [a, b] = this.local(x, y), [l, w] = this.plan.half; return Math.abs(a) <= l && Math.abs(b) <= w }
  chimney(x: number, y: number) { const [a, b] = this.local(x, y); return this.plan.boxes.some(q => a > q[0] && a < q[1] && b > q[2] && b < q[3]) }
  ramp(x: number, y: number) { const [a, b] = this.local(x, y), r = this.plan.ramp, k = (a - r.at) / r.l; return k > 0 && k <= 1.02 && Math.abs(b - r.side) <= r.w / 2 ? Math.min(1, k) * r.h : 0 }
  /** Over the edge, and there is no way back. */
  fell(b: { x: number; y: number; z: number }) { return b.z < this.z - 3.5 }
}
/** Raises the ground by a round hill and returns what takes it away again. */
export function mound(h: Float32Array, m: { x: number; y: number; r: number; h: number }) {
  const was: [number, number][] = [], j0 = Math.max(0, Math.floor((m.x - m.r - BOUNDS.x0) / GRID.step)), j1 = Math.min(GRID.hCols - 1, Math.ceil((m.x + m.r - BOUNDS.x0) / GRID.step)), i0 = Math.max(0, Math.floor((m.y - m.r - BOUNDS.y0) / GRID.step)), i1 = Math.min(GRID.hRows - 1, Math.ceil((m.y + m.r - BOUNDS.y0) / GRID.step))
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = Math.max(0, 1 - Math.hypot(BOUNDS.x0 + j * GRID.step - m.x, BOUNDS.y0 + i * GRID.step - m.y) / m.r), n = i * GRID.hCols + j; if (k > 0) { was.push([n, h[n]]); h[n] += m.h * k * k * (3 - 2 * k) } }
  return () => { for (const [n, z] of was) h[n] = z }
}

export class World {
  readonly hulls: Hull[] = []
  /** while somebody is on a roof, only the roof is there */
  deck: Deck | null = null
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
    if (this.deck) return this.deck.on(x, y) ? this.deck.ramp(x, y) : 0
    let best = 0
    for (const r of this.ramps) {
      const dx = x - r.x, dy = y - r.y, s = Math.sin(r.heading), c = Math.cos(r.heading), along = -s * dx + c * dy, across = c * dx + s * dy
      if (Math.abs(along) <= r.l / 2 && Math.abs(across) <= r.w / 2) best = Math.max(best, (along / r.l + 0.5) * r.h)
    }
    for (const q of this.hulls) if (Math.abs(x - q.x) < q.r && Math.abs(y - q.y) < q.r) best = Math.max(best, q.h(x, y))
    return best
  }

  /** Ground with kerbs, speed bumps and ramps. */
  floor(x: number, y: number) { if (this.deck) return this.deck.on(x, y) ? this.deck.z + this.deck.ramp(x, y) : this.ground(x, y); const k = this.cell(x, y); return this.ground(x, y) + (k < 0 ? 0 : this.lift[k] / 100) + this.rampAt(x, y) }

  /** Makes a round spot solid, for things that only the game puts there. Returns the cells that were free before. */
  block(x: number, y: number, r: number) { const n = Math.ceil(r / GRID.cell), taken: number[] = []; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const k = this.cell(x + b * GRID.cell, y + a * GRID.cell); if (k >= 0 && Math.hypot(a, b) * GRID.cell <= r && !(this.mask[k] & BLOCKED)) { this.mask[k] |= BLOCKED; taken.push(k) } } return taken }
  /** Takes back what `block` did. */
  unblock(cells: number[]) { for (const k of cells) this.mask[k] &= ~BLOCKED }

  /** Adds a low round step of `h` metres. */
  raise(x: number, y: number, r: number, h: number) { const n = Math.ceil(r / GRID.cell); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const k = this.cell(x + b * GRID.cell, y + a * GRID.cell); if (k >= 0 && Math.hypot(a, b) * GRID.cell <= r) this.lift[k] = Math.max(this.lift[k], Math.round(h * 100)) } }

  solid(x: number, y: number) { if (this.deck) return this.deck.chimney(x, y); const k = this.cell(x, y); return k < 0 || !this.inside(x, y) || (this.mask[k] & BLOCKED) > 0 }

  blocked(x: number, y: number, r = 0.35) {
    if (this.solid(x, y)) return true
    for (let k = 0; k < 8; k++) if (this.solid(x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4))) return true
    return false
  }

  paved(x: number, y: number) { if (this.deck) return true; const k = this.cell(x, y); return k >= 0 && (this.mask[k] & PAVED) > 0 || this.rampAt(x, y) > 0 }

  /** Unit vector from the nearest obstacle mass towards free space. */
  normal(x: number, y: number): [number, number] {
    let nx = 0, ny = 0
    for (const r of [0.3, 0.6, 0.9, 1.2]) for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, c = Math.cos(a), s = Math.sin(a); if (this.solid(x + r * c, y + r * s)) { nx -= c; ny -= s } }
    const l = Math.hypot(nx, ny)
    return l < 1e-6 ? [0, 0] : [nx / l, ny / l]
  }
}
