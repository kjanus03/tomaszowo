/** Draws the campfire and the people round it. */
import * as THREE from 'three'
import type { Camp, Seat } from './camp'
import { lerp } from './frame'
import { type Dye, Human, type People } from './cast'
import { HAIR } from './peopleModel'
import { rockGeometry } from './rock'
import { rng } from './textures'
import { material, type Uniforms } from './scene'
import { ASH, ASH_VS, FIRE, FIRE_VS } from './shaders'
import type { World } from './world'
import { Builder, CLOTH, geometry } from './shapes'

const TOP = 0.37, M = [0, 0, 0, 0], GLASS = [2, 0, 0, 0], V = THREE.Vector3

/** Orange soda. Origin in the palm, neck up. */
function soda(b: Builder, [x, y, z]: number[] = [0, 0, 0]) {
  const o = [232, 118, 26], g = [186, 196, 180]
  return b.tube([x, y, z - 0.13], [x, y, z + 0.055], 0.036, 0.036, o, GLASS, 10).tube([x, y, z + 0.055], [x, y, z + 0.105], 0.036, 0.015, g, GLASS, 10, false).tube([x, y, z + 0.105], [x, y, z + 0.17], 0.015, 0.016, g, GLASS, 8).tube([x, y, z - 0.08], [x, y, z + 0.01], 0.0375, 0.0375, [240, 232, 206], CLOTH, 10, false)
}
/** Acoustic guitar. Origin at the sound hole, neck towards -x, strings towards +y. */
function guitar(b: Builder) {
  const side = (s: number): [number, number][] => [[-0.245, 0.05 * s], [-0.235, 0.115 * s], [-0.16, 0.14 * s], [-0.07, 0.122 * s], [-0.01, 0.112 * s], [0.06, 0.145 * s], [0.14, 0.188 * s], [0.22, 0.165 * s], [0.265, 0.09 * s]]
  const shape = new THREE.Shape(); shape.setFromPoints(new THREE.SplineCurve([...side(1), ...side(-1).reverse(), side(1)[0]].map(([x, z]) => new THREE.Vector2(x, z))).getPoints(48))
  const body = (depth: number) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 }).rotateX(Math.PI / 2)
  b.add(body(0.088).translate(0, 0.04, 0), [120, 62, 30], [0, 0.8, 0, 0]).add(body(0.004).translate(0, 0.046, 0), [214, 158, 84], [0, 0.9, 0, 0])
  b.tube([0, 0.046, 0], [0, 0.0475, 0], 0.047, 0.047, [96, 48, 28], M, 16).tube([0, 0.047, 0], [0, 0.0485, 0], 0.04, 0.04, [22, 16, 14], M, 16)
  b.box([-0.36, 0.052, 0], [0.29, 0.008, 0.026], [46, 30, 24], M).box([-0.44, 0.034, 0], [0.2, 0.014, 0.022], [142, 84, 44], M).box([-0.7, 0.036, 0], [0.075, 0.01, 0.037], [120, 62, 30], M).box([0.15, 0.05, 0], [0.012, 0.007, 0.07], [46, 30, 24], M)
  for (let k = 0; k < 6; k++) b.box([-0.26, 0.0625, (k - 2.5) * 0.0078], [0.41, 0.0007, 0.0009], [216, 206, 186], [0, 1, 0, 0])
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) b.tube([-0.66 - k * 0.035, 0.036, s * 0.036], [-0.66 - k * 0.035, 0.036, s * 0.06], 0.007, 0.007, [206, 204, 196], M, 6)
  for (let k = 0; k < 9; k++) b.box([-0.6 + k * 0.039, 0.0605, 0], [0.0012, 0.001, 0.025], [196, 190, 170], M)
  return b
}

/** Ridges of bark along a trunk that lies or stands from `p` to `q`. */
function bark(b: Builder, p: number[], q: number[], r0: number, r1: number, seed: number) {
  const r = rng(seed), d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(); d.normalize(); const u = Math.abs(d.z) > 0.7 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), s = new THREE.Vector3().crossVectors(d, u).normalize(), t = new THREE.Vector3().crossVectors(s, d)
  b.tube(p, q, r0 * 0.96, r1 * 0.96, [74, 56, 42], M, 16, false)
  for (let k = 0; k < 74; k++) { const a = k * 2.39996, e = r() * 0.9, f = Math.min(1, e + 0.12 + 0.2 * r()), at = (h: number, o: number) => { const R = (r0 + (r1 - r0) * h) * o, w = a + 0.12 * Math.sin(h * 9 + k), c = Math.cos(w) * R, z = Math.sin(w) * R; return [p[0] + d.x * h * l + s.x * c + t.x * z, p[1] + d.y * h * l + s.y * c + t.y * z, p[2] + d.z * h * l + s.z * c + t.z * z] }, c = 78 + 44 * r(); b.tube(at(e, 0.97), at((e + f) / 2, 1.0), 0.010, 0.017, [c, c * 0.78, c * 0.6], M, 4, false).tube(at((e + f) / 2, 1.0), at(f, 0.97), 0.017, 0.008, [c, c * 0.78, c * 0.6], M, 4, false) }
}
/** A sawn end: rings of the tree, facing along `n`. */
function sawn(b: Builder, p: number[], n: THREE.Vector3, r: number) { for (let k = 0; k < 6; k++) { const g = new THREE.CircleGeometry(r * (1 - k * 0.16), 18); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)); g.translate(p[0] + n.x * 0.0015 * (k + 1), p[1] + n.y * 0.0015 * (k + 1), p[2] + n.z * 0.0015 * (k + 1)); b.add(g, k % 2 ? [176, 136, 88] : [206, 168, 116], M) } }

function seatGeometry(on: Seat['on']) {
  const b = new Builder()
  if (on === 'log') { const p = [-0.64, 0, TOP / 2 - 0.02], q = [0.64, 0.05, TOP / 2]; bark(b, p, q, 0.2, 0.185, 3); const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); sawn(b, q, d, 0.18); sawn(b, p, d.clone().negate(), 0.195) }
  else if (on === 'stump') { bark(b, [0, 0, -0.1], [0, 0, TOP - 0.01], 0.25, 0.2, 8); sawn(b, [0, 0, TOP - 0.01], new THREE.Vector3(0, 0, 1), 0.197) }
  else if (on === 'tyre') for (const z of [0.085, 0.27]) b.add(new THREE.TorusGeometry(0.225, 0.095, 8, 20).translate(0, 0, z), [32, 32, 35], M)
  else { const c = [186, 46, 40]; for (const z of [0.05, 0.19, 0.32]) b.box([0, 0, z], [0.24, 0.19, 0.045], c, [0, 0.5, 0, 0]); for (const x of [-1, 1]) for (const y of [-1, 1]) b.box([x * 0.215, y * 0.165, 0.18], [0.025, 0.025, 0.18], c, [0, 0.5, 0, 0]); b.box([0, 0, 0.18], [0.2, 0.15, 0.16], [60, 24, 22], M) }
  return b.build()
}
function hearth() {
  const b = new Builder(), r = (k: number) => (Math.sin(k * 127.1) * 43758.5453) % 1
  for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283 + r(k) * 0.12, s = 0.1 + 0.03 * Math.abs(r(k + 3)); b.ball([Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.06], [s * 1.2, s, s * 0.95], [112 + 22 * r(k), 108 + 20 * r(k), 102 + 18 * r(k)], M, 7) }
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.3, x = Math.cos(a), y = Math.sin(a); b.tube([x * 0.42, y * 0.42, 0.04], [-x * 0.05, -y * 0.05, 0.5], 0.05, 0.035, [46, 34, 28], M, 8); b.ball([x * 0.2, y * 0.2, 0.06], [0.11, 0.09, 0.05], [255, 92, 22], [10, 1.1, 0, 0], 6) }
  for (const [x, y] of [[1.35, 0.95], [1.28, 1.08], [-1.2, 1.2], [0.5, -1.5]]) soda(b, [x, y, 0.13])
  return b.build()
}

export function campModel(camp: Camp, world: World, mat: THREE.Material, depth: THREE.Material, shared: Uniforms) {
  const group = new THREE.Group(), shadow = new THREE.Group(), { x, y, heading } = camp.at, z = world.ground(x, y), blend: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }
  const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, a: number) => { for (const [m, to] of [[mat, group], [depth, shadow]] as const) { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.z = a; to.add(q) } }
  put(hearth(), x, y, z, heading); const q = camp.at.rock; put(rockGeometry(q), q.x, q.y, world.ground(q.x, q.y), q.heading); const made = new Map<string, THREE.BufferGeometry>()
  const people = camp.seats.map((s, k) => {
    const g = made.get(s.on) ?? seatGeometry(s.on); made.set(s.on, g); put(g, s.x, s.y, s.z, s.heading + 0.2 * Math.sin(k * 3))
const p = new Human(shared), b = new Builder(); (s.role === 'guitar' ? guitar : soda)(b); const thing = new THREE.Mesh(b.build(), mat); thing.matrixAutoUpdate = false; p.group.position.set(s.x, s.y, s.z); p.group.rotation.z = s.heading; group.add(p.group, thing); shadow.add(p.shadow); return { p, thing }
  })
  // burnt and trodden earth, laid on the ground
  const at3: number[] = [], far: number[] = [], idx: number[] = [], N = 24, W = 8; for (let i = 0; i <= W; i++) for (let k = 0; k <= N; k++) { const r = 3.4 * i / W, a = k / N * 6.28318, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; at3.push(u, v, world.ground(u, v) + 0.015); far.push(i / W); if (i < W && k < N) { const n = i * (N + 1) + k; idx.push(n, n + N + 1, n + N + 2, n, n + N + 2, n + 1) } }
  const earth = new THREE.BufferGeometry(); earth.setAttribute('position', new THREE.Float32BufferAttribute(at3, 3)); earth.setAttribute('far', new THREE.Float32BufferAttribute(far, 1)); earth.setIndex(idx)
  const ash = new THREE.Mesh(earth, material(shared, ASH_VS, ASH, {}, { ...blend, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); ash.frustumCulled = false; ash.renderOrder = 1; group.add(ash)
  // flames, smoke and the glow in the air
  const cards = [2, 1, 0].flatMap(k => [[-1, 0, k], [1, 0, k], [1, 1, k], [-1, 1, k]]), g = geometry(cards.map(c => [...c, ...Array(13).fill(0)]), [0, 4, 8].flatMap(n => [n, n + 1, n + 2, n, n + 2, n + 3]))
  const fire = new THREE.Mesh(g, material(shared, FIRE_VS, FIRE, {}, blend)); fire.frustumCulled = false; fire.renderOrder = 8
  const light = shared.fire.value as THREE.Vector4; light.set(x, y, z, 1)

  const mouth = new V(), away = new V(), rest = new V(), turn = new THREE.Quaternion(), still = new THREE.Quaternion(), at = new V(), one = new V(1, 1, 1), UP = new V(0, 0, 1), tilt = new THREE.Euler(), prop = new THREE.Matrix4(), dry = camp.seats.map(() => 0); let beat = 0
  return {
    group, shadow, fire, people: people.map(q => q.p),
    dress(cast: People) { people.forEach(({ p }, k) => p.dress(cast[`camp${k}`], WEAR[k])) },
    draw(view: { x: number; y: number }, t: number, dt: number, stroke: number) {
      const d = Math.hypot(view.x - x, view.y - y); light.w = (shared.big.value as number) * (1 + 0.16 * Math.sin(t * 11.3) * Math.sin(t * 4.7) + 0.1 * Math.sin(t * 23.1 + Math.sin(t * 3))); group.visible = d < 260; shadow.visible = d < 90; if (d > 180) return
      const swing = Math.sin(t * Math.PI * 92 / 120); beat += (stroke - beat) * (1 - Math.exp(-dt / 0.035))
      camp.seats.forEach((s, k) => {
        const { p, thing } = people[k], strings = s.role === 'guitar', sway = swing * (strings ? 0.02 : 0.03 * (0.4 + (k * 0.37) % 1)), u = dry[k] = p.talking ? dry[k] * Math.exp(-dt / 0.12) : dry[k] + (s.sip - dry[k]) * (1 - Math.exp(-dt / 0.1)); p.detail(d); p.live(dt)
        p.rig.sit({ seat: TOP, lean: (strings ? 0.30 : 0.10 + 0.5 * ((k * 0.61) % 1)) * (1 - 0.8 * u), sway, turn: s.turn * (1 - 0.8 * u), nod: strings ? -0.22 + beat * 0.06 : 0.35 * u - 0.03, knees: 0.12 * Math.sin(k * 5), apart: strings ? 0.12 : 0.10 + 0.10 * ((k * 0.43) % 1) }, dt, (head, left, right) => {
          if (strings) {
            prop.makeRotationFromEuler(tilt.set(0.20, 0.36, 0)).setPosition(0.05, 0.25, TOP + 0.31)
            left.set(-0.46 + 0.05 * Math.sin(Math.floor(t / 2.6) * 2.4), 0.03, -0.055).applyMatrix4(prop); right.set(0.06, 0.09, 0.075 - 0.15 * beat).applyMatrix4(prop); return
          }
          mouth.copy(p.rig.lips).applyMatrix4(head); away.set(0.16, 0.83, 0.42 + 0.1 * u).normalize(); rest.set(0.19, 0.44, TOP + 0.24)
          still.setFromEuler(tilt.set(-0.16, 0.1, 0)); turn.setFromUnitVectors(UP, at.copy(away).negate()); turn.slerp(still, 1 - u)
          at.copy(mouth).addScaledVector(away, 0.175); rest.lerp(at, u); rest.y += 0.07 * Math.sin(u * Math.PI); prop.compose(rest, turn, one)
          right.copy(rest).addScaledVector(away, 0.02 * u); right.x += lerp(0.045, 0.035, u); right.y -= lerp(0.05, 0.02, u); right.z += lerp(0.03, -0.03, u); left.set(-0.18, 0.40 + 0.02 * Math.sin(t * 0.7 + k), TOP + 0.21); if (p.talking) left.set(-0.28 + 0.05 * Math.sin(t * 5 + k), 0.40, TOP + 0.46 + 0.07 * Math.sin(t * 6.3 + k))
        }); p.done(); thing.matrix.multiplyMatrices(p.group.matrixWorld, prop); thing.matrixWorldNeedsUpdate = true
      })
    },
  }
}
/** The same seven every time: their colours, seat by seat. */
const WEAR: Dye[] = [{ top: [232, 62, 52], hair: HAIR[2] }, { top: [86, 118, 92], extra: [86, 118, 92], hair: HAIR[3] }, { top: [240, 182, 46], extra: [40, 42, 52], hair: HAIR[0] }, { top: [84, 96, 128], extra: [170, 48, 44], hair: HAIR[1] }, { top: [52, 98, 196], bottom: [52, 98, 196] }, { top: [150, 60, 50], extra: [150, 60, 50], hair: HAIR[5] }, { top: [92, 160, 120], hair: HAIR[1] }]
