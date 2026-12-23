/** Tomaszowo as a planet: meadows, one road round it, and what stands in the village, no higher than a knee. And everybody who stands on it. The places are in `planet.ts`. */
import * as THREE from 'three'
import type { People } from './cast'
import type { Creature } from './creatures'
import { Creature as Animal } from './creatures'
import { angle, GUESTS, HEN, on, place, PLANET, RING, stand } from './planet'
import { material, type Uniforms } from './scene'
import { LIB } from './shaders'
import { Builder, CLOTH } from './shapes'
import type { Actor, Stage } from './stage'
import { rng } from './textures'
import { small } from './ufoModel'

const M = [0, 0, -1, 0], PAINT = [1, 0, 0, 0], STEEL = [0, 1.6, -1, 0], LAMP = (k: number) => [10, k, 0, 0], WHITE = [236, 232, 220], RED = [178, 58, 44], ROOF = [92, 60, 52], DARK = [40, 40, 44], WOOD = [128, 92, 58]
export function planetGeometry() {
  const b = new Builder(), r = rng(3), R = PLANET.r, N = 96, L = 48, hue = (x: number, y: number, z: number) => Math.sin(x * 0.55 + 1.3) * Math.sin(y * 0.6 - 0.7) + 0.6 * Math.sin(z * 0.8 + x * 0.35)
  // fields, and a road that goes all the way round
  for (let j = 0; j < L; j++) for (let i = 0; i < N; i++) { const q = (k: number, l: number) => { const t = l / L * Math.PI, a = k / N * 2 * Math.PI; return [-Math.sin(a) * Math.sin(t) * R, Math.cos(a) * Math.sin(t) * R, Math.cos(t) * R - R] }, p = [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)], c = p[0].map((v, k) => (v + p[2][k]) / 2), h = hue(c[0], c[1], c[2]), t = (j + 0.5) / L, road = Math.abs(t * Math.PI * R - 7.4) < 0.42, col = road ? [150, 148, 142] : h > 0.55 ? [196, 176, 84] : h > 0.1 ? [112, 148, 66] : h > -0.5 ? [84, 128, 58] : [66, 108, 56], k = 0.94 + 0.12 * r(), n = b.v.length; b.quad(p, col.map(v => v * k), M); for (let e = 0; e < 4; e++) { const v = b.v[n + e], d = [v[0], v[1], v[2] + R], l = Math.hypot(...d); v[3] = d[0] / l; v[4] = d[1] / l; v[5] = d[2] / l } }
  /** Sets a small thing down: its z goes away from the middle of the planet, its y to the north pole of the picture, where Domel is. */
  const put = (q: Builder, a: number, d: number, k = 1, turn = 0) => { const p = on(a, d, 0), up = [p[0] / R, p[1] / R, (p[2] + R) / R], out = [-Math.sin(a), Math.cos(a), 0], g = up[0] * out[0] + up[1] * out[1], f0 = out.map((v, i) => v - up[i] * g), fl = Math.hypot(...f0), f = f0.map(v => v / fl), s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]], C = Math.cos(turn), S = Math.sin(turn), T = (x: number, y: number, z: number, w: number) => { const u = x * C - y * S, v = x * S + y * C; return [0, 1, 2].map(i => w * p[i] + s[i] * u + f[i] * v + up[i] * z) }, n = b.v.length; for (const v of q.v) b.v.push([...T(v[0] * k, v[1] * k, v[2] * k, 1), ...T(v[3], v[4], v[5], 0), ...v.slice(6)]); for (const i of q.i) b.i.push(i + n) }
  const house = (w: number, l: number, h: number, wall: number[], roof: number[]) => { const q = new Builder().box([0, 0, h / 2], [w / 2, l / 2, h / 2], wall, M); for (const s of [-1, 1]) q.quad([[s * (w / 2 + 0.04), -l / 2 - 0.04, h - 0.02], [s * (w / 2 + 0.04), l / 2 + 0.04, h - 0.02], [0, l / 2 + 0.04, h + w * 0.42], [0, -l / 2 - 0.04, h + w * 0.42]], roof, M).quad([[-w / 2, s * l / 2, h], [w / 2, s * l / 2, h], [0, s * l / 2, h + w * 0.4], [0, s * l / 2, h + w * 0.4]], wall, M).box([0, s * (l / 2 + 0.003), h * 0.42], [0.05, 0.004, h * 0.4], ROOF, M).box([s * (w / 2 + 0.003), l * 0.2, h * 0.55], [0.004, 0.07, 0.07], [70, 84, 98], PAINT).box([s * (w / 2 + 0.003), -l * 0.2, h * 0.55], [0.004, 0.07, 0.07], [70, 84, 98], PAINT); return q }
  const block = (n: number, col: number[]) => { const q = new Builder().box([0, 0, 0.42], [0.32, n * 0.24, 0.42], [214, 210, 200], M).box([0, 0, 0.86], [0.34, n * 0.24 + 0.02, 0.02], DARK, M); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { if (i % 2) q.box([s * 0.322, (i - n / 2 + 0.5) * 0.48, 0.42], [0.004, 0.24, 0.42], col, M); for (let k = 0; k < 4; k++) for (const o of [-0.12, 0.12]) q.box([s * 0.328, (i - n / 2 + 0.5) * 0.48 + o, 0.15 + k * 0.2], [0.004, 0.06, 0.055], [64, 76, 90], PAINT) } return q }
  const tree = (h: number) => { const q = new Builder().tube([0, 0, 0], [0, 0, h * 0.5], 0.035, 0.025, WOOD, M, 6); return r() < 0.5 ? q.ball([0, 0, h * 0.72], [h * 0.26, h * 0.26, h * 0.32], [70 + 30 * r(), 118 + 24 * r(), 48], M, 9) : q.tube([0, 0, h * 0.2], [0, 0, h], h * 0.24, 0.01, [44, 88, 52], M, 8) }
  const church = house(0.62, 1.0, 0.5, WHITE, RED).box([0, -0.66, 0.62], [0.19, 0.19, 0.62], WHITE, M).tube([0, -0.66, 1.24], [0, -0.66, 1.9], 0.26, 0.01, RED, M, 4).box([0, -0.66, 2.0], [0.012, 0.012, 0.11], [220, 180, 70], STEEL).box([0, -0.66, 2.03], [0.055, 0.012, 0.012], [220, 180, 70], STEEL)
  const palm = () => { const q = new Builder().tube([0, 0, 0], [0.05, 0, 0.75], 0.035, 0.028, [150, 116, 76], M, 6); for (let k = 0; k < 7; k++) { const a = k * 0.9, x = Math.cos(a), y = Math.sin(a); q.quad([[0.05, 0, 0.76], [0.05 + x * 0.2 - y * 0.05, y * 0.2 + x * 0.05, 0.85], [0.05 + x * 0.42, y * 0.42, 0.66], [0.05 + x * 0.2 + y * 0.05, y * 0.2 - x * 0.05, 0.85]], [60, 128, 62], M) } return q }
  const arch = new Builder(); for (let k = 0; k < 9; k++) { const p = (i: number, y: number) => [Math.cos(i / 9 * Math.PI) * 0.5, y, Math.sin(i / 9 * Math.PI) * 0.5]; arch.quad([p(k, -0.6), p(k, 0.6), p(k + 1, 0.6), p(k + 1, -0.6)], [150, 74, 54], M) } arch.box([0, -0.58, 0.2], [0.44, 0.01, 0.2], [96, 50, 40], M)
  const school = new Builder().box([0, 0, 0.22], [0.36, 0.95, 0.22], [226, 190, 120], M); for (let k = 0; k < 6; k++) school.box([0, -0.78 + k * 0.31, 0.5], [0.36, 0.015, 0.012], WOOD, M).box([0.363, -0.78 + k * 0.31, 0.25], [0.004, 0.09, 0.08], [64, 76, 90], PAINT)   // it still has no roof
  const washing = new Builder().box([0, 0, 0.2], [0.17, 0.15, 0.24], [236, 236, 232], PAINT).tube([0, -0.152, 0.18], [0, -0.17, 0.18], 0.1, 0.09, [90, 100, 112], STEEL, 12)
  const fire = new Builder(); for (let k = 0; k < 5; k++) fire.tube([Math.cos(k * 1.26) * 0.2, Math.sin(k * 1.26) * 0.2, 0], [0, 0, 0.26], 0.03, 0.025, WOOD, M, 5); fire.tube([0, 0, 0.05], [0, 0, 0.5], 0.11, 0.01, [255, 150, 40], LAMP(1.6), 8)
  const things: [Builder, number, number, number, number][] = [[block(7, [196, 96, 66]), 0.28, 9.0, 1, 1.35], [church, -0.42, 8.5, 0.95, 2.9], [block(5, [206, 170, 80]), 0.95, 8.8, 1, 0.4], [school, -1.05, 8.9, 1, 1.4], [arch, -1.75, 9.0, 1.1, 2.9], [palm(), -1.62, 8.4, 1, 0], [palm(), -1.95, 8.5, 0.85, 1], [washing, -2.2, 8.5, 1.3, 0.6], [fire, 1.75, 8.7, 1.1, 0], [house(0.6, 0.8, 0.34, [222, 214, 196], ROOF), 1.35, 9.2, 1, 0.8], [house(0.55, 0.75, 0.34, [236, 206, 130], RED), 0.05, 10.6, 1, 0.2], [house(0.55, 0.7, 0.34, WHITE, RED), -0.72, 10.2, 1, 0.9], [house(0.6, 0.9, 0.36, [214, 200, 184], DARK), 2.3, 9.0, 1, 2.1], [house(0.5, 0.7, 0.32, WHITE, RED), 2.8, 9.6, 1, 0.3], [house(0.5, 0.7, 0.32, [230, 196, 150], ROOF), -2.7, 9.3, 1, 1.1]]
  for (const [q, a, d, k, turn] of things) put(q, a, d, k, turn); for (let k = 0; k < 150; k++) { const a = r() * 6.283, d = 6.4 + 13 * r(); if (Math.abs(d - 7.4) < 0.6 || things.some(t => { const p = on(t[1], t[2]), q = on(a, d); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1.15 })) continue; put(tree(0.55 + 0.5 * r()), a, d, 1, r() * 6) }
  // grass and flowers where they stand
  for (let k = 0; k < 900; k++) { const a = r() * 6.283, d = 0.7 + 6.1 * Math.sqrt(r()), q = new Builder(), f = r() < 0.12, h = 0.05 + 0.09 * r(), w = 0.012; q.quad([[-w, 0, 0], [w, 0, 0], [w * 0.3, 0.02, h], [-w * 0.3, 0.02, h]], [92 + 40 * r(), 138 + 30 * r(), 58], M).quad([[-0.03, w, 0], [-0.03, -w, 0], [-0.05, -w * 0.3, h * 0.8], [-0.05, w * 0.3, h * 0.8]], [84, 130, 54], M); if (f) q.ball([0, 0.02, h + 0.01], [0.022, 0.022, 0.012], [[250, 214, 60], [246, 246, 240], [226, 70, 54]][Math.floor(r() * 3)], CLOTH, 6); put(q, a, d, 1.25, r() * 6) }
  return b.build()
}
/** He is not here himself; what there is of him stands on a pole. */
export function hornGeometry() { const b = new Builder(), P = [150, 150, 146]; b.tube([0, 0, 0], [0, 0, 1.72], 0.045, 0.04, [120, 88, 56], M, 8).tube([0, -0.12, 1.86], [0, 0.10, 1.86], 0.07, 0.09, P, STEEL, 14).tube([0, 0.10, 1.86], [0, 0.42, 1.86], 0.09, 0.30, P, STEEL, 20, false).tube([0, 0.42, 1.86], [0, 0.10, 1.86], 0.285, 0.08, [96, 96, 94], M, 20, false).ball([0, 0.2, 1.86], [0.05, 0.12, 0.05], DARK, M, 8).box([0, 0, 1.72], [0.05, 0.05, 0.08], DARK, STEEL).ball([0, -0.02, 2.08], [0.06, 0.06, 0.07], [255, 50, 34], LAMP(1.6), 10); return b.build() }

/** Who they are the same as: the actors, seats and couriers of the game, whose clothes they wear. */
export interface Wardrobe { worn(who: (typeof GUESTS)[number]['who']): Actor['body'] | null; hen(): THREE.BufferGeometry | null; dogs(): (THREE.BufferGeometry | null)[] }
/** Nothing round it but a summer sky, also below. */
const SKY_VS = 'precision highp float; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; out vec3 d; void main(){d=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}'
const SKY_FS = `${LIB}
in vec3 d; out vec4 o; void main(){vec3 n=normalize(d); float h=n.z*.5+.5; vec3 c=mix(vec3(.34,.62,.98),vec3(.10,.34,.86),smoothstep(.12,.95,h)); vec2 p=vec2(n.x*1.15+n.z*.55,n.y*1.15-n.z*.42); float f=texture(noiseTex,p*.42).a*.62+texture(noiseTex,p*1.15+.3).a*.38,k=smoothstep(.50,.72,f)*smoothstep(1.,.55,abs(n.z)); c=mix(c,vec3(.97,.98,1.),k*.82); o=vec4(c*.94,1.);}`
export class Party {
  on = false; readonly guests: (Actor | null)[]; /** Domel with a smile */ readonly glad: Actor; readonly pair: (THREE.Mesh)[] = []; private animals: { c: Creature; at: [number, number, number]; h: number; breed: 'hen' | number }[] = []; private alien: THREE.Mesh[] = []; private horn: THREE.Mesh[] = []; private started = 0; private seed: number[]
  constructor(private stage: Stage, private shared: Uniforms, private scene: THREE.Object3D, private casters: THREE.Object3D, private kit: THREE.Material, private depth: THREE.Material, private wear: Wardrobe) { this.guests = GUESTS.map(() => null); this.glad = stage.make(); const r = rng(8); this.seed = GUESTS.map(() => r()) }
  dress(c: People) { this.glad.body.dress(c.grin, { hair: [118, 84, 64] }) }
  private mesh(g: THREE.BufferGeometry) { return ([[this.kit, this.scene], [this.depth, this.casters]] as const).map(([m, to]) => { const q = new THREE.Mesh(g, m); to.add(q); return q }) }
  /** Everybody is there and claps, one after another at first. */
  begin(t: number) {
    this.on = true; this.started = t; const P = PLANET
    if (!this.pair.length) { this.pair.push(...this.mesh(planetGeometry())); { const q = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), material(this.shared, SKY_VS, SKY_FS, {}, { side: THREE.BackSide, depthWrite: false })); q.renderOrder = 6; this.scene.add(q); this.pair.push(q) } for (const m of this.pair) m.position.set(P.x, P.y, P.z); this.horn = this.mesh(hornGeometry()); this.alien = this.mesh(small().build()) }
    GUESTS.forEach((g, k) => { if (g.who === 'man' || g.who === 'alien') { const s = stand(k); for (const m of g.who === 'man' ? this.horn : this.alien) { m.position.set(s.x, s.y, s.z); m.quaternion.setFromAxisAngle(new THREE.Vector3(...s.axis, 0), s.lean).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s.heading)) } return } let a = this.guests[k]; if (!a) { a = this.guests[k] = this.stage.make(); const w = this.wear.worn(g.who); if (w) a.body.like(w) } this.set(a, k) })
  }
  /** The hen and the three dogs are made in the background: whoever is ready comes, the others as soon as they are. */
  private pets() {
    const Q = place('rockyta'), add = (g: THREE.BufferGeometry | null | undefined, breed: 'hen' | number, a: number, d: number) => { if (!g || this.animals.some(q => q.breed === breed)) return; const c = new Animal(this.shared, breed, g), p = on(a, d); this.scene.add(c.group); this.casters.add(c.shadow); this.animals.push({ c, breed, at: [PLANET.x + p[0], PLANET.y + p[1], PLANET.z + p[2]], h: a + Math.PI }) }
    add(this.wear.hen(), 'hen', HEN.a, HEN.d); this.wear.dogs().forEach((g, k) => add(g, k, angle(Q) + (k - 1) * 0.17, 4.15));
  }
  private set(a: Actor, k: number) { const s = stand(k); a.put(s, 'stand'); a.z = s.z; a.lean = { axis: new THREE.Vector3(...s.axis, 0), by: s.lean } }
  end() { this.on = false; for (const a of this.guests) a?.leave(); this.glad.leave() }
  /** how many are clapping by now, 0 to 1 */ loud = 0
  draw(t: number, dt: number, world: Parameters<Actor['draw']>[2], eye: THREE.Vector3) {
    for (const m of [...this.pair, ...this.horn, ...this.alien]) m.visible = this.on; if (this.on && this.animals.length < 4) this.pets(); for (const q of this.animals) q.c.show(this.on); if (!this.on) return
    const u = t - this.started; this.loud = Math.min(1, u / 4.2); let n = 0
    this.guests.forEach((a, k) => { if (!a) return; const g = GUESTS[k], from = 0.5 + 3.4 * this.seed[k]; if (u > from && !g.still) { a.state = 'applaud'; n++ } a.draw(t * (0.93 + 0.14 * this.seed[k]) + this.seed[k] * 9, dt, world, eye) }); void n; this.glad.draw(t, dt, world, eye)
    for (const q of this.animals) q.c.draw(...q.at, q.h, 0, t, dt, q.breed === 'hen' ? { peck: 0, look: 0.4 * Math.sin(t * 2.1) } : { glad: 1, sit: true })
    const A = GUESTS.findIndex(g => g.who === 'alien'), s = stand(A); for (const m of this.alien) m.position.z = s.z + 0.035 * Math.abs(Math.sin(t * 5.2))
  }
  body(who: unknown) { const k = GUESTS.findIndex(g => g.who === who); return this.on && k >= 0 ? this.guests[k]?.body ?? null : null }
}
export { RING }
