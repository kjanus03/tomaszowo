/** The very last picture: a planet no bigger than a yard, everybody in a ring on it, Domel in the middle. Where each of them stands. Rules only. */
import type { Line } from './story'

/** far from the village, so that there is nothing round it but the sky; the top of it at `z`, `r` metres from there to its middle */
export const PLANET = { x: 200, y: 6500, z: 60, r: 14 }
/** metres from Domel to each of them, along the ground */
export const RING = 5
type Who = Extract<Line['who'], string> | number | 'wet0' | 'wet1'
/** `tall`: metres; `still`: does not clap */
export interface Guest { who: Who; tall: number; still?: true }
/** Round the ring to the left, beginning behind Domel. Those who belong together stand together; from the campfire comes only Mati. */
export const GUESTS: Guest[] = [
  { who: 'kamil', tall: 1.83 }, { who: 'skinder', tall: 1.64 }, { who: 'jurek', tall: 1.76 }, { who: 'szelma', tall: 1.79 }, { who: 'rockyta', tall: 1.80 }, { who: 'k0', tall: 1.50 }, { who: 'k1', tall: 1.45 }, { who: 'k2', tall: 1.38 }, { who: 'alien', tall: 1.18, still: true },
  { who: 1, tall: 1.75 }, { who: 'man', tall: 2.1, still: true }, { who: 'c0', tall: 1.88 }, { who: 'c1', tall: 1.75 }, { who: 'c2', tall: 1.86 }, { who: 'driver', tall: 1.74 }, { who: 'boss', tall: 1.88 }, { who: 'lizard', tall: 1.70 }, { who: 'wet0', tall: 1.70 }, { who: 'wet1', tall: 1.70 },
]
type P3 = [number, number, number]
/** A point on the planet: `a` round from north to the left, `d` metres along the ground from the top, `h` metres up from there. In metres from the top. */
export function on(a: number, d: number, h = 0): P3 { const t = d / PLANET.r, q = PLANET.r + h, s = Math.sin(t) * q; return [-Math.sin(a) * s, Math.cos(a) * s, Math.cos(t) * q - PLANET.r] }
export const angle = (k: number) => k / GUESTS.length * 2 * Math.PI
export interface Stand { x: number; y: number; z: number; /** he looks at Domel */ heading: number; /** round which level axis he leans out, and how far */ axis: [number, number]; lean: number }
export function stand(k: number, d = RING): Stand { const a = angle(k), [x, y, z] = on(a, d); return { x: PLANET.x + x, y: PLANET.y + y, z: PLANET.z + z, heading: a + Math.PI, axis: [-Math.cos(a), -Math.sin(a)], lean: d / PLANET.r } }
/** From in front of somebody, chest up against the sky; `side`: which part of the picture he is in, -1 left to 1 right. */
export function portrait(k: number, side: number, o: { near?: number; wide?: number } = {}) { const g = GUESTS[k], a = angle(k), eyes = g.tall * 0.93, far = RING - (o.near ?? 2.35), at = on(a, RING, eyes - 0.17), from = on(a, far, eyes - 0.10), c = Math.cos(a), s = Math.sin(a), off = -0.30 * side; return { from: from as P3, at: [at[0] + c * off, at[1] + s * off, at[2]] as P3, fov: o.wide ?? 27 } }
export const place = (who: Guest['who']) => GUESTS.findIndex(g => g.who === who)
/** The hen of Jurek stands one step in front of him. */
export const HEN = { a: angle(place('jurek')) + 0.12, d: 4.05 }
