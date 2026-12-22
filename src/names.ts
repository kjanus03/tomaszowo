/** Who says a line, as it is written before the words: "SZEF: Liczę do trzech. Raz." */
import type { Kind } from './people'
import type { Line } from './story'

/** the seven at the campfire, seat by seat; the first one plays the guitar */
export const SEATS = ['ALAN', 'MATI', 'CHUDY', 'KACPER', 'ŁYSY', 'BOBIK', 'SEBA']
/** three at the van by the playground (the one who counts the money is told to shut up by name: Zbychu, who also drives, as on the waybill), three selling T-shirts on Brzozowa */
export const COURIERS = ['MIETEK', 'ZBYCHU', 'PAT', 'HENIEK', 'ROMEK', 'JANUSZ']
/** villagers have no names: they are called by how they look */
export const PEOPLE: Record<Kind, string> = { hoodie: 'CHŁOPAK W BLUZIE', tracksuit: 'DRES', skater: 'SKEJT', gran: 'BABCIA', dad: 'SĄSIAD', grunge: 'DŁUGOWŁOSY', football: 'KIBIC', girl: 'DZIEWCZYNA' }
/** a voice with nobody to be seen */
export const SOMEBODY = 'KTOŚ'

/** those who met Kamil in the night before */
const NIGHT_PEOPLE: Partial<Record<string, string>> = { kamil: 'KAMIL', jurek: 'JERZY „JUREK”', k0: 'PRZEMOKNIĘTY', k1: 'BARDZIEJ PRZEMOKNIĘTA', k2: 'NAJBARDZIEJ PRZEMOKNIĘTY', rockyta: 'ROCKYTA', skinder: 'SKINDER', ghost: 'DUCHY' }
export function speaker(who: Line['who']): string {
  if (typeof who === 'number') return SEATS[who]
  if (who === 'domel') return 'DOMEL'
  if (who === 'man') return 'GŁOŚNIK'
  if (who === 'szelma') return 'SZELMA'
  if (who === 'boss') return 'SZEF'
  if (who === 'lizard') return 'JASZCZUR'
  return NIGHT_PEOPLE[who] ?? COURIERS[Number(who.slice(1))]
}
