/** The second half of the way of Kamil: pepper, what is behind the hens, a man who has to answer, a radio, a roof, a balloon, a hill and 3:33. The words are in `quests.ts`, the people and things in `sky.ts`. */
import { Vector3 } from 'three'
import type { Beat, Shot } from './director'
import { YARD as PLOT } from './hangar'
import type { Light } from './scene'
import { bent, couple, EYES, face, facing, from, over, type Set as Places, SIT, toward } from './scenes'
import { Machines } from './hill'
import type { Prop, Sky } from './sky'
import type { Mark, Scene } from './stage'
import { CONFESS, DREAMT, LOOP, OFFER, PRINTS, SKY } from './quests'
import type { Line } from './story'

type P3 = [number, number, number]
export interface SkyPlaces extends Places {
  sky: Sky
  /** a point of the yard at the warehouse, and which way its rows run */ yard: { at(u: number, v: number): [number, number]; a: number }
  light(l: Light, seconds?: number): void
  /** one of Jurek's prints under a magnifying glass: from where, toward what, and what is there to find */ search(o: { clock: string; eye: P3; at: P3; high?: number; clues: Record<string, P3>; says: Record<string, Line[]> }): void
  /** he has seen the bad end */ dreamt(): boolean
  /** soda, from there toward there */ spray(x: number, y: number, z: number, to?: { x: number; y: number }): void
  /** pepper in the air */ puff(x: number, y: number, z: number, n?: number, big?: number): void
  /** the motorbike hangs in the net of the balloon, Domel on it */ hang(on: boolean): void
  /** only the roof is there, or all the rest again */ deck(on: boolean): void
  /** the moon behind the one who counts */ moon(on: boolean): void
  /** the television of old Skinder is back where it was */ home(): void
}
const BACK = Math.PI

export function skyScenes(q: SkyPlaces) {
  const { stage, sky } = q, D = stage.domel, K = stage.kamil, H = q.hill, put = (m: Mark, u: number, v: number, turn = 0): Mark => { const p = from(m, u, v, 0); return { x: p[0], y: p[1], heading: m.heading + turn } }, set = (on: boolean, ...n: Prop[]) => { for (const k of n) sky.set(k, on) }
  /** In front of the gate with the buzzer, seen as `from` sees it: he stands on m and looks at the fence. */
  const gate = () => { const F = q.fort, [, v0] = F.plan.fence, [, g1] = F.plan.gate, a = F.plan.a * Math.PI / 180, W = (u: number, v: number, h: number): P3 => [...F.at(u, v), h], [x, y] = F.at(g1 + 0.28, v0 - 1.0), m: Mark = { x, y, heading: a }
    return { m, W, g1, v0, eye: { from: from(m, 1.35, -0.25, 1.5), to: from(m, 1.25, -0.1, 1.6), at: W(g1 + 0.34, v0 - 0.08, 3.0), fov: 34, fov2: 28, secs: 5 } as Shot, close: { from: from(m, 0.95, -0.45, 1.75), at: W(g1 + 0.5, v0 + 0.04, 3.28), fov: 24, fov2: 11, secs: 3.4 } as Shot } }
  return {
    /** Three dogs, a watch, and a smell that comes from above. */
    pepper(l: Line[]): Scene {
      const s = q.spots.rockyta, P = q.night.rockyta, W = q.folk, G = gate(), R: Mark = { x: P.stands[0], y: P.stands[1], heading: 0 }, me: Mark = { x: s.x - 0.8, y: s.y - 0.3, heading: 0 }; me.heading = facing(me, R); R.heading = facing(R, me)
      const him = put(G.m, 0.05, -0.55), d = put(G.m, -1.75, -1.9), r = put(G.m, 1.45, -2.05); d.heading = facing(d, him); r.heading = facing(r, him); const noses = [[-0.62, -0.5], [0.66, -0.35], [0.05, -1.15]].map(([u, v]) => { const m = put(him, u, v); m.heading = facing(m, him); return m }), roc = toward(r, d, 1.58, 1.35, 0.32, 36)
      return {
        mark: me, shots: {
          me: face(me, EYES, 1.45, -0.35), watch: { from: from(me, -0.50, 0.66, 1.42), to: from(me, -0.42, 0.55, 1.36), at: from(me, -0.13, 0.36, 1.18), fov: 28, secs: 5 }, roc: face(R, 1.58, 1.35, 0.32, 36), sniff: { from: from(him, -1.75, 0.95, 0.30), to: from(him, -1.25, 0.75, 0.32), at: from(him, 0.05, -0.55, 0.30), fov: 46, secs: 5 }, rocG: roc, meG: toward(d, r, EYES, 1.4, -0.35), dogs: { from: from(him, 0.25, 0.85, 0.42), to: from(him, 0.2, 0.7, 0.42), at: from(him, 0, -0.75, 0.42), fov: 54, secs: 3 },
          up: { from: from(him, -0.1, -0.3, 4.6), to: from(him, -0.1, -0.7, 7.4), at: from(him, 0, -0.9, 0.8), fov: 46, secs: 5 }, horn: G.close, wide: { from: from(him, -3.6, 1.0, 1.0), to: from(him, -3.0, 0.7, 1.1), at: from(him, 0.2, -1.1, 0.95), fov: 48, secs: 6 },
        },
        begin: () => { D.put(me, 'show'); D.look = null; stage.watch.put(); W.rockyta.look = me },
        beats: [
          { shot: 'watch', hold: 1.1 }, { shot: 'me', line: l[0] }, { shot: 'roc', line: l[1] }, { do: 'gate', shot: 'sniff', hold: 1.7 }, { shot: 'rocG', line: l[2] }, { shot: 'dogs', do: 'sneeze', hold: 1.7 }, { shot: 'meG', line: l[3] }, { shot: 'rocG', line: l[4] },
          { shot: 'up', do: 'up', line: l[5], hold: 3.4 }, { shot: 'horn', do: 'radio', line: l[6] }, { shot: 'wide', do: 'down', line: l[7] }, { shot: 'meG', do: 'letter', line: l[8] }, { shot: 'rocG', do: 'reads', line: l[9] }, { line: l[10] }, { shot: 'meG', line: l[11] }, { shot: 'rocG', do: 'done', line: l[12] },
        ],
        events: {
          gate: () => { D.put(d); D.look = him; W.rockyta.put(r); W.rockyta.look = him; W.packOn = true; W.pack.dogs.forEach((g, k) => { Object.assign(g, noses[k]); g.v = 0; g.calm = false }); W.nose = -0.55; q.sound('bark') }, sneeze: () => { W.sneeze = 1.5; q.sound('sneeze'); q.puff(him.x, him.y, stage.ground(him.x, him.y) + 0.1, 5, 0.5) },
          up: () => { W.nose = 0.9; D.state = 'up'; W.rockyta.state = 'up' }, radio: () => q.siren(), down: () => { D.state = 'stand'; W.rockyta.state = 'stand'; W.nose = 0; D.look = r; W.rockyta.look = d; W.pack.dogs.forEach(g => { g.calm = true }) }, letter: () => { D.act('snatch', 0.8); q.sound('paper') }, reads: () => { W.rockyta.act('show', 99, 'show') }, done: () => W.rockyta.act('stand', 0.1),
        }, end: () => { W.packOn = false; W.nose = W.sneeze = 0; W.home() },
      }
    },
    /** Everybody looks at the hen. Nobody looks behind the hen. */
    photos(l: Line[]): Scene {
      const P = q.night.jurek, W = q.folk, J: Mark = { x: P.stands[0], y: P.stands[1], heading: 0 }, hens = { x: P.hens[0], y: P.hens[1] }; J.heading = facing(J, hens); const p = from(J, -1.6, 1.9, 0), me: Mark = { x: p[0], y: p[1], heading: 0 }; me.heading = facing(me, J); J.heading = facing(J, me); const print = { look: { print: 1 }, hand: 0 }, F = sky.heniek
      const c = q.camp.at, angle = q.camp.seats.map(s => Math.atan2(s.y - c.y, s.x - c.x)).sort((a, b) => a - b), rock = Math.atan2(q.camp.at.rock.y - c.y, q.camp.at.rock.x - c.x), off = (a: number) => Math.abs(Math.abs(Math.atan2(Math.sin(a - rock), Math.cos(a - rock))) - 1.9), mid = angle.map((a, k) => a + ((angle[(k + 1) % angle.length] - a + 2 * Math.PI) % (2 * Math.PI)) / 2).sort((a, b) => off(a) - off(b))[0], ring = (a: number, r: number): Mark => { const m = { x: c.x + Math.cos(mid + a) * r, y: c.y + Math.sin(mid + a) * r }; return { ...m, heading: facing(m, c) } }, eye0 = ring(0, 7.6), man = ring(BACK - 0.30, 4.2), kam = ring(BACK + 0.28, 4.2), hen0 = put(eye0, 0.6, 1.7)
      const k = sky.deck, B = sky.run.balloon, top = { x: B.x, y: B.y }, eye1: Mark = { x: -36, y: -136, heading: 0 }; eye1.heading = facing(eye1, top); const hen1 = put(eye1, -0.7, 2.3), G = q.garage, back: Mark = { x: G.x, y: G.y, heading: G.heading }, run = from(back, -5, -17.6, 0), hat: Mark = { x: run[0], y: run[1], heading: G.heading + BACK / 2 }, e2 = from(back, 10.5, -17.9, 0), eye2: Mark = { x: e2[0], y: e2[1], heading: 0 }; eye2.heading = facing(eye2, hat); const hen2 = put(eye2, 0.5, 1.5)
      const hen = (m: Mark, turn: number) => { W.calm = true; const h = W.hens[0]; h.x = m.x; h.y = m.y; h.heading = m.heading + turn; h.v = 0; h.peck = 0 }, whole = (e: Mark, at: P3, fov: number, z = 0.52): Shot => ({ from: [e.x, e.y, z], to: from(e, 0, 0.12, z), at, fov, secs: 3, ...print })
      return {
        mark: me, shots: {
          me: face(me, EYES, 1.45, 0.35), jur: face(J, 1.62, 1.4, -0.32, 34), hen: { from: from(J, 1.4, 3.6, 0.5), to: from(J, 1.1, 3.0, 0.45), at: from(J, 0, 0.4, 1.1), fov: 44, secs: 5 }, p0: whole(eye0, [c.x, c.y, 0.85], 48), p1: whole(eye1, [top.x, top.y, 11.5], 66, 0.36), p2: whole(eye2, [hat.x, hat.y, 1.0], 46), glass: { from: from(me, 0.4, 1.0, 1.6), to: from(me, 0.35, 0.9, 1.6), at: from(me, 0, 0.1, 1.5), fov: 34, secs: 5 },
        },
        begin: () => { D.put(me); D.look = J; W.jurek.state = 'stand'; W.jurek.look = me; W.jurek.heading = J.heading },
        beats: [
          { shot: 'me', line: l[0] }, { shot: 'jur', line: l[1] }, { shot: 'hen', line: l[2] }, { do: 'p0', shot: 'p0', hold: 2.2 }, { do: 's0', wait: 'glass' }, { do: 'p1', shot: 'p1', hold: 2.2 }, { do: 's1', wait: 'glass' }, { do: 'p2', shot: 'p2', hold: 2.2 }, { do: 's2', wait: 'glass' },
          { do: 'wake', shot: 'me', line: l[3] }, { line: l[4] }, { shot: 'jur', line: l[5] }, { shot: 'glass', line: l[6], hold: 2.4 }, { shot: 'me', line: l[7] }, { line: l[8] }, { shot: 'jur', line: l[9] }, { shot: 'glass', line: l[10], hold: 2.4 }, { shot: 'jur', line: l[11] }, { line: l[12] }, { do: 'jar', shot: 'hen', line: l[13], hold: 3.6 },
        ],
        events: {
          p0: () => { q.dream(true); q.sound('flash'); D.leave(); W.clear(); F.put(man, 'point'); sky.can.by = F; sky.can.hand = 'R'; K.put(kam, 'clutch'); sky.jar.by = K; hen(hen0, 2.0) }, s0: () => q.search({ clock: PRINTS[0].clock, eye: [eye0.x, eye0.y, 0.62], at: [hen0.x, hen0.y, 0.4], clues: { yellow: [man.x, man.y, 1.35], jar: [kam.x, kam.y, 1.25] }, says: PRINTS[0].clues }),
          p1: () => { F.leave(); K.leave(); sky.can.by = sky.jar.by = null; sky.moor(); q.sound('flash'); hen(hen1, 1.4) }, s1: () => q.search({ clock: PRINTS[1].clock, eye: [eye1.x, eye1.y, 0.42], at: [hen1.x, hen1.y, 0.3], high: 1, clues: { round: [top.x, top.y, k.z + 11.5 - stage.ground(top.x, top.y)] }, says: PRINTS[1].clues }),
          p2: () => { sky.float.on = false; const a = sky.szelma; a.put(hat); a.pace = 0; a.state = 'run'; q.sound('flash'); hen(hen2, -1.3) }, s2: () => q.search({ clock: PRINTS[2].clock, eye: [eye2.x, eye2.y, 0.62], at: [hen2.x, hen2.y, 0.4], clues: { hat: [hat.x, hat.y, 1.4] }, says: PRINTS[2].clues }),
          wake: () => { sky.clear(); q.dream(false); W.home(); K.leave(); D.put(me); D.look = J; W.jurek.state = 'stand'; W.jurek.look = me; W.jurek.heading = J.heading }, jar: () => { sky.jar.by = W.jurek; W.jurek.act('show', 99, 'show'); q.sound('pocket') },
        }, end: () => { sky.clear(); W.home() },
      }
    },
    /** This time he has to answer. */
    confess(l: Line[]): Scene {
      const s = q.estate.szelma, his: Mark = { x: s.x, y: s.y, heading: s.rest }, p = from(his, -0.35, 2.7, 0), me: Mark = { x: p[0], y: p[1], heading: facing({ x: p[0], y: p[1] }, his) }; his.heading = facing(his, me)
      const talk = (says: Line[]): Beat[] => says.map(line => line.who === 'domel' ? { shot: 'me', line } : line.text === '...' ? { shot: 'tight', line, hold: 2.2 } : line.text === 'Nie.' ? { line, hold: 3 } : { shot: line.text.includes('?') ? 'him' : 'close', line }), rest = (left: number[]): Beat[] => left.length ? [{ shot: 'over', ask: { id: 'Tym razem ty pytasz', options: left.map(k => ({ text: CONFESS[k].ask, then: [{ shot: 'me', line: { who: 'domel', text: CONFESS[k].ask } }, ...talk(CONFESS[k].says), ...rest(left.filter(o => o !== k))] as Beat[] })) } }] : [{ shot: 'him', line: l[3] }, { shot: 'me', line: l[4] }, { shot: 'him', line: l[5] }, { shot: 'close', line: l[6] }, { shot: 'me', line: l[7] }]
      return {
        mark: me, shots: { wide: { from: from(me, 3.6, -2.8, 1.55), to: from(me, 2.8, -2.2, 1.7), at: from(me, -0.2, 1.4, 1.3), fov: 44, secs: 5 }, him: { from: from(his, 0.3, 1.6, 1.66), to: from(his, 0.22, 1.35, 1.62), at: from(his, 0, 0, 1.44), fov: 34, secs: 5 }, me: face(me, EYES, 1.4, -0.4, 36), close: { from: from(his, -0.1, 1.15, 1.60), to: from(his, -0.05, 0.95, 1.57), at: from(his, 0, 0, 1.47), fov: 32, fov2: 26, secs: 5 }, tight: { from: from(his, -0.04, 0.95, 1.57), at: from(his, 0, 0, 1.49), fov: 26, fov2: 17, secs: 5 }, over: over(me, his, EYES, 1.46) },
        begin: () => { D.put(me); D.look = his }, beats: [{ do: 'paper', shot: 'wide', hold: 0.7 }, { shot: 'me', line: l[0] }, { shot: 'him', line: l[1] }, { shot: 'me', line: l[2] }, ...rest([0, 1, 2])], events: { paper: () => q.sound('paper') },
      }
    },
    /** Ten years he has waited for this. */
    radio(l: Line[]): Scene {
      const G = gate(), me = G.m
      return {
        mark: me, shots: { buzz: { from: from(me, -0.75, 0.15, 1.45), at: from(me, 0.02, 0.8, 1.32), fov: 38, secs: 3 }, me: { from: from(me, -1.02, 0.55, 1.66), to: from(me, -0.92, 0.50, 1.66), at: from(me, 0, 0.04, 1.60), fov: 36, secs: 6 }, eye: G.eye, close: G.close, cam: { from: G.W(G.g1 + 0.6, G.v0 + 0.1, 3.25), at: from(me, 0, 0, 1.58), fov: 30, fov2: 12, secs: 3, hand: 0, look: { tv: 1 } } },
        begin: () => { D.put(me); const [x, y] = from(me, 0, 0.53, 0); D.grip = new Vector3(x, y, stage.ground(x, y) + 1.20) },
        beats: [{ shot: 'buzz', do: 'press', hold: 0.42 }, { do: 'buzz', hold: 0.8 }, { shot: 'me', line: l[0] }, { shot: 'eye', line: l[1] }, { shot: 'cam', line: l[2], hold: 1.6 }, { do: 'siren', shot: 'close', line: l[3], hold: 3.6 }, { shot: 'me', line: l[4] }, { shot: 'close', line: l[5], hold: 3 }],
        events: { press: () => D.act('snatch', 1.1), buzz: () => q.sound('buzz'), siren: () => { q.siren(); q.sound('radio') } }, end: () => q.cam(null),
      }
    },
    /** 3:33. It is big, it is yellow, it hums. */
    roof(l: Line[]): Scene {
      const r = SKY.roof, s = q.spots.roof, G = gate(), k = sky.deck, on = (a: number, b: number, turn = 0): Mark => { const [x, y] = k.at(a, b); return { x, y, heading: k.heading + turn } }, me = on(18.9, -1.5), down: Mark = { x: s.x, y: s.y, heading: k.heading + BACK / 2 }, B = sky.float, hen = { x: 0, y: 0, heading: 0 }, basket = { on: B }, ro = on(37.8, 2.6, BACK - 0.5), ja = on(38.4, 0.9, BACK / 2 + 0.4), fo = on(39.0, -0.5, -0.2), z = (a: number, b: number, h: number): P3 => [...k.at(a, b), h]
      const board = () => { Object.assign(hen, { x: B.x, y: B.y, heading: k.heading + BACK }); sky.heniek.put({ ...hen }); sky.aboard() }
      return {
        mark: down, shots: {
          door: { from: from(down, 2.6, 3.6, 1.2), to: from(down, 2.2, 3.0, 1.35), at: from(down, 0.4, 0, 1.2), fov: 46, secs: 5 }, edge: { from: z(-37, 4.6, 3.6), to: z(-31, 4.8, 2.8), at: z(10, -1.5, 1.6), fov: 50, secs: 6 }, me: face(me, EYES, 1.5, 0.4), horn: G.close, eye: G.eye, chair: { from: z(0.6, 2.1, 1.2), to: z(1.0, 2.4, 1.25), at: z(3.6, 4.2, 0.6), at2: z(8, 4.9, 2.6), fov: 44, secs: 4 },
          balloon: { from: z(15.5, -4.2, 1.9), to: z(18, -4.4, 1.8), at: [0, 0, -10.5], at2: [0, 0, -3.4], aim: B, fov: 44, secs: 3.4 }, sign: { from: z(25, -4.9, 1.7), to: z(28.5, -4.9, 1.8), at: [0, 0, -0.4], aim: B, fov: 40, fov2: 34, secs: 4 }, bags: { from: z(30.4, -1.9, 1.7), to: z(32, -1.7, 1.6), at: z(39.6, 0.6, 1.0), fov: 42, fov2: 36, secs: 5 },
          rom: face(ro, EYES, 1.7, 0.4, 36), jan: face({ ...ja, heading: k.heading + BACK }, EYES, 1.7, -0.4, 36), hen: { on: basket.on, from: [Math.sin(k.heading) * 3.0 + Math.cos(k.heading) * 0.35, -Math.cos(k.heading) * 3.0 + Math.sin(k.heading) * 0.35, -8.5], at: [0, 0, -8.75], fov: 40, secs: 5 }, sinks: { from: z(30, -5.2, 1.4), to: z(28, -5.4, 1.8), at: [0, 0, -2], aim: B, fov: 56, secs: 5 },
        },
        begin: () => { D.put(down); D.look = null },
        beats: [
          { shot: 'door', line: l[0] }, { do: 'lift', hold: 1.7 }, { do: 'up', shot: 'edge', hold: 2 }, { line: r[0] }, { shot: 'horn', line: r[1] }, { shot: 'chair', line: r[2], hold: 3.6 }, { shot: 'balloon', line: r[3], hold: 4 }, { shot: 'eye', line: r[4], hold: 2.6 }, { line: r[5] }, { shot: 'sign', line: r[6] }, { shot: 'bags', do: 'load', line: r[7] }, { shot: 'horn', do: 'siren', line: r[8], hold: 4.4 },
          { shot: 'rom', line: r[9] }, { shot: 'hen', line: r[10] }, { shot: 'rom', line: r[11] }, { shot: 'jan', do: 'drink', line: r[12], hold: 2.8 }, { shot: 'hen', line: r[13] }, { shot: 'me', do: 'stand', line: r[14] }, { shot: 'jan', do: 'seen', line: r[15] }, { shot: 'hen', line: r[16] }, { do: 'cut', shot: 'sinks', line: r[17], hold: 3.2 },
        ],
        events: {
          lift: () => q.sound('lift'), up: () => { q.deck(true); q.light('dream'); sky.set('roof', true); sky.moor(); q.fire(B); D.put(me, 'stand', true); D.look = B; board(); sky.romek.put(ro); sky.romek.look = hen; sky.janusz.put(ja); sky.janusz.look = hen; sky.fourth.put(fo) }, drink: () => { sky.janusz.put({ ...ja, heading: k.heading + BACK - 0.3 }, 'clutch'); sky.can.by = sky.janusz; sky.can.hand = 'R'; sky.janusz.look = fo },
          load: () => { sky.janusz.act('shove', 1.1); sky.romek.act('clap', 3) }, siren: () => q.siren(), stand: () => { D.put(me); D.look = B; sky.romek.look = hen }, seen: () => { sky.can.by = null; sky.fourth.leave(); sky.janusz.put({ ...ja, heading: k.heading + BACK }, 'point'); sky.romek.put({ ...ro, heading: k.heading + BACK }); q.sound('lock') }, cut: () => { q.sound('snatch'); sky.burn = 0; sky.run.balloon.cut(); sky.each = dt => { const b = sky.run.balloon; b.step(dt); B.x = b.x; B.y = b.y; B.z = b.z; sky.aboard() } },
        }, end: () => { q.deck(true); q.cam(null); sky.each = null },
      }
    },
    /** A motorbike in a net, two hundred metres over Tomaszowo. */
    flight(): Scene {
      const f = SKY.flight, G = gate(), B = sky.float, k = sky.deck, S = Math.sin(k.heading), C = Math.cos(k.heading), c = sky.caught, O = (ahead: number, right: number, z: number): P3 => [-S * ahead + C * right, C * ahead + S * right, z], fly = { on: B }
      return {
        shots: {
          far: { ...fly, from: O(-14, 20, -2.5), to: O(-11, 17, -3.5), at: O(0, 0.8, -3.9), fov: 50, secs: 6 }, hen: { ...fly, from: O(0.9, 2.3, -8.1), at: O(0, 0, -8.75), fov: 42, secs: 6 }, dom: { on: c, from: O(2.3, 1.15, 1.75), to: O(2.1, 1.05, 1.7), at: O(0.15, 0, 1.25), fov: 36, secs: 6 }, dom2: { on: c, from: O(1.75, 0.75, 1.6), to: O(1.6, 0.68, 1.58), at: O(0.18, 0, 1.36), fov: 30, secs: 6 }, cam: { from: G.W(G.g1 + 0.6, G.v0 + 0.1, 9), at: [0, 0, -3], aim: B, fov: 9, fov2: 3.8, secs: 4, hand: 0, look: { tv: 1 } },
          horn: G.close, eye: G.eye, house: { from: G.W(G.g1 + 2.5, G.v0 - 7.5, 2.4), to: G.W(G.g1 + 3, G.v0 - 9, 3.4), at: G.W(0, 0, 2.6), fov: 46, secs: 5 }, away: { ...fly, from: O(-30, -10, 7), to: O(-52, -14, 12), at: O(0, 0, -1), fov: 40, secs: 5 },
        },
        begin: () => { q.deck(false); q.light('dream'); B.z = Math.max(B.z, k.z + 17); q.hang(true); Object.assign(B, { vx: -S * 5.5, vy: C * 5.5, vz: 1.5, on: true }); sky.romek.leave(); sky.janusz.leave(); sky.heniek.put({ x: B.x, y: B.y, heading: k.heading - BACK / 2 }); sky.each = () => sky.aboard() },
        beats: [
          { shot: 'far', hold: 2.6 }, { shot: 'hen', line: f[0] }, { shot: 'dom', line: f[1], hold: 2.4 }, { shot: 'hen', line: f[2] }, { shot: 'cam', do: 'static', line: f[3], hold: 3.6 }, { line: f[4] }, { shot: 'dom', line: f[5] }, { shot: 'eye', line: f[6] }, { shot: 'dom', line: f[7] }, { shot: 'eye', line: f[8] }, { shot: 'dom2', line: f[9] }, { shot: 'horn', line: f[10], hold: 2.4 }, { shot: 'eye', line: f[11] },
          { shot: 'house', do: 'sleep', line: f[12], hold: 4 }, { shot: 'dom', do: 'slow', line: f[13] }, { shot: 'hen', line: f[14] }, { line: f[15] }, { shot: 'away', hold: 3.4 },
        ],
        events: { static: () => q.sound('static'), sleep: () => q.sound('lock'), slow: () => { B.vz = 0 } }, end: () => { q.cam(null); q.hang(false); sky.clear() },
      }
    },
    /** A place where children should not make a fire. Whose place it is nobody knows. */
    hill(): Scene {
      const h = SKY.hill, W = q.folk, at = (u: number, v: number, heading = 0): Mark => ({ x: H.x + u, y: H.y + v, heading }), P = (u: number, v: number, z: number): P3 => [H.x + u, H.y + v, z], hen = at(7.4, -2.8), me = at(5.4, -1.9), four = at(8.7, -0.35, -0.3), plug = at(-4.2, -6.8), dom = at(-3.1, -5.7), who = at(-8.8, -12.2); hen.heading = facing(hen, me); me.heading = facing(me, hen); dom.heading = facing(dom, plug); who.heading = facing(who, dom); const jar = at(-1.4, 2.4), find = at(-0.8, 1.4); find.heading = facing(find, jar)
      return {
        mark: undefined, shots: {
          land: { from: P(-21, -27, 4.5), to: P(-16, -22, 3.6), at: P(2, 1, 3.4), fov: 44, secs: 6 }, fog: { from: P(6.2, -4.6, 1.5), to: P(5.6, -4.0, 1.5), at: P(-6, 2.5, 1.2), fov: 50, secs: 5 }, hen: toward(hen, me, EYES, 1.45, 0.32, 38), me: toward(me, hen, EYES, 1.4, -0.35), work: { from: P(4.6, -4.6, 1.6), to: P(5.2, -4.0, 1.6), at: P(8.6, -1.1, 1.1), fov: 46, secs: 5 }, rock: { from: P(3.2, -3.0, 1.7), to: P(2.4, -1.6, 1.6), at: P(0.6, 3.6, 0.8), fov: 44, secs: 5 },
          quiet: { from: P(-1.0, -9.4, 1.5), to: P(-0.6, -8.8, 1.5), at: P(-3.0, -5.6, 1.2), fov: 48, secs: 5 }, dom: face(dom, EYES, 1.45, 0.4), cable: { from: P(0.2, -2.6, 0.7), to: P(-3.0, -5.4, 0.55), at: P(-1.6, -4.0, 0.1), at2: [plug.x, plug.y - 0.1, 0.05], fov: 40, secs: 3.4 }, plug: { from: P(-3.7, -7.5, 0.42), to: P(-3.85, -7.3, 0.32), at: [plug.x, plug.y - 0.08, 0.08], fov: 32, secs: 4 },
          ghost: { from: from(dom, 0.55, -1.2, 1.8), to: from(dom, 0.5, -1.0, 1.75), at: [who.x, who.y, 1.4], fov: 40, fov2: 28, secs: 5 }, jar: { from: [jar.x + 0.55, jar.y - 0.75, 0.42], to: [jar.x + 0.42, jar.y - 0.6, 0.36], at: [jar.x, jar.y, 0.14], fov: 34, secs: 5 }, last: face(find, EYES, 1.5, -0.4),
        },
        begin: () => { q.light('dream'); q.mound(true); W.clear(); set(true, 'cave', 'rivers', 'smoke', 'chain', 'horns', 'cable'); sky.set('crates', true, at(8.4, 0.6, 0.2)); sky.machines = new Machines(H.x, H.y); q.tread(H, 9); q.fire(at(12.5, -3)); Object.assign(sky.float, { x: H.x + 12.5, y: H.y - 3, z: stage.ground(H.x + 12.5, H.y - 3) + 10.5, vx: 0, vy: 0, vz: 0, on: true }); sky.heniek.put(hen); sky.heniek.look = me; sky.fourth.put(four); D.put(me); D.look = hen; stage.watch.put(); W.ghosts.forEach((g, k) => { const a = 1.9 + k * 0.42; g.put(at(Math.cos(a) * 9, Math.sin(a) * 9, a + BACK / 2)) }); q.sound('scream') },
        beats: [
          { shot: 'land', hold: 3 }, { shot: 'work', line: h[0] }, { do: 'scream', shot: 'fog', hold: 1.6 }, { shot: 'me', line: h[1] }, { shot: 'hen', line: h[2] }, { line: h[3] }, { shot: 'rock', line: h[4] }, { do: 'walk', wait: 'walk' },
          { do: 'quiet', shot: 'quiet', hold: 1.4 }, { shot: 'dom', line: h[5] }, { shot: 'cable', line: h[6], hold: 3.6 }, { shot: 'plug', line: h[7], hold: 3 }, { do: 'voice', shot: 'ghost', line: h[8], hold: 3.8 }, { shot: 'dom', line: h[9] }, { do: 'flee', shot: 'hen', line: h[10] }, { do: 'jar', shot: 'jar', line: h[11], hold: 2.8 }, { shot: 'last', do: 'rise', line: h[12] }, { line: h[13] },
        ],
        events: {
          scream: () => q.sound('scream'), walk: () => { sky.fourth.leave(); q.walk('plugs') }, quiet: () => { sky.machines?.list.forEach(m => { m.on = false }); for (const g of W.ghosts) g.leave(); D.put(dom); q.sound('fall') }, voice: () => { W.ghosts[4].put(who); q.sound('ghost') }, flee: () => { W.ghosts[4].leave(); sky.heniek.put({ ...hen, heading: facing(hen, dom) }, 'angry'); D.leave() },
          jar: () => { sky.heniek.leave(); set(false, 'crates'); sky.float.vz = 2.2; sky.float.vx = 1.2; q.fire({ x: H.x, y: H.y - 300 }); D.put(find, 'pet'); sky.jar.at = new Vector3(jar.x, jar.y, stage.ground(jar.x, jar.y) + 0.12) },
          rise: () => { D.put(find); D.look = null },
        }, end: () => { sky.clear(); q.fire(null); q.mound(false); W.home() },
      }
    },
    /** A can, five minutes of the night, and the one that is missing. */
    finale(): Scene {
      const n = SKY.finale, Y = q.yard, W = q.folk, w = stage.watch, m = (u: number, v: number, turn = 0): Mark => { const [x, y] = Y.at(u, v); return { x, y, heading: Y.a + turn } }, U = (u: number, v: number, h: number): P3 => [...Y.at(u, v), h], [bu, bv] = PLOT.boss, boss = sky.boss, four = sky.fourth, B = m(bu, bv, BACK), me = m(9.2, -8.4), L = m(...PLOT.lizard, BACK - 0.35), stack = m(6.0, 0.5), idle = m(8.6, -0.5), turned: Mark = { ...idle, heading: Y.a + BACK - 0.1 }
      const look = (a: Mark, to: { x: number; y: number }): Mark => ({ ...a, heading: facing(a, to) }), jur = look(m(5.4, -8.4), B), sz = look(m(6.9, -9.6), B), roc = look(m(3.9, -6.4), B), old = look(m(13.4, -5.6), B), kids = [m(12.2, -8.4), m(12.9, -7.7), m(13.4, -8.8)].map(a => look(a, B)), dogs = [m(4.9, -6.3), m(3.6, -5.4), m(4.6, -5.6)], dom2 = m(7.6, -6.6), kam2 = m(6.6, -6.2); dom2.heading = facing(dom2, kam2); kam2.heading = facing(kam2, dom2); const f = q.camp.at, P = couple(q.camp), bed: Mark = { x: P.thief.x, y: P.thief.y, heading: facing(P.thief, f) }, by = put(bed, 0.6, 1.5); by.heading = facing(by, bed)
      const can = new Vector3(), from0 = new Vector3(), rows: [number, number][] = [[7.7, -3.3], [8.5, -3.5], [9.3, -3.5], [10.25, -3.3]]
      const drink: Beat[] = [{ do: 'sip', shot: 'me', hold: 1.5 }, { do: 'loop', shot: 'wake', line: LOOP[0], hold: 3.6 }, { line: LOOP[1] }, { shot: 'met', line: LOOP[2], hold: 3.6 }, { do: 'back', shot: 'offer', again: true }], no: Beat[] = [
        { shot: 'me', line: n[8] }, { shot: 'boss', do: 'laugh', line: n[9], hold: 3.4 }, { do: 'witness', shot: 'jur', hold: 0.5 }, { line: n[10] }, { shot: 'kids', line: n[11] }, { shot: 'roc', do: 'bark', line: n[12] }, { shot: 'old', line: n[13] }, { shot: 'me', do: 'radio', line: n[14] }, { shot: 'sz', line: n[15], hold: 3.4 }, { shot: 'three', hold: 1.6 }, { shot: 'boss', line: n[16] },
        { shot: 'close', do: 'aim', line: n[17], hold: 3.4 }, { shot: 'liz', line: n[18], hold: 2.8 }, { shot: 'close', line: n[19], hold: 1.7 }, { do: 'step', shot: 'behind', hold: 1.5 }, { shot: 'cap', line: n[20], hold: 3.2 }, { shot: 'tight', line: n[21], hold: 1.8 }, { do: 'turn', shot: 'cap', line: n[22], hold: 2.4 },
        { do: 'ready', shot: 'throw', hold: 0.36 }, { do: 'fly', hold: 0.34 }, { do: 'hit', shot: 'burst', hold: 1.1 }, { shot: 'sz', line: n[23], hold: 2.6 }, { do: 'rain', shot: 'burst', hold: 1.4 }, { shot: 'lost', do: 'lost', line: n[24] }, { line: n[25], hold: 3 }, { shot: 'sz', line: n[26], hold: 1.6 }, { shot: 'lost', line: n[27], hold: 3 }, { shot: 'liz', line: n[28] },
        { do: 'dawn', shot: 'two', hold: 1.8 }, { shot: 'domT', line: n[29] }, { shot: 'kamT', line: n[30] }, { shot: 'dial', do: 'give', line: n[31], hold: 3 }, { shot: 'domT', line: n[32] }, { shot: 'kamT', line: n[33], hold: 3 }, { do: 'group', shot: 'jur2', line: n[34] }, { do: 'pose', shot: 'group', hold: 1.2 }, { do: 'flash', hold: 0.55 }, { do: 'print', shot: 'jur2', hold: 5 },
      ]
      return {
        mark: me, shots: {
          wide: { from: U(1.5, -18.5, 6.2), to: U(3, -15, 4.2), at: U(8, -2.5, 1.7), fov: 50, secs: 6 }, boss: { from: U(7.6, -6.4, 1.5), to: U(8, -5.6, 1.55), at: U(9, -3, 1.78), fov: 38, secs: 5 }, me: face(me, EYES, 1.45, 0.4), tight: face(me, EYES, 1.15, 0.15, 30, { fov2: 20, secs: 1.4 }), liz: { from: U(9.9, -4.8, 1.55), to: U(10.2, -4.2, 1.58), at: U(10.9, -2.3, 1.62), fov: 32, secs: 4 }, close: { from: U(9.7, -4.9, 1.8), to: U(9.55, -4.55, 1.82), at: U(9, -3, 1.88), fov: 30, secs: 4 }, offer: { from: U(9.35, -5.2, 1.5), to: U(9.3, -4.7, 1.45), at: U(9.05, -3.2, 1.4), fov: 38, fov2: 32, secs: 4 },
          jur: face(jur, 1.62, 1.4, -0.32, 34), kids: { from: from(kids[1], 0.1, 2.3, 1.35), to: from(kids[1], 0.05, 2.0, 1.3), at: from(kids[1], -0.1, 0, 1.15), fov: 44, secs: 4 }, roc: { from: from(roc, 0.7, 3.0, 0.95), to: from(roc, 0.6, 2.6, 1.0), at: from(roc, 0.0, 0, 0.98), fov: 46, secs: 4 }, old: { from: from(old, 0.35, 1.75, 1.2), to: from(old, 0.3, 1.5, 1.15), at: from(old, 0, 0.15, 1.02), fov: 40, secs: 4 }, sz: { from: from(sz, 0.3, 1.6, 1.66), to: from(sz, 0.22, 1.35, 1.62), at: from(sz, 0, 0, 1.46), fov: 34, secs: 5 }, three: { from: U(8.8, -13.6, 2.4), to: U(8.8, -12.6, 2.2), at: U(9, -5, 1.3), fov: 52, secs: 4 },
          behind: { from: U(9.9, -5.4, 1.62), to: U(9.75, -5.0, 1.62), at: U(8.7, -1.2, 1.62), fov: 34, fov2: 28, secs: 2.4 }, cap: face(turned, EYES, 1.5, 0.3, 34, { fov2: 26, secs: 3 }), throw: { from: U(7.0, -2.2, 1.5), to: U(7.2, -2.3, 1.5), at: U(8.8, -1.4, 1.5), fov: 56, secs: 1.4, hand: 1.6 }, burst: { from: U(9.0, -6.8, 1.35), to: U(8.9, -6.2, 1.4), at: U(7.9, -1.6, 1.35), fov: 52, secs: 3, hand: 2 }, lost: { from: U(8.75, -4.7, 1.6), to: U(8.8, -4.4, 1.62), at: U(9.02, -3, 1.72), fov: 36, secs: 4 },
          two: { from: U(6.4, -9.9, 1.45), to: U(6.6, -9.2, 1.45), at: U(7.1, -6.3, 1.35), fov: 40, secs: 7 }, domT: toward(dom2, kam2, EYES, 1.4, -0.35), kamT: toward(kam2, dom2, EYES, 1.4, 0.35), dial: { from: from(kam2, -0.50, 0.66, 1.42), to: from(kam2, -0.42, 0.55, 1.36), at: from(kam2, -0.13, 0.36, 1.18), fov: 26, secs: 5 }, jur2: { from: U(10.7, -8.1, 1.5), to: U(10.5, -8.3, 1.5), at: U(9.2, -10.2, 1.5), fov: 38, secs: 5 }, group: { from: U(9.3, -9.1, 1.05), at: U(9.3, -3, 1.08), fov: 34, hand: 0.1, secs: 3 },
          wake: { from: from(bed, 0.7, -0.6, 1.7), to: from(bed, 0.6, -0.5, 1.4), at: from(bed, 0, -0.7, 0.25), fov: 48, secs: 6, look: { past: 0.5 } }, met: { from: from(by, 0.2, 1.4, 0.8), to: from(by, 0.15, 1.2, 0.9), at: from(by, 0, 0, 1.5), fov: 42, secs: 5, look: { past: 0.5 } },
        },
        begin: () => { q.light('dream'); q.moon(true); q.sound('quiet'); D.put(me); D.look = null; boss.put(B); sky.lizard.put(L, 'scheme'); four.put(idle); sky.set('pile', true, stack); q.fire(m(...PLOT.barrel)); w.put() },
        beats: [{ shot: 'wide', hold: 2.8 }, { shot: 'boss', do: 'clap', line: n[0], hold: 4.4 }, { shot: 'me', line: q.dreamt() ? DREAMT : n[1] }, { shot: 'liz', line: n[2] }, { shot: 'boss', line: n[3] }, { shot: 'close', line: n[4] }, { shot: 'boss', line: n[5] }, { shot: 'close', line: n[6] }, { shot: 'offer', do: 'offer', line: n[7], hold: 4 }, { ask: { id: OFFER.ask, options: [{ text: OFFER.drink, then: drink }, { text: OFFER.no, then: no }] } }],
        events: {
          clap: () => { boss.act('clap', 3.4); q.sound('claps') }, offer: () => { boss.put(B, 'point'); sky.can.by = boss; sky.can.hand = 'R' }, sip: () => { sky.can.by = D; sky.can.hand = 'R'; D.put(me, 'clutch'); q.sound('gulp') },
          loop: () => { sky.can.by = null; q.sound('memory'); q.fire(null); D.put(bed, 'down'); sky.szelma.put(by); sky.szelma.look = bed }, back: () => { q.fire(m(...PLOT.barrel)); sky.szelma.leave(); D.put(me); boss.put(B, 'point'); sky.can.by = boss }, laugh: () => { boss.put(B); sky.can.by = null },
          witness: () => { W.clear(); W.jurek.put(jur, 'snap'); W.flash = 0.3; q.sound('flash'); W.kids.forEach((k, i) => k.put(kids[i])); W.drip.set(1); W.rockyta.put(roc); W.packOn = true; W.pack.dogs.forEach((g, i) => { Object.assign(g, { x: dogs[i].x, y: dogs[i].y, heading: roc.heading, v: 0, calm: true }) }); W.skinder.put(old); sky.set('stool', true, old); sky.szelma.put(sz) }, bark: () => q.sound('bark'), radio: () => q.sound('radio'),
          aim: () => { boss.put(B, 'aim'); sky.gun = 'hand' }, step: () => { four.turn(BACK - 0.1, 0.9); q.sound('three') }, turn: () => { boss.put({ ...B, heading: facing(B, turned) }, 'aim'); sky.lizard.look = turned; D.look = turned },
          ready: () => { four.put({ ...turned, heading: facing(turned, B) }); sky.can.by = four; sky.can.hand = 'R'; four.act('hurl', 0.85); q.sound('hurl') }, fly: () => { const g = sky.muzzle; from0.copy(four.body.group.position).add(can.set(0, 0, 1.6)); sky.can.by = null; let t = 0; sky.can.at = can.copy(from0); sky.each = dt => { t = Math.min(1, t + dt / 0.32); can.lerpVectors(from0, g, t); can.z += 0.5 * t * (1 - t); sky.can.spin += 22 * dt }; sky.each(0) },
          hit: () => { sky.each = null; sky.can.at = null; sky.gun = 'ground'; q.sound('shot'); q.flash(1); q.shake(0.9); boss.act('dodge', 1.2); for (const [u, h] of [[6.2, 0.9], [7.0, 1.3], [7.8, 0.8]]) { const s = m(u, 0.1); q.spray(s.x, s.y, stage.ground(s.x, s.y) + h, B) } }, rain: () => { let t = 0; sky.each = dt => { t += dt; if (t < 1.8 && Math.random() < dt * 16) { const s = m(6 + 2 * Math.random(), 0.1); q.spray(s.x, s.y, stage.ground(s.x, s.y) + 0.6 + Math.random(), B) } } }, lost: () => { sky.each = null; boss.put({ ...B, heading: B.heading + 0.1 }, 'clutch'); boss.look = null; q.sound('gulp') },
          dawn: () => { q.moon(false); q.light('morning', 9); D.put(dom2); four.put(kam2); D.look = kam2; four.look = dom2; sky.lizard.leave() }, give: () => { stage.owner = false; stage.bearer = four; four.act('show', 99, 'show'); w.wear(); w.runs = true; q.sound('ticking') },
          group: () => { W.jurek.put(m(9.2, -10.2)) }, pose: () => { W.jurek.leave(); const line: [typeof D, number][] = [[sky.szelma, 0], [D, 1], [four, 2], [W.rockyta, 3]]; four.act('stand', 0.01); for (const [a, i] of line) a.put(m(...rows[i], BACK)); W.kids.forEach((k, i) => k.put(m(8.05 + i * 0.8, -4.5, BACK))); W.skinder.put(m(10.7, -4.5, BACK + 0.2)); sky.set('stool', true, m(10.7, -4.5)); boss.put(m(11.15, -3.2, BACK + 0.2), 'clutch'); sky.can.by = boss; W.pack.dogs.forEach((g, i) => { const a = m([7.7, 8.5, 10.2][i], -5.3, BACK); Object.assign(g, a, { v: 0, calm: true }) }); const h = W.hens[0], a = m(9.4, -5.75, 1.9); W.calm = true; Object.assign(h, a, { v: 0, peck: 0 }); W.ghosts[4].put(m(9.85, -1.6, BACK)) },
          flash: () => { q.sound('flash'); q.snap() }, print: () => { W.jurek.put(m(9.2, -10.2)); q.photo(true); q.sound('paper') },
        }, end: () => { stage.bearer = null; stage.owner = false; sky.clear(); q.photo(false); q.fire(null); q.moon(false); q.cam(null); W.packOn = false; W.home(); q.light('morning') },
      }
    },
    /** What is left to say, in three places; what he really said; and a voice. */
    after(): Scene {
      const a = SKY.after, W = q.folk, c = q.camp.at, seats = q.camp.seats, G = gate(), angle = seats.map(s => Math.atan2(s.y - c.y, s.x - c.x)).sort((x, y) => x - y), gap = angle.map((x, k) => ({ x, w: (angle[(k + 1) % angle.length] - x + 2 * Math.PI) % (2 * Math.PI) })).sort((x, y) => y.w - x.w)[0], mid = gap.x + gap.w / 2, at = (r: number, o: number): Mark => { const p = { x: c.x + Math.cos(mid + o) * r, y: c.y + Math.sin(mid + o) * r }; return { ...p, heading: facing(p, c) } }
      const me = at(2.5, 0.17), kam = at(2.45, -0.17), S: Mark = { x: W.skinder.x, y: W.skinder.y, heading: 0 }, s = q.spots.skinder, by: Mark = { x: s.x + 0.2, y: s.y - 1.4, heading: 0 }; by.heading = facing(by, S); const by2 = put(by, 0.85, -0.25), seat = (k: number, d = 1.4, off = 0.3) => toward(bent(seats[k]), me, SIT + 0.02, d, off), low = 0.92, { thief, him, past } = couple(q.camp), P = (u: number, v: number, z: number): P3 => [H.x + u, H.y + v, z]
      return {
        mark: me, shots: {
          tv: { from: from(S, 2.0, 0.2, 1.5), to: from(S, 1.7, 0.3, 1.42), at: from(S, 0.1, 1.5, 0.82), fov: 46, secs: 6 }, sk: toward(bent(S, 0.16), by, 1.10, 1.35, 0.28, 38), by: face(by, EYES, 1.45, 0.35), eye: G.eye, close: G.close, wide: { from: from(me, 4.2, -5.0, 2.7), to: from(me, 2.8, -3.6, 1.9), at: from(me, -0.2, 2.2, 0.8), fov: 48, secs: 5 }, s4: seat(4), s0: seat(0, 1.7, -0.3), s1: seat(1), s3: seat(3), s5: seat(5), me: face(me, low, 1.35, -0.3), kam: face(kam, low, 1.35, 0.3), all: { from: from(me, 1.8, 8.4, 2.0), to: from(me, 2.6, 12.5, 4.8), at: from(me, 0, 2.2, 0.8), fov: 46, secs: 7 },
          said: { from: from(thief, 0.62, -0.62, 1.74), to: from(thief, 0.56, -0.48, 1.73), at: from(thief, -0.04, 0.92, 1.66), fov: 36, fov2: 30, secs: 3, ...past }, tin: { from: from(thief, -0.95, 0.75, 1.25), to: from(thief, -0.8, 0.65, 1.2), at: from(thief, -0.22, 0.15, 1.0), fov: 34, secs: 3, ...past }, last: { from: P(-9.5, -10.5, 1.5), to: P(-7.6, -8.2, 1.6), at: P(-2.6, 2.4, 1.2), fov: 46, secs: 7 },
        },
        begin: () => { q.light('sunset'); q.home(); D.put(by); D.look = S; K.put(by2); K.look = S; W.skinder.look = null; stage.owner = false; stage.watch.wear() },
        beats: [
          { shot: 'tv', hold: 1.2 }, { shot: 'sk', line: a[0] }, { shot: 'by', line: a[1], hold: 2.6 }, { do: 'gate', shot: 'eye', line: a[2] }, { shot: 'close', line: a[3], hold: 4.2 }, { do: 'fire', shot: 'wide', hold: 2 }, { shot: 's4', line: a[4] }, { shot: 's5', line: a[5] }, { shot: 'me', line: a[6] }, { shot: 's1', line: a[7] }, { shot: 'kam', line: a[8] }, { shot: 's3', line: a[9] }, { shot: 'wide', hold: 1.8 },
          { shot: 'me', line: a[10] }, { do: 'night', shot: 'tin', hold: 1.5 }, { shot: 'said', line: a[11], hold: 3.4 }, { do: 'back', shot: 'me', line: a[12], hold: 2.6 }, { shot: 'kam', line: a[13], hold: 2.8 }, { shot: 's0', line: a[14] }, { shot: 'all', hold: 4 }, { do: 'hill', shot: 'last', hold: 2.6 }, { line: a[15], hold: 3.8 },
        ],
        events: {
          gate: () => { D.leave(); K.leave() }, fire: () => { D.put(me, 'stand', true); K.put(kam, 'stand', true); D.look = seats[4]; K.look = seats[0]; stage.watch.wear() }, night: () => { q.dream(true); q.sound('memory'); D.put(thief); K.put(him); D.look = him; K.look = thief; stage.watch.wear(); q.tin(true) },
          back: () => { q.tin(false); q.dream(false); D.put(me, 'stand', true); K.put(kam, 'stand', true); D.look = kam; K.look = me; stage.watch.wear() }, hill: () => { D.leave(); K.leave(); q.light('dream'); q.mound(true); set(true, 'cave', 'smoke', 'horns', 'chain'); q.tread(H, 9); W.ghosts[4].put({ x: H.x - 0.4, y: H.y + 0.8, heading: BACK - 0.6 }); sky.fog = true; q.sound('scream') },
        }, end: () => { q.tin(false); sky.clear(); q.mound(false); W.home(); q.home(); q.light('sunset') },
      }
    },
  }
}
