/** What happens at each point of interest. */
import type { Bike } from './bike'
import type { Bottles } from './bottles'
import type { Loose } from './loose'
import type { Sound } from './sound'

export interface ActionContext {
  bike: Bike; loose: Loose; bottles: Bottles; sound: Sound
  /** subtitle at the bottom of the screen */
  say(text: string): void
  /** makes people nearby look or jump */
  scare(x: number, y: number, radius: number): void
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

export const actions: Record<string, (c: ActionContext) => void> = {
  bottle({ bike: b, loose, bottles, swing }) {
    const bin = loose.items.filter(i => i.kind === 'bin').sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]
    bottles.wait = 0; bottles.throwAt(b, { x: bin.x, y: bin.y, z: bin.z + bin.half[1] * 1.6 }, 0.8); swing()
  },
  bell({ sound, say }) { sound.bell(); say('Bim bam. Ta sama godzina co w Nowym Jorku, minus sześć.') },
  gate({ sound, bike, scare, say }) { sound.horn(); scare(bike.x, bike.y, 25); say('Nikt nie otwiera. Amerykański sen zamknięty do poniedziałku.') },
  echo({ sound, say }) { sound.shout(); say('HELLO, AMERICAAA!') },
  bus({ fade, toggleNight, say }) { fade(toggleNight); say('Autobus do Kalifornii nie przyjechał. Znowu.') },
  school({ sound, say }) { sound.schoolBell(); say('Nikt nie wychodzi. Jest niedziela.') },
  garage({ sound, bike, scare, say }) { sound.garage(); scare(bike.x, bike.y, 20); say('Nikt nie otwiera. Ale pies cię usłyszał.') },
  fort({ buzz }) { buzz() },
  swing({ pushSeat, say }) { pushSeat(); say('Ktoś tu siedział całą noc. Puste butelki. Zero procent.') },
  sun({ toggleSunset, say }) { say(toggleSunset() ? 'Złota godzina. Jak na filmie.' : 'Znowu rano.') },
}
