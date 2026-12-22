/** Cutscenes: shots, words, things that happen, questions. E goes on to the next line, Escape skips the rest. Rules only; `scenes.ts` has the scenes, `stage.ts` shows them. */
import type { Look } from './look'
import { type Line, Speech } from './story'

type V = readonly [number, number, number]
interface P { x: number; y: number; z: number }
/** The eye goes from `from` to `to` and looks at `at` (to `at2`): right, forward and up from the place of the scene. `secs`: how long the move takes; `hand`: how unsteady the camera is. */
export interface Shot { from: V; to?: V; at: V; at2?: V; fov: number; fov2?: number; secs?: number; hand?: number; look?: Partial<Look>; roll?: number; /** something that moves: the shot goes with it, all points counted from it */ on?: P; /** something that moves: the eye follows it, `at` counted from it */ aim?: P }
export interface Beat {
  shot?: string; line?: Line
  /** seconds; a line stays at least as long as it takes to read it */
  hold?: number
  /** somebody interrupts this line: `hold` is all it gets */
  cut?: true
  do?: string
  /** stops here until `done` is called with the same word */
  wait?: string
  ask?: Question
  /** asks the last question again */
  again?: boolean
}
export interface Question { id: string; options: { text: string; then: Beat[] }[] }

const FIRM = 0.28, /** whoever has just pressed E to talk may press it twice */ START = 0.8
export class Director {
  asking: Question | null = null; waiting: string | null = null
  private queue: Beat[] = []; private left = 0; private age = 0; private since = 0; private shots: Record<string, Shot> = {}; private name = ''; private shotAge = 0; private over: () => void = () => {}; private last: Question | null = null; private fast = false; private events: string[] = []
  on = false

  play(beats: Beat[], shots: Record<string, Shot>, over: () => void) { this.queue = [...beats]; this.shots = shots; this.over = over; this.on = true; this.left = this.since = 0; this.name = ''; this.asking = this.last = null; this.waiting = null; this.fast = false; this.events = [] }
  /** the shot now, and 0 to 1 how far along it is */
  get view() { const s = this.shots[this.name]; return s ? { name: this.name, shot: s, k: Math.min(1, this.shotAge / (s.secs ?? 5)), age: this.shotAge } : null }
  /** E: enough of this line. */
  next() { if (this.on && !this.asking && !this.waiting && this.age > FIRM && this.since > START) this.left = 0 }
  /** Escape: enough of all of it. Questions and things to do still stop it. */
  skip() { if (this.on && !this.asking && !this.waiting) { this.fast = true; this.left = 0 } }
  /** what still has to happen, for the one who is told that the scene is over */
  flush() { return this.events.splice(0) }
  get skipping() { return this.fast }
  answer(k: number) { const o = this.asking?.options[k]; if (!o) return; this.last = this.asking; this.asking = null; this.queue.unshift(...o.then) }
  done(what: string) { if (this.waiting === what) { this.waiting = null; this.left = 0 } }
  /** Says or does something out of turn, before what comes next. */
  insert(...b: Beat[]) { this.queue.unshift(...b) }

  step(dt: number): { line: Line | null; events: string[] } {
    let line: Line | null = null; if (!this.on) return { line, events: [] }
    this.age += dt; this.since += dt; this.shotAge += dt; this.left -= dt
    while (this.on && !this.asking && !this.waiting && this.left <= 1e-9) {
      const b = this.queue.shift(); if (!b) { this.on = false; this.name = ''; this.over(); break }
      this.age = 0; if (b.shot && b.shot !== this.name) { this.name = b.shot; this.shotAge = 0 } if (b.do) this.events.push(b.do)
      if (b.again) { this.asking = this.last; this.fast = false; break } if (b.ask) { this.asking = b.ask; this.fast = false; break } if (b.wait) { this.waiting = b.wait; this.fast = false; break }
      if (this.fast) continue
      if (b.line) line = b.line; this.left = Math.max(b.hold ?? 0, b.line && !b.cut ? Speech.time(b.line.text) : 0)
    }
    return { line, events: this.events.splice(0) }
  }
}
/** One beat for every line; `shots` runs along, an empty name keeps the shot. */
export const cover = (lines: Line[], shots: (string | undefined)[]): Beat[] => lines.map((line, k) => ({ line, ...(shots[k] ? { shot: shots[k] } : {}) }))
