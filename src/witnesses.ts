/** Those who saw Kamil that night, where they are by day, and what they have with them: Jurek and his hens, three wet children, Rockyta with three dogs, old Skinder in front of his house. */
import * as THREE from 'three'
import type { People } from './cast'
import { DYE } from './ciuchexModel'
import { breed, Creature } from './creatures'
import { type NightPlan, Pack } from './night'
import type { Uniforms } from './scene'
import { Actor, type Stage } from './stage'
import { Rain } from './weather'
import { BICYCLE, bicycleGeometry, cameraGeometry, cloudGeometry, cottageGeometry, crankGeometry, tuftGeometry } from './witnessModels'
import type { World } from './world'

type XY = [number, number]
const FAR = 150, look = (x: number, y: number, to: { x: number; y: number }) => Math.atan2(-(to.x - x), to.y - y)
interface Bicycle { x: number; y: number; heading: number; v: number; lean: number; ridden: boolean; turn: number; on: boolean; frame: THREE.Mesh[]; crank: THREE.Mesh[] }

export class Witnesses {
  readonly jurek: Actor; readonly rockyta: Actor; readonly skinder: Actor; readonly kids: Actor[]; readonly men: Actor[]; readonly ghosts: Actor[]; readonly pack: Pack; readonly bikes: Bicycle[]
  /** seconds left of the light of his camera */ flash = 0
  /** the hens stand still */ calm = false
  /** the dogs: how far up their noses go (down when it is less than 0), and seconds of sneezing left */ nose = 0; sneeze = 0
  readonly hens: { x: number; y: number; heading: number; v: number; age: number; peck: number; body: Creature | null }[]; dogs: Creature[] = []; readonly storm: Rain; readonly drip: Rain
  private things: THREE.Object3D[] = []; private cam: THREE.Mesh; private cloud: THREE.Mesh; private ready = false; private at: Record<string, XY>; private next = 6
  constructor(readonly plan: NightPlan, stage: Stage, private world: World, shared: Uniforms, scene: THREE.Object3D, casters: THREE.Object3D, kit: THREE.Material, depth: THREE.Material, spots: Record<string, { x: number; y: number }>) {
    const many = (n: number) => Array.from({ length: n }, () => stage.make()); [this.jurek, this.rockyta, this.skinder] = many(3); this.kids = many(3); this.men = many(3); this.ghosts = many(6); this.at = Object.fromEntries(Object.entries(spots).map(([k, s]) => [k, [s.x, s.y]]))
    const put = (g: THREE.BufferGeometry, x: number, y: number, h = 0, still = true) => [[kit, scene], [depth, casters]].map(([m, to]) => { const q = new THREE.Mesh(g, m as THREE.Material); q.position.set(x, y, world.ground(x, y)); q.rotation.z = h; if (still) this.things.push(q); (to as THREE.Object3D).add(q); return q })
    const S = plan.skinder, [hx, hy] = S.house; put(cottageGeometry(), hx, hy, S.heading); for (let u = -3; u <= 3; u += 0.3) for (let v = -2.4; v <= 2.4; v += 0.3) world.block(hx + u, hy + v, 0.3); for (const [u, v] of [[-2.7, 3.5], [-1.9, 3.5], [-2.3, 5.25]]) world.block(hx + u, hy + v, 0.25)
    this.bikes = [[52, 150, 92], [206, 58, 120], [58, 96, 190]].map(col => { const frame = put(bicycleGeometry(col), 0, 0, 0, false), crank = put(crankGeometry(), 0, 0, 0, false); for (const m of [...frame, ...crank]) { m.rotation.order = 'ZYX'; m.matrixAutoUpdate = true } return { x: 0, y: 0, heading: 0, v: 0, lean: 0, ridden: false, turn: 0, on: true, frame, crank } })
    this.cam = new THREE.Mesh(cameraGeometry(), kit); this.cam.matrixAutoUpdate = false; this.cloud = new THREE.Mesh(cloudGeometry(), kit); scene.add(this.cam, this.cloud)
    this.pack = new Pack(plan.rockyta.dogs, world); const [cx, cy] = plan.jurek.hens; this.hens = Array.from({ length: 7 }, (_, k) => { const a = k * 2.4, r = 0.4 + 0.42 * k; return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, heading: a * 3, v: 0, age: k * 1.37, peck: 0, body: null } })
    const add = (c: Creature) => { scene.add(c.group); casters.add(c.shadow); c.show(false); return c }; this.born = (kind, g) => { if (kind === 'hen') for (const h of this.hens) h.body = add(new Creature(shared, kind, g)); else { this.dogs[kind] = add(new Creature(shared, kind, g)); if (!kind) this.dogs[kind].brush(tuftGeometry(), kit) } }; this.storm = new Rain(shared, 1500); this.drip = new Rain(shared, 90, false); scene.add(this.storm.mesh, this.drip.mesh); this.home()
  }
  dress(c: People) {
    const wet = (q: number[]) => q.map(x => x * 0.62); this.jurek.body.dress(c.jurek, { top: [226, 206, 150], extra: [232, 212, 164], hair: [250, 240, 224] }); this.rockyta.body.dress(c.rockyta, { top: [96, 84, 128], extra: [96, 84, 128], hair: [104, 80, 66] }); this.skinder.body.dress(c.skinder, { top: [150, 122, 92], extra: [150, 122, 92], hair: [240, 238, 232] })
    const tops = [[72, 148, 200], [236, 120, 80], [230, 200, 70]]; this.kids.forEach((k, i) => k.body.dress(c[`kid${i}`], { top: wet(tops[i]), extra: wet(tops[i]), bottom: [104, 104, 112], hair: wet([[150, 108, 78], [214, 158, 96], [92, 74, 66]][i]) })); this.men.forEach((m, i) => m.body.dress(c[`courier${i}`], DYE[i])); this.ghosts.forEach((g, i) => g.body.dress(c[['dad1', 'gran1', 'camp0', 'jurek', 'dark', 'dad0'][i]], {})); if (!this.ready) breed(this.born); this.ready = true
  }
  /** Who says a line of the witnesses. */
  actor(who: string): Actor | null { return who === 'jurek' || who === 'rockyta' || who === 'skinder' ? this[who] : /^k\d$/.test(who) ? this.kids[+who[1]] : null }
  /** By day: everybody where Domel can find them. */
  home() {
    const N = this.plan, J = N.jurek, hens = { x: J.hens[0], y: J.hens[1] }; this.jurek.put({ x: J.stands[0], y: J.stands[1], heading: look(J.stands[0], J.stands[1], hens) }, 'snap')
    const [kx, ky] = this.at.kids, spot = { x: kx, y: ky }; [[-1.9, 1.7], [0.1, 2.5], [2.0, 1.9]].forEach(([u, v], k) => { this.kids[k].put({ x: kx + u, y: ky + v, heading: look(kx + u, ky + v, spot) }); const b = this.bikes[k]; Object.assign(b, { x: kx + u * 1.5 - 0.3, y: ky + v + 1.25, heading: 1.2 + k * 0.5, v: 0, lean: k === 1 ? 1.36 : 0.16, ridden: false, on: true }) })
    const R = N.rockyta.stands; this.rockyta.put({ x: R[0], y: R[1], heading: look(R[0], R[1], { x: this.at.rockyta[0], y: this.at.rockyta[1] }) }); this.pack.dogs.forEach((d, k) => { d.calm = true; const a = 2.6 + k * 2.1; d.x = R[0] + Math.cos(a) * 1.5; d.y = R[1] + Math.sin(a) * 1.5; d.v = 0 })
    const [hx, hy] = N.skinder.house; this.skinder.put({ x: hx - 2.3, y: hy + 3.46, heading: 0 }); for (const m of [...this.men, ...this.ghosts]) m.leave(); this.storm.set(0); this.drip.set(1); this.calm = false
  }
  /** Nobody and nothing: a part of the night that is empty. */
  clear() { for (const a of [this.jurek, this.rockyta, this.skinder, ...this.kids, ...this.men, ...this.ghosts]) a.leave(); for (const b of this.bikes) b.on = false; this.drip.set(0, true); this.storm.set(0, true) }
  /** A child on a bicycle, or beside it. */
  mount(k: number, x: number, y: number, heading: number, v: number) { Object.assign(this.bikes[k], { x, y, heading, v, lean: 0, ridden: true, on: true }); this.kids[k].put({ x, y, heading }) }

  /** Somebody has been at his tail since 3:33. */ shorn = true
  draw(t: number, dt: number, eye: THREE.Vector3, visitor: { x: number; y: number }, busy: boolean) {
    this.dogs[0]?.shorn(this.shorn)
    const w = this.world, near = (x: number, y: number) => Math.hypot(x - eye.x, y - eye.y) < FAR; this.flash = Math.max(0, this.flash - dt); this.sneeze = Math.max(0, this.sneeze - dt); for (const m of this.things) m.visible = Math.hypot(m.position.x - eye.x, m.position.y - eye.y) < 340
    // by day they look at whoever comes, and Jurek takes a picture now and then
    if (!busy) { for (const a of [this.rockyta, this.skinder, ...this.kids]) a.look = Math.hypot(visitor.x - a.x, visitor.y - a.y) < 16 ? visitor : null; if (near(this.jurek.x, this.jurek.y) && (this.next -= dt) < 0) { this.next = 5 + Math.random() * 6; this.flash = 0.12 } }
    const hidden = (a: Actor) => !near(a.x, a.y); for (const a of [this.jurek, this.rockyta, ...this.men, ...this.ghosts]) { if (hidden(a)) { a.body.show(false); continue } a.draw(t, dt, w, eye) } this.ghosts.forEach((g, k) => { if (g.here) g.body.haunt(0.75 + 0.25 * Math.sin(t * 1.3 + k)) })
    if (this.skinder.here && near(this.skinder.x, this.skinder.y)) { const a = this.skinder, b = a.body; b.show(true); b.group.position.set(a.x, a.y, w.ground(a.x, a.y)); b.group.rotation.z = a.heading; b.detail(eye.distanceTo(b.group.position) - 4); b.live(dt); let to = 0; if (a.look) { const q = look(a.x, a.y, a.look) - a.heading; to = Math.max(-1, Math.min(1, Math.atan2(Math.sin(q), Math.cos(q)))) } this.turned += (to - this.turned) * (1 - Math.exp(-dt / 0.3)); b.rig.sit({ seat: 0.40, lean: 0.34, turn: this.turned, nod: -0.05, knees: 0.02, apart: 0.10, sway: 0.01 * Math.sin(t) }, dt, (_, l, r) => { l.set(-0.13, 0.36, 0.56); r.set(0.13, 0.36, 0.56 + (b.talking ? 0.12 + 0.05 * Math.sin(t * 5) : 0)) }); b.done() } else this.skinder.body.show(false)
    this.kids.forEach((a, k) => {
      const q = this.bikes[k]; for (const m of [...q.frame, ...q.crank]) m.visible = q.on && near(q.x, q.y); if (q.ridden && q.v) { q.x -= Math.sin(q.heading) * q.v * dt; q.y += Math.cos(q.heading) * q.v * dt; q.turn -= q.v * dt / 0.277 * 0.55; a.x = q.x; a.y = q.y; a.heading = q.heading }
      const z = w.floor(q.x, q.y), wob = q.ridden ? 0.05 * Math.sin(t * 5 + k * 2) : 0; for (const m of q.frame) { m.position.set(q.x, q.y, z + (q.lean > 1 ? 0.06 : 0)); m.rotation.set(0, q.lean + wob, q.heading) } const c = Math.cos(q.heading), s = Math.sin(q.heading), lift = 0.28 * Math.cos(q.lean + wob), over = 0.28 * Math.sin(q.lean + wob); for (const m of q.crank) { m.position.set(q.x - s * 0.10 + c * over, q.y + c * 0.10 + s * over, z + lift + (q.lean > 1 ? 0.06 : 0)); m.rotation.set(q.turn, q.lean + wob, q.heading) }
      if (!a.here || !near(a.x, a.y)) { a.body.show(false); return } if (!q.ridden) { a.draw(t + k * 2.3, dt, w, eye); return }
      const b = a.body, V = (p: number[]) => new THREE.Vector3(...p as [number, number, number]), turn = q.turn, foot = (n: number) => V([n * 0.085, BICYCLE.crank[1] - Math.sin(turn) * n * BICYCLE.arm + 0.02, BICYCLE.crank[2] + Math.cos(turn) * n * BICYCLE.arm + 0.09]); b.show(true); b.group.position.set(q.x + s * 0.17, q.y - c * 0.17, z + BICYCLE.seat); b.group.rotation.set(0, wob, q.heading); b.detail(eye.distanceTo(b.group.position) - 4); b.live(dt); b.rig.ride({ hold: BICYCLE.grips.map(V), rest: [foot(-1), foot(1)], tuck: 0.15, side: 0, look: 0, air: 0, swing: 0, free: 0, t }, dt); b.done()
    })
    if (busy) { /* the dogs are led by the part that is being played */ } else if (near(this.rockyta.x, this.rockyta.y)) this.pack.step(this.rockyta, dt)
    this.pack.dogs.forEach((d, k) => { const c = this.dogs[k]; if (!c) return; const on = near(d.x, d.y) && (this.rockyta.here || busy && this.packOn); c.show(on); if (on) c.draw(d.x, d.y, w.floor(d.x, d.y), d.heading, d.v, t + k, dt, { glad: d.calm ? 1 : 0.15, sit: d.calm && !this.nose, bark: this.sneeze > 0 ? 1.1 * Math.max(0, Math.sin(this.sneeze * 7 + k * 2.1)) ** 4 : this.nose ? this.nose + 0.12 * Math.sin(t * 8 + k * 2) : d.calm ? 0 : Math.max(0, Math.sin(t * 9 + k * 2)) ** 6 }) })
    const [cx, cy] = this.plan.jurek.hens; for (const h of this.hens) {
      const on = near(h.x, h.y), body = h.body; if (!body) continue; body.show(on); if (!on) continue; h.age += dt; const c = (h.age * 0.21) % 1, walk = !this.calm && c < 0.30, back = Math.hypot(h.x - cx, h.y - cy) > 3.2; if (walk) { const want = back ? look(h.x, h.y, { x: cx, y: cy }) : h.heading + Math.sin(h.age * 1.7) * 0.8, d = want - h.heading; h.heading += Math.max(-2.5 * dt, Math.min(2.5 * dt, Math.atan2(Math.sin(d), Math.cos(d)))) } h.v += ((walk ? 0.45 : 0) - h.v) * (1 - Math.exp(-dt / 0.12)); h.x -= Math.sin(h.heading) * h.v * dt; h.y += Math.cos(h.heading) * h.v * dt
      h.peck += ((!walk && !this.calm && Math.sin(h.age * 6.5) > 0.2 && c > 0.4 ? 1 : 0) - h.peck) * (1 - Math.exp(-dt / 0.05)); body.draw(h.x, h.y, w.ground(h.x, h.y), h.heading, h.v, t, dt, { peck: h.peck, look: 0.5 * Math.sign(Math.sin(h.age * 2.3)) * (this.calm ? 0.3 : 1) })
    }
    { const b = this.jurek.body; this.cam.visible = this.jurek.here && b.group.visible; if (this.cam.visible) { const h = b.rig.at[20]; this.up += ((this.jurek.state === 'snap' ? 1 : 0) - this.up) * (1 - Math.exp(-dt / 0.10)); const c = b.rig.at[2], u = this.up; this.cam.matrix.copy(b.group.matrixWorld).multiply(this.m.makeRotationX(-0.25 * (1 - u)).setPosition(0, c.y + 0.21 + (h.y + 0.10 - c.y - 0.21) * u, c.z - 0.05 + (h.z + 0.055 - c.z) * u + b.rig.root.z)); this.cam.matrixWorldNeedsUpdate = true } }
    const wet = this.kids[1], q = this.bikes[1], z = w.ground(wet.x, wet.y); this.cloud.visible = wet.here && near(wet.x, wet.y) && this.drip.on; this.cloud.position.set(wet.x + 0.04 * Math.sin(t * 0.7), wet.y, z + (q.ridden ? 2.05 : 1.95) + 0.03 * Math.sin(t)); this.drip.draw(wet.x, wet.y, z, dt); this.drip.mesh.visible &&= this.cloud.visible; this.storm.draw(eye.x, eye.y, w.ground(eye.x, eye.y) - 0.3, dt)
  }
  private born: Parameters<typeof breed>[0]
  /** the dogs are there though Rockyta is not in the picture */ packOn = false
  private up = 1; private turned = 0; private m = new THREE.Matrix4()
  get dressed() { return this.ready }
}
