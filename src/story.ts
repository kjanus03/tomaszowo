/** A story told in steps, one after another: go to a place, press E, hear what is said. Rules only; the words are in quests.ts. */
import type { Point, Spot } from './frame'

/** `who`: Domel himself, the man with the cameras, the number of a seat at the campfire, one of the three couriers at the yellow van, the man in the hedge, the two at the warehouse, somebody from Kamil's night, the outlaw on the beer truck, or its driver */
export interface Line { who: 'domel' | 'man' | number | 'c0' | 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'szelma' | 'boss' | 'lizard' | 'kamil' | 'jurek' | 'k0' | 'k1' | 'k2' | 'rockyta' | 'skinder' | 'ghost' | 'harnas' | 'driver' | 'hen' | 'alien'; text: string }
/** One way to go on: what the button says, the way it opens and what is said then. */
export interface Option { text: string; branch: string; lines: Line[] }
export interface Step {
  id: string
  /** name of the place in the manifest, and what the map calls it */
  spot: string; label: string
  /** what to do, in one line for the player */
  goal: string
  prompt: string
  /** said once to a rider who comes near and slowly */
  near?: Line
  /** said by Domel to himself when it takes too long */
  hint: string
  lines: Line[]
  sound?: 'pocket' | 'lock' | 'kick' | 'paper' | 'buzz'
  /** a paper on the screen first, these paragraphs; `lines` come when it is put away */
  letter?: string[]
  /** done by what happens, not by E: on the map, but `finish` ends it */
  auto?: boolean
  /** the player picks one of these ways; `choose` ends the step */
  choice?: Option[]
  /** cannot be begun in the middle: a saved story goes back to this step */
  from?: string
  /** only on this way; skipped on the others */
  branch?: string
}
/** A place that keeps talking once the step `after` is done; its talks come in turn. */
export interface Extra { id: string; after: string; /** silent once this step is done */ until?: string; spot: string; label: string; prompt: string; talks: Line[][]; letter?: string[] }

const PRE = 'story:', FIRST_HINT = 90, NEXT_HINT = 120, GREET = 8, SLOW = 9, SEEN = 14, GONE = 48
/** The first version ended here and saved only 'end' instead of the last step done. */
const FIRST_END = 'garage'

export class Story {
  /** the opening has been told */
  told = false
  /** numbers of the names on walls that are crossed out by now */
  crossed: number[] = []
  /** the way picked at the last choice, null before it */
  branch: string | null = null
  /** he has seen the bad end, and takes it for a dream */
  dreamt = false
  private at = 0; private seen = new Set<number>(); private turn: Record<string, number> = {}; private greeted = false; private hintAt: number | null = null

  constructor(private steps: Step[], private extras: Extra[], private spots: Record<string, Spot>, private tags: { x: number; y: number }[], saved?: string | null) {
    let q: any = null; try { q = JSON.parse(saved || 'null') } catch { /* starts from the beginning */ }
    if (!q || typeof q !== 'object') return
    const at = (id: unknown) => steps.findIndex(s => s.id === id), k = 'done' in q ? (q.done === null ? 0 : at(q.done) + 1 || -1) : q.next === 'end' ? at(FIRST_END) + 1 : at(q.next); if (k < 0) return
    this.at = k; this.told = q.told === true; this.dreamt = q.dreamt === true; if (typeof q.branch === 'string') this.branch = q.branch; this.skip(); const from = steps[this.at]?.from; if (from) this.at = at(from); if (Array.isArray(q.crossed)) this.crossed = q.crossed.filter((n: unknown) => typeof n === 'number' && n in tags)
  }

  get saved() { return JSON.stringify({ done: this.steps[this.at - 1]?.id ?? null, told: this.told, crossed: this.crossed, branch: this.branch, ...(this.dreamt ? { dreamt: true } : {}) }) }
  /** Past the steps of the ways not taken. */
  private skip() { while (this.steps[this.at]?.branch && this.steps[this.at].branch !== this.branch) this.at++ }
  private next() { this.at++; this.skip(); this.greeted = false; this.hintAt = null }
  get step(): Step | null { return this.steps[this.at] ?? null }
  get goal() { return this.step?.goal ?? null }
  /** Done, and not only skipped because it belongs to the other way. */
  passed(id: string) { const k = this.steps.findIndex(s => s.id === id), b = this.steps[k]?.branch; return k >= 0 && k < this.at && (!b || b === this.branch) }
  reset() { this.at = 0; this.branch = null; this.told = this.greeted = this.dreamt = false; this.crossed = []; this.seen.clear(); this.turn = {}; this.hintAt = null }

  private open(e: Extra) { return this.passed(e.after) && !(e.until && this.passed(e.until)) }
  /** Places that answer to E now and belong on the map. */
  points(): Point[] {
    const s = this.step, at = (q: { id: string; spot: string; label: string; prompt: string }): Point => { const { x, y, radius } = this.spots[q.spot]; return { id: PRE + q.id, x, y, radius, label: q.label, prompt: q.prompt } }
    return [...(s ? [s.auto ? { ...at(s), quiet: true } : at(s)] : []), ...this.extras.filter(e => this.open(e) && !(s && !s.auto && e.spot === s.spot)).map(at)]   // a step waiting at the spot of an extra talk takes E there
  }

  /** E was pressed at one of `points()`. */
  use(id: string): Line[] | null {
    const s = this.step, e = this.extras.find(e => PRE + e.id === id && this.open(e))
    if (s && !s.auto && id === PRE + s.id) { this.next(); return s.lines }
    if (!e) return null
    const n = this.turn[e.id] ?? 0; this.turn[e.id] = n + 1; return e.talks[n % e.talks.length]
  }

  /** What happened ends the step `id`, if it is the one being done: its lines, or null. */
  finish(id: string): Line[] | null { const s = this.step; if (!s?.auto || s.choice || s.id !== id) return null; this.next(); return s.lines }
  /** The player took way `k` at a choice: what is said then, or null when there is no choice now. */
  choose(k: number): Line[] | null { const o = this.step?.choice?.[k]; if (!o) return null; this.branch = o.branch; this.next(); return o.lines }
  /** Back to the step `id`, as if the way after it had never been taken: after a bad end. */
  back(id: string) { const k = this.steps.findIndex(s => s.id === id); if (k < 0) return; this.at = k; this.branch = null; this.greeted = false; this.hintAt = null }

  /** `now` in seconds, `v` speed of the bike. */
  update(now: number, x: number, y: number, v: number): Line[] | null {
    const s = this.step; if (!s) return null
    this.hintAt ??= now + FIRST_HINT; const p = this.spots[s.spot], d = Math.hypot(x - p.x, y - p.y)
    if (s.near && !this.greeted && d < p.radius + GREET && v < SLOW) { this.greeted = true; return [s.near] }
    if (now >= this.hintAt) { this.hintAt = now + NEXT_HINT; return d < 60 ? null : [{ who: 'domel', text: s.hint }] }
    return null
  }

  /** Watches the names on the walls: nobody is there when they are crossed out. */
  pass(x: number, y: number): 'seen' | 'crossed' | null {
    for (const [k, t] of this.tags.entries()) {
      if (this.crossed.includes(k)) continue
      const d = Math.hypot(x - t.x, y - t.y)
      if (d < SEEN && !this.seen.has(k)) { this.seen.add(k); return 'seen' }
      if (d > GONE && this.seen.has(k)) { this.crossed.push(k); return 'crossed' }
    }
    return null
  }
}

/** Says lines one after another, each for as long as it takes to read. */
export class Speech {
  private lines: Line[] = []; private until = 0; private firm = false
  static time(text: string) { return Math.min(4.6, 1.5 + text.length * 0.055) }
  /** `firm`: a conversation, which E must not cut short */
  add(lines: Line[], firm = false) { this.lines.push(...lines); this.firm = firm }
  clear() { this.lines = []; this.until = 0; this.firm = false }
  busy(now: number) { return this.lines.length > 0 || now < this.until }
  talking(now: number) { return this.firm && this.busy(now) }
  /** The line to show from now on, or null when nothing changes. */
  next(now: number): Line | null { if (now < this.until || !this.lines.length) return null; const l = this.lines.shift()!; this.until = now + Speech.time(l.text); return l }
}
