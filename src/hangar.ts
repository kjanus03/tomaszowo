/** The warehouse by the airfield where the bad end happens: an old arched hall, a yard with palms in tubs, a burning barrel, a yellow van. Rules only. */
import { VAN } from './ciuchex'
import type { World } from './world'

/** `a`: along the runway, in radians from east */
/** `road`: the way the yellow van takes from Tomaszowo 2. */
export interface HangarPlan { road?: [number, number][]; x: number; y: number; a: number }
/** On the yard, u along the runway and v to the north (the runway is at -v). The hall: middle, radius of the arch, half its length along v; its door faces the yard. */
export const YARD = {
  hall: { u: -5, v: 7, r: 5.5, half: 6 },
  boss: [9, -3] as [number, number], lizard: [10.9, -2.3] as [number, number], stop: [9, -11] as [number, number], barrel: [6.6, -4.4] as [number, number],
  van: [-6, -7.5] as [number, number], palms: [[7.2, 0.4], [11.8, 1.6], [3.6, -0.6], [14, -1.4]] as [number, number][],
}
export interface Spot { x: number; y: number; z: number; heading: number }

export class Warehouse {
  readonly boss: Spot; readonly lizard: Spot; readonly stop: Spot; readonly van: Spot
  constructor(readonly plan: HangarPlan, w: World) {
    const { hall } = YARD, fill = (u0: number, v0: number, u1: number, v1: number) => { for (let u = u0; u <= u1 + 1e-6; u += 0.25) for (let v = v0; v <= v1 + 1e-6; v += 0.25) w.block(...this.at(u, v), 0.25) }
    fill(hall.u - hall.r, hall.v - hall.half, hall.u + hall.r, hall.v + hall.half)
    const spot = ([u, v]: [number, number], heading: number): Spot => { const [x, y] = this.at(u, v); return { x, y, z: w.ground(x, y), heading } }
    this.boss = spot(YARD.boss, plan.a + Math.PI); this.lizard = spot(YARD.lizard, plan.a + Math.PI - 0.35); this.stop = spot(YARD.stop, plan.a); this.van = spot(YARD.van, plan.a - Math.PI / 2)
    for (const p of [this.boss, this.lizard]) w.block(p.x, p.y, 0.35)
    w.block(...this.at(...YARD.barrel), 0.45); for (const p of YARD.palms) w.block(...this.at(...p), 0.5)
    fill(YARD.van[0] - VAN.L, YARD.van[1] - VAN.W, YARD.van[0] + VAN.L, YARD.van[1] + VAN.W)
  }
  at(u: number, v: number): [number, number] { const { x, y, a } = this.plan, c = Math.cos(a), s = Math.sin(a); return [x + u * c - v * s, y + u * s + v * c] }
}
