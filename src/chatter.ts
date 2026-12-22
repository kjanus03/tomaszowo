/** What the village talks about: where Kamil is, what Domel has done now, what is wrong with this place. Rules only.
 *  It speaks seldom, about where the rider is, and no line comes back within ten minutes: four lines every quarter of a minute were a nuisance. */
export const KAMIL = ['Muszę zadzwonić do Kamila.', 'Gdzie jest Kamil?', 'Kamila od wczoraj nie widać.', 'Kamil wisi mi dwie dychy.']
export const DOMEL = ['Domel jest niebezpieczny', 'Domel znowu pijany!', 'Domel jedzie. Chowaj rower.', 'To Domel. Udawaj, że nas nie ma.']
export const LIFE = [
  'W telewizji znowu nic.', 'Kto wziął moją drabinę?', 'W dwutysięcznym wszystko stanie. Mówię ci.', 'Mój wujek był w Ameryce. Wrócił.', 'Kurier był. Paczki nie było.', 'Znowu nie ma ciepłej wody.', 'Soda za darmo? To ja poproszę dwie.', 'Co ja wczoraj robiłem? Pustka.',
  'Boli mnie głowa. Od tygodnia.', 'Ładna pogoda. Podejrzanie ładna.', 'Gołąb się na mnie patrzy.', 'Sąsiad znowu gra na całe osiedle.', 'Podobno w Żaganiu otwierają kino.', 'Mówią, że będą wybory. Mówili to już wczoraj?', 'Nie ma to jak wieś. Cisza, spokój. Prawda?',
  'Znowu coś buczało w nocy. Podobno balon.', 'Dzwonił pan z rządu. Nic nie widziałam.', 'Od kiedy balony świecą na zielono?',
]
/** once there are crates at the doors */
export const BEER = ['Ktoś mi zostawił piwo pod drzwiami.', 'Kto rozdaje piwo? Nie, żebym narzekał.', 'Skrzynka piwa! I to za darmo!', 'Harnaś? Przecież to bajka.']
/** once something has left the ground beside the garages */
export const MOON = ['W radiu mówią, że to był balon. Taki z ogniem.', 'Szambo mu wybuchło. Mówiłam, że wybuchnie.', 'Ktoś w garnku na głowie chodzi po żwirowni.', 'Widziałeś? Pralki latały.']
/** x, y, how far it is heard, and what is said there */
export const PLACES: { at: [number, number, number]; lines: string[] }[] = [
  { at: [448, 88, 90], lines: ['Trzeci remont dachu w tym roku.', 'W szkole nie ma ławek. Są w remoncie.'] }, { at: [-34, 112, 70], lines: ['Ksiądz mówi, żeby jeździć wolniej.', 'Znowu ktoś dzwonił bez powodu.'] },
  { at: [306, 96, 80], lines: ['Zakład zamknięty. Od zawsze.', 'Tu kiedyś pracowało pół wsi.'] }, { at: [140, -262, 80], lines: ['W czternastce ktoś oddycha.', 'Pies z trzynastki nie śpi.'] },
  { at: [20, -110, 85], lines: ['Winda działa. W dół.', 'Znowu ktoś trzepie dywan o szóstej.'] }, { at: [-18, 40, 65], lines: ['Ten żółty bus stoi tu od wczoraj.', 'Kto siedział na huśtawce całą noc?'] },
  { at: [500, 270, 130], lines: ['Trzy baseny. Po co komu trzy?', 'Tu kiedyś było pole.'] }, { at: [470, 500, 170], lines: ['Tu nic nie ląduje. Oficjalnie.', 'Trawa tu rośnie w kółko.'] },
]
/** what is said when something has just happened */
export const EVENTS = { fall: ['Domel znowu pijany!', 'Znowu gleba!', 'Wstawaj, nie rób wstydu!', 'Boczne kółka sobie dokręć!'], person: ['Domel jest niebezpieczny', 'Domel znowu pijany!', 'Dzwonię do Kamila! ...A, no tak.'], shot: ['Fajerwerki? W czerwcu?', 'To nie były fajerwerki.', 'Halo, policja? Znowu nikt nie odbiera.'] } as const
const FIRST = 9, GAP = [25, 45], AGAIN = 600, ECHO = 25

export class Chatter {
  private next = FIRST; private last = ''; private told = new Map<string, number>(); private more: string[] = []; private less: string[] = []; private noted: Partial<Record<keyof typeof EVENTS, number>> = {}
  constructor(private rand: () => number = Math.random) {}

  private say(line: string, now: number) { this.last = line; this.told.set(line, now); this.next = now + GAP[0] + (GAP[1] - GAP[0]) * this.rand(); return line }
  private fresh(lines: readonly string[], now: number) { return lines.filter(l => l !== this.last && !this.less.includes(l) && now - (this.told.get(l) ?? -Infinity) > AGAIN) }
  private one(lines: string[]) { return lines[Math.floor(this.rand() * lines.length)] }
  /** A line out of nowhere, or null. `now` in seconds; `at`: where the rider is. The first one asks for Kamil; then what belongs to the place comes first, then what is new. */
  idle(now: number, at?: { x: number; y: number }): string | null {
    if (now < this.next) return null
    const here = at ? this.fresh(PLACES.filter(p => Math.hypot(p.at[0] - at.x, p.at[1] - at.y) < p.at[2]).flatMap(p => p.lines), now) : [], news = this.fresh(this.more, now), rest = this.fresh([...KAMIL, ...DOMEL, ...LIFE], now)
    const ask = this.told.size ? [] : this.fresh(KAMIL, now), from = ask.length ? ask : here.length && this.rand() < 0.6 ? here : news.length && this.rand() < 0.5 ? news : rest; if (!from.length) { this.next = now + GAP[0]; return null } return this.say(this.one(from), now)
  }
  /** What is new in the village, and what nobody says any more. */
  topic(more: string[], less: string[] = []) { this.more = more; this.less = less }
  /** Somebody else has just spoken. */
  hush(now: number) { this.next = Math.max(this.next, now + 6) }
  /** A comment on what has just happened: a fall always, the rest now and then. */
  about(what: keyof typeof EVENTS, now: number): string | null {
    if (what === 'shot') { if (now - (this.noted.shot ?? -Infinity) < ECHO * 3) return null; this.noted.shot = now } else if (what === 'person' && this.rand() >= 0.5) return null
    const all = EVENTS[what].filter(l => l !== this.last && !this.less.includes(l)), fresh = this.fresh(EVENTS[what], now); return this.say(what === 'fall' && !this.told.has(EVENTS.fall[0]) ? EVENTS.fall[0] : this.one(fresh.length ? fresh : all), now)
  }
}
