/** Wzgórze Kammlera: a bare top with a small fire, a dark forest round it, and among the first trees three machines that make the noise, each with somebody else's name on it.
 *  At first there are only the voices and the fog; a machine is known when somebody has come close to it. Domel switches them off. Rules only. */
import { rng } from './textures'

export type Device = 'smoke' | 'chain' | 'horns'
export interface Machine { kind: Device; x: number; y: number; on: boolean; /** he has come close enough to see what it is */ seen: boolean }
/** From the top of the hill: where each of them stands. */
export const PLACES: Record<Device, [number, number]> = { smoke: [-16.5, 5.5], chain: [9.5, 15.5], horns: [5.5, -18.5] }
const REACH = 2.4, SPOT = 8, /** s without a find until he hears where the next one is */ LOST = 20
/** Where the forest begins, where it ends, and how many trees stand there. */
export const GROVE = { from: 15.5, to: 58, n: 230 }
export interface Pine { x: number; y: number; h: number; r: number; base: number; species: number }
/** The forest: thick at the edge of the top, open where the camera comes in from the south-west and where the balloon stands. Points from the top of the hill. */
export function grove(seed = 5): Pine[] {
  const r = rng(seed), out: Pine[] = []; for (let tries = 0; out.length < GROVE.n && tries < 9000; tries++) {
    const a = r() * 6.2832, d = GROVE.from + (GROVE.to - GROVE.from) * r() ** 1.5, x = Math.cos(a) * d, y = Math.sin(a) * d, h = 11 + 9 * r(), along = -(x * 0.62 + y * 0.785), off = Math.abs(x * 0.785 - y * 0.62)
    if (along > 0 && off < 5.5 && d < 40 || Math.hypot(x - 12.5, y + 3) < 9.5 || Object.values(PLACES).some(p => Math.hypot(p[0] - x, p[1] - y) < 2.6) || out.some(q => Math.hypot(q.x - x, q.y - y) < 2.1)) continue
    const spruce = r() < 0.72; out.push({ x, y, h, r: spruce ? 1.7 + 1.1 * r() : 1.9 + r(), base: spruce ? 0.05 + 0.08 * r() : 0.45 + 0.2 * r(), species: spruce ? 3 : 1 })
  }
  return out
}
export class Machines {
  readonly list: Machine[]
  constructor(x: number, y: number) { this.list = (Object.keys(PLACES) as Device[]).map(kind => ({ kind, x: x + PLACES[kind][0], y: y + PLACES[kind][1], on: true, seen: false })) }
  get left() { return this.list.filter(m => m.on).length }
  running(kind: Device) { return !!this.list.find(m => m.kind === kind)?.on }
  /** s since something was found or switched off */ private lost = 0
  /** He walks about. The one that has just come out of the dark, or null. */
  search(x: number, y: number, dt: number): Machine | null { this.lost += dt; const m = this.list.find(m => m.on && !m.seen && Math.hypot(m.x - x, m.y - y) < SPOT); if (!m) return null; m.seen = true; this.lost = 0; return m }
  /** Where to go: the nearest one that is known; the nearest at all when he has looked for too long. */
  hint(x: number, y: number): Machine | null { const near = (l: Machine[]) => l.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] ?? null, on = this.list.filter(m => m.on); return near(on.filter(m => m.seen)) ?? (this.lost > LOST ? near(on) : null) }
  /** The one he can switch off from here. */
  reach(x: number, y: number): Machine | null { return this.list.find(m => m.on && Math.hypot(m.x - x, m.y - y) < REACH) ?? null }
  off(x: number, y: number): Device | null { const m = this.reach(x, y); if (!m) return null; m.on = false; m.seen = true; this.lost = 0; return m.kind }
}
