/** The bad end as a cutscene: a quiet wide shot, the man with no name talks, raises the revolver, fires once. E goes on to the next line, Escape to the count. Rules only. */
import { clamp } from './frame'
import type { Line } from './story'

/** seconds of the wide shot before the first word; from the last word to the shot; from the shot to the end */
export const INTRO = 3.5, AIMS = 2.6, BLACK = 1.6
export type Shot = 'wide' | 'boss' | 'close' | 'over' | 'lizard' | 'final'
/** How long a line stays up: long enough to read it twice. */
const span = (l: Line) => clamp(1.6 + l.text.length * 0.055, 2.8, 5.2)

export class Ending {
  t = 0
  readonly starts: number[]
  private said = -1; private fired = false; private ended = false
  constructor(readonly lines: Line[], readonly aimFrom = lines.length - 2) { let t = INTRO; this.starts = lines.map(l => { const s = t; t += span(l); return s }) }
  /** the line on the screen now, -1 before the first */
  get at() { let k = -1; for (const [i, s] of this.starts.entries()) if (this.t >= s) k = i; return k }
  get bang() { return this.starts.at(-1)! + span(this.lines.at(-1)!) + AIMS - 2 }
  /** the revolver is up from `aimFrom` on */
  get aim() { return this.at >= this.aimFrom }
  get shot(): Shot { const k = this.at; if (k < 0) return 'wide'; if (k === this.lines.length - 1) return 'final'; return this.lines[k].who === 'lizard' ? 'lizard' : k % 3 === 2 || k >= this.aimFrom ? 'close' : k % 3 === 1 ? 'over' : 'boss' }
  /** seconds since the line on the screen began */
  get since() { return this.at < 0 ? 0 : this.t - this.starts[this.at] }
  /** 0 to 1 through the current shot, for a slow push in */
  get progress() { const k = this.at, a = k < 0 ? 0 : this.starts[k], b = k < 0 ? INTRO : k === this.lines.length - 1 ? this.bang : this.starts[k + 1]; return clamp((this.t - a) / (b - a), 0, 1) }
  /** Escape: to the count, and once he counts, to the last words. The shot itself is never skipped. */
  skip() { const k = this.at < this.aimFrom ? this.aimFrom : this.lines.length - 1; if (this.t < this.starts[k]) { this.t = this.starts[k]; this.said = k - 1 } }
  /** E: enough of this line. */
  next() { const k = this.at + 1; if (k < this.lines.length && (this.at < 0 || this.since > 0.5)) this.t = this.starts[k] }
  get done() { return this.ended }
  step(dt: number): { line: Line | null; bang: boolean; over: boolean } {
    this.t += dt; const k = this.at, out = { line: null as Line | null, bang: false, over: false }
    if (k > this.said) { this.said = k; out.line = this.lines[k] }
    if (!this.fired && this.t >= this.bang) { this.fired = true; out.bang = true }
    if (this.fired && !this.ended && this.t >= this.bang + BLACK) { this.ended = true; out.over = true }
    return out
  }
}
