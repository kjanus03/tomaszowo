/** How the picture looks when it is not simply seen: through a security camera, through binoculars, remembered, or on one of Jurek's prints. Each 0 to 1. */
export interface Look { tv: number; eyes: number; past: number; print: number }
export const PLAIN: Look = { tv: 0, eyes: 0, past: 0, print: 0 }

/** Moves toward the wanted look in about `time` seconds, so that nothing snaps unless it should. */
export class Looks {
  readonly now: Look = { ...PLAIN }
  want: Partial<Look> = {}
  /** at once, for a cut */
  cut(l: Partial<Look> = {}) { this.want = l; Object.assign(this.now, PLAIN, l) }
  step(dt: number, time = 0.18) { for (const k of ['tv', 'eyes', 'past', 'print'] as const) { const to = this.want[k] ?? 0, d = to - this.now[k]; this.now[k] = Math.abs(d) < 0.004 ? to : this.now[k] + d * (1 - Math.exp(-dt / time)) } }
}
