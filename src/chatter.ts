/** What the village talks about: where Kamil is, and what Domel has done now. Rules only. */
export const KAMIL = ['Muszę zadzwonić do Kamila.', 'Gdzie jest Kamil?']
export const DOMEL = ['Domel jest niebezpieczny', 'Domel znowu pijany!']
const ALL = [...KAMIL, ...DOMEL], FIRST = 7, GAP = [12, 20]

export class Chatter {
  private next = FIRST; private last = ''; private bag: string[] = []
  constructor(private rand: () => number = Math.random) {}

  private say(line: string, now: number) { this.last = line; this.next = now + GAP[0] + (GAP[1] - GAP[0]) * this.rand(); return line }
  /** A line out of nowhere, or null. `now` in seconds. Every line comes up once before any comes back. */
  idle(now: number): string | null {
    if (now < this.next) return null
    if (!this.bag.length) this.bag = [...ALL]
    const fit = this.bag.filter(l => l !== this.last), pick = (fit.length ? fit : ALL.filter(l => l !== this.last)), line = pick[Math.floor(this.rand() * pick.length)]
    this.bag = this.bag.filter(l => l !== line); return this.say(line, now)
  }
  /** Somebody else has just spoken. */
  hush(now: number) { this.next = Math.max(this.next, now + 6) }
  /** A comment on what has just happened. */
  about(what: 'fall' | 'person', now: number): string | null {
    if (what === 'fall') return this.say(DOMEL[1], now)
    return this.rand() < 0.5 ? this.say(DOMEL[this.rand() < 0.7 ? 0 : 1], now) : null
  }
}
