/** Shows a cutscene: people on their marks, the camera, the words, night for a memory. The rules are in `director.ts`, the scenes in `scenes.ts`. */
import * as THREE from 'three'
import { Human, type People } from './cast'
import { type Beat, Director, type Shot } from './director'
import { clamp } from './frame'
import type { Pose } from './rig'
import { J } from './rig'
import type { Uniforms } from './scene'
import { secondsGeometry, Watch, watchGeometry } from './watch'
import type { World } from './world'

export interface Mark { x: number; y: number; heading: number }
/** Somebody on foot in a scene. `to`: walks there. */
export class Actor {
  /** m/s when somebody else moves him */ pace = 0
  x = 0; y = 0; heading = 0; state: Pose['state'] = 'stand'; squat = false; look: { x: number; y: number } | null = null; timer = 0; here = false; /** a point in the world his right hand goes for */ grip: THREE.Vector3 | null = null
  private phase = 0; private to: (Mark & { v: number }) | null = null; private span = 0; private then: Pose['state'] = 'stand'; private spin: { from: number; by: number; secs: number; k: number } | null = null; private local = new THREE.Vector3()
  constructor(readonly body: Human) {}
  put(m: Mark, state: Pose['state'] = 'stand', squat = false) { Object.assign(this, m); this.state = state; this.squat = squat; this.to = null; this.here = true; this.look = null; this.span = 0; this.grip = null; this.spin = null; this.pace = 0 }
  leave() { this.here = false; this.body.show(false) }
  walk(m: Mark, v = 1.5) { this.to = { ...m, v } }
  /** Turns on the spot by `by` radians, left positive. */
  turn(by: number, secs: number) { this.spin = { from: this.heading, by, secs, k: 0 } }
  /** Does something that takes `seconds`, then stands. */
  act(state: Pose['state'], seconds: number, then: Pose['state'] = 'stand') { this.state = state; this.span = seconds; this.timer = 0; this.then = then }
  draw(t: number, dt: number, world: World, eye: THREE.Vector3) {
    if (!this.here) { this.body.show(false); return }
    let v = this.pace; if (this.to) { const dx = this.to.x - this.x, dy = this.to.y - this.y, d = Math.hypot(dx, dy); if (d < 0.06) { this.heading = this.to.heading; this.to = null } else { v = Math.min(this.to.v, d * 4 + 0.2); this.x += dx / d * v * dt; this.y += dy / d * v * dt; const a = Math.atan2(-dx, dy) - this.heading; this.heading += clamp(Math.atan2(Math.sin(a), Math.cos(a)), -7 * dt, 7 * dt) } }
    if (this.span) { this.timer = Math.min(1, this.timer + dt / this.span); if (this.timer === 1) { this.state = this.then; this.span = 0; this.timer = 0 } }
    if (this.spin) { const s = this.spin; s.k = Math.min(1, s.k + dt / s.secs); this.heading = s.from + s.by * s.k * s.k * (3 - 2 * s.k); this.phase += dt * 11; if (s.k === 1) this.spin = null }
    this.phase += v * dt * (v > 3 ? 2.6 : 4.1); const run = v > 3; let look = 0; if (this.look) { const a = Math.atan2(-(this.look.x - this.x), this.look.y - this.y) - this.heading; look = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1) }
    const b = this.body; b.show(true); b.group.position.set(this.x, this.y, world.floor(this.x, this.y)); b.group.rotation.z = this.heading; b.group.updateMatrixWorld(); if (this.grip) b.group.worldToLocal(this.local.copy(this.grip)); b.detail(eye.distanceTo(b.group.position) - 4); b.pose({ state: run ? 'run' : this.state, t, phase: v > 0.05 || this.spin ? this.phase : 0, stride: this.spin ? 0.3 : Math.min(1, v / 1.2), squat: this.squat, look, timer: this.timer, grip: this.grip ? this.local : undefined }, dt)
  }
}

/** `mark`: where Domel stands; his bike waits a few steps behind him. */
export interface Scene { mark?: Mark; shots: Record<string, Shot>; beats: Beat[]; begin?: () => void; events?: Record<string, () => void>; end?: () => void }

export class Stage {
  readonly director = new Director(); readonly domel: Actor; readonly kamil: Actor; readonly watch = new Watch(); private watchMesh: THREE.Mesh; private hand: THREE.Mesh
  /** the watch flashes in the air, or falls into the grass */
  onWatch: (what: 'glint' | 'lost', w: Watch) => void = () => {}
  /** Somebody new on foot. */
  readonly make: () => Actor
  private scene: Scene | null = null; private pos = new THREE.Vector3(); private to = new THREE.Vector3(); private look = new THREE.Vector3(); private look2 = new THREE.Vector3(); private t = 0
  constructor(shared: Uniforms, private world: World, group: THREE.Object3D, casters: THREE.Object3D, kit: THREE.Material) { const make = this.make = () => { const h = new Human(shared); h.show(false); group.add(h.group); casters.add(h.shadow); return new Actor(h) }; this.domel = make(); this.kamil = make(); this.watchMesh = new THREE.Mesh(watchGeometry(), kit); this.watchMesh.matrixAutoUpdate = false; this.watchMesh.visible = false; this.watchMesh.frustumCulled = false; this.hand = new THREE.Mesh(secondsGeometry(), kit); this.hand.matrixAutoUpdate = false; this.hand.frustumCulled = false; group.add(this.watchMesh, this.hand) }
  dress(folk: People, cast: People | null) { if (!cast) { this.domel.body.dress(folk.domel, { hair: [118, 84, 64] }); return } this.kamil.body.dress(cast.kamil, { skin: [226, 206, 192], hair: [92, 70, 56] }) }
  get on() { return this.director.on }
  play(s: Scene, over: () => void) { this.scene = s; s.begin?.(); this.director.play(s.beats, s.shots, () => { for (const e of this.director.flush()) s.events?.[e]?.(); this.scene = null; s.end?.(); this.watch.drop(); this.domel.leave(); this.kamil.leave(); over() }) }
  /** What is said now, if somebody starts to say it. */
  step(dt: number) { this.t += dt; const r = this.director.step(dt); for (const e of r.events) this.scene?.events?.[e]?.(); const w = this.watch.step(dt, (x, y) => this.world.ground(x, y)); if (w) this.onWatch(w, this.watch); return r.line }
  draw(time: number, dt: number, eye: THREE.Vector3) { this.domel.draw(time, dt, this.world, eye); this.kamil.draw(time + 3, dt, this.world, eye); this.wear(); if (this.watch.runs) this.second = Math.floor(time) + Math.min(1, time % 1 * 9); this.hand.visible = this.watchMesh.visible; if (this.hand.visible) { this.hand.matrix.copy(this.watchMesh.matrix).multiply(this.local.makeRotationY(this.second * Math.PI / 30).setPosition(0, 0.0578, 0)); this.hand.matrixWorldNeedsUpdate = true } }
  private second = 7
  private local = new THREE.Matrix4(); private one = new THREE.Vector3(); private turn = new THREE.Euler(); private from = new THREE.Vector3()
  /** The watch goes with the arm it is on, or with the hand that has it. */
  /** who wears it when he is not on foot: the rider */ rider: (() => Human | null) = () => null; /** he has it from the field on */ owner = false
  private wear() {
    const w = this.watch, m = this.watchMesh, kid = this.domel.here ? this.domel.body : this.rider(); if (w.where === 'none' && this.owner && !this.kamil.here || w.where === 'worn') { m.visible = !!kid; if (kid) { m.matrix.multiplyMatrices(kid.group.matrixWorld, kid.rig.m[J.handL]).multiply(this.local.makeRotationZ(0.9).setPosition(0, 0, 0.035)); m.matrixWorldNeedsUpdate = true } return }
    m.visible = w.where === 'wrist' || w.where === 'hand' || w.where === 'air'; if (!m.visible) return
    if (w.where === 'air') { if (!this.flown) this.from.set(w.x, w.y, w.z); this.flown = true; m.matrix.makeRotationFromEuler(this.turn.set(w.spin, 0.4, w.spin * 0.31)).scale(this.one.setScalar(1 + 0.16 * this.from.distanceTo(this.one.set(w.x, w.y, w.z)))).setPosition(w.x, w.y, w.z) }
    else { this.flown = false; const a = w.where === 'wrist' ? this.kamil : this.domel, on = w.where === 'wrist'; m.matrix.multiplyMatrices(a.body.group.matrixWorld, a.body.rig.m[on ? J.handL : J.fingersR]).multiply(on ? this.local.makeRotationZ(0.9).setPosition(0, 0, 0.04) : this.local.makeRotationX(1.2).setPosition(0, 0.01, -0.045)); w.x = m.matrix.elements[12]; w.y = m.matrix.elements[13]; w.z = m.matrix.elements[14] }
    m.matrixWorldNeedsUpdate = true
  }
  private flown = false

  ground(x: number, y: number) { return this.world.ground(x, y) }
  private at(v: readonly number[], out: THREE.Vector3) { return out.set(v[0], v[1], this.world.ground(v[0], v[1]) + v[2]) }
  /** Eases along the shot; a hand that holds a camera is never quite still. */
  view() {
    const w = this.director.view; if (!w) return null; const s = w.shot, k = w.k * w.k * (3 - 2 * w.k) * 0.6 + w.k * 0.4, h = (s.hand ?? 0.35) * 0.02, t = this.t
    this.at(s.from, this.pos); if (s.to) this.pos.lerp(this.at(s.to, this.to), k); this.at(s.at, this.look); if (s.at2) this.look.lerp(this.at(s.at2, this.look2), k)
    this.pos.x += Math.sin(t * 1.1) * h; this.pos.y += Math.sin(t * 0.9 + 2) * h; this.pos.z += Math.sin(t * 1.4 + 1) * h * 0.8; this.look.z += Math.sin(t * 0.8 + 4) * h * 0.7
    return { pos: this.pos, look: this.look, fov: s.fov + ((s.fov2 ?? s.fov) - s.fov) * k, roll: s.roll ?? 0, shot: s }
  }
}
