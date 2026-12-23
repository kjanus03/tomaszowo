/** Everything in the story that is more than riding up and pressing E: cutscenes, the questions at the gate, tins on a fence, binoculars, a notebook, a van to follow. */
import * as THREE from 'three'
import type { Bike } from './bike'
import { spawn } from './bike'
import type { Human, People } from './cast'
import { type Choice, Cinema, Notebook } from './cinema'
import { vanGeometry } from './ciuchexModel'
import { clamp } from './frame'
import { Case, Glass, Tail, type Tin, Tins } from './games'
import type { Hud } from './hud'
import type { Juice } from './juice'
import { Played } from './kamil'
import { DUST, EMBER, GLASS, LEAF, NOTE, PEPPER, SMOKE, SODA, SPARK } from './juice'
import { DROP } from './balloon'
import type { Looks } from './look'
import { speaker as nameOf } from './names'
import type { HeistEvent } from './heist'
import { heistScenes } from './heistScenes'
import { COUNTS, Rocket, type RocketPlan, SAFE } from './rocket'
import { RocketShow } from './rocketModel'
import { rocketScenes } from './rocketScenes'
import { Party } from './planetModel'
import { AERIALS, CASE, CLUES, DRIVER, GATE, ROCKET, ROOF, TRUCK_LINES } from './quests'
import { type HarnasPlan, Robber } from './robber'
import type { Village } from './scene'
import { from, HILL, scenes, type Set as Places } from './scenes'
import { skyScenes } from './scenes2'
import { Builder } from './shapes'
import { stick } from './stickers'
import type { Sound } from './sound'
import { Sky } from './sky'
import { type Mark, type Scene, Stage } from './stage'
import { type Line, Speech, type Story } from './story'
import { SITE } from './tomaszowo2'
import { Witnesses } from './witnesses'
import type { RoofPlan, World } from './world'
import { pyreGeometry } from './witnessModels'

/** a light so far behind everything that it lights nothing */
const DARK = { x: -9000, y: 0, h: -Math.PI / 2 }
export interface Around extends Omit<Places, 'stage' | 'dream' | 'tape' | 'cam' | 'sound' | 'folk' | 'walk' | 'flash' | 'van' | 'snap' | 'photo' | 'fire' | 'mound' | 'tread' | 'tin' | 'black' | 'strike' | 'beam' | 'dim' | 'shade'> {
  rocketry: RocketPlan; harnas: HarnasPlan; /** a beer is in the crate: the `n`th in a row */ catch(n: number): void
  roof: RoofPlan; yard: { at(u: number, v: number): [number, number]; a: number }; /** where the barrel burns */ barrel: [number, number]
  /** the moon behind the man at the warehouse */ moon(on: boolean): void
  /** a bullet of the two on the roof */ incoming(q: { x0: number; y0: number; z0: number; x: number; y: number; z: number; hit: boolean }): void
  /** soda, hearts and rounds for another try */ ready(): void
  quiet(on: boolean): void; /** the theme for the end */ cheer(on: boolean): void
  bike: Bike; world: World; village: Village; hud: Hud; sound: Sound; looks: Looks; juice: Juice; story: Story; pick: Choice; cinema: Cinema; kit: THREE.Material; canvas: HTMLElement
  /** doors and gates as they were the night before, and back */
  before(on: boolean): void
  /** Domel on the bike or in the car */
  kid(): Human | null
  /** who a line belongs to */
  who(l: Line): Human | null
  /** puts the rider on the bike or in the car, or takes him off */
  rider(on: boolean): void
  /** after the bike has been put somewhere else */
  moved(): void
  speech: Speech; road?: [number, number][]
}

export class Drama {
  readonly stage: Stage; readonly folk: Witnesses; readonly played: Played; readonly sky: Sky; readonly robber: Robber; readonly rocket: Rocket; readonly show: RocketShow; readonly party: Party; readonly tins: Tins; readonly tail: Tail; readonly notebook = new Notebook()
  glass: Glass | null = null; private sc; private was: Village['light'] = 'morning'; private shot = ''; private van: THREE.Mesh; private vanShade: THREE.Mesh; private convoy: THREE.Mesh[] = []; private tinMesh: THREE.Mesh[]; private pins: THREE.Mesh[]; private taped = -1; private tried = 0; private hits = 0; private dusk = false; private shouts = 0; private keys = { x: 0, y: 0 }
  constructor(private g: Around, scene: THREE.Scene, casters: THREE.Object3D) {
    this.stage = new Stage(g.village.shared, g.world, scene, casters, g.kit); this.stage.onWatch = (what, w) => { if (what === 'glint') g.juice.particles.burst(SPARK, 2, w.x, w.y, w.z, w.vx * 0.5, w.vy * 0.5, w.vz * 0.3, 0.5, 0.22, 0.05); else { g.juice.particles.burst(LEAF, 5, w.x, w.y, w.z + 0.1, 0, 0, 1.6, 1, 0.6, 0.05); g.sound.tick(-4) } }
    this.stage.rider = () => g.kid(); this.folk = new Witnesses(g.night, this.stage, g.world, g.village.shared, scene, casters, g.kit, g.village.depth, g.spots)
    this.sky = new Sky(g.roof, this.stage, g.world, scene, casters, g.kit, g.village.depth, g.hill, pyreGeometry)
    this.robber = new Robber(g.harnas, this.stage, g.world, scene, casters, g.kit, g.village.depth)
    { const [x, y] = g.yard.at(0, 0); this.rocket = new Rocket(g.rocketry, g.world, { x, y }); this.show = new RocketShow(this.rocket, g.village.shared, scene, casters, g.kit, g.village.depth, g.juice, (u, v) => g.world.ground(u, v)) }
    this.played = new Played({ say: (l, s) => this.speak(l, s), sound: (n, k) => this.noise(n, k), shake: k => g.shake(k), flash: k => { g.juice.flash = Math.max(g.juice.flash, k) }, when: (c, t, h) => g.cinema.when(c, t, h), cam: t => g.cinema.cam(t), pin: (at, up) => { this.goal = at; this.goalUp = up ?? 2.3 }, busy: () => this.time < this.quiet, machines: () => this.sky.machines, bolt: () => this.struck }, this.stage, this.folk, g.night, g.world)
    this.party = new Party(this.stage, g.village.shared, scene, casters, g.kit, g.village.depth, { worn: w => typeof w === 'number' ? g.who({ who: w, text: '' }) : w === 'kamil' ? this.sky.kamil.body : w === 'k0' || w === 'k1' || w === 'k2' ? this.folk.kids[+w[1]].body : w === 'jurek' || w === 'rockyta' || w === 'skinder' ? this.folk[w].body : w === 'c0' || w === 'c1' || w === 'c2' ? this.folk.men[+w[1]].body : w === 'driver' ? this.sky.fourth.body : w === 'boss' || w === 'lizard' || w === 'szelma' ? this.sky[w].body : w === 'wet0' ? this.sky.wet[0].body : w === 'wet1' ? this.sky.wet[1].body : null, hen: () => this.folk.hens[0].body?.geometry ?? null, dogs: () => [0, 1, 2].map(k => this.folk.dogs[k]?.geometry ?? null) })
    const set: Places = { ...g, folk: this.folk, walk: p => { g.cinema.say(null); this.played.begin(p); this.shot = ''; g.looks.cut(p === 'garage' || p === 'trail' ? { tv: 1 } : { past: 0.35 }) }, flash: k => { g.juice.flash = Math.max(g.juice.flash, k) }, van: at => { this.parked = at }, snap: () => { this.film = 3 }, photo: on => g.cinema.photo(on ? this.print : null), fire: (at, k) => this.move(at, k), stage: this.stage, dream: on => this.dream(on), tape: on => this.tape(on), cam: t => { g.cinema.cam(t); this.labelled = true }, sound: n => this.noise(n), mound: on => { g.village.mound(on ? HILL : null); this.sky.set('pyre', on) }, black: on => document.body.classList.toggle('black', on), strike: () => { this.next2 = 0; this.forced = true }, beam: at => { this.lamps = at }, dim: (at, secs = 0) => this.dim(at, secs), shade: (a, b, secs) => { this.gloom = { a, b, secs, t: 0 } }, tread: (at, r = 5) => { this.trod = at && { x: at.x, y: at.y, r } }, tin: on => { this.sky.can.by = on ? this.stage.domel : null; this.sky.can.hand = 'L' } }
    this.played.plan0 = g.hill
    this.sc = { ...scenes(set), ...skyScenes({ ...set, sky: this.sky, robber: this.robber, party: this.party, cheer: on => g.cheer(on), now: () => this.time, yard: g.yard, mound: on => g.village.mound(on ? HILL : null), light: (l, s = 0) => g.village.setLight(l, s), puff: (x, y, z, n = 12, big = 1) => this.puff(x, y, z, n, big), search: o => this.seek(o), dreamt: () => g.story.dreamt, spray: (x, y, z, to) => { const p = g.juice.particles, d = to ? Math.hypot(to.x - x, to.y - y) || 1 : 1; p.burst(SODA, 34, x, y, z, to ? (to.x - x) / d * 3.4 : 0, to ? (to.y - y) / d * 3.4 : 0, 3.4, 2.2, 1.3, 0.022) }, hang: on => { this.hung = this.sky.caught.on = on; this.sky.caught.heading = this.sky.deck.heading; this.sky.hang(); g.rider(on) }, deck: on => { g.world.deck = on ? this.sky.deck : null }, moon: g.moon, home: () => this.settle(true) }), ...heistScenes({ ...set, robber: this.robber, rattle: () => { g.sound.motor(1.6); g.shake(0.25) } }), ...rocketScenes({ ...set, rocket: this.rocket, yard: g.yard, quake: (secs, k) => { this.tremble = { t: secs, k } }, roar: on => { this.engine = on }, light: l => g.village.setLight(l, 0) }) }
    const F = g.fort, [u0, v0] = F.plan.fence, [g0] = F.plan.gate; this.tins = new Tins([0.32, 0.55, 0.78].map(k => { const [x, y] = F.at(u0 + (g0 - u0) * k, v0 - 0.05); return [x, y, g.world.ground(x, y) + 2.66] }))
    const can = new Builder().tube([0, 0, -0.09], [0, 0, 0.09], 0.075, 0.075, [214, 60, 40], [1, 0, 0, 0], 16).tube([0, 0, -0.095], [0, 0, -0.085], 0.078, 0.078, [190, 194, 198], [0, 1.6, -1, 0], 16).tube([0, 0, 0.085], [0, 0, 0.095], 0.078, 0.078, [190, 194, 198], [0, 1.6, -1, 0], 16).tube([0, 0, -0.04], [0, 0, 0.04], 0.0765, 0.0765, [244, 236, 214], [0, 0.5, -1, 0], 16, false).build()
    can.scale(2, 2, 2).translate(0, 0, 0.10); this.tinMesh = this.tins.list.map(() => { const m = new THREE.Mesh(can, g.kit); m.visible = false; scene.add(m); return m })
    const sign = new Builder().tube([0, 0, 0], [0, 0, 0.26], 0.004, 0.15, [255, 170, 40], [10, 1.5, 0, 0], 4).build(); this.pins = this.tins.list.map(() => { const m = new THREE.Mesh(sign, g.kit); m.visible = false; scene.add(m); return m })
    this.mark = new THREE.Mesh(sign.clone().scale(1.5, 1.5, 1.5), g.kit); this.mark.visible = false; this.mark.frustumCulled = false; scene.add(this.mark)
    const road = g.road ?? [[0, 0], [1, 0]]; this.tail = new Tail(road, g.world); const geo = vanGeometry('back').build(); this.van = new THREE.Mesh(geo, g.kit); this.vanShade = new THREE.Mesh(geo, g.village.depth); this.van.visible = this.vanShade.visible = false; scene.add(this.van); casters.add(this.vanShade)
    this.line = on => { if (!this.convoy.length && on) { const q = (['to0', 'to1'] as const).map(n => { const b = vanGeometry('back'), y = (z: number) => 2.125 - (z - 1.36) * 0.2553; stick(b, n, [[0.72, y(1.42), 1.42], [0.12, y(1.42), 1.42], [0.12, y(1.86), 1.86], [0.72, y(1.86), 1.86]]); return b.build() }); for (let k = 0; k < 9; k++) for (const [m, to] of [[g.kit, scene], [g.village.depth, casters]] as const) { const [x, y] = g.yard.at(-14 - k * 3.4, -4), v = new THREE.Mesh(q[k % 2], m); v.position.set(x, y, g.world.ground(x, y)); v.rotation.z = g.yard.a + Math.PI; to.add(v); this.convoy.push(v) } } for (const v of this.convoy) v.visible = on; if (on !== !!this.ranks.length) { if (on) for (let k = 0; k < 9; k++) for (let v = -2; v <= 2; v += 0.5) this.ranks.push(...g.world.block(...g.yard.at(-14 - k * 3.4, -4 + v), 0.9)); else g.world.unblock(this.ranks.splice(0)) } }
    this.blot = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); this.blot.visible = false; this.blot.renderOrder = 2; scene.add(this.blot)
    addEventListener('mousemove', e => { if (this.glass) { this.keys.x -= e.movementX * 0.0011; this.keys.y -= e.movementY * 0.0011 } })
  }
  dress(folk: People, cast: People | null) { this.stage.dress(folk, cast); if (cast) { this.folk.dress(cast); this.sky.dress(cast); this.robber.dress(cast); this.party.dress(cast) } }
  /** The game waits: nothing rides, nobody shoots. */
  get busy() { return this.stage.on || !!this.glass || this.notebook.open }

  /** A motorbike hangs in the net of the balloon. */ private hung = false
  /** Puts it there; false when it stands on its own wheels. */
  hold(b: Bike) { if (!this.hung) return false; const c = this.sky.caught; Object.assign(b, { x: c.x, y: c.y, z: c.z, heading: c.heading, vf: 0, vs: 0, vz: 0, lean: 0.10 * Math.sin(this.time * 0.9), pitch: -0.12 + 0.04 * Math.sin(this.time * 1.3), airborne: true, thrown: 0 }); return true }
  private puff(x: number, y: number, z: number, n: number, big: number) { const p = this.g.juice.particles; p.burst(DUST, n, x, y, z, 0, 0, 0.3, 1.7 * big, 1.9, 0.36 * big); p.burst(PEPPER, n * 4, x, y, z, 0, 0, 0.5, 3.0 * big, 2.2, 0.0065) }
  /** After the good end: the television is on its table, Kamil by the fire. */
  settle(on: boolean) { const s = this.folk.plan.skinder.house; this.home = on; this.sky.set('tv', on, { x: s[0] - 2.3, y: s[1] + 5.32, heading: 0, z: this.g.world.ground(s[0], s[1]) + 0.59 }) }
  /** Kamil is back */ private home = false

  // --- the beer truck
  private bark = 0; private turns: Record<string, number> = {}; private chat = 9
  /** One of the lines of a kind, going round; not while somebody still speaks, unless it is `firm`. */
  private shout(kind: keyof typeof TRUCK_LINES, firm = false) { const g = this.g; if (!firm && (g.speech.busy(this.now) || this.now < this.bark)) return; const l = TRUCK_LINES[kind], n = this.turns[kind] ?? 0; this.turns[kind] = n + 1; this.bark = this.now + 3.4; g.speech.clear(); g.speech.add([l[n % l.length]]) }
  /** One frame of the ride behind it. True when the crate is full. */
  rob(dt: number): boolean {
    const g = this.g, R = this.robber, H = R.heist, p = H.pose, d = Math.hypot(p.x - g.bike.x, p.y - g.bike.y); g.sound.lorry(R.runs && !this.asleep ? clamp(1.1 - d / 60, 0, 1) : 0, H.v); if (!H.on) return false; let full = false
    if (R.runs && Math.random() < dt * 5) { const [x, y, z] = H.on2(1.02, 1.66, 2.95), h = p.heading; g.juice.particles.add(SMOKE, x, y, z, Math.cos(h) * 1.2 - Math.sin(h) * H.v * 0.8, Math.sin(h) * 1.2 + Math.cos(h) * H.v * 0.8, 1.6, 0.55, 0.32) }
    for (const q of H.beers) if (Math.random() < dt * 60) g.juice.particles.add(q.yellow ? SPARK : SODA, q.x, q.y, q.z, 0, 0, 0.3, 0.45, q.yellow ? 0.02 : 0.024)   // foam behind it, so that the eye finds it
    if ((this.chat -= dt) < 0) { this.chat = 15; this.shout('driver') }
    for (const e of R.step(g.bike, dt)) this.happens(e, () => { full = true }); return full
  }
  private happens(e: HeistEvent, full: () => void) {
    const g = this.g, H = this.robber.heist, p = g.juice.particles, left = H.need - H.caught, goal = () => g.hud.goal(`Łap piwo: ${H.caught}/${H.need}`, 20)
    if (e.kind === 'throw') { if (H.caught + H.beers.length < 2 && !this.turns.first) this.shout('first', true); g.sound.whoosh(0.35, 0); goal() }
    else if (e.kind === 'catch') { g.catch(e.streak); g.sound.clink(e.streak - 1); g.juice.savour(0.07, 0.45); p.burst(SODA, 22, e.x, e.y, e.z, 0, 0, 1.8, 1.5, 0.8, 0.02); p.burst(SPARK, 10, e.x, e.y, e.z, 0, 0, 1.4, 1.2, 0.4, 0.03); goal(); if (left === Math.ceil(H.need / 2)) this.shout('half', true); else if (left === 1) this.shout('last', true); else if (left && e.streak % 2 === 0) this.shout('caught') }
    else if (e.kind === 'miss') { const k = clamp(1.1 - Math.hypot(e.x - g.bike.x, e.y - g.bike.y) / 45, 0, 1); if (e.yellow) { g.sound.tick(-3); p.burst(SODA, 8, e.x, e.y, e.z + 0.05, 0, 0, 0.8, 0.8, 0.5, 0.018) } else { g.sound.smash(k * 0.55); p.burst(GLASS, 7, e.x, e.y, e.z + 0.05, 0, 0, 1, 1.6, 0.7, 0.03); p.burst(SODA, 10, e.x, e.y, e.z + 0.05, 0, 0, 0.8, 1, 0.6, 0.02); this.shout('missed') } }
    else if (e.kind === 'headache') { g.sound.memory(); g.looks.cut({ past: 0.9 }); g.looks.want = {}; g.shake(0.3); goal(); this.shout('yellow', true) }
    else if (e.kind === 'behind') this.shout('behind', true)
    else if (e.kind === 'lap') { const at = H.way.at(H.again - 16); g.hud.fade(() => { Object.assign(g.bike, spawn(g.world, at.x, at.y, at.heading, g.bike.car)); g.bike.vf = 8; g.moved() }); this.shout('lap', true) }
    else if (e.kind === 'done') { g.sound.paid(1); g.juice.savour(0.5, 0.3); full() }
  }

  // --- the roof
  private said = 0
  /** Up on the roof, before anything has come: three aerials wait, and one lamp after another goes out down there. */
  private tune() { const g = this.g, A = this.sky.aerials, [x, y] = this.sky.run.start; g.world.deck = this.sky.deck; g.village.setLight('dream', 0); this.sky.set('roof', true); this.sky.set('aerials', true); A.begin(); Object.assign(g.bike, spawn(g.world, x, y, this.sky.deck.heading)); g.moved(); this.ticked = 0; this.told = ''; g.hud.say('Podjedź do anteny z czerwonym światełkiem i zwolnij.', 6); this.dim({ x: this.sky.deck.plan.x, y: this.sky.deck.plan.y, r: 520 }, 0) }
  private ticked = 0; private told = ''
  /** One step of it. True when the last one is turned. */
  private turning(dt: number): boolean {
    const g = this.g, A = this.sky.aerials, D = this.sky.deck, at = { x: D.plan.x, y: D.plan.y }, was = A.now, e = A.step(g.bike, dt), n = A.list.length - A.left, say = `${A.clock}   Anteny na lotnisko: ${n}/${A.list.length}`
    if (say !== this.told) { this.told = say; g.hud.goal(say, 600) } if (A.now && A.now !== was) g.sound.creak(1.6); if (A.now && Math.random() < dt * 9) g.sound.tick(n * 2)
    if ((this.ticked -= dt) < 0) { this.ticked = Math.max(0.3, 1 - 0.3 * n); g.sound.tick(this.odd = this.odd ? 0 : 3) }
    if (e) { const a = A.list.filter(q => q.done).sort((p, q) => Math.hypot(p.x - g.bike.x, p.y - g.bike.y) - Math.hypot(q.x - g.bike.x, q.y - g.bike.y))[0]; g.sound.lock(); g.sound.static(); g.sound.trick(n * 2); g.juice.particles.burst(SPARK, 16, a.x, a.y, D.z + 2.7, 0, 0, 1.2, 2, 0.6, 0.03); g.juice.savour(0.2, 0.35); this.dim({ ...at, r: [150, 40, 0][n - 1] }, 1.6); if (e === 'turned') { g.speech.clear(); g.speech.add(AERIALS[n - 1]) } }
    if (D.fell(g.bike)) this.slip(); return e === 'all'
  }
  private odd = 0
  /** Over the edge before the balloon is there: up again, where he was. */
  private slip() { if (this.falling) return; this.falling = true; const g = this.g; g.hud.fade(() => { this.falling = false; const [x, y] = this.sky.run.start; Object.assign(g.bike, spawn(g.world, x, y, this.sky.deck.heading)); g.moved(); g.ready(); g.speech.clear(); g.speech.add([ROOF.slip]) }) }
  /** Puts him up there when he should be, whatever is to be done now. */
  begin() { if (this.g.story.step?.id === 'antennas') this.tune(); else this.leap() }
  /** Another try: the bike at the far end, the balloon just cut loose. */
  private leap() { const g = this.g, r = this.sky.run, [x, y] = r.start; g.world.deck = this.sky.deck; g.village.setLight('dream', 0); this.dim({ x, y, r: 0 }, 0); this.sky.set('roof', true); this.sky.set('aerials', true); for (const a of this.sky.aerials.list) { a.turn = 1; a.done = true } this.sneezed = 0; this.sky.tall.put({ x, y, heading: 0 }); this.sky.wide.put({ x, y, heading: 0 }); r.begin(); this.move(r.balloon); Object.assign(g.bike, spawn(g.world, x, y, this.sky.deck.heading)); g.moved(); g.ready(); this.said = 0; g.hud.goal(g.story.goal ?? '', 5) }
  /** Nobody is on the roof, and he should be: the start of a try. */
  get waits() { const id = this.g.story.step?.id; return !this.busy && !this.falling && (id === 'jump' && !this.sky.run.on || id === 'antennas' && !this.sky.aerials.on) }
  private falling = false
  /** It did not work: black, a word, and again. */
  again(why: keyof typeof ROOF.again) { if (this.falling) return; this.falling = true; this.sky.run.on = false; const g = this.g; g.hud.fade(() => { this.falling = false; this.leap(); g.speech.clear(); g.speech.add([ROOF.again[why]]) }) }
  private sneezed = 0
  /** One step on the roof: `turned` when the last aerial is, `landed` when he hangs in the net. */
  climb(dt: number): 'turned' | 'landed' | null {
    const g = this.g, r = this.sky.run; if (this.sky.aerials.on) return this.turning(dt) ? 'turned' : null; if (!r.on) return null; const q = r.step(g.bike, dt), z = this.sky.deck.z, p = g.juice.particles
    for (const e of q.more) {
      if (e.kind === 'bomb') g.sound.whoosh(0.5, 0.2)
      else if (e.kind === 'burst') { this.puff(e.x, e.y, z + 0.4, 18, 1.1); g.sound.puff(0.8) }
      else if (e.kind === 'sneeze') { g.sound.sneeze(); g.bike.vf *= 0.72; g.bike.vs += (Math.random() < 0.5 ? -1 : 1) * 1.6; g.shake(0.6); g.looks.cut({ past: 0.5 }); g.looks.want = {}; if (!g.speech.busy(this.now)) g.speech.add([ROOF.sneeze[this.sneezed++ % ROOF.sneeze.length]]) }
      else { p.burst(NOTE, 34, e.x, e.y, z + 0.25, -Math.sin(g.bike.heading) * g.bike.vf * 0.45, Math.cos(g.bike.heading) * g.bike.vf * 0.45, 3.2, 3.4, 2.4, 0.075); g.sound.paper(); g.sound.paid(0.3); g.juice.savour(0.10, 0.5); if (!this.cashed) { this.cashed = true; g.speech.clear(); g.speech.add([ROOF.cash]) } }
    }
    for (const b of r.bombs) if (b.t > DROP && Math.random() < dt * 22) p.add(DUST, b.x + (Math.random() - 0.5) * 2.2, b.y + (Math.random() - 0.5) * 2.2, z + 0.4 + Math.random(), 0.2, 0.2, 0.3, 1.1, 0.7)
    for (const s of q.shots) g.incoming(s)
    if (this.said < ROOF.cues.length && r.t > ROOF.cues[this.said] && !g.speech.busy(this.now)) g.speech.add([ROOF.says[this.said++]])
    if (q.event === 'pepper') { this.sky.drop(); g.sound.puff(0.7) } else if (q.event === 'fell' || q.event === 'gone') this.again(q.event); return q.event === 'landed' ? 'landed' : null
  }
  private cashed = false
  // --- the lamps
  private out: { x: number; y: number; from: number; to: number; t: number; secs: number } | null = null
  /** Lamps and windows farther than `r` from there go out, the farthest first; null: they are on. */
  private dim(at: { x: number; y: number; r: number } | null, secs: number) { const v = this.g.village.shared.dark.value as THREE.Vector3; if (!at) { this.out = null; v.z = 1e5; return } this.out = { x: at.x, y: at.y, from: secs ? Math.min(v.z, 620) : at.r - 16, to: at.r - 16, t: 0, secs } }
  private glows(dt: number) { const q = this.out; if (!q) return; q.t += dt; const k = q.secs ? Math.min(1, q.t / q.secs) : 1; (this.g.village.shared.dark.value as THREE.Vector3).set(q.x, q.y, q.from + (q.to - q.from) * k) }
  /** a round shadow on the ground */ private gloom: { a: { x: number; y: number }; b: { x: number; y: number }; secs: number; t: number } | null = null; private blot: THREE.Mesh
  private shadow(dt: number) { const q = this.gloom, m = this.blot; m.visible = !!q; if (!q) return; q.t += dt; const k = q.t / q.secs, x = q.a.x + (q.b.x - q.a.x) * k, y = q.a.y + (q.b.y - q.a.y) * k; m.position.set(x, y, this.g.world.ground(x, y) + 0.07); if (k >= 1) this.gloom = null }
  /** From the net to the hill: two scenes, one after the other. */
  soar(after: () => void) { const g = this.g; g.sound.creak(1); g.sound.kick(); g.shake(0.8); g.juice.savour(0.3, 0.3); this.play('flight', [], () => { this.play('hill', [], () => { g.world.deck = null; after() }) }) }

  /** Plays the scene of a step, if there is one. `after` when it is over. */
  play(id: string, lines: Line[], after: () => void): boolean {
    const f = (this.sc as unknown as Record<string, ((l: Line[]) => Scene) | undefined>)[id]; if (!f || id === 'clue') return false; const g = this.g, s = f.call(this.sc, lines)
    if (s.mark) { const [x, y] = from(s.mark, 1.9, -1.5, 0), b = g.bike; Object.assign(b, spawn(g.world, x, y, s.mark.heading - 0.35, b.car)); g.moved() }
    g.speech.clear(); g.cinema.on(true, true); g.rider(false); this.shot = ''; this.stage.play(s, () => { this.played.end(); this.dream(false); this.hung = false; this.trod = null; this.gloom = null; this.lamps = null; document.body.classList.remove('black'); if (id !== 'arrive') this.dim(null, 0); if (this.hushed) { this.hushed = false; g.quiet(false) } g.looks.cut({}); g.cinema.photo(null); g.cinema.on(false); g.cinema.cam(null); g.looks.want = {}; g.rider(true); after() }); return true
  }

  private noise(n: string, k = 1) {
    const q = this.g.sound; if (this.stage.director.skipping) return
    const night: Record<string, () => void> = { hiss: () => q.burner(0.42), grind: () => q.grind(), smash: () => { q.smash(1); q.crash() }, water: () => q.water(), door: () => q.door(), quiet: () => { this.hushed = true; this.g.quiet(true) }, sneeze: () => q.sneeze(), lift: () => q.lift(), stamp: () => q.stamp(), claps: () => q.claps(), three: () => q.three(), scream: () => q.scream(), unplug: () => q.unplug(), found: () => { q.rattle(); q.ping2() }, gulp: () => q.gulp(), shot: () => { q.bang(1); q.fatal(); q.puff(1) }, foot: () => q.foot(k > 0.5), flash: () => q.bulb(k), thunder: () => q.thunder(), bark: () => q.bark(), cluck: () => q.cluck(), ghost: () => q.ghost(), crash: () => q.crash(), pound: () => q.pound(), punch: () => { q.punch(); q.voice(0.5) }, fall: () => q.fall(), lamp: () => q.lampOn(), grab: () => { q.whoosh(0.8, 0.3); q.punch() }, pet: () => q.whoosh(0.15, 0), motor: () => q.horn(), lock: () => q.lock(), pocket: () => q.pocket(), paper: () => q.paper(), ticking: () => { for (let i = 0; i < 9; i++) window.setTimeout(() => q.tick(i % 2 ? 1 : 3), 400 + i * 500) } }
    if (night[n]) { night[n](); return } if (n === 'snatch') { q.click(); q.whoosh(0.5, 0.3) } else if (n === 'hurl') q.whoosh(1, 0.4); else if (n === 'buzz') q.buzz(); else if (n === 'memory') q.memory(); else if (n === 'mumble') q.mumble(); else if (n === 'radio') q.radio(0.9, 34); else if (n === 'static') q.static()
  }
  /** the songs are off for this scene */ private hushed = false
  private asleep = false; /** the scene has written on the picture itself */ private labelled = false
  private dream(on: boolean) { const v = this.g.village; if (on === this.asleep) return; this.asleep = on; this.folk.shorn = !on; this.g.before(on); if (on) { this.was = v.light; v.setLight('dream', 0) } else v.setLight(this.was, 0) }
  private tape(on: boolean) { if (on === this.taped >= 0) { this.g.fort.tv = on; return } this.dream(on); this.taped = on ? 0 : -1; this.g.fort.tv = on; this.van.visible = this.vanShade.visible = on }

  /** the point to walk to, and how high its mark hangs */ private goal: [number, number] | null = null; private goalUp = 2.3; private mark: THREE.Mesh
  private time = 0; private quiet = 0; private parked: Mark | null = null
  /** The picture Jurek takes is the one on the screen: how many frames until it is there. */
  private film = 0; private print: string | null = null
  private lit: THREE.Vector3 | null = null
  /** The flash lights the whole wood for as long as the film needs it. */
  private expose() { const a = this.g.village.shared.ambCol.value as THREE.Vector3; if (this.film && !this.lit) { this.lit = a.clone(); a.set(0.62, 0.62, 0.62) } else if (!this.film && this.lit && !this.bolt) { a.copy(this.lit); this.lit = null }
    if (this.bolt && !this.film) { this.lit ??= a.clone(); const t = 0.42 - this.bolt, k = Math.max(Math.exp(-t * 26), t > 0.13 ? 0.8 * Math.exp(-(t - 0.13) * 13) : 0); a.copy(this.lit); a.x += 0.42 * k; a.y += 0.48 * k; a.z += 0.62 * k } }
  develop(canvas: HTMLCanvasElement) { if (!this.film || --this.film) return; try { this.print = canvas.toDataURL('image/jpeg', 0.86) } catch { this.print = null } this.g.juice.flash = 1 }
  private hearth: THREE.Vector3 | null = null
  private move(at: { x: number; y: number } | null, k = 1) { const f = this.g.village.shared.fire.value as THREE.Vector4; this.g.village.shared.big.value = at ? k : 1; this.hearth ??= new THREE.Vector3(f.x, f.y, f.z); if (at) f.set(at.x, at.y, this.g.world.ground(at.x, at.y), k); else f.set(this.hearth.x, this.hearth.y, this.hearth.z, 1) }
  /** Everybody of today is gone while the night before is shown. */
  get past() { return this.asleep }
  /** where the grass is flat */ trod: { x: number; y: number; r: number } | null = null
  private haze = 0; private scream = 0
  /** The hill as long as the machines run: smoke along the ground, a chain, screams from the loudspeakers. Also when nothing runs. */
  private spook(dt: number) {
    const m = this.sky.machines, fog = this.sky.fog, g = this.g, H = g.hill; this.struck = false; this.storms(dt); if (!m && !fog) return; const p = g.juice.particles, e = this.eye, r = () => Math.random() - 0.5
    // fog lies on the whole top while the machine runs, and round whoever walks there
    if (fog || m!.running('smoke')) for (this.haze += dt * 34; this.haze > 1; this.haze--) { const a = Math.random() * 6.28, d = 3 + 13 * Math.sqrt(Math.random()), near = Math.hypot(e.x - H.x, e.y - H.y) < 40 && Math.random() < 0.6, x = (near ? e.x : H.x) + Math.cos(a) * d, y = (near ? e.y : H.y) + Math.sin(a) * d; p.add(SMOKE, x, y, g.world.ground(x, y) + 0.3, 1.5 + r(), 0.8 + r(), -0.75, 4 + Math.random() * 2.4, 0.75 + Math.random() * 0.6) }
    if ((this.scream -= dt) < 0) { this.scream = 2.6 + Math.random() * 2.8; const which = Math.random(); if (which < 0.55 && (fog || m!.running('horns'))) g.sound.scream(); else if (fog || m!.running('chain')) g.sound.rattle() }
  }
  /** lightning struck in this frame */ private struck = false; private next2 = 3; private forced = false; private bolt = 0; private eye = new THREE.Vector3()
  /** The storm over the hill: a double flash that shows the trees and whoever stands between them, then thunder. */
  private storms(dt: number) { const g = this.g; this.bolt = Math.max(0, this.bolt - dt); if (!this.folk.storm.on || !this.sky.machines && !this.forced) { this.next2 = 3; return } this.forced = false; if ((this.next2 -= dt) > 0) return; this.next2 = 5 + Math.random() * 6; this.bolt = 0.42; this.struck = true; if (!this.stage.director.skipping) g.sound.thunder() }
  // --- the rocket
  /** Nine of the thirty yellow vans that are to leave in the morning. */ private line: (on: boolean) => void; private ranks: number[] = []
  private tremble = { t: 0, k: 0 }; private engine = false; private count2 = 0; private seen = false; private told2 = 99
  /** Where the story is. */
  liftoff(s: Story) {
    const done = s.passed('launch'), over = s.passed('finale'); this.rocket.settle(done ? 'after' : s.step?.id === 'launch' ? 'now' : 'before'); this.show.smoking = done && !over; this.line(done && !over); if (!done) this.seen = false
    if (s.passed('jump') && !over && this.g.village.light === 'morning') this.g.village.setLight('dream', 0)   // it is still night
  }
  /** He counts, and Domel should not be there. 'zero' when it goes. */
  countdown(): 'zero' | null {
    const g = this.g, R = this.rocket; if (R.phase !== 'counts') { R.count(); this.count2 = 0; this.told2 = 99; g.siren(); g.speech.clear() } const n = R.left
    if (n !== this.told2) { this.told2 = n; g.hud.goal(`UCIEKAJ!   ${n}`, 3); g.sound.tick(n % 2 ? 1 : 4); if (n <= 5) { g.sound.blip(0.25); this.tremble = { t: 1, k: 0.1 + 0.07 * (5 - n) } } if (n === 6) g.siren() }
    if (this.count2 < ROCKET.count.length && R.t > [0.1, 5.6, 8.9][this.count2]) { g.speech.clear(); g.speech.add([ROCKET.count[this.count2++]]) }
    if (R.t < COUNTS) return null; this.scorched = R.near(g.bike.x, g.bike.y) < SAFE; R.fly(); return 'zero'
  }
  /** he was too near */ private scorched = false
  /** What Domel says when he stands there again. */
  brows() { const s = this.scorched; this.scorched = false; return s ? [ROCKET.singed] : [] }
  private fly(dt: number) {
    const g = this.g, R = this.rocket, b = g.bike, free = !this.busy && g.story.passed('launch') && !g.story.passed('finale')
    for (const e of R.step(dt, free ? b : null)) { const d = e.drop, n = clamp(1.3 - Math.hypot(d.x - b.x, d.y - b.y) / 160, 0, 1), z = g.world.ground(d.x, d.y); if (e.kind === 'shed') g.sound.whistle(d.T, Math.max(0.35, n)); else if (n > 0 && !this.stage.director.skipping) { g.sound.bang(n); g.sound.crash(); g.shake(0.75 * n); this.puff(d.x, d.y, z + 0.5, 34, 2.2); g.juice.particles.burst(SPARK, 40, d.x, d.y, z + 0.6, 0, 0, 3, 5, 0.9, 0.05); g.juice.savour(0.25 * n, 0.4) } }
    if (free && !this.seen && R.landed && Math.hypot(R.plan.wash.x - b.x, R.plan.wash.y - b.y) < 34) { this.seen = true; g.speech.clear(); g.speech.add(ROCKET.wash); g.hud.goal('A teraz do magazynu. On liczy o świcie.', 9) }
    if (this.tremble.t > 0) { this.tremble.t -= dt; if (Math.random() < dt * 14) g.shake(this.tremble.k) }
    const e = this.eye, l = Math.hypot(R.x - e.x, R.y - e.y, R.z - e.z); g.sound.rocket(R.burning ? clamp(1.15 - l / 1500, 0, 1) * (this.engine || !this.stage.on ? 1 : 0.5) : 0, l)
  }
  private palms = 0; private barrel = 0
  /** The fire at the warehouse, while somebody is there to see it. */
  private burns(dt: number) { const [x, y] = this.g.barrel, z = this.g.world.ground(x, y) + 0.95, p = this.g.juice.particles, r = () => Math.random() - 0.5; for (this.barrel += dt * 22; this.barrel > 1; this.barrel--) { p.add(EMBER, x + r() * 0.4, y + r() * 0.4, z, r() * 0.6, r() * 0.6, 1 + Math.random(), 1 + Math.random(), 0.02); if (Math.random() < 0.27) p.add(SMOKE, x, y, z + 0.3, 0.1, 0.1, 0.8, 2.5, 0.5) } }
  private speak(l: Line, seconds = Speech.time(l.text)) { const g = this.g; this.quiet = this.time + seconds; g.cinema.say(l.text, nameOf(l.who)); this.face(l)?.say(seconds - 0.3); if (l.who === 'man') g.sound.radio(0.9, l.text.length); else g.sound.voice(l.who === 'domel' ? 0.35 : 0.6) }

  /** Whose mouth moves. */
  private face(l: Line): Human | null { const f = this.folk, w = l.who; if (this.party.on) return w === 'domel' ? this.party.glad.here ? this.party.glad.body : this.stage.domel.body : this.party.body(w); const a = this.sky.actor(w); if (a) return a.body; if (w === 'harnas') return this.robber.man.body; if (this.hung && w === 'domel') return this.g.kid(); if (w === 'kamil') return this.stage.kamil.body; if (w === 'jurek' || w === 'rockyta' || w === 'skinder') return f[w].body; if (w === 'k0' || w === 'k1' || w === 'k2') return f.kids[+w[1]].body; if (this.asleep && (w === 'c0' || w === 'c1' || w === 'c2') && f.men[+w[1]].here) return f.men[+w[1]].body; return this.g.who(l) }

  // --- a print under a magnifying glass
  private says: Record<string, Line[]> = CLUES; private zoom = 13
  private seek(o: { clock: string; eye: [number, number, number]; at: [number, number, number]; high?: number; clues: Record<string, [number, number, number]>; says: Record<string, Line[]> }) {
    const g = this.g, up = ([x, y, h]: [number, number, number]) => ({ x, y, z: g.world.ground(x, y) + h }), e = up(o.eye), a = up(o.at); this.glass = new Glass(e, Object.entries(o.clues).map(([id, p]) => ({ id, ...up(p) })), { yaw: 0.9, pitch: o.high ?? 0.25 }, Math.atan2(-(a.x - e.x), a.y - e.y)); this.glass.pitch = Math.atan2(a.z - e.z, Math.hypot(a.x - e.x, a.y - e.y))
    this.says = o.says; this.zoom = 21; this.keys.x = this.keys.y = 0; g.looks.cut({ print: 1 }); g.sound.click(); g.speech.clear(); g.cinema.say(null); g.cinema.when(o.clock, 'Zajrzyj za kurę.', ' '); this.shown = false
  }
  // --- binoculars
  private look() {
    const g = this.g, E = g.estate, s = E.szelma, eye = { x: s.x - Math.sin(s.rest) * 0.3, y: s.y + Math.cos(s.rest) * 0.3, z: g.world.ground(s.x, s.y) + 1.75 }, at = (u: number, v: number, h: number) => { const [x, y] = E.site(u, v); return { x, y, z: g.world.ground(x, y) + h } }
    const clues = [{ id: 'desks', ...at(SITE.skip[0] - 0.5, SITE.skip[1], 1.45) }, { id: 'pools', ...at(SITE.pits[1][0] - 2.2, SITE.pits[1][1] + 0.6, 1.1) }, { id: 'faces', ...at(-7.9, -E.plan.site.half[1], 1.15) }], mid = at(0, -6, 1); this.glass = new Glass(eye, clues, { yaw: 0.62, pitch: 0.13 }, Math.atan2(-(mid.x - eye.x), mid.y - eye.y)); this.keys.x = this.keys.y = 0; this.says = CLUES; this.zoom = 13; g.looks.cut({ eyes: 1 }); g.sound.click(); g.speech.clear(); this.shown = false
  }
  private shown = false; private queue: Line[] = []; private next = 0

  /** One frame. `input`: which keys are pressed now. Returns true when the camera is taken. */
  step(dt: number, time: number, input: { pressed(c: string): boolean; held(c: string): boolean; forget(): void }) {
    const g = this.g, d = this.stage.director; this.time = time
    if (this.played.part && this.stage.on && !g.pick.open) { if (time > this.quiet) g.cinema.say(null); if (input.pressed('Escape') || this.played.step(dt, input)) { this.played.end(); g.cinema.say(null); input.forget(); d.done('walk') } }
    else if (this.stage.on && !g.pick.open && !this.notebook.open) {
      if (!this.glass) { if (input.pressed('KeyE') || input.pressed('Enter')) d.next(); if (input.pressed('Escape')) d.skip() }
      this.labelled = false; const l = this.stage.step(dt); if (l) this.speak(l); if (this.played.part) { this.watch(dt); this.drive(dt, time); this.shootTins(dt); return }
      const v = d.view; if (v && v.name !== this.shot) { this.shot = v.name; if (!l) g.cinema.say(null); g.looks.cut(v.shot.look ?? {}); if (!this.labelled) g.cinema.cam(v.shot.look?.tv ? `KAM ${v.name === 'cam2' ? 2 : 4}   ${this.g.village.light === 'dream' ? 21 : 20}.06.1999   NA ŻYWO` : null) }
      if (d.asking && !g.pick.open) { const q = d.asking; g.cinema.say(null); g.pick.show(q.options.map(o => o.text), k => { d.answer(k); g.sound.click(); input.forget() }, q.id) }
      if (d.waiting === 'glass' && !this.glass) this.look()
      if (d.waiting === 'case' && !this.notebook.open) { const c = new Case(CASE.questions, CASE.cards); this.notebook.show(c, n => { if (n === c.questions.length) { g.sound.stamp(); g.sound.paid(1); this.speak(CASE.right); return 'Zweryfikowane.' } g.sound.stamp(); const l = CASE.some[(c.tries - 1) % CASE.some.length]; this.speak(l); return `${n} z 3 zweryfikowane. Których, nie powiem.` }, () => { input.forget(); d.done('case') }) }
    }
    if (this.glass) this.peer(dt, time, input)
    if (this.taped >= 0) this.taped += dt
    this.drive(dt, time); this.shootTins(dt)
  }
  private peer(dt: number, time: number, input: { held(c: string): boolean; pressed(c: string): boolean }) {
    const g = this.g, q = this.glass!, on = (...c: string[]) => c.some(k => input.held(k)) ? 1 : 0, talking = this.queue.length > 0 || time < this.next
    const c = q.step(this.keys.x + (on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight')) * dt * 0.24 + Math.sin(time * 0.9) * dt * 0.006, this.keys.y + (on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown')) * dt * 0.16 + Math.sin(time * 1.3) * dt * 0.005, talking && !this.shown ? 0 : dt); this.keys.x = this.keys.y = 0
    if (q.hold > 0 && Math.floor(q.hold * 5) !== this.ticks) { this.ticks = Math.floor(q.hold * 5); g.sound.tick(this.ticks) }
    g.cinema.glass({ found: q.found.length, all: q.clues.length, hold: q.hold }); if (c) { g.cinema.shutter(); g.sound.shutter(); this.queue = [...this.says[c.id]]; this.next = time + 0.5 }
    if (time >= this.next) { const l = this.queue.shift(); if (l) { this.speak(l); this.next = time + Speech.time(l.text) } else g.cinema.say(null) }
    if (input.pressed('Escape') && this.zoom > 13 || q.found.length === q.clues.length && !this.queue.length && time > this.next + 0.3) { this.glass = null; this.queue = []; g.cinema.say(null); g.cinema.when(null); g.cinema.glass(null); g.looks.cut({}); this.stage.director.done('glass') }
  }
  private ticks = 0

  // --- three tins
  /** The scene at the buzzer is over: now he has to throw. */
  startTins() { const g = this.g, F = g.fort, [u0, v0] = F.plan.fence, [x, y] = F.at((u0 + F.plan.gate[0]) / 2 + 1.2, v0 - 7.5); Object.assign(g.bike, spawn(g.world, x, y, F.plan.a * Math.PI / 180 + 0.08, g.bike.car)); g.moved() }
  /** A throw is helped a little toward the tin it is meant for: the point to throw at. */
  meant(heading: number): Tin | null { const b = this.g.bike; return this.tins.meant(b.x, b.y, heading) }
  missed(near: boolean) { if (this.tins.on && near && this.tins.left && !this.g.speech.busy(this.now)) this.g.speech.add([GATE.miss[this.tried++ % GATE.miss.length]]) }
  private now = 0
  private shootTins(dt: number) {
    const g = this.g, T = this.tins, now = g.story.step?.id; if (now === 'tins' && !T.on && T.left && !this.stage.on) { T.on = true; this.hits = T.list.length - T.left } else if (!g.story.passed('gate') && now !== 'tins' && T.left < T.list.length) T.reset()   // also after a page that was opened again, and after a story that was started again
    T.step(dt, (x, y) => g.world.ground(x, y) + 0.08); T.list.forEach((t, k) => { const m = this.tinMesh[k], on = g.story.passed('gate') || this.stage.on; m.visible = on && (T.on || !t.up || this.shot === 'tins'); m.position.set(t.x, t.y, t.z); m.rotation.set(t.turn * 0.7, t.turn, 0); const p = this.pins[k]; p.visible = T.on && t.up && !this.stage.on; p.position.set(t.x, t.y, t.z + 0.72 + 0.09 * Math.sin(this.now * 4 + k)); p.rotation.z = this.now * 1.6 })
    const down = T.list.length - T.left; if (T.on && down > this.hits) { this.hits = down; g.sound.tin(); g.sound.trick(down * 2); const t = T.list.find(q => !q.up && q.vz > 3); if (t) g.juice.particles.burst(SPARK, 14, t.x, t.y, t.z, 0, 0, 1.5, 2, 0.5, 0.03); g.juice.savour(0.22, 0.3); g.speech.clear(); g.speech.add([GATE.hits[down - 1]]); g.hud.goal(down < 3 ? `Strąć trzy puszki z jego płotu: ${down}/3` : 'Trzy na trzy', 4) }
  }
  /** True once, when the third tin has fallen and he has said so. */
  tinsDone(time: number) { this.now = time; if (!this.tins.on || this.tins.left || this.g.speech.busy(time)) return false; this.tins.on = false; return true }

  // --- the van
  /** Rain is heard as long as it falls. */
  private watch(_dt: number) { this.g.sound.rain(this.folk.storm.on ? 1 : 0) }
  private drive(dt: number, time: number) {
    const g = this.g, T = this.tail, step = g.story.step?.id, scene = this.shot === 'van' && this.stage.on, on = step === 'hangar' && !this.stage.on
    { const v = this.played.van ?? this.parked; if (v && this.asleep) { this.place(v.x, v.y, g.world.ground(v.x, v.y), v.heading); return } }
    if (this.taped >= 0) { const q = g.garage, s = Math.max(0, this.taped - 0.8), k = s < 3.6 ? 6.2 * s : 22.3 + 3.5 * (1 - Math.exp((3.6 - s) * 1.77)), p = from({ x: q.x, y: q.y, heading: q.heading }, 26 - k, 7.6, 0)   // comes round the corner after him, and stops in front of number 14
     ; this.place(p[0], p[1], g.world.ground(p[0], p[1]), q.heading + Math.PI / 2); return }
    if (scene || on) { if (!T.on) { T.start(); if (on && Math.hypot(T.x - g.bike.x, T.y - g.bike.y) > 160) T.reset(), T.start() } if (scene) T.step({ x: T.x, y: T.y - 25 }, dt) }
    if (on) {
      const r = T.step(g.bike, dt); if (r === 'honk') { g.sound.horn(); if (!g.speech.talking(time)) g.hud.say(DRIVER[this.shouts++ % DRIVER.length], 3, false, 'KIEROWCA') }
      if (!this.dusk && T.v > 5) { this.dusk = true; g.village.setLight('sunset', 14) }
      const d = Math.hypot(T.x - g.bike.x, T.y - g.bike.y), half = 1.9; if (d < half) { const k = (half - d) / Math.max(d, 0.01); g.bike.x += (g.bike.x - T.x) * k; g.bike.y += (g.bike.y - T.y) * k; g.bike.vf *= 0.9 }
    } else if (step !== 'hangar' && !scene) { if (T.on) T.reset(); this.dusk = false }
    if (scene || on) this.place(T.x, T.y, T.z, T.heading + (T.v > 1 ? Math.sin(time * 9) * 0.004 : 0)); else this.van.visible = this.vanShade.visible = false
  }
  private place(x: number, y: number, z: number, h: number) { for (const m of [this.van, this.vanShade]) { m.visible = true; m.position.set(x, y, z); m.rotation.z = h; m.updateMatrix() } }
  /** The lights of the van on the tape light the road, not those of the bike. */
  private lamps: Mark | null = null
  get beam() {
    if (this.robber.beam) return this.robber.beam; if (this.lamps) return { x: this.lamps.x, y: this.lamps.y, h: this.lamps.heading }
    if (this.taped >= 0 || this.asleep && (this.played.van || this.parked)) return { x: this.van.position.x, y: this.van.position.y, h: this.van.rotation.z }
    const j = this.g.night.jurek; if (this.folk.flash > 0) return { x: j.stands[0] + Math.sin(this.folk.jurek.heading) * 2.5, y: j.stands[1] - Math.cos(this.folk.jurek.heading) * 2.5, h: this.folk.jurek.heading }
    return this.asleep && this.stage.on ? DARK : null
  }

  draw(time: number, dt: number, eye: THREE.Vector3) {
    this.eye.copy(eye); this.expose(); this.stage.draw(time, dt, eye); this.folk.draw(time, dt, eye, this.g.bike, this.asleep || this.stage.on); if (this.home && !this.stage.on) this.guest(); this.robber.draw(time, dt, eye, this.g.bike, this.asleep || !!this.g.world.deck); this.sky.draw(time, dt, eye, (x, y, z) => { this.puff(x, y, z, 26, 1.2); this.g.sound.puff(0.5) }); if (this.sky.float.on && this.lit2 !== this.sky.burn > 0) { this.lit2 = this.sky.burn > 0; if (this.lit2) this.g.sound.burner(clamp(1.2 - eye.distanceTo(this.v.set(this.sky.float.x, this.sky.float.y, this.sky.float.z)) / 90, 0.1, 1)) } if (this.sky.run.on || this.hung) this.move(this.sky.float); if (this.sky.has('pile')) this.burns(dt); this.spook(dt); this.fly(dt); this.show.draw(time, dt, eye); this.party.draw(time, dt, this.g.world, eye); if (this.party.on && !document.body.classList.contains('card')) for (this.palms += dt * 27 * this.party.loud; this.palms > 1; this.palms--) this.g.sound.clap(0.5 + 0.5 * Math.random()); this.glows(dt); this.shadow(dt); this.pass(dt); this.watch(dt); this.lastDt = dt
    const p = this.mark, q = this.goal; p.visible = !!q; if (q) { p.position.set(q[0], q[1], this.g.world.ground(q[0], q[1]) + this.goalUp + 0.10 * Math.sin(time * 4)); p.rotation.z = time * 1.6 }
  }
  private over = 0
  /** Something without a light goes over the wet street while Kamil runs from lamp to lamp. Nobody looks up. */
  private pass(dt: number) {
    const f = this.sky.float, on = this.played.part === 'kids'; if (!on) { if (f.dark) { f.dark = f.on = false; this.over = 0 } return } const w = this.played.walker; if (!f.dark) { f.dark = f.on = true; f.x = w.x - 70; f.y = w.y + 34; f.z = this.g.world.ground(w.x, w.y) + 46 }
    f.x += (w.x + 40 - f.x) * dt * 0.05 + 2.1 * dt; f.y += (w.y - f.y) * dt * 0.05; if ((this.over -= dt) < 0) { this.over = 5; this.g.sound.burner(0.22) }
  }
  private lastDt = 0.016; private lit2 = false; private v = new THREE.Vector3()
  /** Kamil has his place by the fire again. */
  private guest() { const c = this.g.camp.at, k = this.stage.kamil; if (!k.here) { const a = this.g.camp.seats.map(s => Math.atan2(s.y - c.y, s.x - c.x)).sort((x, y) => x - y), [m, w] = a.map((x, i) => [x, (a[(i + 1) % a.length] - x + 2 * Math.PI) % (2 * Math.PI)]).sort((x, y) => y[1] - x[1])[0], o = m + w / 2 - 0.17, x = c.x + Math.cos(o) * 2.45, y = c.y + Math.sin(o) * 2.45; k.put({ x, y, heading: Math.atan2(-(c.x - x), c.y - y) }, 'stand', true); this.stage.watch.wear() } const b = this.g.bike; k.look = Math.hypot(b.x - k.x, b.y - k.y) < 14 ? b : c }
  /** Where the camera is, or null when it follows the bike. */
  view(out: THREE.PerspectiveCamera): boolean {
    if (this.glass) { const q = this.glass, c = Math.cos(q.pitch); out.position.set(q.eye.x, q.eye.y, q.eye.z); out.up.set(0, 0, 1); out.lookAt(q.eye.x - Math.sin(q.yaw) * c, q.eye.y + Math.cos(q.yaw) * c, q.eye.z + Math.sin(q.pitch)); out.fov = this.zoom * (1 - 0.2 * clamp(q.hold, 0, 1)); return true }
    if (this.played.part && this.stage.on) { this.played.view(out, this.lastDt); return true }
    const v = this.stage.on ? this.stage.view() : null; if (!v) return false; out.position.copy(v.pos); out.up.set(0, 0, 1); out.lookAt(v.look); if (v.roll) out.rotateZ(v.roll); out.fov = v.fov; return true
  }
}
