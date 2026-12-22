/** Harnaś and the beer truck as they are seen and heard: the truck on its way, he on the crates, what he throws and where it comes down, the crate behind Domel. The rules are in `heist.ts`. */
import * as THREE from 'three'
import type { Bike } from './bike'
import type { People } from './cast'
import { Heist, type HeistEvent, TRUCK, WIND } from './heist'
import { RELEASE } from './rig'
import type { Actor, Stage } from './stage'
import type { Story } from './story'
import { bottle, ciupagaGeometry, crossed, flares, giftGeometry, loadGeometry, ring, truckGeometry, zero } from './truckModel'
import type { World } from './world'

export interface HarnasPlan { /** the road of the truck */ road: [number, number][]; /** crates at people's doors: x, y, heading */ gifts: [number, number, number][] }
const FAR = 420, BIG = 2.4, SLOTS = 5
export class Robber {
  readonly heist: Heist; readonly man: Actor; /** the driver has started the engine */ runs = false; /** he stands on the crates and goes where the truck goes */ aboard = true
  private truck: THREE.Mesh[] = []; private stick: THREE.Mesh; private gifts: THREE.Mesh[] = []; private crate: THREE.Mesh | null = null; private slots: { bottle: THREE.Mesh; can: THREE.Mesh; ring: THREE.Mesh; time: THREE.Mesh; cross: THREE.Mesh }[] = []; private load = loadGeometry(10); private at: 'away' | 'start' | 'road' | 'end' = 'away'; private shake = 0
  /** a scene has put the truck somewhere else */ private stand: { x: number; y: number; heading: number } | null = null; /** its lamps are on */ beams = false
  /** how he holds the ciupaga: leans on it, over his head, or it is not there */ axe: 'lean' | 'high' | 'none' = 'lean'; private flares: THREE.Mesh
  /** the visitor he looks at */ guest: { x: number; y: number } | null = null
  constructor(readonly plan: HarnasPlan, stage: Stage, private world: World, private scene: THREE.Object3D, private casters: THREE.Object3D, private kit: THREE.Material, private depth: THREE.Material) {
    this.heist = new Heist(plan.road, world); this.man = stage.make(); this.stick = this.add(ciupagaGeometry()); this.stick.matrixAutoUpdate = false; this.flares = this.add(flares())
    const beer = bottle().build(), can = zero().build(), gold = ring(), thin = ring(0.95, 0.06), red = crossed(); for (let k = 0; k < SLOTS; k++) this.slots.push({ bottle: this.add(beer), can: this.add(can), ring: this.add(gold), time: this.add(thin), cross: this.add(red) })
  }
  private add(g: THREE.BufferGeometry) { const m = new THREE.Mesh(g, this.kit); m.visible = false; this.scene.add(m); return m }
  dress(c: People) { this.man.body.dress(c.harnas, { skin: [226, 206, 192], hair: [70, 58, 52], shoes: [150, 104, 70] }) }
  /** The crate behind the rider; `on` is `load` of the bike. */
  strap(on: (g: THREE.BufferGeometry) => THREE.Mesh) { this.crate = on(this.load.geo); this.crate.position.set(0, -0.80, 1.02) }

  /** Where the story left him. */
  settle(s: Story) {
    const at = !s.passed('campfire') || s.passed('finale') ? 'away' : !s.passed('harnas') ? 'start' : !s.passed('beers') ? 'road' : 'end'; if (this.crate) this.crate.visible = at === 'road'; for (const m of this.gifts) m.visible = at === 'end' || s.passed('finale')
    if ((at === 'end' || s.passed('finale')) && !this.gifts.length) { const g = giftGeometry(); for (const [x, y, h] of this.plan.gifts) for (const [mat, to] of [[this.kit, this.scene], [this.depth, this.casters]] as const) { const m = new THREE.Mesh(g, mat); m.position.set(x, y, this.world.ground(x, y)); m.rotation.z = h; to.add(m); this.gifts.push(m) } }
    if (at === this.at) return; this.at = at; this.runs = at === 'road'; this.aboard = at !== 'end'; if (at === 'away') { this.man.leave(); return }
    if (at === 'road') this.heist.start(); else this.heist.park(at === 'end'); this.home()
  }
  /** For a scene: the truck stands there with its lamps on; null: where the story left it. He goes where the scene puts him. */
  show(at: { x: number; y: number; heading: number } | null) { if (at && !this.stand) { this.held = true; this.aboard = false; this.beams = true } if (!at && this.stand) { this.held = this.beams = false; this.axe = 'lean'; this.stand = null; this.aboard = this.at !== 'end'; if (this.at === 'away') this.man.leave(); else this.home(); return } this.stand = at && { ...at } }
  /** where its light falls */ get beam() { const p = this.stand; return p && this.beams ? { x: p.x - Math.sin(p.heading) * 3.7, y: p.y + Math.cos(p.heading) * 3.7, h: p.heading } : null }
  /** On the crates, or on foot behind his catch. */
  home() { if (this.aboard) this.ride(true); else { const [x, y] = this.heist.on2(2.3, -2.5, 0), p = this.heist.pose; this.man.put({ x, y, heading: p.heading - 2.5 }) } }
  /** Kept on the board while the truck goes, his face to whoever comes behind. */
  private ride(put = false) { const p = this.heist.pose, [x, y, z] = this.heist.on2(0.2, TRUCK.back, TRUCK.up), h = p.heading + Math.PI; if (put) this.man.put({ x, y, heading: h }); Object.assign(this.man, { x, y, z: z + this.shake * 0.5 }); const to = this.guest ? Math.atan2(-(this.guest.x - x), this.guest.y - y) - h : 0, a = Math.atan2(Math.sin(to), Math.cos(to)); this.man.heading = h + Math.max(-0.5, Math.min(0.5, a)) }

  step(b: Bike, dt: number): HeistEvent[] {
    if (!this.heist.on) return []; this.heist.bump(b); const e = this.heist.step(b, dt); for (const q of e) if (q.kind === 'wind') this.man.act('hurl', WIND / RELEASE); return e
  }

  /** `hidden`: the night before, or a roof. */
  draw(t: number, dt: number, eye: THREE.Vector3, visitor: { x: number; y: number }, hidden: boolean) {
    const h = this.heist, p = this.stand ? { ...this.stand, z: this.world.ground(this.stand.x, this.stand.y) } : h.pose, d = Math.hypot(p.x - eye.x, p.y - eye.y), on = !!this.stand || this.at !== 'away' && !hidden && d < FAR; this.guest = Math.hypot(visitor.x - p.x, visitor.y - p.y) < 40 ? visitor : null
    if (on && !this.truck.length) { const g = truckGeometry(); for (const [m, to] of [[this.kit, this.scene], [this.depth, this.casters]] as const) { const q = new THREE.Mesh(g, m); to.add(q); this.truck.push(q) } }
    this.shake = this.runs ? 0.010 * Math.sin(t * 41) + 0.02 * Math.sin(t * 6.3) * Math.min(1, h.v / 8) : 0; this.truck.forEach((m, k) => { m.visible = on && (!k || d < 130); m.position.set(p.x, p.y, p.z + this.shake * 0.4); m.rotation.set(0, 0, p.heading); m.rotation.order = 'ZYX'; m.rotation.y = this.shake * 0.35 })
    for (const m of this.gifts) m.position.z = hidden ? -999 : this.world.ground(m.position.x, m.position.y)
    const a = this.man; if (a.here && on) { if (this.aboard) this.ride(); else if (this.guest && !this.held) a.look = this.guest; a.draw(t, dt, this.world, eye) } else a.body.show(false); const s = this.stick; s.visible = a.here && on && d < 140 && this.axe !== 'none'
    if (s.visible) { const high = this.axe === 'high'; a.body.hold(high ? 'R' : 'L', this.tilt); this.palm.setFromMatrixPosition(this.tilt); if (high) s.matrix.makeRotationFromEuler(this.turn.set(0.55, 0.1, a.heading)).setPosition(this.palm).multiply(this.tilt.makeTranslation(0, 0, 0.72)); else s.matrix.makeRotationFromEuler(this.turn.set(0.10, -0.12, a.heading + 0.5)).setPosition(this.palm); s.matrixWorldNeedsUpdate = true }   // he leans on it, or its head is over his own
    this.flares.visible = !!this.stand && this.beams; if (this.flares.visible) { this.flares.position.set(p.x, p.y, p.z); this.flares.rotation.z = p.heading }
    this.slots.forEach((s, k) => {
      const q = on ? h.beers[k] : undefined; s.bottle.visible = !!q && !q.yellow; s.can.visible = s.cross.visible = !!q && q.yellow; s.ring.visible = s.time.visible = !!q && !q.yellow; if (!q) return
      const m = q.yellow ? s.can : s.bottle, g = h.way.at(q.s, q.side), left = Math.max(0, 1 - q.t / q.T), z = this.world.floor(g.x, g.y) + 0.07; m.position.set(q.x, q.y, q.z); m.rotation.set(q.turn, q.turn * 0.4, 0); m.scale.setScalar(BIG)
      for (const r of [s.ring, s.time, s.cross]) { r.position.set(g.x, g.y, z); r.rotation.z = g.heading } s.time.scale.setScalar(1 + left * 1.7); s.ring.scale.setScalar(1 + 0.04 * Math.sin(t * 9))
    })
    if (this.gift && a.here && on) { const m = this.slots[0].bottle; a.body.hold('R', this.tilt); m.visible = true; m.position.setFromMatrixPosition(this.tilt); m.rotation.set(0, 0, 0); m.scale.setScalar(1.2) }
    if (this.crate) this.load.geo.setDrawRange(0, this.load.base + this.load.each * h.caught)
  }
  /** a scene moves his head */ held = false; /** one of them is for Domel */ gift = false
  private tilt = new THREE.Matrix4(); private palm = new THREE.Vector3(); private turn = new THREE.Euler(0, 0, 0, 'ZYX')
}
