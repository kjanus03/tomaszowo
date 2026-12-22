/** What happens at each point of interest. Whoever presses E again gets something else: every place has a few answers and goes round. */
import type { Bike } from './bike'
import type { Bottles } from './bottles'
import type { Loose } from './loose'
import type { Sound } from './sound'

export interface ActionContext {
  bike: Bike; loose: Loose; bottles: Bottles; sound: Sound
  /** subtitle at the bottom of the screen */
  say(text: string): void
  /** somebody who is not to be seen answers after `after` seconds */
  answer(name: string, text: string, after: number): void
  /** does something `after` seconds from now */
  later(after: number, f: () => void): void
  /** makes people nearby look or jump */
  scare(x: number, y: number, radius: number): void
  /** pigeons take off from up there */
  birds(x: number, y: number, up: number, n: number): void
  /** something crumbles off a wall */
  dust(x: number, y: number, up: number, n: number): void
  /** the camera at the fortress takes a picture */
  picture(): void
  /** black screen, then `change`, then back */
  fade(change: () => void): void
  toggleNight(): void
  /** orange evening light, or back to morning; true when it is evening now */
  toggleSunset(): boolean
  swing(): void
  pushSeat(): void
  /** rings at the gate of the fortress */
  buzz(): void
}
type Act = (c: ActionContext) => void
/** One after another, and from the beginning again. */
export const round = (...acts: Act[]): Act => { let n = 0; return c => acts[n++ % acts.length](c) }
/** where the tower, the porter, the roof and the garages are, from the map */
const TOWER = [-45, 130] as const, PORTER = [315, 101] as const, SCHOOL = [459, 99] as const, DOORS = [131, -262] as const, SHELTER = [11, 350] as const
let shots = 4311

export const actions: Record<string, Act> = {
  bottle({ bike: b, loose, bottles, swing }) {
    const bin = loose.items.filter(i => i.kind === 'bin').sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]
    bottles.wait = 0; bottles.throwAt(b, { x: bin.x, y: bin.y, z: bin.z + bin.half[1] * 1.6 }, 0.8); swing()
  },
  bell: round(
    ({ sound, say, birds }) => { sound.bell(); birds(...TOWER, 13, 9); say('Bim bam. Ta sama godzina co w Nowym Jorku, minus sześć.') },
    ({ sound, say, scare, birds, answer }) => { sound.bell(); birds(...TOWER, 13, 5); scare(...TOWER, 90); say('Cała wieś patrzy na zegarek.'); answer('KTOŚ', 'To dziś jest msza?!', 2.6) },
    ({ sound, birds, answer }) => { sound.bell(); birds(...TOWER, 13, 14); answer('KSIĄDZ', 'Synu. Za trzecim razem to już ślub.', 1.6) },
  ),
  gate: round(
    ({ sound, bike, scare, say }) => { sound.horn(); scare(bike.x, bike.y, 25); say('Nikt nie otwiera. Amerykański sen zamknięty do poniedziałku.') },
    ({ sound, bike, scare, answer }) => { sound.horn(); scare(bike.x, bike.y, 25); answer('PORTIER', 'Zakład nieczynny. Proszę wrócić w 2003.', 1.2) },
    ({ sound, bike, bottles, later, answer }) => { sound.horn(); later(0.9, () => { sound.swish(); bottles.fly({ x: PORTER[0], y: PORTER[1], z: bike.z + 2.6 }, { x: bike.x + 1.6, y: bike.y - 1.2, z: bike.z }, 1.1) }); answer('PORTIER', 'A to za klakson!', 0.7) },
  ),
  echo: round(
    ({ sound, say, answer }) => { sound.shout(); say('HELLO, AMERICAAA!'); answer('ECHO', '...AMERICAAA...', 1.7) },
    ({ sound, say, answer }) => { sound.shout(); say('KAMIIIL!'); answer('ECHO', '...NIE MA GO TUUU...', 1.7) },
    ({ sound, say, answer, dust, birds, scare, bike }) => { sound.shout(); say('HALO?! KTO TAM?!'); dust(...SHELTER, 2.4, 22); birds(...SHELTER, 4, 7); scare(bike.x, bike.y, 30); answer('ECHO', '...ciszej. Ludzie śpią...', 2.1) },
  ),
  bus({ fade, toggleNight, say }) { fade(toggleNight); say('Autobus do Kalifornii nie przyjechał. Znowu.') },
  school: round(
    ({ sound, say }) => { sound.schoolBell(); say('Nikt nie wychodzi. Jest niedziela.') },
    ({ sound, answer, dust, later }) => { sound.schoolBell(); later(1.4, () => { dust(...SCHOOL, 8, 30); sound.crash() }); answer('RADIOWĘZEŁ', 'Uwaga. Trzeci remont dachu nadal trwa.', 2.1) },
    ({ sound, answer, birds }) => { sound.schoolBell(); birds(...SCHOOL, 9, 12); answer('RADIOWĘZEŁ', 'Kto dzwonił, ten zostaje po lekcjach.', 1.9) },
  ),
  garage: round(
    ({ sound, bike, scare, say, later }) => { sound.garage(); scare(bike.x, bike.y, 20); later(0.8, () => sound.bark()); say('Nikt nie otwiera. Ale pies cię usłyszał.') },
    ({ sound, answer, dust }) => { sound.garage(); dust(...DOORS, 1.6, 10); answer('GARAŻ 9', 'ZAJĘTE!', 0.9) },
    ({ sound, answer, later }) => { sound.garage(); for (const t of [0.6, 1.1, 1.5]) later(t, () => sound.bark()); answer('GARAŻ 13', 'Cicho, Azor! ...Ja nie mam psa.', 2.1) },
  ),
  fort: round(({ buzz }) => buzz(), ({ buzz }) => buzz(), ({ sound, picture, answer }) => { sound.buzz(); picture(); answer('GŁOŚNIK', `Zdjęcie numer ${++shots}. Mrugnąłeś.`, 1.1) }),
  swing({ pushSeat, say }) { pushSeat(); say('Ktoś tu siedział całą noc. Puste butelki. Zero procent.') },
  sun({ toggleSunset, say }) { say(toggleSunset() ? 'Złota godzina. Jak na filmie.' : 'Znowu rano.') },
}
