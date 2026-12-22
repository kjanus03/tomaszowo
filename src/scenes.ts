/** The cutscenes: where everybody stands, what the camera sees, what happens between the words. The words are in `quests.ts`. */
import { Vector3 } from 'three'
import type { Camp } from './camp'
import type { Couriers } from './ciuchex'
import { type Beat, cover, type Shot } from './director'
import type { Fort } from './fort'
import { YARD } from './fort'
import type { GarageDoor, Spot } from './frame'
import type { Part } from './kamil'
import type { NightPlan } from './night'
import { CLUES, GATE, NIGHT, NIGHTS, PLEAS, QUIZ } from './quests'
import { RELEASE } from './rig'
import type { Mark, Scene, Stage } from './stage'
import type { Line } from './story'
import type { Estate } from './tomaszowo2'
import { SITE } from './tomaszowo2'
import type { Witnesses } from './witnesses'

type P3 = [number, number, number]
const fwd = (h: number) => [-Math.sin(h), Math.cos(h)] as const, right = (h: number) => [Math.cos(h), Math.sin(h)] as const
/** A point `v` metres in front of somebody and `u` to their right, `h` above the ground. */
export const from = (m: Mark, u: number, v: number, h: number): P3 => { const f = fwd(m.heading), r = right(m.heading); return [m.x + r[0] * u + f[0] * v, m.y + r[1] * u + f[1] * v, h] }
const from2 = (m: Mark, u: number, v: number) => { const [x, y] = from(m, u, v, 0); return { x, y } }
export const facing = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.atan2(-(b.x - a.x), b.y - a.y)
/** A face: `z` how high the eyes are, `d` how far the camera, `side` how far off the middle it stands. The camera comes a little closer. */
export const face = (m: Mark, z: number, d = 1.5, side = 0.35, fov = 34, o: Partial<Shot> = {}): Shot => ({ from: from(m, side, d, z + 0.02), to: from(m, side * 0.8, d * 0.88, z + 0.01), at: from(m, 0, 0.05, z - 0.045), fov, secs: 6, ...o })
/** The face of somebody who looks at `to`: the camera stands almost where they look. */
export const toward = (m: Mark, to: { x: number; y: number }, z: number, d = 1.3, off = 0.32, fov = 36, most = 1.0): Shot => { const a = facing(m, to) - m.heading, turn = Math.max(-most, Math.min(most, Math.atan2(Math.sin(a), Math.cos(a)))); return face({ ...m, heading: m.heading + turn }, z, d, off, fov) }
/** Somebody who sits: the head is in front of the seat. */
export const bent = (m: Mark, v = 0.22): Mark => { const f = fwd(m.heading); return { x: m.x + f[0] * v, y: m.y + f[1] * v, heading: m.heading } }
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
  // the night of Kamil
  night: NightPlan; hill: { x: number; y: number }; folk: Witnesses
  /** the player walks this part himself */ walk(part: Part): void
  flash(k: number): void; van(at: Mark | null): void
  /** takes a picture of what is on the screen; shows it or puts it away */ snap(): void; photo(on: boolean): void
  /** moves the light of the fire, null puts it back; `k`: how big it is */ fire(at: { x: number; y: number } | null, k?: number): void
  /** Wzgórze Kammlera is put up, or taken away */ mound(on: boolean): void
  /** a yellow can in his left hand */ tin(on: boolean): void
  /** nothing is to be seen, only heard and read */ black(on: boolean): void; /** lightning, now */ strike(): void; /** the lamps of a car that is not in the picture: where they are and which way they shine */ beam(at: Mark | null): void
  /** the lights go out round a place, up to `r` metres from it (0: everywhere), for `secs` seconds; null: they are on again */ dim(at: { x: number; y: number; r: number } | null, secs?: number): void
  /** a round shadow goes over the ground from one place to another */ shade(from: { x: number; y: number }, to: { x: number; y: number }, secs: number): void
  /** the grass there has been walked on for a long time; null: nowhere */ tread(at: { x: number; y: number } | null, r?: number): void
}
/** Wzgórze Kammlera is next to Bukowina, not on this map: a set that is put up in the meadow while somebody tells of it. */
export const HILL = { x: -428, y: -292, r: 52, h: 9.5 }
/** `THROW`: how long a throw takes, s */
export const EYES = 1.66, SIT = 1.13, THROW = 0.85

/** Domel and Kamil by the fire that night: behind the backs of two of them, where nothing grows for sixty metres; the field on his right hand, Kamil in front of him. */
export function couple(camp: Camp) { const c = camp.at, field = c.heading + 3.5 * 2 * Math.PI / 7 + Math.PI / 2, F = [Math.cos(field), Math.sin(field)], T = [-F[1], F[0]], thief: Mark = { x: c.x + F[0] * 3.4 - T[0] * 0.46, y: c.y + F[1] * 3.4 - T[1] * 0.46, heading: field }, him: Mark = { x: thief.x + T[0] * 0.92, y: thief.y + T[1] * 0.92, heading: field + Math.PI }; return { F, thief, him, far: { x: thief.x + F[0] * 30, y: thief.y + F[1] * 30 }, past: { look: { past: 0.6 }, hand: 2.5 } } }
export function scenes(q: Set) {
  const { stage } = q, D = stage.domel, K = stage.kamil
  const pair = () => couple(q.camp)
  return {
    /** Seven round a fire. For a few seconds it is last night again: something Kamil said, a watch that was not his, a quarter turn, and the field. */
    campfire(l: Line[]): Scene {
      const c = q.camp.at, seats = q.camp.seats, angle = seats.map(s => Math.atan2(s.y - c.y, s.x - c.x)).sort((a, b) => a - b), gap = angle.map((a, k) => ({ a, w: (angle[(k + 1) % angle.length] - a + 2 * Math.PI) % (2 * Math.PI) })).sort((a, b) => b.w - a.w)[0], mid = gap.a + gap.w / 2
      const me: Mark = { x: c.x + Math.cos(mid) * 2.5, y: c.y + Math.sin(mid) * 2.5, heading: 0 }; me.heading = facing(me, c); 
      const { F, thief, him, far, past } = pair()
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
          { shot: 'said', do: 'dream', hold: 0.35 }, { do: 'mumble', hold: 1.35 }, { shot: 'what', line: NIGHT, hold: 1.5, cut: true }, { shot: 'time', do: 'show', hold: 0.8 }, { do: 'snatch', hold: 0.34 }, { shot: 'grab', do: 'took', hold: 0.55 }, { shot: 'turn', do: 'turn', hold: 0.55 }, { do: 'hurl', hold: THROW * RELEASE }, { do: 'release', hold: 0.26 }, { shot: 'field', hold: 1.6 },
          { do: 'wake', shot: 'me', hold: 0.7 }, { line: l[3] }, { shot: 's4', line: l[4], do: 'on' }, { shot: 'low', line: l[5] }],
        events: { guitar: () => { D.look = seats[0] }, 
          dream: () => { q.dream(true); q.sound('memory'); D.put(thief); K.put(him); D.look = him; K.look = thief; stage.watch.wear(); q.tin(true) }, mumble: () => { K.body.say(1.2); q.sound('mumble') }, show: () => { K.look = null; K.act('show', 99, 'show') }, snatch: () => { D.grip = K.body.rig.where('handL', new Vector3()).applyMatrix4(K.body.group.matrixWorld); D.act('snatch', 0.8, 'clutch') }, took: () => { stage.watch.take(); q.sound('snatch') },
          turn: () => { q.tin(false); D.grip = null; D.turn(-Math.PI / 2, 0.42); K.look = far }, hurl: () => { D.act('hurl', THROW); q.sound('hurl') }, release: () => stage.watch.hurl(F[0], F[1]), wake: () => { q.dream(false); stage.watch.drop(); K.leave(); D.put(me); D.look = seats[0] }, on: () => { D.look = seats[4] },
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
    /** The key turns, the door does not: a bolt. Then a boot against the bolt, seen from behind and from inside. */
    garage(l: Line[]): Scene { const s = this.kick(l.slice(2)); return { ...s, beats: [{ shot: 'key', do: 'key', hold: 0.6 }, { line: l[0] }, { shot: 'tight', do: 'shake', line: l[1] }, ...s.beats] } },
    /** A boot against a bolt, seen from behind and then from inside. */
    kick(l: Line[]): Scene {
      const g = q.garage, out: Mark = { x: g.x, y: g.y, heading: g.heading }, me: Mark = { x: from(out, -0.15, 0.92, 0)[0], y: from(out, -0.15, 0.92, 0)[1], heading: g.heading + Math.PI }, inn = from(out, 0.1, -1.0, 0), floor = g.bottom   // the floor of the garage is `floor`, not the ground outside
      void floor
      return {
        mark: me, shots: { key: { from: from(me, 0.75, -0.25, 1.35), to: from(me, 0.68, -0.18, 1.3), at: from(me, 0.02, 0.55, 1.08), fov: 34, secs: 4 }, tight: { from: from(me, -0.9, -0.55, 1.62), at: from(me, 0, 0.35, 1.45), fov: 38, secs: 4 }, back: { from: from(me, 1.3, -2.3, 1.25), to: from(me, 1.15, -1.9, 1.2), at: from(me, 0, 0.9, 1.1), fov: 44, secs: 3 }, inside: { from: from(out, 0.35, -4.2, 1.35), to: from(out, 0.2, -3.6, 1.35), at: from(out, 0, 0.6, 1.25), fov: 52, secs: 5, hand: 1 }, me: face({ x: inn[0], y: inn[1], heading: g.heading + Math.PI }, EYES, 1.35, 0.4, 38), table: { from: from(out, -0.75, -1.25, 1.55), to: from(out, -0.35, -1.65, 1.35), at: from(out, 0.22, -2.3, 0.8), fov: 40, secs: 5 } },
        begin: () => D.put(me),
        beats: [{ shot: 'back', hold: 0.7 }, { do: 'boot', hold: 0.42 }, { do: 'bang', shot: 'inside', hold: 1.25 }, { line: l[0], do: 'enter' }, { shot: 'me', line: l[1] }, { shot: 'table', line: l[2] }],
        events: { key: () => { const [x, y] = from(me, 0, 0.5, 0); D.grip = new Vector3(x, y, stage.ground(x, y) + 1.02); D.act('snatch', 1.6); q.sound('lock') }, shake: () => { D.grip = null; D.act('shove', 0.7); q.sound('pound') }, boot: () => D.act('kick', 0.95), bang: () => q.kick(), enter: () => D.walk({ x: inn[0], y: inn[1], heading: me.heading }, 1.3) },
      }
    },
    /** Through his cameras: he asks, the player answers. */
    gate(l: Line[]): Scene {
      const F = q.fort, [, v0] = F.plan.fence, [, g1] = F.plan.gate, a = F.plan.a * Math.PI / 180, W = (u: number, v: number, h: number): P3 => [...F.at(u, v), h], [bx, by] = F.at(g1 + 0.28, v0 - 1.0), me: Mark = { x: bx, y: by, heading: a }, [kx, ky] = F.at(...F.plan.car)
      const cam = (u: number, v: number, h: number, fov: number, o: Partial<Shot> = {}): Shot => ({ from: W(u, v, h), at: [bx, by, 1.35], fov, secs: 12, fov2: fov * 0.78, hand: 0, look: { tv: 1 }, ...o })
      const looks = ['cam4', 'cam2', 'near'], says = (x: Line[], shot: string): Beat[] => x.map((line, k) => k ? { line } : { line, shot })
      /** One question after another: what the player picks, Domel says. A normal answer means the siren and the same question again. */
      const question = (k: number): Beat[] => k === QUIZ.length ? [...cover(GATE.passed, ['eye2', 'me', 'eye2']), ...cover(GATE.test, ['tins'])] : [{ shot: looks[k], do: 'radio', ask: { id: QUIZ[k].ask, options: QUIZ[k].options.map(o => ({
        text: o.text, then: [{ shot: 'me', line: { who: 'domel', text: o.text.replace(/\w$/, '$&.') } }, ...(o.right ? [...says(o.says, 'eye'), ...question(k + 1)] : [{ do: 'siren', shot: 'eye2', hold: 0.5 }, ...says(o.says, 'eye2'), { again: true, shot: looks[k] }])] as Beat[],
      })) } }]
      return {
        mark: me, shots: {
          buzz: { from: from(me, -0.75, 0.15, 1.45), at: from(me, 0.02, 0.8, 1.32), fov: 38, secs: 3 }, cam4: cam(g1 + 0.6, v0 + 0.1, 3.25, 46), cam2: cam(g1 + 4.6, v0 - 6.2, 4.4, 26, { at: [bx, by, 1.15] }), near: cam(g1 + 0.6, v0 + 0.1, 3.25, 24, { at: [bx, by, 1.58] }), me: { from: from(me, -1.02, 0.55, 1.66), to: from(me, -0.92, 0.50, 1.66), at: from(me, 0, 0.04, 1.60), fov: 36, secs: 6 },
          eye: { from: from(me, 1.35, -0.25, 1.5), to: from(me, 1.25, -0.1, 1.6), at: W(g1 + 0.34, v0 - 0.08, 3.0), fov: 34, fov2: 28, secs: 5 }, eye2: { from: from(me, 0.95, -0.45, 1.75), at: W(g1 + 0.5, v0 + 0.04, 3.28), fov: 24, fov2: 9, secs: 3.4 },
          car: { from: from(me, -1.5, -1.7, 1.75), to: from(me, -1.4, -1.35, 1.7), at: [kx, ky, 0.8], fov: 40, secs: 4 }, tins: { from: W(5.2, v0 - 5.2, 1.5), to: W(3.8, v0 - 4.4, 1.7), at: W(2.9, v0, 2.5), fov: 44, secs: 6 },
        },
        begin: () => { D.put(me); D.look = null; const [gx, gy] = from(me, 0, 0.53, 0); D.grip = new Vector3(gx, gy, stage.ground(gx, gy) + 1.20) },
        beats: [{ shot: 'buzz', do: 'press', hold: 0.42 }, { do: 'buzz', hold: 1.0 }, { shot: 'cam4', hold: 0.9 }, ...cover(l, [undefined, 'me', 'eye', 'car', 'eye2', 'eye']), ...question(0)],
        events: { siren: () => q.siren(), press: () => D.act('snatch', 1.1), buzz: () => q.sound('buzz'), radio: () => q.sound('radio') }, end: () => q.cam(null),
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
        beats: [{ shot: 'sets', line: l[0] }, { shot: 'tape', do: 'tape', line: l[1] }, { line: l[2] }, { hold: 0.5 }, { do: 'over', hold: 1.9 }, { do: 'stop', hold: 0.5 }, { do: 'live', shot: 'me', line: l[3] }, { line: l[4] }, { do: 'car', shot: 'hero', line: l[5] }, { shot: 'boot', line: l[6] }, { do: 'watch', shot: 'cam4', line: l[7] }, { do: 'smile', hold: 1.6 }],
        events: {
          tape: () => { q.tape(true); q.cam('KAM 4   20.06.1999   03:32:41', 1); D.leave(); K.put({ x: run0[0], y: run0[1], heading: 0 }); K.walk({ x: run1[0], y: run1[1], heading: 0 }, 5.6); q.sound('static') }, over: () => { q.shade(from2(out, 13, 5.2), from2(out, -11, 6.6), 2.4); q.sound('hiss') }, stop: () => { q.cam('KAM 4   20.06.1999   03:33:33   BRAK SYGNAŁU', 1); q.sound('static') }, live: () => { q.tape(false); K.leave(); D.put(me); q.cam(null) },
          car: () => D.put(his), watch: () => { q.cam('KAM 4   NA ŻYWO', 1); const p = F.at(F.plan.gate[1], F.plan.fence[1]); D.look = { x: p[0], y: p[1] } }, smile: () => q.cam('KAM 4   NA ŻYWO   WYKRYTO UŚMIECH', 1),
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
        beats: [{ shot: 'wide', hold: 0.8 }, ...cover(l, ['me', 'c0', 'c1', 'c0', 'c2', 'c0', 'me', 'c2', 'loot', 'c1', 'c0', 'me', 'c2', 'belt', 'past', 'loot', 'tight', 'c2', 'snap'])],
      }
    },
    /** A hat over a hedge. */
    szelma(l: Line[]): Scene {
      const s = q.estate.szelma, his: Mark = { x: s.x, y: s.y, heading: s.rest }, p = from(his, -0.35, 2.7, 0), me: Mark = { x: p[0], y: p[1], heading: facing({ x: p[0], y: p[1] }, his) }; his.heading = facing(his, me)
      return {
        mark: me, shots: { wide: { from: from(me, 3.6, -2.8, 1.55), to: from(me, 2.8, -2.2, 1.7), at: from(me, -0.2, 1.4, 1.3), fov: 44, secs: 5 }, him: face(his, 1.50, 1.55, 0.3, 34, { from: from(his, 0.3, 1.6, 1.66), to: from(his, 0.22, 1.35, 1.62), at: from(his, 0, 0, 1.44) }), me: face(me, EYES, 1.4, -0.4, 36), close: { from: from(his, -0.1, 1.15, 1.60), to: from(his, -0.05, 0.95, 1.57), at: from(his, 0, 0, 1.47), fov: 32, fov2: 26, secs: 5 }, over: over(me, his, EYES, 1.46) },
        begin: () => { D.put(me); D.look = his },
        beats: [{ shot: 'wide', hold: 0.7 }, { shot: 'him', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'close', line: l[2] }, { do: 'glass', wait: 'glass' }, { do: 'back', shot: 'me', line: l[3] }, { shot: 'him', line: l[4] }, { line: l[5] }, { shot: 'close', line: l[6] }, { shot: 'me', line: l[7] }, { shot: 'close', line: l[8] }, { shot: 'me', line: l[9] }, { shot: 'him', line: l[10] }, { shot: 'over', line: l[11] }],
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

    // --- the way of Kamil
    /** They tell him what he did. */
    ask(l: Line[]): Scene {
      const f = this.campfire([...l, ...l]), seats = q.camp.seats, me = f.mark!, at = (k: number) => toward(bent(seats[k]), me, SIT + 0.02, 1.4, 0.3)
      return { mark: me, begin: f.begin, shots: { ...f.shots, s1: at(1), s3: at(3), s5: at(5), far: { from: from(me, -1.6, -3.4, 1.5), to: from(me, -1.2, -2.7, 1.6), at: from(me, 0.4, 3, 0.9), fov: 44, secs: 6 } }, beats: [{ shot: 'far', hold: 0.7 }, ...cover(l, ['me', 's4', 'me', 's1', 's0', 's5', 'me', 's3'])], events: {} }
    },
    /** The watch in the grass; then the fight, and Kamil who runs. */
    watch(l: Line[]): Scene {
      const s = q.spots.field, f = this.campfire(l), N = NIGHTS.watch, n = N.night, c = q.camp.at, me: Mark = { x: s.x - 0.35, y: s.y - 0.45, heading: 0 }; me.heading = facing(me, { x: c.x, y: c.y + 9 }); const { thief, him, past } = pair(), wood = { x: q.night.flee.to[0] + 40, y: q.night.flee.to[1] + 6 }, eye = (a: Mark, z = EYES) => over(a === thief ? him : thief, a, EYES, z, 0.5, 36), shots: Scene['shots'] = {
        grass: { from: from(me, 0.9, 1.7, 0.28), to: from(me, 0.7, 1.35, 0.30), at: from(me, 0.05, 0.35, 0.45), fov: 40, secs: 4 }, me: face(me, EYES, 1.45, -0.35), dial: { from: from(me, 0.46, 0.72, 1.62), to: from(me, 0.40, 0.64, 1.58), at: from(me, 0.12, 0.33, 1.29), fov: 22, secs: 5 }, far: { from: from(me, 1.7, -3.6, 1.9), to: from(me, 1.3, -2.8, 1.8), at: from(me, 0, 4, 1.4), fov: 46, secs: 6 },
        kam: { ...eye(him), ...past }, dom: { ...eye(thief), ...past }, side: { from: from(thief, 3.0, 0.40, 1.30), to: from(thief, 2.6, 0.46, 1.25), at: from(thief, 0, 0.46, 1.15), fov: 42, secs: 2, ...past }, alan: { ...f.shots.s0, ...past }, down: f.shots.wide, glimpse: f.shots.wide, wood: { from: from(me, 0.6, -1.4, 1.75), at: [wood.x, wood.y, 5], fov: 40, fov2: 27, secs: 5 },
      }
      return {
        mark: me, shots, begin: () => { D.put(me, 'pet'); stage.watch.drop() },
        beats: [
          { shot: 'grass', hold: 1.1 }, { shot: 'dial', do: 'up', line: l[0] }, { line: l[1] }, { shot: 'me', do: 'wrist', line: l[2] }, { shot: 'far', line: l[3], hold: 3 },
          { do: 'night', shot: 'kam', hold: 0.8 }, { line: n[0] }, { shot: 'dom', line: n[1] }, { shot: 'kam', line: n[2] }, { shot: 'side', do: 'swing', hold: 0.40 }, { do: 'duck', hold: 0.55 }, { shot: 'alan', line: n[3], hold: 1.2, cut: true }, { shot: 'side', do: 'shove', hold: 0.22 }, { do: 'fall', hold: 0.9 }, { shot: 'kam', line: n[4] }, { do: 'walk', wait: 'walk' },
          { do: 'lying', shot: 'down', hold: 1.5 }, { do: 'glimpse', shot: 'glimpse', hold: 1.7 }, { do: 'wake', shot: 'me', line: N.after[0] }, { shot: 'wood', do: 'look', line: N.after[1] },
        ],
        events: {
          up: () => { D.put(me, 'clutch'); stage.watch.take(); q.sound('pocket') }, wrist: () => { D.put(me); stage.watch.put() }, night: () => { q.dream(true); q.sound('memory'); stage.watch.drop(); D.put(thief); K.put(him); D.look = him; K.look = thief },
          swing: () => { D.look = null; D.act('hurl', 0.8); q.sound('hurl') }, duck: () => K.act('dodge', 0.7), shove: () => { K.act('shove', 0.7); q.sound('punch') }, fall: () => { D.state = 'down'; q.sound('fall'); q.shake(0.5) }, walk: () => q.walk('flee'),
          lying: () => { K.leave(); if (D.state !== 'down') { const [x, y] = q.night.flee.way[0]; D.put({ x, y, heading: facing({ x, y }, wood) }, 'down') } D.pace = 0; const h = D.heading, m: Mark = { x: D.x, y: D.y, heading: h }; shots.down = { from: from(m, 0.5, -1.4, 2.6), to: from(m, 0.3, -1.1, 2.1), at: from(m, 0, -0.9, 0.2), fov: 44, secs: 3, ...past }; shots.glimpse = { from: from(m, 0.4, -2.6, 0.45), at: [wood.x, wood.y, 4], fov: 46, fov2: 38, secs: 2, ...past } },
          glimpse: () => { q.sound('flash'); q.flash(0.55) }, wake: () => { q.dream(false); K.leave(); D.put(me); stage.watch.put() }, look: () => { D.look = wood },
        }, end: () => { stage.owner = true },
      }
    },
    /** A hen, a flash, and a picture with somebody in it. */
    jurek(l: Line[]): Scene {
      const P = q.night.jurek, W = q.folk, J: Mark = { x: P.stands[0], y: P.stands[1], heading: 0 }, hens = { x: P.hens[0], y: P.hens[1] }; J.heading = facing(J, hens); const p = from(J, -1.6, 1.9, 0), me: Mark = { x: p[0], y: p[1], heading: 0 }; me.heading = facing(me, J)
      const k = from(J, 0.55, 3.6, 0), him: Mark = { x: k[0], y: k[1], heading: J.heading + Math.PI - 0.25 }, h = from(J, -0.32, 1.55, 0), N = NIGHTS.jurek, n = N.night, past = { look: { past: 0.4 }, hand: 1.2 }, dark = { x: J.x, y: J.y }
      const pose = () => { W.calm = true; const q = W.hens[0]; q.x = h[0]; q.y = h[1]; q.heading = J.heading + Math.PI + 0.5; q.v = 0; q.peck = 0; W.hens.forEach((o, i) => { if (i && Math.hypot(o.x - J.x, o.y - J.y) < 2.4) { const a = from(J, (i % 2 ? 1 : -1) * (1 + i * 0.25), 2.6 + i * 0.3, 0); o.x = a[0]; o.y = a[1] } }) }
      return {
        mark: me, shots: {
          hen: { from: from(J, -0.1, 0.55, 0.30), to: from(J, -0.16, 0.72, 0.30), at: [h[0], h[1], 0.26], fov: 32, secs: 5 }, me: face(me, EYES, 1.45, 0.35), jur: face({ ...J, heading: facing(J, me) }, 1.62, 1.4, -0.32, 34), dark: { from: [P.from[0] - 3, P.from[1] - 1.4, 1.9], to: [P.from[0] - 1.8, P.from[1] - 1, 1.8], at: [dark.x, dark.y, 1.5], fov: 48, secs: 3, ...past },
          wideN: { from: from(J, 3.0, 1.0, 1.5), to: from(J, 2.5, 1.2, 1.45), at: from(J, -0.2, 1.9, 1.2), fov: 46, secs: 4, ...past }, kam: { ...face(him, EYES, 1.5, 0.35), ...past }, jurN: { ...face({ ...J, heading: facing(J, him) }, 1.62, 1.35, -0.3, 34), ...past }, henN: { from: from(J, -0.1, 0.55, 0.30), to: from(J, -0.16, 0.72, 0.30), at: [h[0], h[1], 0.26], fov: 32, secs: 5, ...past }, photo: { from: from(J, -0.12, 0.50, 0.33), at: from(J, 0.10, 5.6, 0.82), fov: 40, hand: 0.2, secs: 3 },
        },
        begin: () => { D.put(me); D.look = null; pose(); W.jurek.state = 'snap'; W.jurek.look = null },
        beats: [
          { shot: 'hen', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'jur', do: 'lower', line: l[2] }, { shot: 'me', line: l[3] }, { shot: 'jur', line: l[4] }, { shot: 'me', line: l[5] },
          { do: 'night', shot: 'dark', hold: 1.6 }, { do: 'walk', wait: 'walk' }, { do: 'meet', shot: 'wideN', line: n[0] }, { shot: 'kam', line: n[1] }, { shot: 'jurN', line: n[2] }, { shot: 'kam', line: n[3] }, { shot: 'jurN', line: n[4] }, { shot: 'kam', line: n[5] }, { shot: 'henN', do: 'cluck', line: n[6] }, { shot: 'photo', do: 'pose', hold: 0.9 }, { do: 'flash', hold: 0.55 }, { shot: 'jurN', do: 'lowerN', line: n[7] },
          { do: 'wake', shot: 'me', line: N.after[0] }, { line: N.after[1] }, { do: 'away', line: N.after[2] }, { shot: 'jur', line: N.after[3] },
        ],
        events: {
          lower: () => { W.jurek.state = 'stand'; W.jurek.look = me; D.look = J }, night: () => { q.dream(true); q.sound('memory'); D.leave(); W.clear(); W.jurek.put(J, 'snap'); W.flash = 0.16; q.sound('flash') }, walk: () => q.walk('jurek'), meet: () => { K.put(him); K.look = J; W.flash = 0; W.jurek.put({ ...J }, 'stand'); W.jurek.look = him; pose() }, cluck: () => q.sound('cluck'),
          pose: () => { W.jurek.leave(); const b = from(J, 0.62, 5.2, 0); K.put({ x: b[0], y: b[1], heading: J.heading + Math.PI + 0.1 }); [[-1.9, 9.6], [2.4, 10.4], [3.9, 9.4]].forEach(([u, v], i) => { const a = from(J, u, v, 0); W.mount(i, a[0], a[1], J.heading + 1.25 + 0.2 * i, 1.6) }) }, flash: () => { W.flash = 0.45; q.sound('flash'); K.body.wink(0.5); q.snap() }, lowerN: () => { K.put(him); W.jurek.put({ ...J }, 'stand'); W.jurek.look = him; K.look = J; for (const b of W.bikes) b.on = false; for (const c of W.kids) c.leave() },
          wake: () => { q.dream(false); K.leave(); W.home(); W.jurek.state = 'stand'; W.jurek.look = me; D.put(me); D.look = J; q.photo(true); q.sound('paper') }, away: () => { /* the picture stays until he has seen the bicycles */ },
        }, end: () => { q.photo(false); W.home() },
      }
    },
    /** Three children, a hill, a storm and those who live under it. */
    kids(l: Line[]): Scene {
      const s = q.spots.kids, P = q.night.kids, W = q.folk, me: Mark = { x: s.x, y: s.y - 1.5, heading: 0 }, at = (k: number): Mark => ({ x: W.kids[k].x, y: W.kids[k].y, heading: W.kids[k].heading }), kid = (k: number, o: Partial<Shot> = {}) => ({ ...toward(at(k), me, 1.30 - 0.05 * k, 1.2, k ? -0.26 : 0.28, 38), ...o }), H = q.hill, past = { look: { past: 0.4 }, hand: 1.5 }, N = NIGHTS.kids, n = N.night
      const M: Mark = { x: P.meet[0], y: P.meet[1], heading: 2.0 }, side = facing(M, { x: M.x - 6, y: M.y - 3 }), end: Mark = { x: P.to[0], y: P.to[1], heading: 0 }, L = P.lamps.at(-1)!, back = P.lamps.at(-2)!; end.heading = facing(end, { x: back[0], y: back[1] }); M.heading = side; const stop = [0, 1, 2].map(k => from(M, (k - 1) * 1.15, 2.1 + 0.35 * (k % 2), 0)), top = (a: number, r: number): Mark => ({ x: H.x + Math.cos(a) * r, y: H.y + Math.sin(a) * r, heading: a + Math.PI / 2 })
      const near = (k: number): Shot => ({ from: [stop[k][0] + (M.x - stop[k][0]) * 0.52 + 0.25, stop[k][1] + (M.y - stop[k][1]) * 0.52, 1.36], at: [stop[k][0], stop[k][1], 1.16 - 0.03 * k], fov: 42, secs: 4, ...past })
      return {
        mark: me, shots: {
          all: { from: from(me, 2.4, -2.0, 1.75), to: from(me, 1.8, -1.4, 1.6), at: from(me, 0, 3.0, 0.95), fov: 46, secs: 5 }, me: face(me, EYES, 1.45, -0.35), k0: kid(0), k1: kid(1), k2: kid(2),
          hill: { from: [H.x - 6, H.y - 19, 0.9], to: [H.x - 5, H.y - 15.5, 1.0], at: [H.x, H.y, 1.5], fov: 36, secs: 5, ...past }, fire: { from: [H.x + 2.9, H.y - 2.7, 1.25], to: [H.x + 2.4, H.y - 2.2, 1.2], at: [H.x - 0.3, H.y + 0.3, 0.8], fov: 46, secs: 5, ...past }, rise: { from: [H.x - 0.8, H.y - 5.2, 0.9], to: [H.x - 0.6, H.y - 4.4, 1.1], at: [H.x + 0.3, H.y + 3, 1.5], fov: 52, secs: 4.5, ...past },
          come: { from: from(M, 2.6, -2.2, 1.6), to: from(M, 2.1, -1.8, 1.6), at: from(M, 0, 2.2, 1.15), fov: 46, secs: 4, ...past }, kam: { ...face(M, EYES, 1.5, 0.4), ...past }, n0: near(0), n1: near(1), n2: near(2), gone: { ...face(M, EYES, 1.9, -0.5, 40), ...past }, edge: { from: from(end, 1.1, -2.6, 1.9), to: from(end, 0.8, -2.0, 1.8), at: from(end, 0, 6, 1.3), fov: 48, secs: 5, ...past }, kamE: { ...face(end, EYES, 1.5, 0.35), ...past },
        },
        begin: () => { D.put(me); D.look = at(0); for (const k of W.kids) k.look = me },
        beats: [
          { shot: 'all', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'k1', line: l[2] }, { shot: 'k0', line: l[3] }, { shot: 'me', line: l[4] }, { shot: 'k2', line: l[5] }, { shot: 'me', line: l[6] },
          { do: 'hill', shot: 'hill', line: n[0] }, { shot: 'fire', line: n[1] }, { do: 'storm', shot: 'hill', hold: 1.3 }, { do: 'rise', shot: 'rise', line: n[2], hold: 3.6 }, { do: 'come', shot: 'come', hold: 1.3 }, { shot: 'kam', do: 'halt', line: n[3] }, { shot: 'n0', line: n[4] }, { shot: 'n1', line: n[5] }, { shot: 'n2', line: n[6] }, { do: 'off', shot: 'gone', line: n[7] }, { do: 'walk', wait: 'walk' },
          { do: 'edge', shot: 'edge', line: n[8], hold: 3.4 }, { shot: 'kamE', line: n[9] }, { do: 'wake', shot: 'k0', line: N.after[0] }, { shot: 'me', line: N.after[1] }, { shot: 'k2', line: N.after[2] }, { shot: 'k1', line: N.after[3] }, { shot: 'me', line: N.after[4] }, { shot: 'k0', line: N.after[5] },
        ],
        events: {
          hill: () => { q.dream(true); q.mound(true); q.sound('memory'); D.leave(); W.clear(); q.fire(H); W.kids.forEach((k, i) => { const m = top(0.9 + i * 2.0, 1.75); k.put({ ...m, heading: facing(m, H) }, 'stand', i !== 1) }) }, storm: () => { W.storm.set(1); q.sound('thunder'); q.flash(0.8); for (const k of W.kids) k.look = { x: H.x, y: H.y - 30 } },
          rise: () => { q.fire({ x: H.x, y: H.y - 300 }); q.sound('ghost'); q.sound('thunder'); q.flash(0.6); W.ghosts.forEach((g, i) => { const m = top(0.55 + i * 0.42, 5.2 + (i % 2)); g.put({ ...m, heading: facing(m, H) }) }); W.kids.forEach((k, i) => { const m = top(-1.9 + i * 0.7, 1.2); k.put({ ...m, heading: facing(m, H) }, 'dodge') }) },
          come: () => { q.fire(null); q.mound(false); W.storm.set(0); for (const g of W.ghosts) g.leave(); K.put(M); W.kids.forEach((_, i) => { const [x, y] = stop[i], h = M.heading + Math.PI; W.mount(i, x + Math.sin(h) * 5.8, y - Math.cos(h) * 5.8, h, 4.6) }); W.drip.set(1) }, halt: () => { W.bikes.forEach((b, i) => { b.v = 0; [b.x, b.y] = stop[i]; W.kids[i].x = b.x; W.kids[i].y = b.y }); K.look = { x: stop[1][0], y: stop[1][1] } },
          off: () => { W.bikes.forEach((b, i) => { b.v = 5.5; b.heading += 0.45 * (i - 1) + (i ? 0.9 : -0.9) }); q.sound('thunder'); K.look = null }, walk: () => { for (const k of W.kids) k.leave(); for (const b of W.bikes) b.on = false; W.drip.set(0); q.walk('kids') },
          edge: () => { K.put(end); W.ghosts.forEach((g, i) => { const a = Math.atan2(back[1] - L[1], back[0] - L[0]) + (i - 2.5) * 0.30, m = { x: L[0] + Math.cos(a) * (6.3 + (i % 2) * 1.1), y: L[1] + Math.sin(a) * (6.3 + (i % 2) * 1.1) }; g.put({ ...m, heading: facing(m, end) }) }); W.storm.set(1); q.sound('ghost') },
          wake: () => { q.dream(false); K.leave(); W.home(); D.put(me); D.look = at(0); for (const k of W.kids) k.look = me },
        }, end: () => { q.fire(null); q.mound(false); W.home() },
      }
    },
    /** Somebody who speaks everything, and three who understand it. */
    rockyta(l: Line[]): Scene {
      const s = q.spots.rockyta, P = q.night.rockyta, W = q.folk, R: Mark = { x: P.stands[0], y: P.stands[1], heading: 0 }, me: Mark = { x: s.x - 0.8, y: s.y - 0.3, heading: 0 }; me.heading = facing(me, R); R.heading = facing(R, me); const N = NIGHTS.rockyta, n = N.night, past = { look: { past: 0.4 }, hand: 1.2 }, him: Mark = { ...me }, house = { x: q.night.skinder.house[0], y: q.night.skinder.house[1] }
      const gone: Mark = { ...R, heading: facing(him, house) }, dogs = (): Shot => ({ from: from(R, 0.5, 2.5, 0.42), to: from(R, 0.35, 2.1, 0.40), at: from(R, 0, 0.2, 0.38), fov: 46, secs: 5 }), roc = face(R, 1.58, 1.35, 0.32, 36), kam = face(him, EYES, 1.45, -0.35)
      return {
        mark: me, shots: { wide: { from: from(me, -3.2, -0.9, 1.4), to: from(me, -2.7, -0.6, 1.4), at: from(me, 0, 1.2, 0.95), fov: 46, secs: 5 }, me: face(me, EYES, 1.45, -0.35), roc, dogs: dogs(), lane: { from: [P.from[0] - 4, P.from[1] - 1.6, 2.6], to: [P.from[0] - 2.4, P.from[1] - 1, 2.2], at: [P.dogs[1][0], P.dogs[1][1], 0.8], fov: 50, secs: 3, ...past }, two: { from: from(me, 3.0, -1.2, 1.45), to: from(me, 2.6, -0.9, 1.45), at: from(me, 0, 1.2, 1.1), fov: 44, secs: 5, ...past }, rocN: { ...roc, ...past }, kam: { ...kam, ...past }, dogsN: { ...dogs(), ...past }, leave: { from: from(gone, -1.5, -3.2, 1.7), at: from(gone, 0.2, 4, 1.1), fov: 44, secs: 3, ...past } },
        begin: () => { D.put(me); D.look = R; W.rockyta.look = null },
        beats: [
          { shot: 'dogs', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'roc', do: 'turn', line: l[2] }, { shot: 'me', line: l[3] }, { shot: 'roc', line: l[4] }, { shot: 'dogs', line: l[5] }, { shot: 'me', line: l[6] }, { shot: 'roc', line: l[7] }, { line: l[8] }, { shot: 'me', line: l[9] }, { shot: 'wide', line: l[10] }, { shot: 'me', line: l[11] },
          { do: 'night', shot: 'lane', hold: 1.5 }, { do: 'walk', wait: 'walk' }, { do: 'meet', shot: 'two', line: n[0] }, { shot: 'kam', line: n[1] }, { shot: 'rocN', line: n[2] }, { shot: 'kam', line: n[3] }, { shot: 'rocN', line: n[4] }, { do: 'up', shot: 'dogsN', hold: 2.3 }, { do: 'crash', hold: 1.2 }, { shot: 'rocN', line: n[5] }, { shot: 'kam', line: n[6] }, { shot: 'rocN', line: n[7] }, { shot: 'kam', line: n[8] }, { do: 'off', shot: 'leave', hold: 1.7 },
          { do: 'wake', shot: 'roc', line: N.after[0] }, { shot: 'me', line: N.after[1] },
        ],
        events: {
          turn: () => { W.rockyta.look = me; q.sound('bark') }, night: () => { q.dream(true); q.sound('memory'); D.leave(); W.clear(); W.packOn = true; W.pack.dogs.forEach((d, k) => { d.calm = false; [d.x, d.y] = P.dogs[k] }); q.sound('bark') }, walk: () => q.walk('rockyta'),
          meet: () => { W.packOn = true; K.put(him); K.look = R; W.rockyta.put(R); W.rockyta.look = him; W.pack.dogs.forEach((d, k) => { d.calm = true; const a = from(R, [-0.9, 0.95, 0.35][k], [0.75, 0.6, 1.25][k], 0); d.x = a[0]; d.y = a[1]; d.v = 0; d.heading = R.heading }) }, up: () => { W.nose = 0.95; q.sound('hiss'); q.dim({ x: R.x, y: R.y, r: 0 }, 1.9) }, crash: () => { q.dim(null); W.nose = 0; q.sound('crash'); W.pack.dogs.forEach(d => { d.heading = facing(d, house) }); K.look = house; W.rockyta.look = house }, off: () => { K.walk({ x: him.x + (house.x - him.x) * 0.1, y: him.y + (house.y - him.y) * 0.1, heading: 0 }, 5); q.sound('bark') },
          wake: () => { W.packOn = false; q.dream(false); K.leave(); W.home(); W.rockyta.look = me; D.put(me); D.look = R },
        }, end: () => { W.packOn = false; W.nose = 0; q.dim(null); W.home() },
      }
    },
    /** An old man without a television, and somebody who shouted for him. */
    skinder(l: Line[]): Scene {
      const s = q.spots.skinder, P = q.night.skinder, W = q.folk, S: Mark = { x: W.skinder.x, y: W.skinder.y, heading: 0 }, me: Mark = { x: s.x + 0.2, y: s.y - 1.4, heading: 0 }; me.heading = facing(me, S); const [hx, hy] = P.house, N = NIGHTS.skinder, n = N.night, past = { look: { past: 0.4 }, hand: 1.4 }, van: Mark = { x: P.van[0], y: P.van[1], heading: P.van[2] }
      const him: Mark = { x: P.hides[0], y: P.hides[1], heading: 0 }; him.heading = facing(him, { x: hx + 2, y: hy + 4 }); const m: Mark[] = [[5.6, 5.3], [7.4, 5.6], [1.3, 3.7]].map(([u, v]) => ({ x: hx + u, y: hy + v, heading: 0 })); m[0].heading = facing(m[0], S); m[1].heading = facing(m[1], m[0]); m[2].heading = facing(m[2], m[0]); const c = (k: number, o: Partial<Shot> = {}) => ({ ...toward(m[k], him, EYES + (k ? 0 : 0.08), 1.5, 0.32, 36), ...past, ...o }), sk = toward(bent(S, 0.16), me, 1.10, 1.35, 0.28, 38)
      return {
        mark: me, shots: { tv: { from: from(S, 1.5, 4.6, 1.35), to: from(S, 1.2, 4.0, 1.25), at: from(S, 0.1, 0.6, 0.85), fov: 38, secs: 6 }, me: face(me, EYES, 1.45, 0.35), sk, house: { from: [hx + 9.5, hy + 13, 2.2], to: [hx + 7.5, hy + 11, 1.9], at: [hx + 2.6, hy + 3, 1.3], fov: 48, secs: 5, ...past }, c1: c(1), c2: c(2), boss: { ...face(m[0], EYES + 0.08, 1.5, 0.35, 36), ...past }, c0: c(0), skN: { ...toward(bent(S, 0.16), m[0], 1.10, 1.35, 0.28, 38), ...past }, peek: { ...face(him, EYES, 1.45, -0.4), ...past }, shout: { from: from(him, 0.6, -1.1, 1.85), at: [m[0].x, m[0].y, 1.3], fov: 42, secs: 4, ...past }, snap: c(0, { fov2: 14, secs: 0.3, hand: 2 }), corner: { from: from(S, 0.8, 2.4, 1.0), to: from(S, 0.6, 2.2, 1.0), at: from(S, 0.0, 0, 1.0), fov: 40, secs: 4, ...past } },
        begin: () => { D.put(me); D.look = S; W.skinder.look = null },
        beats: [
          { shot: 'tv', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'tv', line: l[2], hold: 3 }, { shot: 'me', line: l[3] }, { shot: 'sk', do: 'turn', line: l[4] }, { shot: 'me', line: l[5] }, { shot: 'sk', line: l[6] }, { line: l[7] }, { line: l[8] }, { line: l[9], hold: 4.2 }, { shot: 'me', line: l[10] },
          { do: 'night', shot: 'house', line: n[0] }, { shot: 'c2', line: n[1] }, { shot: 'boss', line: n[2] }, { shot: 'skN', line: n[3] }, { shot: 'boss', line: n[4] }, { shot: 'skN', line: n[5] }, { shot: 'peek', line: n[6] }, { shot: 'shout', do: 'heard', line: n[7] }, { shot: 'c2', line: n[8] }, { shot: 'snap', line: n[9] }, { do: 'walk', wait: 'walk' }, { do: 'corner', shot: 'corner', hold: 2.2 },
          { do: 'wake', shot: 'sk', line: N.after[0] }, { shot: 'me', line: N.after[1] },
        ],
        events: {
          turn: () => { W.skinder.look = me }, night: () => { q.dream(true); q.sound('memory'); D.leave(); W.clear(); W.skinder.put({ ...S }); W.skinder.look = m[0]; q.van(van); W.men.forEach((a, k) => a.put(m[k])); K.put(him); q.sound('crash') }, heard: () => { W.men.forEach(a => { a.look = him; a.turn(Math.atan2(Math.sin(facing(a, him) - a.heading), Math.cos(facing(a, him) - a.heading)), 0.4) }) }, walk: () => q.walk('skinder'),
          corner: () => { K.leave(); for (const a of W.men) a.leave(); q.van(null); W.skinder.put({ ...S }); W.skinder.look = { x: him.x, y: him.y } }, wake: () => { q.dream(false); K.leave(); W.home(); W.skinder.look = me; D.put(me); D.look = S },
        }, end: () => { q.van(null); W.home() },
      }
    },
    /** What the cameras saw, up to 3:33. */
    trail(l: Line[]): Scene {
      const g = this.gate(l), W = q.folk, me = g.mark!, G = q.garage, out: Mark = { x: G.x, y: G.y, heading: G.heading }, door: Mark = { x: from(out, 0.2, 0.75, 0)[0], y: from(out, 0.2, 0.75, 0)[1], heading: G.heading + Math.PI }, N = NIGHTS.trail, n = N.night, tv = { look: { tv: 1 }, hand: 0 }, stamp = (k: number, t: string) => q.cam(`KAM ${k}   20.06.1999   03:33:${t}`), v = from(me, 9, -9, 0), van: Mark = { x: v[0], y: v[1], heading: 0 }; van.heading = facing(van, me)
      const plead: Beat = { ask: { id: QUIZ[0].ask, options: PLEAS.map(text => ({ text, then: [{ line: { who: 'kamil', text } }, { do: 'siren', line: n[3] }, { shot: 'last', do: 'lights', hold: 1.5 }, { line: n[4], hold: 1.7, cut: true }, { do: 'cut', hold: 1.6 }, { do: 'wake', shot: 'eye', line: N.after[0] }, { line: N.after[1] }, { shot: 'me', line: N.after[2] }, { shot: 'eye2', line: N.after[3], hold: 2.3 }, { shot: 'eye', line: N.after[4] }, { shot: 'road', line: N.after[5], hold: 4.2 }, { shot: 'dial', do: 'tick', line: N.after[6], hold: 4.5 }] as Beat[] })) } }
      return {
        mark: me, shots: { ...g.shots, door: { from: from(out, 2.6, 3.4, 3.4), at: from(out, 0.1, 0.4, 1.1), fov: 40, fov2: 30, secs: 6, ...tv }, last: { ...g.shots.near, at: from(me, 0.02, 0.02, 1.66), fov: 26, fov2: 13, secs: 4 }, road: { from: from(me, -1.6, -2.6, 1.9), to: from(me, -2.2, -4.4, 3.4), at: from(me, 2.5, 0.8, 0.6), fov: 48, secs: 6 }, dial: { from: from(me, -0.50, 0.66, 1.42), to: from(me, -0.42, 0.55, 1.36), at: from(me, -0.13, 0.36, 1.18), fov: 24, secs: 6 } },
        begin: g.begin, beats: [
          { shot: 'buzz', do: 'press', hold: 0.42 }, { do: 'buzz', hold: 0.8 }, { shot: 'eye', line: l[0] }, { shot: 'me', line: l[1] }, { shot: 'eye2', line: l[2] }, { do: 'night', wait: 'walk' }, { do: 'door', shot: 'door', line: n[0] }, { do: 'knock', line: n[1] }, { do: 'dark', hold: 1.2 }, { do: 'walk', wait: 'walk' }, { do: 'ring', shot: 'cam4', line: n[2] }, plead,
        ],
        events: {
          ...g.events, night: () => { q.dream(true); q.sound('static'); D.leave(); W.clear(); q.walk('garage') }, door: () => { K.put(door); K.look = null; q.cam('KAM 1   20.06.1999   03:32:41'); q.sound('lock') }, knock: () => { K.act('angry', 1.6); q.sound('pound') }, dark: () => { q.sound('static'); q.sound('motor') }, walk: () => q.walk('trail'),
          ring: () => { K.put({ ...me, heading: me.heading - 0.35 }, 'up'); for (const a of W.men) a.leave(); q.van(null); stamp(4, '14'); q.sound('buzz') }, siren: () => q.siren(), lights: () => { stamp(4, '29'); q.van(van); q.sound('motor') }, cut: () => { q.cam('KAM 4   20.06.1999   03:33:33   BRAK SYGNAŁU'); q.sound('static'); q.van(null); K.leave(); q.flash(1) },
          wake: () => { q.dream(false); K.leave(); W.home(); D.put(me); q.cam(null) }, tick: () => { D.put(me, 'show'); stage.watch.put(); stage.watch.runs = true; q.sound('ticking') },
        }, end: () => { q.cam(null); q.van(null); W.home() },
      }
    },
  }
}
export type Scenes = ReturnType<typeof scenes>
