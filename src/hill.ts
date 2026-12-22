/** What makes the noise on Wzgórze Kammlera: three machines, each with somebody else's name on it. Domel switches them off. Rules only. */
export type Device = 'smoke' | 'chain' | 'horns'
export interface Machine { kind: Device; x: number; y: number; on: boolean }
/** From the top of the hill: where each of them stands. */
export const PLACES: Record<Device, [number, number]> = { smoke: [-7.5, 2.5], chain: [6.8, 6.2], horns: [2.2, -8.4] }
const REACH = 2.2
export class Machines {
  readonly list: Machine[]
  constructor(x: number, y: number) { this.list = (Object.keys(PLACES) as Device[]).map(kind => ({ kind, x: x + PLACES[kind][0], y: y + PLACES[kind][1], on: true })) }
  get left() { return this.list.filter(m => m.on).length }
  running(kind: Device) { return !!this.list.find(m => m.kind === kind)?.on }
  /** The one he can switch off from here. */
  reach(x: number, y: number): Machine | null { return this.list.find(m => m.on && Math.hypot(m.x - x, m.y - y) < REACH) ?? null }
  off(x: number, y: number): Device | null { const m = this.reach(x, y); if (!m) return null; m.on = false; return m.kind }
}
