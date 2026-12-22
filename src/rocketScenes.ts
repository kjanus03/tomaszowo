/** The gnome is touched, the ground opens, and a man who trusts nobody leaves for the Moon. The words are in `quests.ts`, the rules in `rocket.ts`. */
import { Vector3 } from 'three'
import type { Shot } from './director'
import { YARD } from './fort'
import { ROCKET } from './quests'
import { type Rocket, TALL } from './rocket'
import { EYES, face, facing, from, type Set as Places } from './scenes'
import type { Mark, Scene } from './stage'
import type { Line } from './story'

type P3 = [number, number, number]
export interface RocketPlaces extends Places { rocket: Rocket; yard: { at(u: number, v: number): [number, number]; a: number }; /** the ground trembles for so many seconds */ quake(seconds: number, k: number): void; /** the engine: 0 is off */ roar(on: boolean): void; light(l: 'dream'): void }
export function rocketScenes(q: RocketPlaces) {
  const D = q.stage.domel, R = q.rocket, F = q.fort, P = (u: number, v: number, h: number): P3 => [...R.at(u, v), h], W = (u: number, v: number, h: number): P3 => [...F.at(u, v), h], pad = { x: R.plan.x, y: R.plan.y }, G = YARD.gnome
  const beside = (): Mark => { const [x, y] = F.at(G[0] - 0.62, G[1] - 0.36), [gx, gy] = F.at(...G); return { x, y, heading: facing({ x, y }, { x: gx, y: gy }) } }
  return {
    /** He pulls the hat of the gnome. It is a lever. */
    gnome(l: Line[]): Scene {
      const m = beside(), turned: Mark = { ...m, heading: facing(m, pad) }, [gx, gy] = F.at(...G), out = turned
      return {
        mark: m, shots: {
          two: { from: W(G[0] - 2.4, G[1] + 2.6, 1.3), to: W(G[0] - 2.0, G[1] + 2.1, 1.15), at: W(G[0] - 0.2, G[1] + 0.1, 0.75), fov: 42, secs: 5 }, hat: { from: W(G[0] - 0.75, G[1] + 0.75, 0.62), to: W(G[0] - 0.55, G[1] + 0.55, 0.56), at: W(G[0], G[1], 0.42), fov: 32, secs: 3 }, me: face(m, EYES, 1.45, 0.4, 38), turned: face(turned, EYES, 1.45, -0.4, 36),
          slab: { from: P(-9.5, -9.5, 2.1), to: P(-8.6, -8.8, 1.8), at: P(-1, 0, 0.2), fov: 52, secs: 6 }, down: { from: P(-2.0, -7.6, 4.2), to: P(-1.2, -6.8, 5.6), at: P(0, 1, -9), fov: 62, secs: 4 }, up: { from: P(12.5, -11.5, 1.2), to: P(13.5, -9.5, 0.9), at: P(0, 0, 2), at2: P(0, 0, 14), fov: 70, secs: 7 }, side: { from: P(9.5, 12.5, 1.3), to: P(11.5, 11.0, 1.1), at: P(0, 0, TALL * 0.52), fov: 72, secs: 6 }, wide: { from: P(-40, -30, 31), to: P(-35, -35, 27), at: P(0, 0, 12), fov: 46, secs: 6 }, wash: { from: P(-6.5, -7.0, 1.6), to: P(-6.2, -6.4, 5.4), at: P(0, 0, 3.2), at2: P(0, 0, 8), fov: 54, secs: 5 },
          moon: { from: P(9.5, -10.5, 1.2), to: P(9.0, -11, 1.2), at: P(0, 0, 21), fov: 50, fov2: 36, secs: 6 }, cabin: { from: P(-8.5, -11.5, 17), to: P(-7, -9.6, 19), at: P(0, 0, 20.4), fov: 34, secs: 6 }, past: { from: from(out, 0.55, -1.5, 1.85), to: from(out, 0.45, -1.3, 1.8), at: P(0, 0, 9), fov: 58, secs: 5 },
        },
        begin: () => { q.light('dream'); D.put(m); D.look = { x: gx, y: gy }; R.settle('before') },
        beats: [
          { shot: 'two', line: l[0] }, { shot: 'hat', line: l[1] }, { do: 'grab', shot: 'hat', hold: 0.8 }, { do: 'click', hold: 1.0 }, { do: 'rumble', shot: 'me', line: l[2] }, { shot: 'slab', line: l[3], hold: 2.0 }, { do: 'open', hold: 2.4 }, { shot: 'down', hold: 2.4 }, { shot: 'turned', do: 'turn', line: l[4] },
          { shot: 'up', hold: 4.4 }, { shot: 'side', line: l[5], hold: 3.8 }, { shot: 'wide', line: l[6], hold: 3.4 }, { shot: 'wash', line: l[7], hold: 3.6 }, { shot: 'turned', line: l[8] }, { shot: 'moon', line: l[9], hold: 3.6 }, { shot: 'cabin', line: l[10] }, { shot: 'turned', line: l[11] }, { shot: 'cabin', line: l[12], hold: 3.8 }, { shot: 'turned', line: l[13], hold: 1.8 }, { shot: 'past', line: l[14], do: 'siren', hold: 2.4 },
        ],
        events: { grab: () => { D.grip = new Vector3(gx, gy, q.stage.ground(gx, gy) + 0.55); D.act('pet', 1.5) }, click: () => { D.grip = null; q.sound('lock'); q.shake(0.2) }, rumble: () => { D.put(m); q.quake(16, 0.22); q.sound('grind') }, open: () => { R.open(); q.sound('grind'); q.siren() }, turn: () => { D.put(turned); D.look = pad }, siren: () => q.siren() },
        end: () => { R.ready(); q.quake(0, 0) },
      }
    },
    /** From below, from the side, from above; and what is to be seen from up there. */
    liftoff(): Scene {
      const l = ROCKET.liftoff, me: Mark = { x: 238, y: -268, heading: 0 }; me.heading = facing(me, pad); const U = (u: number, v: number, h: number): P3 => [...q.yard.at(u, v), h], row = [-27, -4], lost = { get x() { return R.drops.find(d => d.kind === 'wash')?.x ?? R.x }, get y() { return R.drops.find(d => d.kind === 'wash')?.y ?? R.y }, get z() { return R.drops.find(d => d.kind === 'wash')?.z ?? R.z } }
      const on = (x: number, y: number, z: number, at: P3, fov: number, o: Partial<Shot> = {}): Shot => ({ on: R, from: [x, y, z], at, fov, secs: 6, ...o })
      return {
        mark: me, shots: {
          bells: { from: P(10.5, -11.5, 0.9), to: P(11.5, -12.5, 1.0), at: P(0, 0, 3.6), fov: 58, secs: 3, hand: 3 }, me: face(me, EYES, 1.4, 0.4, 36), far: { from: P(-50, -34, 24), to: P(-58, -40, 27), at: [0, 0, 9], aim: R, fov: 46, secs: 7, hand: 1.2 }, back: { from: from(me, 0.7, -2.6, 1.9), to: from(me, 0.5, -3.2, 1.7), at: [0, 0, 10], aim: R, fov: 46, secs: 6 },
          top: on(7.5, -9, 34, [0, 0, 6], 62, { to: [5, -7.5, 33], hand: 1.5 }), high: on(-26, -18, 26, [6, 10, 4], 58, { to: [-24, -22, 24] }), side: on(-22, 8, 16, [0, 0, 12], 50, { to: [-26, 4, 14] }),
          field: { from: U(-66, -58, 36), to: U(-56, -46, 26), at: U(-18, 0, 2), fov: 40, secs: 6, hand: 0.4 }, vans: { from: U(row[0] - 20, row[1] - 13, 2.2), to: U(row[0] - 8, row[1] - 12, 2.0), at: U(row[0] - 3, row[1], 1.4), at2: U(row[0] + 9, row[1], 1.4), fov: 46, secs: 6 }, plate: { from: U(-17.4, -9.4, 1.7), to: U(-17.1, -8.9, 1.65), at: U(-17, -5.4, 1.45), fov: 36, secs: 5 },
          falls: { on: lost, from: [6, -7, 2.4], to: [4.4, -5.4, 1.6], at: [0, 0, 0.6], fov: 44, secs: 4, hand: 2 },
        },
        begin: () => { q.light('dream'); D.put(me); D.look = pad; if (!R.burning) R.fly(); q.roar(true); q.quake(9, 0.75); q.flash(0.8) },
        beats: [
          { shot: 'bells', hold: 1.7 }, { shot: 'far', line: l[0], hold: 4.2 }, { shot: 'me', line: l[1] }, { shot: 'back', hold: 2.8 }, { shot: 'top', line: l[2], hold: 3.6 }, { shot: 'high', line: l[3], hold: 3.4 }, { shot: 'field', line: l[4], hold: 4 }, { shot: 'vans', line: l[5], hold: 2.6 }, { shot: 'plate', line: l[6], hold: 4 }, { shot: 'me', line: l[7] }, { shot: 'side', line: l[8] }, { shot: 'me', line: l[9], hold: 2.2 },
          { do: 'bang', shot: 'side', hold: 0.8 }, { line: l[10] }, { do: 'falls', shot: 'falls', line: l[11] }, { line: l[12], hold: 3.6 }, { shot: 'me', line: l[13] },
        ],
        events: { bang: () => { q.sound('crash'); q.shake(0.6) }, falls: () => { const W0 = R.plan.wash; if (!R.drops.some(d => d.kind === 'wash')) R.lose('wash', W0.x, W0.y, 15) } }, end: () => { q.roar(false); q.quake(0, 0) },
      }
    },
  }
}
