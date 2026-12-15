/** Where the bike stands on the landing screen, and the flight from there into the chase view. */
import type { Bike } from './bike'
import type { View } from './camera'
import { clamp, lerp } from './frame'

/** `side`: 1 looks over the left front of the bike, -1 over the right. The ride starts where the bike stands. */
export interface Place { x: number; y: number; heading: number; side: number }
export const PLACES: Place[] = [
  { x: -150, y: 47, heading: -2.5, side: 1 },
  { x: 55.5, y: -57, heading: -2.83, side: -1 },
  { x: -97, y: 147.5, heading: 1.89, side: -1 },
  { x: 298.5, y: 114, heading: 0.31, side: 1 },
]
type At = Pick<Bike, 'x' | 'y' | 'z' | 'heading'>

/** `t`: seconds since the last cut; the camera drifts slowly. `aspect`: the bike moves right when there is room for text on the left. */
export function showroom(b: At, t: number, p: Place, aspect: number): View {
  const wide = clamp((aspect - 0.9) / 0.6, 0, 1), a = b.heading + p.side * (0.5 + 0.022 * t), r = lerp(5.6, 3.9, wide) - 0.035 * t, s = -Math.sin(a), c = Math.cos(a)
  const left = (p.side > 0 ? 1.34 : 1.12) * wide   // seen from the camera, which looks along (-s, -c)
  return { pos: [b.x + s * r, b.y + c * r, b.z + 0.8 + 0.01 * t], look: [b.x + c * left, b.y - s * left, b.z + lerp(0.45, 1.02, wide)], fov: 42, roll: -0.035 * p.side }
}

type Solid = (x: number, y: number) => boolean
const around = (b: At, v: View) => { const x = v.pos[0] - b.x, y = v.pos[1] - b.y; return { a: Math.atan2(y, x), r: Math.hypot(x, y) } }
/** Angle to swing through: the short way, or the long way when `way` is -1. */
function turn(b: At, from: View, to: View, way: number) { const d = around(b, to).a - around(b, from).a, short = Math.atan2(Math.sin(d), Math.cos(d)); return way > 0 ? short : short - Math.sign(short || 1) * Math.PI * 2 }
/** Free distance from the bike in one direction, up to `most`. */
function clear(b: At, a: number, most: number, solid: Solid) { for (let r = 0.6; r <= most + 0.5; r += 0.2) if (solid(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r)) return Math.max(0.5, r - 0.5); return most }

/** Which way round has more room: 1 the short way, -1 the long way. */
export function open(b: At, from: View, to: View, solid: Solid): 1 | -1 {
  const room = (way: number) => { const a = around(b, from).a, t = turn(b, from, to, way); let least = Infinity; for (let k = 0.1; k < 1; k += 0.1) least = Math.min(least, clear(b, a + t * k, 4.5, solid)); return least }
  return room(1) >= 3 || room(1) >= room(-1) ? 1 : -1
}

/** Both views are taken around the bike, so the camera swings past it and never through it. `k` 0 to 1. */
export function flight(b: At, from: View, to: View, k: number, way = 1, solid: Solid = () => false): View {
  const f = around(b, from), g = around(b, to), a = f.a + turn(b, from, to, way) * k, r = clear(b, a, lerp(f.r, g.r, k) + Math.sin(Math.PI * k) * 0.8, solid), mix = (p: number[], q: number[]) => p.map((x, i) => lerp(x, q[i], k)) as [number, number, number]
  return { pos: [b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, lerp(from.pos[2], to.pos[2], k)], look: mix(from.look, to.look), fov: lerp(from.fov, to.fov, k), roll: lerp(from.roll, to.roll, k) }
}
