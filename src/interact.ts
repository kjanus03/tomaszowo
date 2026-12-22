/** Which point of interest is in reach, and when its action may run. */
import type { Point } from './frame'

const PAUSE = 2, REST = 1

export function nearest(points: Point[], x: number, y: number): Point | null {
  let best: Point | null = null, d = Infinity
  for (const p of points) { if (p.quiet) continue; const q = Math.hypot(p.x - x, p.y - y); if (q <= p.radius && q < d) { best = p; d = q } }
  return best
}

export class Interactions {
  private next = -Infinity
  constructor(public points: Point[]) {}
  /** A talk is over: the key that ended it must not begin the next one. */
  rest(now: number) { this.next = Math.max(this.next, now + REST) }
  /** `now` in seconds. */
  update(x: number, y: number, ePressed: boolean, mapOpen: boolean, now: number): { prompt: string | null; fire: string | null } {
    const p = mapOpen || now < this.next ? null : nearest(this.points, x, y)
    if (!p) return { prompt: null, fire: null }
    if (ePressed) { this.next = now + PAUSE; return { prompt: null, fire: p.id } }
    return { prompt: p.prompt, fire: null }
  }
}
