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
  bell({ sound, say }) { sound.bell(); say('Ding dong. Same time as in New York, minus six hours.') },
  gate({ sound, bike, scare, say }) { sound.horn(); scare(bike.x, bike.y, 25); say('Nobody opens. The American dream is closed until Monday.') },
  echo({ sound, say }) { sound.shout(); say('HELLO, AMERICAAA!') },
  bus({ fade, toggleNight, say }) { fade(toggleNight); say('The bus to California did not come. Again.') },
  school({ sound, say }) { sound.schoolBell(); say('Nobody comes out. It is July.') },
  garage({ sound, bike, scare, say }) { sound.garage(); scare(bike.x, bike.y, 20); say('Nobody opens. The dog has heard you, though.') },
  hill({ sound, say }) { sound.thunder(); say('Cold, wet, and somebody has already taken a bite.') },
  fort({ buzz }) { buzz() },
  swing({ pushSeat, say }) { pushSeat(); say('Somebody sat here all night. The bottles are empty.') },
  sun({ toggleSunset, say }) { say(toggleSunset() ? 'Golden hour. Like in the movies.' : 'Morning again.') },
}
