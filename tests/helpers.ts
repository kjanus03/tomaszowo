import { World, GRID } from '../src/world'

/** Flat test world; callbacks choose what is blocked, paved, raised (metres) and how high the ground is. */
export function makeWorld(o: { blocked?: (x: number, y: number) => boolean; paved?: (x: number, y: number) => boolean; lift?: (x: number, y: number) => number; ground?: (x: number, y: number) => number; ramps?: { x: number; y: number; heading: number; w: number; l: number; h: number }[] } = {}) {
  const mask = new Uint8Array(GRID.rows * GRID.cols), lift = new Uint8Array(GRID.rows * GRID.cols), h = new Float32Array(GRID.hRows * GRID.hCols)
  if (o.blocked || o.paved || o.lift) for (let i = 0; i < GRID.rows; i++) for (let j = 0; j < GRID.cols; j++) {
    const x = (j + 0.5) * 0.25 - 500, y = 550 - (i + 0.5) * 0.25, k = i * GRID.cols + j
    mask[k] = (o.blocked?.(x, y) ? 1 : 0) | (o.paved?.(x, y) ? 2 : 0); lift[k] = Math.round((o.lift?.(x, y) ?? 0) * 100)
  }
  if (o.ground) for (let i = 0; i < GRID.hRows; i++) for (let j = 0; j < GRID.hCols; j++) h[i * GRID.hCols + j] = o.ground(j * 2.5 - 500, i * 2.5 - 410)
  return new World(h, mask, lift, o.ramps ?? [])
}
export const road = () => makeWorld({ paved: () => true })
