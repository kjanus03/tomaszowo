import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { expect, test } from 'vitest'
import { CLAPS, J, PARENT, type Pose, REST, Rig } from '../src/rig'

const at = (r: Rig, k: keyof typeof J) => r.where(k, new THREE.Vector3()), stand: Pose = { state: 'stand', t: 1, phase: 0, stride: 0, squat: false, look: 0, timer: 0 }, live = (r: Rig, p: Partial<Pose>, s = 1.5) => { for (let k = 0; k < s * 60; k++) r.pose({ ...stand, ...p, t: 1 + k / 60 }, 1 / 60) }
const long = (r: Rig, a: keyof typeof J, b: keyof typeof J) => at(r, a).distanceTo(at(r, b))
test('a body at rest leaves every vertex where it was', () => { const r = new Rig(); for (const m of r.finish()) for (const [k, v] of m.elements.entries()) expect(v).toBeCloseTo(k % 5 ? 0 : 1, 5) })
test('hands and feet reach a point, and no bone gets longer or shorter', () => {
  const r = new Rig(), rest = new Rig()
  for (const [limb, s, to, pole] of [['arm', 'R', [0.3, 0.4, 1.3], [1, -0.5, -1]], ['arm', 'L', [0.02, 0.32, 1.28], [-1, -0.5, -1]], ['thigh', 'R', [0.2, 0.3, 0.35], [0.2, 1, 0]]] as const) { r.reach(limb, s, new THREE.Vector3(...to), new THREE.Vector3(...pole)); expect(at(r, limb === 'arm' ? `hand${s}` : `foot${s}`).distanceTo(new THREE.Vector3(...to))).toBeLessThan(0.002) }
  for (const [a, b] of [['armR', 'foreR'], ['foreR', 'handR'], ['armL', 'foreL'], ['thighR', 'shinR'], ['shinR', 'footR']] as const) expect(long(r, a, b)).toBeCloseTo(long(rest, a, b), 4)
  r.reach('arm', 'R', new THREE.Vector3(3, 3, 3), new THREE.Vector3(1, 0, -1)); expect(long(r, 'armR', 'handR')).toBeLessThan(long(rest, 'armR', 'foreR') + long(rest, 'foreR', 'handR'))   // too far: a straight arm, no tearing
})
test('walking keeps one foot near the ground, squatting brings the hips down and keeps the head up', () => {
  const r = new Rig(); for (let k = 0; k < 240; k++) { r.pose({ ...stand, state: 'walk', stride: 1, phase: k / 60 * 4.4, t: k / 60 }, 1 / 60); if (k > 60) expect(Math.min(at(r, 'footL').z, at(r, 'footR').z)).toBeLessThan(REST[J.footL][2] + 0.07) }
  live(r, { squat: true }); expect(at(r, 'hips').z).toBeLessThan(0.5); expect(at(r, 'head').z).toBeGreaterThan(at(r, 'hips').z + 0.35); expect(Math.abs(at(r, 'footL').z - REST[J.footL][2])).toBeLessThan(0.12)
})
test('knocked out, somebody lies on the ground and gets up again', () => { const r = new Rig(); live(r, { state: 'down' }, 2); expect(at(r, 'head').z).toBeLessThan(0.45); live(r, {}, 2); expect(at(r, 'head').z).toBeGreaterThan(1.5) })
test('the gun points straight ahead at the height of the shoulder', () => { const r = new Rig(); live(r, { state: 'aim' }); const h = at(r, 'handR'), f = at(r, 'fingersR').sub(h).normalize(); expect(h.y).toBeGreaterThan(0.45); expect(Math.abs(h.z - REST[J.armR][2])).toBeLessThan(0.05); expect(f.y).toBeGreaterThan(0.9) })
test('on the bike the hands hold the grips and the feet the pegs; with free hands they let go', () => {
  const r = new Rig(JSON.parse(readFileSync('public/people/people.json', 'utf8')).domel.domel.joints), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), o = { hold: [V(-0.3, 0.74, -0.01), V(0.3, 0.74, -0.01)], rest: [V(-0.2, 0.08, -0.55), V(0.2, 0.08, -0.55)], tuck: 0.4, side: 0, look: 0, air: 0, swing: 0, free: 0, t: 0 }
  for (let k = 0; k < 90; k++) r.ride(o, 1 / 60); expect(at(r, 'handL').distanceTo(o.hold[0])).toBeLessThan(0.03); expect(at(r, 'handR').distanceTo(o.hold[1])).toBeLessThan(0.03); expect(at(r, 'footR').distanceTo(o.rest[1])).toBeLessThan(0.03); expect(at(r, 'hips').length()).toBeLessThan(0.05)
  for (let k = 0; k < 90; k++) r.ride({ ...o, free: 1 }, 1 / 60); expect(at(r, 'handL').z).toBeGreaterThan(0.6)
})
test('every bone hangs on one that comes before it', () => PARENT.forEach((p, k) => expect(p).toBeLessThan(k)))
test('three slow claps: the palms meet three times, at the moments when it is heard', () => {
  const r = new Rig(), gap: number[] = []; for (let k = 0; k <= 150; k++) { r.pose({ ...stand, state: 'clap', timer: k / 60, t: k / 60 }, 1 / 60); gap.push(at(r, 'handL').distanceTo(at(r, 'handR'))) }
  for (const c of CLAPS) expect(gap[Math.round(c * 60)]).toBeLessThan(0.15); for (const c of [CLAPS[1], CLAPS[2]]) expect(Math.max(...gap.slice(Math.round((c - 0.5) * 60), Math.round(c * 60)))).toBeGreaterThan(0.3)
})
