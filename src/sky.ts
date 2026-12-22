/** The balloon chapter: what is put up for it and who plays in it. The balloon and its cargo, the roof, the machines on Wzgórze Kammlera, the yard of the warehouse. The rules are in `balloon.ts` and `hill.ts`. */
import * as THREE from 'three'
import { AERIAL_AT, Aerials } from './aerials'
import { DROP, type GuardShot, RoofRun, WIDE } from './balloon'
import { balloonGeometry, cableGeometry, canGeometry, caveGeometry, chainGeometry, cratesGeometry, flameGeometry, headGeometry, hornsGeometry, jarGeometry, MAST, mastsGeometry, notesGeometry, pileGeometry, riversGeometry, roofGeometry, sackGeometry, smokeGeometry, stoolGeometry, tangleGeometry, televisionGeometry } from './balloonModel'
import type { People } from './cast'
import { DYE, pistolGeometry } from './ciuchexModel'
import { STUN } from './fight'
import { BOSS, LIZARD, revolverGeometry } from './hangarModel'
import { type Machines, PLACES } from './hill'
import { Actor, type Stage } from './stage'
import { SZELMA_DYE } from './tomaszowo2Model'
import { hatGeometry, ring } from './truckModel'
import { Deck, type RoofPlan, type World } from './world'

/** From the long block toward the runway, counted from north to the left. */
const AIRFIELD = -0.63
export type Prop = 'roof' | 'cave' | 'rivers' | 'smoke' | 'chain' | 'horns' | 'cable' | 'crates' | 'pile' | 'stool' | 'tv' | 'pyre' | 'aerials'
type XY = { x: number; y: number }
interface Pair { on: boolean; mesh: THREE.Mesh[] }

export class Sky {
  readonly pilot: Actor; readonly tall: Actor; readonly wide: Actor; /** the one nobody counts */ readonly fourth: Actor; readonly boss: Actor; readonly lizard: Actor; readonly szelma: Actor; /** without the hat and the moustache */ readonly kamil: Actor; /** the two from the river */ readonly wet: Actor[]
  readonly deck: Deck; readonly run: RoofRun
  /** the balloon, when it is not the one of the run: its middle, and how it flies */
  readonly float = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: false, /** no fire: only the stars go out */ dark: false }
  /** seconds the burner still roars */ burn = 0
  /** the revolver: in his hand, on the ground, or not there */ gun: 'hand' | 'ground' | null = null
  /** a motorbike hangs in the net: where it is, and which way it looks */
  readonly caught = { on: false, x: 0, y: 0, z: 0, heading: 0 }
  /** what is still switched on on the hill */ machines: Machines | null = null
  /** a can or a jar in somebody's hand, or in the air */ readonly can = { by: null as Actor | null, hand: 'R' as 'L' | 'R', at: null as THREE.Vector3 | null, spin: 0 }; readonly jar = { by: null as Actor | null, at: null as THREE.Vector3 | null }; /** the tall one, off his head */ readonly hat = { by: null as Actor | null }
  /** smoke, though nothing is switched on */ fog = false
  /** what a scene moves in every frame */ each: ((dt: number) => void) | null = null
  /** those on foot who help with a scene on the hill or in the yard */ readonly all: Actor[]
  private props = {} as Record<Prop, Pair>; private skins: THREE.Mesh[] = []; private shade: THREE.Mesh | null = null; private flame: THREE.Mesh; private sacks: { m: THREE.Mesh; vz: number; on: boolean }[]; private pistols: THREE.Mesh[]; private revolver: THREE.Mesh; private tangle: THREE.Mesh; private tin: THREE.Mesh; private glass: THREE.Mesh; private foam: THREE.Mesh; private heads: THREE.Mesh[]; private notes: THREE.Mesh[]; private marks: THREE.Mesh[]; private bags: THREE.Mesh[]; readonly aerials: Aerials; private at = new THREE.Vector3(); private next = 1
  constructor(plan: RoofPlan, stage: Stage, private world: World, private scene: THREE.Object3D, private casters: THREE.Object3D, private kit: THREE.Material, private depth: THREE.Material, hill: XY, pyre: () => THREE.BufferGeometry) {
    const many = (n: number) => Array.from({ length: n }, () => stage.make()); [this.pilot, this.tall, this.wide, this.fourth, this.boss, this.lizard, this.szelma, this.kamil] = many(8); this.wet = many(2); this.all = [this.pilot, this.tall, this.wide, this.fourth, this.boss, this.lizard, this.szelma, this.kamil, ...this.wet]
    this.deck = new Deck(plan); this.run = new RoofRun(this.deck, world)
    const loose = (g: THREE.BufferGeometry) => { const q = new THREE.Mesh(g, kit); q.visible = false; scene.add(q); return q }
    this.tin = loose(canGeometry()); this.glass = loose(jarGeometry()); this.foam = loose(hatGeometry()); this.foam.matrixAutoUpdate = false; this.aerials = new Aerials(this.deck); { const g = [false, true].map(headGeometry); this.heads = this.aerials.list.flatMap(() => g.map(loose)) } { const g = notesGeometry(); this.notes = this.run.cash.map(() => loose(g)) } { const g = ring(WIDE, 0.16, [255, 120, 60]); this.marks = [0, 1, 2].map(() => loose(g)); const s = sackGeometry(); this.bags = [0, 1, 2].map(() => loose(s)) } this.flame = loose(flameGeometry()); const sack = sackGeometry(); this.sacks = [0, 1, 2, 3].map(() => ({ m: loose(sack), vz: 0, on: false })); this.pistols = [loose(pistolGeometry()), loose(pistolGeometry())]; this.revolver = loose(revolverGeometry()); this.tangle = loose(tangleGeometry()); for (const m of [...this.pistols, this.revolver, this.tin, this.glass]) m.matrixAutoUpdate = false
    const [rx, ry] = this.deck.at(0, 0); this.make('roof', () => roofGeometry(plan.ramp), rx, ry, this.deck.heading, plan.z); this.make('cave', caveGeometry, hill.x + 0.6, hill.y + 3.6, 0.1); this.make('pyre', pyre, hill.x, hill.y, 0); const own = { smoke: smokeGeometry, chain: chainGeometry, horns: hornsGeometry }; for (const k of ['smoke', 'chain', 'horns'] as const) this.make(k, own[k], hill.x + PLACES[k][0], hill.y + PLACES[k][1], { smoke: 0.9, chain: -0.5, horns: 0.2 }[k]); const more = { aerials: () => mastsGeometry(AERIAL_AT), crates: cratesGeometry, pile: pileGeometry, stool: stoolGeometry, tv: televisionGeometry, rivers: () => riversGeometry((x, y) => world.ground(hill.x + x, hill.y + y)), cable: () => cableGeometry(Object.values(PLACES), [-4.2, -6.8], (x, y) => world.ground(hill.x + x, hill.y + y)) }; for (const k of Object.keys(more) as (keyof typeof more)[]) if (k === 'aerials') this.make(k, more[k], rx, ry, this.deck.heading, plan.z); else this.make(k, more[k], hill.x, hill.y, 0)
  }
  /** Things are built when they are needed for the first time. */
  private make(name: Prop, build: () => THREE.BufferGeometry, x: number, y: number, heading: number, z?: number) { this.plans[name] = { build, x, y, heading, z } }
  /** nobody walks through the rocks */ private rock: number[] = []
  /** Sewn when it is first seen, not while the game starts: dim, with the flame, and as nobody sees it at night. */
  private sew() { this.skins = [0.34, 0.95, 0].map(k => { const m = new THREE.Mesh(balloonGeometry(k), this.kit); this.scene.add(m); return m }); this.shade = new THREE.Mesh(this.skins[0].geometry, this.depth); this.casters.add(this.shade) }
  private plans = {} as Record<Prop, { build: () => THREE.BufferGeometry; x: number; y: number; heading: number; z?: number }>
  /** Puts a thing up, there or where it belongs, or takes it away. */
  set(name: Prop, on: boolean, at?: XY & { heading?: number; z?: number }) {
    let p = this.props[name]; const q = this.plans[name]; if (!p) { if (!on) return; const g = q.build(); p = this.props[name] = { on, mesh: [[this.kit, this.scene], [this.depth, this.casters]].map(([m, to]) => { const o = new THREE.Mesh(g, m as THREE.Material); (to as THREE.Object3D).add(o); return o }) } }
    if (name === 'cave') { if (on && !this.rock.length) this.rock = this.world.block(q.x, q.y + 1.2, 2.1); else if (!on) this.world.unblock(this.rock.splice(0)) }
    p.on = on; if (at) Object.assign(q, { x: at.x, y: at.y, heading: at.heading ?? q.heading, z: at.z }); for (const m of p.mesh) { m.visible = on; m.position.set(q.x, q.y, name === 'rivers' || name === 'cable' ? 0 : q.z ?? this.world.ground(q.x, q.y)); m.rotation.z = q.heading }
  }
  has(name: Prop) { return !!this.props[name]?.on }
  dress(c: People) {
    this.pilot.body.dress(c.courier3, DYE[3]); this.tall.body.dress(c.courier4, DYE[4]); this.wide.body.dress(c.courier0, { bottom: [84, 76, 66], hair: [60, 50, 46] }); this.fourth.body.dress(c.lorry, { bottom: [92, 88, 80], hair: [120, 104, 88] }); this.kamil.body.dress(c.bare, { skin: [226, 206, 192], hair: [92, 70, 56], shoes: [150, 104, 70] }); for (const w of this.wet) w.body.dress(c.lizard, { top: [15, 17, 22], bottom: [14, 16, 20], hair: [16, 18, 22], skin: [150, 172, 184] })
    this.boss.body.dress(c.boss, BOSS); this.lizard.body.dress(c.lizard, LIZARD); this.szelma.body.dress(c.szelma, SZELMA_DYE)
  }
  /** Nobody and nothing of it. */
  clear() { for (const a of this.all) a.leave(); for (const k of Object.keys(this.props) as Prop[]) if (k !== 'tv') this.set(k, false); this.float.on = this.caught.on = false; this.float.vx = this.float.vy = this.float.vz = 0; this.gun = null; this.machines = null; this.can.by = this.can.at = this.jar.by = this.jar.at = this.hat.by = null; this.float.dark = this.fog = false; this.each = null; this.run.on = false; this.burn = 0; for (const s of this.sacks) s.on = false }
  /** Who says a line of theirs. */
  actor(who: unknown): Actor | null { const a = who === 'c3' ? this.pilot : who === 'c4' ? this.tall : who === 'c5' ? this.wide : who === 'boss' ? this.boss : who === 'lizard' ? this.lizard : who === 'szelma' ? this.szelma : who === 'kamil' ? this.kamil : who === 'driver' ? this.fourth : null; return a?.here ? a : null }
  /** One of the sacks over the side. */
  drop() { const s = this.sacks.find(s => !s.on) ?? this.sacks[0], a = Math.random() * 6.28; s.on = true; s.vz = 0.5; s.m.position.set(this.float.x + Math.cos(a) * 1.3, this.float.y + Math.sin(a) * 1.3, this.float.z - 9.8) }
  /** The balloon stands at the edge of the roof. */
  moor() { const b = this.run.balloon; b.moor(); Object.assign(this.float, { x: b.x, y: b.y, z: b.z, vx: 0, vy: 0, vz: 0, on: true }) }
  /** The motorbike goes with the net. */
  hang() { const c = this.caught, f = this.float, h = c.heading; c.x = f.x + Math.cos(h) * 5.6; c.y = f.y + Math.sin(h) * 5.6; c.z = f.z - 3.9 }
  /** The pilot is where his basket is. */
  aboard() { const f = this.float, a = this.pilot; if (!a.here) a.put({ x: f.x, y: f.y, heading: this.deck.heading + Math.PI }); a.x = f.x; a.y = f.y; a.z = f.z - 10.34 }
  /** What the two on the roof do in the fight. */
  private guard() { this.run.guards.men.forEach((m, k) => { const a = k ? this.wide : this.tall; if (!a.here) a.put({ x: m.x, y: m.y, heading: m.heading }); a.x = m.x; a.y = m.y; a.z = m.z; a.heading = m.heading; a.pace = m.pace; a.state = m.state === 'down' ? 'down' : m.stun > 0 ? 'hit' : 'aim'; a.timer = m.stun > 0 ? 1 - m.stun / STUN : 0 }) }

  /** Every frame. `burst`: a sack has reached the ground. */
  draw(t: number, dt: number, eye: THREE.Vector3, burst: (x: number, y: number, z: number) => void) {
    const f = this.float, w = this.world; if (this.run.on) { const b = this.run.balloon; f.x = b.x; f.y = b.y; f.z = b.z; f.on = true; this.guard(); this.aboard() } else { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt } this.each?.(dt)
    if (f.on && (this.next -= dt) < 0) { this.next = 2.6 + Math.random() * 2.2; this.burn = 1.1 + Math.random() * 0.5 } this.burn = Math.max(0, this.burn - dt); const lit = f.dark ? 2 : this.burn > 0 ? 1 : 0, sway = 0.012 * Math.sin(t * 0.8); if (f.on && !this.shade) this.sew(); this.skins.forEach((m, k) => { m.visible = f.on && k === lit }); if (this.shade) this.shade.visible = f.on; for (const m of [...this.skins, ...(this.shade ? [this.shade] : [])]) { m.position.set(f.x, f.y, f.z); m.rotation.set(sway, 0.01 * Math.cos(t * 0.7), this.deck.heading + 0.05 * Math.sin(t * 0.21)) }
    this.flame.visible = f.on && lit === 1; this.flame.position.set(f.x, f.y, f.z - 6.9); this.flame.scale.set(1, 1, 0.85 + 0.25 * Math.sin(t * 37) * Math.sin(t * 23))
    const c = this.caught; if (c.on) this.hang(); this.tangle.visible = c.on; this.tangle.position.set(c.x, c.y, c.z); this.tangle.rotation.z = c.heading
    for (const s of this.sacks) { s.m.visible = s.on; if (!s.on) continue; s.vz -= 9.8 * dt; s.m.position.z += s.vz * dt; s.m.rotation.x += dt * 3; const z = w.ground(s.m.position.x, s.m.position.y); if (s.m.position.z < z + 0.2) { s.on = false; burst(s.m.position.x, s.m.position.y, z + 0.4) } }
    for (const a of this.all) a.draw(t, dt, w, eye)
    this.pistols.forEach((m, k) => { const a = k ? this.wide : this.tall; m.visible = a.here && a.state === 'aim'; if (m.visible) { a.body.hold('R', m.matrix); m.matrixWorldNeedsUpdate = true } })
    for (const [m, q] of [[this.tin, this.can], [this.glass, this.jar]] as const) { m.visible = !!q.at || !!q.by?.here; if (q.at) m.matrix.makeRotationFromEuler(q === this.can ? this.turn.set(this.can.spin, 0.4, this.can.spin * 0.3) : this.turn.set(0, 0, 0)).setPosition(q.at); else if (q.by?.here) { q.by.body.hold(q === this.can ? this.can.hand : 'R', m.matrix); m.matrix.multiply(this.up.makeRotationX(-1.2).setPosition(0, 0.045, -0.03)) } m.matrixWorldNeedsUpdate = true }
    // the three aerials: each head turns toward the airfield; red until it is there
    this.aerials.list.forEach((q, k) => { for (const on of [0, 1]) { const m = this.heads[k * 2 + on]; m.visible = this.has('aerials') && (q.done ? 1 : 0) === on; m.position.set(q.x, q.y, this.deck.z + MAST); const e = q.turn * q.turn * (3 - 2 * q.turn); m.rotation.z = AIRFIELD + (1 - e) * (1.9 + k * 0.8) * (k % 2 ? -1 : 1) + (q.done ? 0 : 0.03 * Math.sin(t * 1.3 + k)) } })
    this.notes.forEach((m, k) => { const c = this.run.cash[k]; m.visible = this.run.on && c.on; m.position.set(c.x, c.y, this.deck.z); m.rotation.z = k * 1.3 })
    this.marks.forEach((m, k) => { const q = this.run.on ? this.run.bombs[k] : undefined; m.visible = !!q && q.t < DROP; if (q) { m.position.set(q.x, q.y, this.deck.z + 0.05); m.scale.setScalar(0.55 + 0.45 * Math.min(1, q.t / DROP)); const s = this.bags[k], u = q.t / DROP; s.position.set(f.x + (q.x - f.x) * u, f.y + (q.y - f.y) * u, f.z - 9.6 + (this.deck.z + 0.2 - f.z + 9.6) * u + 14 * u * (1 - u)); s.rotation.set(u * 7, u * 3, 0) } this.bags[k].visible = m.visible })
    { const m = this.foam, a = this.hat.by; m.visible = !!a?.here; if (m.visible) { a!.body.hold('R', this.turned); this.palm.setFromMatrixPosition(this.turned); m.matrix.makeRotationZ(a!.heading).setPosition(this.palm.x, this.palm.y, this.palm.z - 0.10); m.matrixWorldNeedsUpdate = true } }
    const r = this.revolver; r.visible = this.gun === 'ground' || this.gun === 'hand' && this.boss.here; if (this.gun === 'hand' && r.visible) { this.boss.body.hold('R', r.matrix); this.at.setFromMatrixPosition(r.matrix); r.matrixWorldNeedsUpdate = true } else if (this.gun === 'ground') { r.matrix.makeRotationY(Math.PI / 2).setPosition(this.at.x, this.at.y, w.ground(this.at.x, this.at.y) + 0.03); r.matrixWorldNeedsUpdate = true }
  }
  private up = new THREE.Matrix4(); private turned = new THREE.Matrix4(); private palm = new THREE.Vector3(); private turn = new THREE.Euler()
  /** Where the revolver is. */
  get muzzle() { return this.at }
}
export type { GuardShot }
