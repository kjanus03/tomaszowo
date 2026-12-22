/** The cutscenes: where everybody stands, what the camera sees, what happens between the words. The words are in `quests.ts`. */
import { Vector3 } from 'three'
import type { Camp } from './camp'
import type { Couriers } from './ciuchex'
import { type Beat, cover, type Shot } from './director'
import type { Fort } from './fort'
import { YARD } from './fort'
import type { GarageDoor, Spot } from './frame'
import { CLUES, GATE, NIGHT } from './quests'
import { RELEASE } from './rig'
import type { Mark, Scene, Stage } from './stage'
import type { Line } from './story'
import type { Estate } from './tomaszowo2'
import { SITE } from './tomaszowo2'

type P3 = [number, number, number]
const fwd = (h: number) => [-Math.sin(h), Math.cos(h)] as const, right = (h: number) => [Math.cos(h), Math.sin(h)] as const
/** A point `v` metres in front of somebody and `u` to their right, `h` above the ground. */
export const from = (m: Mark, u: number, v: number, h: number): P3 => { const f = fwd(m.heading), r = right(m.heading); return [m.x + r[0] * u + f[0] * v, m.y + r[1] * u + f[1] * v, h] }
const facing = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.atan2(-(b.x - a.x), b.y - a.y)
/** A face: `z` how high the eyes are, `d` how far the camera, `side` how far off the middle it stands. The camera comes a little closer. */
export const face = (m: Mark, z: number, d = 1.5, side = 0.35, fov = 34, o: Partial<Shot> = {}): Shot => ({ from: from(m, side, d, z + 0.02), to: from(m, side * 0.8, d * 0.88, z + 0.01), at: from(m, 0, 0.05, z - 0.045), fov, secs: 6, ...o })
/** The face of somebody who looks at `to`: the camera stands almost where they look. */
export const toward = (m: Mark, to: { x: number; y: number }, z: number, d = 1.3, off = 0.32, fov = 36, most = 1.0): Shot => { const a = facing(m, to) - m.heading, turn = Math.max(-most, Math.min(most, Math.atan2(Math.sin(a), Math.cos(a)))); return face({ ...m, heading: m.heading + turn }, z, d, off, fov) }
/** Somebody who sits: the head is in front of the seat. */
const bent = (m: Mark, v = 0.22): Mark => { const f = fwd(m.heading); return { x: m.x + f[0] * v, y: m.y + f[1] * v, heading: m.heading } }
/** Past the shoulder of `a` at `b`. */
export const over = (a: Mark, b: Mark, za: number, zb: number, side = 0.42, fov = 36): Shot => { const h = facing(a, b), m = { ...a, heading: h }; return { from: from(m, side, -0.75, za + 0.06), to: from(m, side * 0.9, -0.55, za + 0.05), at: from({ ...b, heading: h }, -0.1, 0, zb - 0.06), fov, secs: 6 } }

/** What the scenes need of the game around them. */
export interface Set {
  stage: Stage; camp: Camp; garage: GarageDoor; fort: Fort; couriers: Couriers; estate: Estate; spots: Record<string, Spot>
  /** night for a memory, and back to what it was */
  dream(on: boolean): void
  tape(on: boolean): void
  cam(text: string | null, tv?: number): void
  kick(): void; sound(name: string): void; shake(k: number): void; siren(): void
  gate(): void; turn(who: number, to: { x: number; y: number }): void
}
/** how long a throw takes, s */
const EYES = 1.66, SIT = 1.13, THROW = 0.85

export function scenes(q: Set) {
  const { stage } = q, D = stage.domel, K = stage.kamil
  return {
    /** Seven round a fire. For a few seconds it is last night again: something Kamil said, a watch that was not his, a quarter turn, and the field. */
    campfire(l: Line[]): Scene {
      const c = q.camp.at, seats = q.camp.seats, angle = seats.map(s => Math.atan2(s.y - c.y, s.x - c.x)).sort((a, b) => a - b), gap = angle.map((a, k) => ({ a, w: (angle[(k + 1) % angle.length] - a + 2 * Math.PI) % (2 * Math.PI) })).sort((a, b) => b.w - a.w)[0], mid = gap.a + gap.w / 2
      const me: Mark = { x: c.x + Math.cos(mid) * 2.5, y: c.y + Math.sin(mid) * 2.5, heading: 0 }; me.heading = facing(me, c); 
      // behind the backs of two of them, where nothing grows for sixty metres: the field on his right hand, Kamil in front of him
      const field = c.heading + 3.5 * 2 * Math.PI / 7 + Math.PI / 2, F = [Math.cos(field), Math.sin(field)], T = [-F[1], F[0]], thief: Mark = { x: c.x + F[0] * 3.4 - T[0] * 0.46, y: c.y + F[1] * 3.4 - T[1] * 0.46, heading: field }, him: Mark = { x: thief.x + T[0] * 0.92, y: thief.y + T[1] * 0.92, heading: field + Math.PI }, far = { x: thief.x + F[0] * 30, y: thief.y + F[1] * 30 }, past = { look: { past: 0.6 }, hand: 2.5 }
      const seat = (k: number, d = 1.4, off = 0.3) => toward(bent(seats[k]), me, SIT + 0.02, d, off)
      return {
        mark: me, shots: {
          wide: { from: from(me, 3.4, -5.6, 3.1), to: from(me, 2.2, -3.6, 1.9), at: from(me, 0, 2.2, 0.8), fov: 48, secs: 4.5 }, me: face(me, EYES, 1.5, -0.35), s1: seat(1), s0: seat(0, 1.7, -0.3), s4: seat(4),
          said: { from: from(thief, 0.62, -0.62, 1.74), to: from(thief, 0.56, -0.48, 1.73), at: from(thief, -0.04, 0.92, 1.66), fov: 38, secs: 1.6, ...past }, what: { from: from(thief, 0.86, 0.92, 1.66), to: from(thief, 0.74, 0.80, 1.66), at: from(thief, 0, 0.04, EYES - 0.03), fov: 40, fov2: 34, secs: 1.4, ...past },
          time: { from: from(thief, 3.1, 0.40, 1.42), to: from(thief, 2.2, 0.46, 1.36), at: from(thief, 0, 0.46, 1.24), fov: 38, secs: 1.1, ...past }, grab: { from: from(thief, 0.80, 0.30, 1.52), to: from(thief, 0.72, 0.20, 1.50), at: from(thief, 0.10, 0.38, 1.24), fov: 34, secs: 0.8, ...past },
          turn: { from: from(thief, 3.5, -0.75, 0.75), to: from(thief, 3.1, -0.65, 0.85), at: from(thief, 0.1, 0.25, 1.22), fov: 42, secs: 1.8, ...past }, field: { from: from(thief, -1.5, -0.75, 1.75), to: from(thief, -1.1, -0.65, 1.72), at: from(thief, 9, 0.15, 2.7), at2: from(thief, 19, 0.1, 0.5), fov: 36, fov2: 22, secs: 1.5, ...past }, low: { from: from(me, 0.25, 1.5, 0.75), to: from(me, 0.15, 1.35, 0.95), at: from(me, 0, 0, 1.50), fov: 46, secs: 5 },
        },
        begin: () => { D.put(me); D.look = seats[1] },
        beats: [{ shot: 'wide', hold: 1.1 }, { shot: 'me', line: l[0] }, { shot: 's1', line: l[1] }, { shot: 's0', line: l[2], do: 'guitar' },
          { shot: 'said', do: 'dream', hold: 0.35 }, { do: 'mumble', hold: 1.35 }, { shot: 'what', line: NIGHT, hold: 1.5 }, { shot: 'time', do: 'show', hold: 0.8 }, { do: 'snatch', hold: 0.34 }, { shot: 'grab', do: 'took', hold: 0.55 }, { shot: 'turn', do: 'turn', hold: 0.55 }, { do: 'hurl', hold: THROW * RELEASE }, { do: 'release', hold: 0.26 }, { shot: 'field', hold: 1.6 },
          { do: 'wake', shot: 'me', hold: 0.7 }, { line: l[3] }, { shot: 's4', line: l[4], do: 'on' }, { shot: 'low', line: l[5] }],
        events: { guitar: () => { D.look = seats[0] }, 
          dream: () => { q.dream(true); q.sound('memory'); D.put(thief); K.put(him); D.look = him; K.look = thief; stage.watch.wear() }, mumble: () => { K.body.say(1.2); q.sound('mumble') }, show: () => { K.look = null; K.act('show', 99, 'show') }, snatch: () => { D.grip = K.body.rig.where('handL', new Vector3()).applyMatrix4(K.body.group.matrixWorld); D.act('snatch', 0.8, 'clutch') }, took: () => { stage.watch.take(); q.sound('snatch') },
          turn: () => { D.grip = null; D.turn(-Math.PI / 2, 0.42); K.look = far }, hurl: () => { D.act('hurl', THROW); q.sound('hurl') }, release: () => stage.watch.hurl(F[0], F[1]), wake: () => { q.dream(false); stage.watch.drop(); K.leave(); D.put(me); D.look = seats[0] }, on: () => { D.look = seats[4] },
        },
      }
    },
    /** A jacket on an empty road. */
    jacket(l: Line[]): Scene {
      const j = q.spots.jacket, me: Mark = { x: j.x + 0.25, y: j.y + 0.75, heading: 0 }; me.heading = facing(me, j); const away: Mark = { x: j.x - 0.4, y: j.y - 5, heading: Math.PI }
      return {
        mark: me, shots: {
          low: { from: [j.x - 0.75, j.y - 0.95, 0.22], to: [j.x - 0.62, j.y - 0.80, 0.24], at: from(me, 0, 0, 0.75), fov: 46, secs: 5 }, me: face(me, 1.02, 1.3, 0.45, 38), up: face(me, EYES, 1.5, -0.4),
          memory: { from: [j.x + 0.2, j.y + 1.6, 1.5], to: [j.x, j.y + 0.6, 1.48], at: [away.x, away.y - 1, 1.25], fov: 44, secs: 2.4, hand: 3, look: { past: 1 } }, road: { from: [j.x + 3.5, j.y + 6.5, 1.3], to: [j.x + 4.5, j.y + 9, 4.4], at: [j.x, j.y - 4, 1.2], fov: 46, secs: 5.5 },
        },
        begin: () => D.put(me, 'stand', true),
        beats: [{ shot: 'low', hold: 1 }, { shot: 'me', line: l[0] }, { shot: 'memory', do: 'dream', hold: 2.2 }, { do: 'wake', shot: 'up', line: l[1] }, { shot: 'road', line: l[2] }],
        events: { dream: () => { q.dream(true); q.sound('memory'); D.leave(); K.put({ ...away, y: j.y - 1.5 }); K.walk({ ...away, y: j.y - 9 }, 1.3) }, wake: () => { q.dream(false); K.leave(); D.put({ ...me, heading: me.heading + Math.PI }) } },
      }
    },
    /** A boot against a bolt, seen from behind and then from inside. */
    kick(l: Line[]): Scene {
      const g = q.garage, out: Mark = { x: g.x, y: g.y, heading: g.heading }, me: Mark = { x: from(out, -0.15, 0.92, 0)[0], y: from(out, -0.15, 0.92, 0)[1], heading: g.heading + Math.PI }, inn = from(out, 0.1, -1.0, 0), floor = g.bottom   // the floor of the garage is `floor`, not the ground outside
      void floor
      return {
        mark: me, shots: { back: { from: from(me, 1.3, -2.3, 1.25), to: from(me, 1.15, -1.9, 1.2), at: from(me, 0, 0.9, 1.1), fov: 44, secs: 3 }, inside: { from: from(out, 0.35, -4.2, 1.35), to: from(out, 0.2, -3.6, 1.35), at: from(out, 0, 0.6, 1.25), fov: 52, secs: 5, hand: 1 }, me: face({ x: inn[0], y: inn[1], heading: g.heading + Math.PI }, EYES, 1.35, 0.4, 38), table: { from: from(out, -0.75, -1.25, 1.55), to: from(out, -0.35, -1.65, 1.35), at: from(out, 0.22, -2.3, 0.8), fov: 40, secs: 5 } },
        begin: () => D.put(me),
        beats: [{ shot: 'back', hold: 0.7 }, { do: 'boot', hold: 0.42 }, { do: 'bang', shot: 'inside', hold: 1.25 }, { line: l[0], do: 'enter' }, { shot: 'me', line: l[1] }, { shot: 'table', line: l[2] }],
        events: { boot: () => D.act('kick', 0.95), bang: () => q.kick(), enter: () => D.walk({ x: inn[0], y: inn[1], heading: me.heading }, 1.3) },
      }
    },
    /** Through his cameras: he asks, the player answers. The word is typed. */
    gate(l: Line[]): Scene {
      const F = q.fort, [, v0] = F.plan.fence, [, g1] = F.plan.gate, a = F.plan.a * Math.PI / 180, W = (u: number, v: number, h: number): P3 => [...F.at(u, v), h], [bx, by] = F.at(g1 + 0.28, v0 - 1.0), me: Mark = { x: bx, y: by, heading: a }, [kx, ky] = F.at(...F.plan.car), says = (x: Line[]): Beat[] => x.map(line => ({ line }))
      const cam = (u: number, v: number, h: number, fov: number, o: Partial<Shot> = {}): Shot => ({ from: W(u, v, h), at: [bx, by, 1.35], fov, secs: 12, fov2: fov * 0.78, hand: 0, look: { tv: 1 }, ...o })
      const first: Beat = { ask: { id: 'first', options: [
        { text: GATE.first.options[0], then: [{ do: 'siren', shot: 'eye' }, ...says(GATE.gas), { again: true, shot: 'cam4' }] }, { text: GATE.first.options[1], then: [{ shot: 'eye' }, ...says(GATE.nobody), { again: true, shot: 'cam4' }] },
        { text: GATE.first.options[2], then: [{ shot: 'me', line: l[1] }, { shot: 'eye', line: l[2] }, { shot: 'car', line: l[3] }, { shot: 'eye2', line: l[4], hold: 2.3 }, { shot: 'cam2' }, ...says(GATE.word), { wait: 'word' }, { shot: 'me', line: l[5] }, { shot: 'eye2', line: GATE.right[0], hold: 1.6 }, { line: GATE.right[1] }, { shot: 'tins', line: GATE.test[0] }, { line: GATE.test[1] }, { shot: 'me', line: GATE.test[2] }] },
      ] } }
      return {
        mark: me, shots: {
          buzz: { from: from(me, -0.75, 0.15, 1.45), at: from(me, 0.02, 0.8, 1.32), fov: 38, secs: 3 }, cam4: cam(g1 + 0.6, v0 + 0.1, 3.25, 46), cam2: cam(g1 + 4.6, v0 - 6.2, 4.4, 26, { at: [bx, by, 1.15] }), me: { from: from(me, -1.02, 0.55, 1.66), to: from(me, -0.92, 0.50, 1.66), at: from(me, 0, 0.04, 1.60), fov: 36, secs: 6 },
          eye: { from: from(me, 1.35, -0.25, 1.5), to: from(me, 1.25, -0.1, 1.6), at: W(g1 + 0.34, v0 - 0.08, 3.0), fov: 34, fov2: 28, secs: 5 }, eye2: { from: from(me, 0.95, -0.45, 1.75), at: W(g1 + 0.5, v0 + 0.04, 3.28), fov: 24, fov2: 9, secs: 3.4 },
          car: { from: from(me, -1.5, -1.7, 1.75), to: from(me, -1.4, -1.35, 1.7), at: [kx, ky, 0.8], fov: 40, secs: 4 }, tins: { from: W(5.2, v0 - 5.2, 1.5), to: W(3.8, v0 - 4.4, 1.7), at: W(2.9, v0, 2.5), fov: 44, secs: 6 },
        },
        begin: () => { D.put(me); D.look = null; const [gx, gy] = from(me, 0, 0.53, 0); D.grip = new Vector3(gx, gy, stage.ground(gx, gy) + 1.20) },
        beats: [{ shot: 'buzz', do: 'press', hold: 0.42 }, { do: 'buzz', hold: 1.0 }, { shot: 'cam4', do: 'on', hold: 0.9 }, { line: l[0] }, first],
        events: { siren: () => q.siren(), press: () => D.act('snatch', 1.1), buzz: () => q.sound('buzz') }, end: () => q.cam(null),
      }
    },
    /** Three tins down: the gate, from inside. */
    open(): Scene {
      const F = q.fort, [g0, g1] = F.plan.gate, v0 = F.plan.fence[1], W = (u: number, v: number, h: number): P3 => [...F.at(u, v), h], a = F.plan.a * Math.PI / 180, p = F.at((g0 + g1) / 2 + 0.6, v0 - 2.6), me: Mark = { x: p[0], y: p[1], heading: a }
      return {
        mark: me, shots: { in: { from: W((g0 + g1) / 2 - 1.6, v0 + 6.5, 0.7), to: W((g0 + g1) / 2 - 0.6, v0 + 5.4, 1.1), at: W((g0 + g1) / 2 + 0.4, v0 - 2.4, 1.2), fov: 46, secs: 6 }, gnome: { from: W(YARD.gnome[0] - 0.9, YARD.gnome[1] + 0.9, 0.42), to: W(YARD.gnome[0] - 0.55, YARD.gnome[1] + 0.6, 0.38), at: W(YARD.gnome[0], YARD.gnome[1], 0.3), fov: 34, secs: 5 } },
        begin: () => { D.put(me) }, beats: [{ shot: 'in', do: 'gate', hold: 2.6 }, { shot: 'gnome', line: GATE.open[0] }], events: { gate: () => q.gate() },
      }
    },
    /** Camera four never sleeps: the tape of that night on three old televisions, and then the car. */
    car(l: Line[]): Scene {
      const F = q.fort, W = (u: number, v: number, h: number): P3 => [...F.at(u, v), h], a = F.plan.a * Math.PI / 180, [cu, cv] = F.plan.car, T = YARD.sets, stand = F.at(T[0] + 1.35, T[1] - 0.15), me: Mark = { x: stand[0], y: stand[1], heading: a + Math.PI / 2 }, by = F.at(cu + 1.35, cv - 0.4), his: Mark = { x: by[0], y: by[1], heading: a + Math.PI / 2 }
      const g = q.garage, out: Mark = { x: g.x, y: g.y, heading: g.heading }, run0 = from(out, 9, 5.5, 0), run1 = from(out, -12, 6.5, 0)
      return {
        shots: {
          sets: { from: from(me, 1.15, -1.75, 1.75), to: from(me, 0.95, -1.35, 1.62), at: from(me, 0.12, 0.9, 1.12), fov: 44, secs: 5 }, tape: { from: from(out, -4.2, 0.4, 3.0), at: from(out, 1.5, 6.4, 0.7), fov: 58, hand: 0, secs: 9, look: { tv: 1 } }, me: face(me, EYES, 1.25, 0.4, 38),
          hero: { from: W(cu - 3.4, cv - 3.6, 0.55), to: W(cu - 0.6, cv - 4.5, 0.85), at: W(cu, cv, 0.75), fov: 40, secs: 7 }, boot: { from: W(cu + 3.2, cv - 1.4, 1.35), at: W(cu + 0.7, cv - 0.1, 1.3), fov: 40, secs: 4 }, cam4: { from: W(F.plan.gate[1] + 0.5, F.plan.fence[1] + 0.1, 3.3), at: W(cu + 1.2, cv - 0.3, 1.5), fov: 34, fov2: 10, secs: 5, hand: 0, look: { tv: 1 } },
        },
        begin: () => { D.put(me); F.tv = true; q.sound('static') },
        beats: [{ shot: 'sets', line: l[0] }, { shot: 'tape', do: 'tape', line: l[1] }, { line: l[2] }, { hold: 1.4 }, { do: 'stop', hold: 0.5 }, { do: 'live', shot: 'me', line: l[3] }, { do: 'car', shot: 'hero', line: l[4] }, { shot: 'boot', line: l[5] }, { do: 'watch', shot: 'cam4', line: l[6] }, { do: 'smile', hold: 1.6 }],
        events: {
          tape: () => { q.tape(true); q.cam('CAM 4   20.06.1999   03:32:41', 1); D.leave(); K.put({ x: run0[0], y: run0[1], heading: 0 }); K.walk({ x: run1[0], y: run1[1], heading: 0 }, 5.6); q.sound('static') }, stop: () => { q.cam('CAM 4   20.06.1999   03:33:33   NO SIGNAL', 1); q.sound('static') }, live: () => { q.tape(false); K.leave(); D.put(me); q.cam(null) },
          car: () => D.put(his), watch: () => { q.cam('CAM 4   LIVE', 1); const p = F.at(F.plan.gate[1], F.plan.fence[1]); D.look = { x: p[0], y: p[1] } }, smile: () => q.cam('CAM 4   LIVE   SMILE DETECTED', 1),
        },
        end: () => { q.tape(false); q.cam(null) },
      }
    },
    /** Three men, a van and a television that is not theirs. */
    couriers(l: Line[]): Scene {
      const p = q.couriers.people, van = q.couriers.vans[0], mid = { x: (p[0].x + p[1].x + p[2].x) / 3, y: (p[0].y + p[1].y + p[2].y) / 3 }, n = facing(van, mid), me: Mark = { x: mid.x - Math.sin(n) * 3.3, y: mid.y + Math.cos(n) * 3.3, heading: n + Math.PI }, m = p.slice(0, 3).map(c => ({ x: c.x, y: c.y, heading: facing(c, me) }))
      const V: Mark = { x: van.x, y: van.y, heading: van.heading }, cu = (k: number, d = 1.45, side = 0.35, fov = 34) => face(m[k], EYES + (k === 0 ? 0.08 : 0), d, side, fov)
      return {
        mark: me, shots: {
          wide: { from: from(me, 3.8, -4.2, 1.1), to: from(me, 2.6, -3.4, 1.35), at: [mid.x, mid.y, 1.25], fov: 44, secs: 5 }, me: face(me, EYES, 1.5, 0.38), c0: cu(0), c1: cu(1, 1.5, -0.4), c2: cu(2, 1.4, 0.4), belt: { from: from(m[2], 0.25, 0.95, 1.2), at: from(m[2], 0.05, 0, 0.98), fov: 36, secs: 4 }, past: over(me, m[0], EYES, EYES, 0.45, 34),
          loot: { from: from(V, 3.0, 0.15, 1.55), to: from(V, 2.35, 0.25, 1.45), at: from(V, 0.6, 0.25, 1.15), fov: 42, secs: 4 }, tight: face(me, EYES, 1.05, 0.12, 26, { fov2: 15, secs: 2.2 }), snap: face(m[0], EYES + 0.08, 2.2, 0.1, 34, { fov2: 13, secs: 0.28, hand: 2 }),
        },
        begin: () => { D.put(me); D.look = p[0]; for (let k = 0; k < 3; k++) q.turn(k, me) },
        beats: [{ shot: 'wide', hold: 0.8 }, ...cover(l, ['me', 'c0', 'c1', 'c0', 'me', 'c2', 'loot', 'c1', 'c0', 'me', 'c2', 'belt', 'past', 'loot', 'tight', 'c2', 'snap'])],
      }
    },
    /** A hat over a hedge. */
    szelma(l: Line[]): Scene {
      const s = q.estate.szelma, his: Mark = { x: s.x, y: s.y, heading: s.rest }, p = from(his, -0.35, 2.7, 0), me: Mark = { x: p[0], y: p[1], heading: facing({ x: p[0], y: p[1] }, his) }; his.heading = facing(his, me)
      return {
        mark: me, shots: { wide: { from: from(me, 3.6, -2.8, 1.55), to: from(me, 2.8, -2.2, 1.7), at: from(me, -0.2, 1.4, 1.3), fov: 44, secs: 5 }, him: face(his, 1.50, 1.55, 0.3, 34, { from: from(his, 0.3, 1.6, 1.66), to: from(his, 0.22, 1.35, 1.62), at: from(his, 0, 0, 1.44) }), me: face(me, EYES, 1.4, -0.4, 36), close: { from: from(his, -0.1, 1.15, 1.60), to: from(his, -0.05, 0.95, 1.57), at: from(his, 0, 0, 1.47), fov: 32, fov2: 26, secs: 5 }, over: over(me, his, EYES, 1.46) },
        begin: () => { D.put(me); D.look = his },
        beats: [{ shot: 'wide', hold: 0.7 }, { shot: 'him', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'close', line: l[2] }, { do: 'glass', wait: 'glass' }, { do: 'back', shot: 'me', line: l[3] }, { shot: 'him', line: l[4] }, { line: l[5] }, { shot: 'close', line: l[6] }, { shot: 'me', line: l[7] }, { shot: 'close', line: l[8] }, { shot: 'over', line: l[9] }],
        events: { glass: () => D.leave(), back: () => { D.put(me); D.look = his } },
      }
    },
    /** Plot 3 from above: how big it is, and how much of it there is. */
    villa(l: Line[]): Scene {
      const E = q.estate, W = (u: number, v: number, h: number): P3 => [...E.site(u, v), h], b = E.site(SITE.board[0] + 0.4, SITE.board[1] - 1.5), me: Mark = { x: b[0], y: b[1], heading: E.plan.site.a }
      return { mark: me, shots: { rise: { from: W(SITE.board[0] + 2.6, SITE.board[1] - 4.2, 1.6), to: W(-1, -17, 13), at: W(-2, -4, 1.4), at2: W(3, 3, 0), fov: 46, secs: 7 }, me: face({ ...me, heading: me.heading + Math.PI }, EYES, 1.5, 0.4, 38) }, begin: () => D.put(me), beats: [{ shot: 'rise', line: l[0], hold: 5.2 }, { do: 'turn', shot: 'me', line: l[1] }], events: { turn: () => D.put({ ...me, heading: me.heading + Math.PI }) } }
    },
    /** Three questions, six papers, and an engine that starts. */
    follow(l: Line[]): Scene {
      const s = this.szelma([...l, ...l]), E = q.estate, [px, py] = [498.2, 268.1]; void E
      return { mark: s.mark, shots: { ...s.shots, van: { from: [px - 9, py - 6.5, 1.1], to: [px - 7.5, py - 5.5, 1.3], at: [px, py, 1.3], at2: [px + 9, py + 2.4, 1.2], fov: 38, secs: 4 } }, begin: s.begin, events: s.events, beats: [{ shot: 'wide', hold: 0.6 }, { shot: 'him', line: l[0] }, { shot: 'close', line: l[1] }, { do: 'case', wait: 'case' }, { shot: 'him', line: l[2] }, { do: 'van', shot: 'van', line: l[3], hold: 3.4 }, { shot: 'me', line: l[4] }, { shot: 'close', line: l[5] }] }
    },
    clue: (id: keyof typeof CLUES) => CLUES[id],
  }
}
export type Scenes = ReturnType<typeof scenes>
