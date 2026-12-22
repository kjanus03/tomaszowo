/** Game logic and drawing share one frame: local metres, x east, y north, z up; heading 0 = north, counter-clockwise. */

export interface Ramp { x: number; y: number; heading: number; w: number; l: number; h: number }
/** `quiet`: on the map only, E does nothing there */
export interface Point { id: string; x: number; y: number; radius: number; label: string; prompt: string; quiet?: boolean }
export interface Chunk { start: number; count: number; center: [number, number, number]; radius: number }
/** `w` across, `l` along the heading, `h` high */
export interface Rock { x: number; y: number; heading: number; w: number; l: number; h: number }
export interface Place { x: number; y: number; heading: number; rock: Rock }
export interface Spot { x: number; y: number; radius: number; heading?: number }
/** Something painted on a wall that faces `heading`: `w` wide, its middle `up` metres above the ground. */
export interface Tag { x: number; y: number; heading: number; w: number; up: number }
type XY = [number, number]
interface Put { x: number; y: number; a: number }
/** Where things stand in the playground. `a`: degrees from east to the longer side. */
export interface Plan {
  fence: XY[][]; gate: Put
  /** `snapped`: number of the seat that hangs on one chain */
  swings: (Put & { paint: 'red' | 'blue'; snapped?: number })[]; empties: { swing: number; seat: number }
  slides: Put[]; carousel: { x: number; y: number }; rocket: { x: number; y: number }; seesaw: Put; rug: Put
  tyres: { from: XY; to: XY; n: number }; sandpit: Put & { half: number }; castle: { from: XY; to: XY }; hopscotch: Put
  /** x, y, half axes, direction */
  sand: [number, number, number, number, number][]; paths: { p: XY[]; w: number }[]; shrubs: { p: XY[]; n: number }
}
/** The yard of the man with the cameras. `u` runs across the house to the east, `v` along it to the north, from its middle; `a`: direction of `u` in degrees from east. */
export interface FortPlan { x: number; y: number; z: number; a: number; half: XY; fence: [number, number, number, number]; gate: XY; car: XY }
/** The door of garage 14 in the face of the wall, as seen from outside: `left` to `right` from the point x, y, heights above the datum. */
export interface GarageDoor { x: number; y: number; heading: number; left: number; right: number; gap: number; bottom: number; top: number; wall: number }
/** `from`: where the furrow starts; `hide`: the pine somebody stands behind, x, y and radius of the trunk */
export interface UfoPlan { field: { x: number; y: number; heading: number; from: [number, number] }; wood: { x: number; y: number; heading: number; hide: [number, number, number] }; cut: number[][]; soil: number[][]; trail: { w: number; p: number[][] }[] }
import type { CiuchexPlan } from './ciuchex'
import type { EstatePlan } from './tomaszowo2'
import type { RoofPlan } from './world'
import type { NightPlan } from './night'
import type { HangarPlan } from './hangar'
import type { HarnasPlan } from './robber'
import type { RocketPlan } from './rocket'
export interface Manifest {
  version: number
  credits: string[]
  spawn: { x: number; y: number; heading: number }
  points: Point[]
  ramps: Ramp[]
  cross: { x: number; y: number; heading: number; h: number }
  dark: { x: number; y: number; heading: number }
  camp: Place
  playground: Plan
  fort: FortPlan
  ufo: UfoPlan
  ciuchex: CiuchexPlan
  tomaszowo2: EstatePlan
  hangar: HangarPlan
  harnas: HarnasPlan
  rocket: RocketPlan
  night: NightPlan
  roof: RoofPlan
  story: { spots: Record<string, Spot>; tags: Tag[]; garage: GarageDoor }
  meshes: Record<string, { vertices: number; cut: number; chunks: Chunk[] }>
  trees: { near: number; far: number }
  files: Record<string, number>
}
export interface LooseItem { kind: 'bin' | 'bench' | 'sign' | 'mirror' | 'cone' | 'crate'; face?: string | null; x: number; y: number; heading: number; top?: number; mass: number }
export interface Lamp { x: number; y: number; z: number; h: number; kind: 'sodium' | 'led' | 'park'; on: boolean }
export interface MapData { roads: { name: string | null; width: number; xy: [number, number][] }[]; buildings: [number, number][][]; woods: [number, number][][]; paved: [number, number][][] }

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
