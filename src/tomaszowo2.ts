/** Tomaszowo 2: Osiedle Słoneczne with pools in the gardens, an arch over the road, the building site on plot 3 and a detective in a hedge. Rules only. */
import { clamp } from './frame'
import type { World } from './world'

export interface EstatePlan {
  gate: { x: number; y: number; heading: number; span: number }
  /** `a`: the long side, in radians from east; `half`: half the long and the short side */
  site: { x: number; y: number; a: number; half: [number, number] }
  pools: [number, number][]
  hedge: { from: [number, number]; to: [number, number] }
  szelma: { x: number; y: number; heading: number }
  cut: number[][]
}
/** `look`: the head, turned from the body; `lowered`: 0 with the binoculars at his eyes, 1 with them on his chest */
export interface Detective { x: number; y: number; z: number; heading: number; rest: number; look: number; lowered: number }

/** Half the water of a pool, along and across. The white edge adds 0.4. */
export const POOL = { u: 4.5, v: 2.3 }
/** On the plot, u along the long side, v away from the road (the road is at v = -half). */
export const SITE = {
  slab: [-9.6, -2.2, 3.2, 7] as const,   // u0, v0, u1, v1: the floor of the villa, walls on it
  door: 2.6,                              // half the gap in the fence by the road
  pits: [[7.6, 5.5], [7.6, 2.1], [7.6, -1.3]] as const,   // three pools to be, dug and shuttered, half 2.6 x 1.25
  skip: [5.8, -5.7] as const, mixer: [-6.2, -5] as const, pallets: [[-8.8, -5.4], [-8.8, -3.6], [3.6, -4.2]] as const,
  board: [-4.7, -7.55] as const, sand: [9.2, -5.6] as const,
}
const SEES = 13, NECK = 1.1, TURN = 1.6, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export class Estate {
  readonly szelma: Detective
  constructor(readonly plan: EstatePlan, w: World) {
    const S = plan.site, [hu, hv] = S.half, box = (at: (u: number, v: number) => [number, number], u0: number, v0: number, u1: number, v1: number, r = 0.25) => { for (let u = u0; u <= u1 + 1e-6; u += 0.25) for (let v = v0; v <= v1 + 1e-6; v += 0.25) w.block(...at(u, v), r) }
    const line = (a: [number, number], b: [number, number], r: number) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15); for (let k = 0; k <= n; k++) w.block(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, r) }
    for (const [x, y] of plan.pools) box((u, v) => this.pool(x, y, u, v), -POOL.u - 0.4, -POOL.v - 0.4, POOL.u + 0.4, POOL.v + 0.4)
    const s = (u: number, v: number) => this.site(u, v)
    line(s(-hu, -hv), s(-SITE.door, -hv), 0.26); line(s(SITE.door, -hv), s(hu, -hv), 0.26); line(s(hu, -hv), s(hu, hv), 0.26); line(s(hu, hv), s(-hu, hv), 0.26); line(s(-hu, hv), s(-hu, -hv), 0.26)
    box(s, ...SITE.slab); for (const [u, v] of SITE.pits) box(s, u - 2.6, v - 1.25, u + 2.6, v + 1.25)
    box(s, SITE.skip[0] - 1.9, SITE.skip[1] - 1, SITE.skip[0] + 1.9, SITE.skip[1] + 1); w.block(...s(...SITE.mixer), 0.8); for (const [u, v] of SITE.pallets) w.block(...s(u, v), 0.6); w.block(...s(...SITE.sand), 1.2)
    for (const k of [-1.1, 1.1]) w.block(...s(SITE.board[0] + k, SITE.board[1]), 0.12)
    const G = plan.gate, c = Math.cos(G.heading), n = Math.sin(G.heading); for (const k of [-1, 1]) w.block(G.x + k * c * G.span / 2, G.y + k * n * G.span / 2, 0.7)
    line(plan.hedge.from, plan.hedge.to, 0.45)
    const z = plan.szelma; w.block(z.x, z.y, 0.35); this.szelma = { ...z, z: w.ground(z.x, z.y), rest: z.heading, look: 0, lowered: 0 }
  }
  /** A point on the plot, from u along it and v away from the road. */
  site(u: number, v: number): [number, number] { const S = this.plan.site, c = Math.cos(S.a), s = Math.sin(S.a); return [S.x + u * c - v * s, S.y + u * s + v * c] }
  /** A point by the pool at x, y, along the same way as the plot. */
  pool(x: number, y: number, u: number, v: number): [number, number] { const a = this.plan.site.a, c = Math.cos(a), s = Math.sin(a); return [x + u * c - v * s, y + u * s + v * c] }

  /** Szelma keeps his eyes on plot 3 until somebody comes close; then the binoculars come down and he watches them instead. */
  step(b: { x: number; y: number }, dt: number) {
    const z = this.szelma, dx = b.x - z.x, dy = b.y - z.y, near = Math.hypot(dx, dy) < SEES, to = Math.atan2(-dx, dy)
    z.lowered = clamp(z.lowered + (near ? dt : -dt) / 0.5, 0, 1)
    const want = near ? wrap(to - z.rest) : 0, body = clamp(want, -0.8, 0.8), head = clamp(want - body, -NECK, NECK)
    z.heading += clamp(wrap(z.rest + body - z.heading), -TURN * dt, TURN * dt); z.look += (wrap(z.rest + body + head - z.heading) - z.look) * (1 - Math.exp(-dt / 0.15))
  }
}
