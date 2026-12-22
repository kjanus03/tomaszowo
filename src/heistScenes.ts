/** Harnaś: how Domel meets a robber without mountains on top of a beer truck, and what becomes of the beer. The words are in `quests.ts`. */
import { Vector3 } from 'three'
import type { Shot } from './director'
import type { Robber } from './robber'
import { EYES, face, facing, from, type Set as Places } from './scenes'
import type { Mark, Scene } from './stage'
import type { Line } from './story'

type P3 = [number, number, number]
export interface HeistPlaces extends Places { robber: Robber; /** the engine starts */ rattle(): void }
export function heistScenes(q: HeistPlaces) {
  const D = q.stage.domel, R = q.robber, man = R.man
  /** right, forward and up on the truck where it stands, as the camera counts: up from the ground */
  const W = (u: number, f: number, h: number): P3 => { const [x, y] = R.heist.on2(u, f, 0); return [x, y, h] }
  const mark = (u: number, f: number, at: { x: number; y: number }): Mark => { const [x, y] = W(u, f, 0), m = { x, y, heading: 0 }; m.heading = facing(m, at); return m }
  return {
    /** Something black rises behind the crates, and does not stop rising. */
    harnas(l: Line[]): Scene {
      R.aboard = true; R.home(); const [hx, hy] = W(0.2, -2.15, 0), me = mark(1.6, -7.2, { x: hx, y: hy }), low: Shot = { from: W(1.25, -5.9, 1.45), to: W(1.05, -5.6, 1.5), at: W(0.2, -2.15, 3.48), fov: 36, secs: 6 }
      return {
        mark: me, shots: {
          wide: { from: W(4.6, -10.4, 1.3), to: W(3.7, -9.3, 1.5), at: W(0.2, -1.4, 2.6), fov: 46, secs: 5 }, hat: { from: W(0.95, -4.75, 2.35), at: W(0.2, -2.15, 2.55), at2: W(0.2, -2.15, 3.72), fov: 34, secs: 2.6, hand: 0.6 }, low, near: { ...low, from: W(0.75, -4.4, 2.5), to: W(0.62, -4.2, 2.55), at: W(0.2, -2.15, 3.42), fov: 30 },
          me: face(me, EYES, 1.45, 0.4, 36), cab: { from: W(-3.4, 7.4, 1.15), to: W(-2.9, 7.0, 1.25), at: W(0, 2.2, 1.8), fov: 44, secs: 4 }, can: { from: W(-2.7, -2.9, 2.5), to: W(-2.3, -2.6, 2.4), at: W(-0.64, -1.4, 1.9), fov: 36, secs: 3 },
        },
        begin: () => { D.put(me); D.look = { x: hx, y: hy }; man.look = me; man.squat = true; R.held = true },
        beats: [{ shot: 'wide', hold: 0.7 }, { do: 'rise', hold: 0.6 }, { shot: 'hat', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'low', line: l[2] }, { shot: 'me', line: l[3] }, { shot: 'near', do: 'glance', line: l[4] }, { shot: 'cab', do: 'engine', line: l[5] }, { shot: 'low', do: 'jolt', line: l[6] }, { shot: 'me', line: l[7] }, { shot: 'near', line: l[8] }, { shot: 'me', line: l[9] }],
        events: { rise: () => { man.squat = false; q.sound('grab') }, glance: () => { const [x, y] = W(6, -5, 0); man.look = { x, y } }, engine: () => { R.runs = true; q.rattle(); man.look = me }, jolt: () => { q.shake(0.35); man.act('point', 2.6) } },
        end: () => { R.held = false; man.look = null },
      }
    },
    /** The crate is full. Three yellow cans on the board are not touched by anybody. */
    beers(l: Line[]): Scene {
      R.heist.park(true); R.runs = false; R.aboard = false; R.home(); const h: Mark = { x: man.x, y: man.y, heading: 0 }, me = mark(3.5, -4.1, h); h.heading = facing(h, me); const [jx, jy] = [q.spots.jacket.x, q.spots.jacket.y], south = { x: jx, y: jy }
      const him = (d = 1.35, side = 0.3, fov = 34, up = 0.12): Shot => ({ ...face(h, 1.74, d, side, fov), at: from(h, 0, 0.05, 1.74 + up) })
      return {
        mark: me, shots: {
          two: { from: W(6.6, -1.2, 1.35), to: W(6.0, -1.6, 1.45), at: W(2.7, -3.2, 1.35), fov: 44, secs: 6 }, him: him(1.6, 0.35, 38), close: him(1.0, -0.22, 32, 0.06), me: face(me, EYES, 1.45, -0.4, 36), cans: { from: W(-2.7, -3.3, 2.35), to: W(-2.35, -3.0, 2.25), at: W(-0.64, -1.3, 1.8), fov: 34, secs: 4 },
          road: { from: from(me, -0.9, -1.2, 1.9), to: from(me, -0.8, -0.8, 2.0), at: [jx, jy, 0.4], fov: 30, fov2: 20, secs: 3.2 }, last: { from: W(5.5, -1.5, 0.95), to: W(5.1, -1.8, 1.05), at: W(2.75, -3.35, 1.55), fov: 46, secs: 5 }, south: { from: W(3.5, 0.3, 1.45), to: W(3.3, 0.0, 1.5), at: W(2.35, -2.5, 1.78), fov: 40, secs: 5 },
        },
        begin: () => { D.put(me); D.look = h; man.put(h); man.look = me; R.held = true },
        beats: [{ shot: 'two', hold: 0.5 }, { line: l[0] }, { shot: 'him', line: l[1] }, { shot: 'me', line: l[2] }, { shot: 'close', do: 'glance', line: l[3] }, { shot: 'cans', line: l[4] }, { shot: 'him', do: 'back', line: l[5] }, { shot: 'close', line: l[6] }, { shot: 'me', line: l[7] }, { shot: 'south', do: 'south', line: l[8] }, { shot: 'road', hold: 1.5 }, { shot: 'last', do: 'gift', line: l[9] }, { shot: 'me', line: l[10] }],
        events: { glance: () => { const [x, y] = W(-6, -9, 0); man.look = { x, y } }, back: () => { man.look = me }, south: () => { man.look = south; man.heading = facing(h, south) + 0.35; man.act('point', 3.4); D.look = south }, gift: () => { man.heading = h.heading; man.look = me; D.look = h; R.gift = true; const [gx, gy] = from(h, 0.05, 0.62, 0); man.grip = new Vector3(gx, gy, q.stage.ground(gx, gy) + 1.22); man.act('snatch', 1.4, 'clutch'); q.sound('pocket') } },
        end: () => { R.held = R.gift = false; man.grip = null; R.home() },
      }
    },
  }
}
