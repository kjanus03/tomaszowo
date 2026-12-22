/** Who says a line, as it is written before the words: "SZEF: Liczę do trzech. Raz." */
import type { Kind } from './people'
import type { Line } from './story'

/** the seven at the campfire, seat by seat; the first one plays the guitar */
export const SEATS = ['ALAN', 'MATI', 'CHUDY', 'KACPER', 'ŁYSY', 'BOBIK', 'SEBA']
/** three at the van by the playground (the one who counts the money is told to shut up by name: Zbychu, who also drives, as on the waybill), three selling T-shirts on Brzozowa */
export const COURIERS = ['MIETEK', 'ZBYCHU', 'PAT', 'HENIEK', 'ROMEK', 'JANUSZ']
/** villagers have no names: they are called by how they look */
export const PEOPLE: Record<Kind, string> = { hoodie: 'LAD IN A HOODIE', tracksuit: 'TRACKSUIT', skater: 'SKATER', gran: 'GRANNY', dad: 'NEIGHBOUR', grunge: 'GRUNGE KID', football: 'FOOTBALL FAN', girl: 'GIRL' }
/** a voice with nobody to be seen */
export const SOMEBODY = 'SOMEBODY'

export function speaker(who: Line['who']): string {
  if (typeof who === 'number') return SEATS[who]
  if (who === 'domel') return 'DOMEL'
  if (who === 'man') return 'LOUDSPEAKER'
  if (who === 'szelma') return 'SZELMA'
  if (who === 'boss') return 'SZEF'
  if (who === 'lizard') return 'JASZCZUR'
  return COURIERS[Number(who.slice(1))]
}
