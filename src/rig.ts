/** The bones of a person and what they do: stand, walk, squat, wave a fist, fall, sit, ride. Rules only; `cast.ts` puts flesh on them.
 *  Frame of the figure: x right, y forward, z up, metres, feet at 0. At rest the arms hang; a positive turn about x swings a limb forward. */
import * as THREE from 'three'

export const J = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, jaw: 5, clavL: 6, clavR: 7, armL: 8, armR: 9, foreL: 10, foreR: 11, handL: 12, handR: 13, thighL: 14, thighR: 15, shinL: 16, shinR: 17, footL: 18, footR: 19, lids: 20, eyeL: 21, eyeR: 22, fingersL: 23, fingersR: 24 } as const
export type Joint = keyof typeof J
export const PARENT = [-1, 0, 1, 2, 3, 4, 2, 2, 6, 7, 8, 9, 10, 11, 0, 0, 14, 15, 16, 17, 4, 4, 4, 12, 13], BONES = PARENT.length
/** A grown man of 1.8 m, for figures whose own measures have not arrived yet. */
export const REST = [[0, 0, 0.96], [0, 0.03, 1.09], [0, 0.0, 1.28], [0, -0.03, 1.5], [0, 0.0, 1.6], [0, 0.02, 1.62], [-0.03, 0.02, 1.46], [0.03, 0.02, 1.46], [-0.18, -0.02, 1.45], [0.18, -0.02, 1.45], [-0.215, -0.025, 1.19], [0.215, -0.025, 1.19], [-0.225, 0.03, 0.95], [0.225, 0.03, 0.95], [-0.1, 0, 0.93], [0.1, 0, 0.93], [-0.11, 0.01, 0.5], [0.11, 0.01, 0.5], [-0.12, -0.02, 0.09], [0.12, -0.02, 0.09], [0, 0.08, 1.68], [-0.032, 0.08, 1.68], [0.032, 0.08, 1.68], [-0.23, 0.05, 0.86], [0.23, 0.05, 0.86]]

export interface Pose { state: 'walk' | 'stand' | 'dodge' | 'down' | 'angry' | 'dark' | 'aim' | 'scheme' | 'kick' | 'point' | 'run' | 'show' | 'snatch' | 'clutch' | 'hurl' | 'clap' | 'snap' | 'shove' | 'pet' | 'up' | 'hit' | 'ache' | 'raise' | 'applaud'; t: number; phase: number; stride: number; squat: boolean; look: number; timer: number; /** what the right hand goes for, in the frame of the figure */ grip?: THREE.Vector3 }
/** how much of a throw is over when the hand lets go */
export const RELEASE = 0.5
/** when the palms meet in three slow claps, seconds */
export const CLAPS = [0.35, 1.1, 1.85]
type V3 = THREE.Vector3
const V = () => new THREE.Vector3(), sgn = { L: -1, R: 1 } as const, SIDES = ['L', 'R'] as const
const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }

export class Rig {
  /** where each joint is and how it is turned, in the frame of the figure */
  readonly m = Array.from({ length: BONES }, () => new THREE.Matrix4())
  /** the same, ready for vertices given in the pose at rest */
  readonly skin = Array.from({ length: BONES }, () => new THREE.Matrix4())
  readonly at: V3[] = REST.map(p => new THREE.Vector3(...p))
  /** how far the whole figure is moved from standing at 0 */
  readonly root = V(); private rootWant = V()
  private off = Array.from({ length: BONES }, V); private q = Array.from({ length: BONES }, () => new THREE.Quaternion()); private want = Array.from({ length: BONES }, () => new THREE.Quaternion()); private e = new THREE.Euler(0, 0, 0, 'ZYX'); private back = new THREE.Matrix4(); private one = new THREE.Vector3(1, 1, 1); private p = V(); private fallen = 0; private side = 1
  /** 0 to 1: how wide the mouth is open, how shut the eyes are */
  mouth = 0; blink = 0; gaze = 0
  constructor(joints?: number[][]) { this.measure(joints ?? REST) }
  measure(joints: number[][]) { joints.forEach((p, k) => this.at[k].fromArray(p)); this.at.forEach((p, k) => this.off[k].copy(p).sub(PARENT[k] < 0 ? this.p.set(0, 0, 0) : this.at[PARENT[k]])); this.fresh(); this.solve() }
  get height() { return this.at[J.head].z + 0.2 }

  /** All joints straight and the figure at 0: the start of every pose. */
  fresh() { for (const q of this.want) q.identity(); this.rootWant.set(0, 0, 0) }
  turn(k: Joint, x: number, y = 0, z = 0) { this.want[J[k]].setFromEuler(this.e.set(x, y, z)) }
  /** The same on both sides, mirrored. */
  both(k: 'clav' | 'arm' | 'fore' | 'hand' | 'thigh' | 'shin' | 'foot' | 'fingers', x: number, y = 0, z = 0) { for (const s of SIDES) this.turn(`${k}${s}`, x, y * sgn[s], z * sgn[s]) }
  sink(x: number, y: number, z: number) { this.rootWant.set(x, y, z) }
  /** Moves toward the pose in about `tc` seconds; 0 is at once. */
  flow(dt: number, tc = 0.09) { const k = tc ? 1 - Math.exp(-dt / tc) : 1; this.q.forEach((q, i) => q.slerp(this.want[i], k)); this.root.lerp(this.rootWant, k); this.solve() }
  solve() {
    this.q[J.jaw].setFromEuler(this.e.set(-0.30 * this.mouth, 0, 0)); this.q[J.lids].setFromEuler(this.e.set(-0.72 * this.blink, 0, 0)); for (const k of ['eyeL', 'eyeR'] as const) this.q[J[k]].setFromEuler(this.e.set(0, 0, this.gaze))
    for (let k = 0; k < BONES; k++) this.place(k)
  }
  private place(k: number) { const m = this.m[k]; m.compose(this.off[k], this.q[k], this.one); if (PARENT[k] < 0) { m.elements[12] += this.root.x; m.elements[13] += this.root.y; m.elements[14] += this.root.z } else m.premultiply(this.m[PARENT[k]]) }
  /** Vertex matrices; call it once, after everything else. */
  finish() { for (let k = 0; k < BONES; k++) this.skin[k].multiplyMatrices(this.m[k], this.back.makeTranslation(-this.at[k].x, -this.at[k].y, -this.at[k].z)); return this.skin }
  where(k: Joint, out: V3) { return out.setFromMatrixPosition(this.m[J[k]]) }

  private a = V(); private b = V(); private c = V(); private d = V(); private pole = V(); private x1 = V(); private x2 = V(); private x3 = V(); private from = new THREE.Matrix4(); private to = new THREE.Matrix4()
  /** A frame along `d` with its second axis toward `p`. */
  private frame(m: THREE.Matrix4, d: V3, p: V3) { this.x1.copy(d).normalize(); this.x2.copy(p).addScaledVector(this.x1, -p.dot(this.x1)); if (this.x2.lengthSq() < 1e-8) this.x2.set(this.x1.z, this.x1.x, this.x1.y).cross(this.x1); this.x2.normalize(); return m.makeBasis(this.x1, this.x2, this.x3.crossVectors(this.x1, this.x2)) }
  /** Two bones reach for a point: the hand or the ankle comes to `to`, the elbow or the knee bends toward `pole`. `end` turns the hand or foot against the bone before it. */
  reach(limb: 'arm' | 'thigh', s: 'L' | 'R', to: V3, pole: V3, end?: THREE.Quaternion) {
    const [A, B, C] = (limb === 'arm' ? [`arm${s}`, `fore${s}`, `hand${s}`] : [`thigh${s}`, `shin${s}`, `foot${s}`]).map(n => J[n as Joint]), { a, b, c, d } = this
    this.place(A); a.setFromMatrixPosition(this.m[A]); const u = this.off[B].length(), f = this.off[C].length(); d.copy(to).sub(a); const l = Math.min(Math.max(d.length(), Math.abs(u - f) + 0.01), u + f - 0.002); d.normalize()
    const along = (u * u - f * f + l * l) / (2 * l), out = Math.sqrt(Math.max(0, u * u - along * along)); this.pole.copy(pole).addScaledVector(d, -pole.dot(d)); if (this.pole.lengthSq() < 1e-8) this.pole.set(0, 0, 1); this.pole.normalize()
    b.copy(a).addScaledVector(d, along).addScaledVector(this.pole, out); c.copy(a).addScaledVector(d, l)
    const rest = this.p.set(limb === 'arm' ? sgn[s] * 0.35 : 0, limb === 'arm' ? -1 : 1, 0)
    for (const [k, next, p, q] of [[A, B, a, b], [B, C, b, c]] as const) { this.to.identity(); this.frame(this.to, d.copy(q).sub(p), this.pole); this.frame(this.from, this.off[next], rest); this.m[k].multiplyMatrices(this.to, this.from.transpose()).setPosition(p) }
    if (end) this.q[C].copy(end); this.place(C); const tip = limb === 'arm' ? J[`fingers${s}`] : -1; if (tip >= 0) this.place(tip)
  }

  /** Everything somebody on foot does. */
  pose(p: Pose, dt: number) {
    this.fresh(); const s = Math.sin(p.phase), c = Math.cos(p.phase), k = Math.min(1, p.stride), t = p.t, breath = Math.sin(t * 1.5 + p.phase) * 0.014, still = 1 - k, sway = Math.sin(t * 0.55 + p.phase * 2), look = p.look; let tc = 0.09
    const down = p.state === 'down'; if (down && !this.fallen) this.side = Math.sin(p.phase * 7 + t) > 0 ? 1 : -1
    this.fallen = Math.min(1, Math.max(0, this.fallen + (down ? dt / 0.34 : -dt / 0.8))); const g = ease(this.fallen)
    if (down) { this.lie(t, g, dt); return }
    if (p.state === 'dodge') {
      this.sink(0, 0, -0.10); this.turn('spine', -0.30); this.turn('chest', -0.25, 0, 0.2); this.turn('neck', 0.2); this.turn('head', 0.2, 0, look); this.turn('armL', 2.2, -0.7); this.turn('armR', 1.8, 0.9); this.both('fore', 0.7); this.turn('thighL', 1.15); this.turn('shinL', -1.0); this.turn('thighR', -0.75); this.turn('shinR', -0.5); this.turn('footR', -0.5); this.both('fingers', 0, 0.2); tc = 0.05
    } else if (p.squat && p.state === 'stand') {   // heels on the ground, elbows on the knees
      const h = this.at[J.hips].z; this.sink(0.02 * sway, -0.12, -h * 0.60 + breath); this.turn('hips', -0.30); this.turn('spine', -0.34 + breath); this.turn('chest', -0.22); this.turn('neck', 0.34); this.turn('head', 0.42, 0, look); this.both('thigh', 2.32, 0, -0.30); this.both('shin', -2.42); this.both('foot', 0.42, 0, -0.2); this.turn('armL', 0.95, -0.12); this.turn('armR', 0.95, 0.12); this.both('fore', 0.75, -0.45); this.both('hand', -0.5); this.both('fingers', 0, 0.5)
    } else {
      const mad = p.state === 'angry', dark = p.state === 'dark', aim = p.state === 'aim', lean = still * 0.035 * sway * (dark ? 0 : 1)
      this.sink(lean, 0, -Math.abs(s) * 0.022 * k - 0.004 * still + (k ? 0.01 * k : 0)); this.turn('hips', -0.05 * k, lean * 1.1 + 0.04 * c * k, -s * 0.10 * k); this.turn('spine', (dark ? -0.03 : 0.02) + breath - 0.03 * k, -lean * 1.6 - 0.03 * c * k, s * 0.06 * k); this.turn('chest', breath * 1.5 - (dark ? 0.08 : 0) - (mad ? 0.12 : 0), 0, s * 0.14 * k); this.turn('neck', (dark ? -0.22 : 0.02) + 0.05 * k, 0, look * 0.35)
      this.turn('head', (dark ? -0.18 : -0.01) + 0.03 * k + Math.sin(t * 0.83 + p.phase) * 0.03 * still, lean * 0.8, look * 0.65 + (dark || look ? 0 : Math.sin(t * 0.31 + p.phase * 3) * 0.22 * still))
      this.turn('thighL', s * 0.50 * k + 0.05 * k, lean * 0.7 - 0.03 * still, 0.10 * still); this.turn('thighR', -s * 0.50 * k + 0.05 * k + 0.10 * still * Math.max(0, sway), lean * 0.7 + 0.05 * still, -0.14 * still)
      this.turn('shinL', -(0.10 + Math.max(0, c) * 0.95) * k); this.turn('shinR', -(0.10 + Math.max(0, -c) * 0.95) * k - 0.16 * still * Math.max(0, sway)); this.turn('footL', (-s * 0.25 + Math.max(0, c) * 0.35) * k); this.turn('footR', (s * 0.25 + Math.max(0, -c) * 0.35) * k + 0.06 * still * Math.max(0, sway))
      this.turn('armL', -s * 0.46 * k + 0.05 + breath, -0.05 - 0.03 * still); this.turn('armR', s * 0.46 * k + 0.05 - breath, 0.05 + 0.03 * still); this.turn('foreL', 0.16 + (0.22 + Math.max(0, -s) * 0.35) * k); this.turn('foreR', 0.16 + (0.22 + Math.max(0, s) * 0.35) * k); this.both('fingers', 0, 0.25 + 0.2 * k)
      if (mad) { const w = Math.sin(t * 13); this.turn('armR', 2.35 + w * 0.22, 0.35); this.turn('foreR', 0.95 + w * 0.35); this.turn('fingersR', 0, 1.3); this.turn('armL', 0.45, -0.55); this.turn('foreL', 1.35, 0.9); this.turn('head', -0.08, 0, look); tc = 0.07 }
      if (aim) { this.turn('chest', -0.03, 0, 0.34); this.turn('neck', 0, 0, -0.16); this.turn('head', -0.06, 0.05, -0.18 + look * 0.4); this.turn('clavR', 0, 0, 0.12); this.turn('armR', 1.42, 0.02, -0.34); this.turn('fingersR', 0, 1.1); this.turn('armL', 0.25, -0.12); this.turn('foreL', 0.55); this.turn('thighL', 0.12, 0, 0.1); this.turn('thighR', -0.12, 0, -0.25); tc = 0.11 }
      if (dark) { this.both('arm', 0.02, 0.02); this.both('fore', 0.08); this.both('fingers', 0, 0.12); tc = 0.3 }
    }
    if (p.state === 'run') { const u = 1; this.sink(0, 0, 0.03 * Math.abs(c) - 0.05); this.turn('hips', -0.16, 0, -s * 0.16); this.turn('spine', -0.10, 0, s * 0.10); this.turn('chest', -0.06, 0, s * 0.22); this.turn('neck', 0.12); this.turn('head', 0.14, 0, look); this.turn('thighL', s * 0.95 * u + 0.25); this.turn('thighR', -s * 0.95 * u + 0.25); this.turn('shinL', -(0.35 + Math.max(0, c) * 1.5)); this.turn('shinR', -(0.35 + Math.max(0, -c) * 1.5)); this.turn('footL', -0.25); this.turn('footR', -0.25); this.turn('armL', -s * 0.95, -0.10); this.turn('armR', s * 0.95, 0.10); this.both('fore', 1.45, -0.25); this.both('fingers', 0, 0.9); tc = 0.05 }
    if (p.state === 'hit') { const k = Math.sin(Math.min(1, p.timer) * Math.PI) ** 0.7; this.sink(0, -0.12 * k, -0.07 * k); this.turn('hips', 0.16 * k); this.turn('spine', 0.24 * k); this.turn('chest', 0.26 * k, 0, 0.45 * k * this.side); this.turn('neck', -0.12 * k); this.turn('head', 0.34 * k, 0, -0.4 * k * this.side); this.turn('armL', 0.95 * k, -1.05 * k); this.turn('armR', 0.75 * k, 1.0 * k); this.both('fore', 0.7 * k); this.turn('thighL', 0.35 * k); this.turn('shinL', -0.60 * k); this.turn('thighR', -0.25 * k); this.turn('shinR', -0.30 * k); tc = 0.028 }
    if (p.state === 'up') { this.turn('spine', 0.10); this.turn('chest', 0.12); this.turn('neck', 0.42, 0, look * 0.3); this.turn('head', 0.52, 0, look * 0.6); this.turn('armR', 1.25, 0.25); this.turn('foreR', 0.75); this.turn('armL', 0.35, -0.2); this.turn('foreL', 0.5); tc = 0.10 }
    if (p.state === 'ache') { const w = 0.03 * Math.sin(t * 1.9); this.turn('spine', -0.14); this.turn('chest', -0.16 + w); this.turn('neck', -0.16); this.turn('head', -0.22, 0.10, look * 0.3 + w); this.turn('fingersR', 0, 0.6); tc = 0.12 }
    if (p.state === 'raise') { this.turn('spine', 0.06); this.turn('chest', 0.10, 0, 0.16); this.turn('neck', -0.12); this.turn('head', -0.16, 0, look * 0.6 - 0.10); this.turn('thighL', 0.12, -0.16); this.turn('thighR', -0.10, 0.16); this.turn('armL', 0.1, -0.7); this.turn('foreL', 1.35); this.turn('fingersR', 0, 1.0); tc = 0.08 }
    if (p.state === 'pet') { this.sink(0, -0.05, -0.30); this.turn('hips', -0.35); this.turn('spine', -0.42); this.turn('chest', -0.30); this.turn('neck', 0.25); this.turn('head', 0.10, 0, look); this.both('thigh', 1.35, 0, -0.1); this.both('shin', -1.35); this.turn('armR', 1.05 + 0.12 * Math.sin(t * 9), 0, -0.05); this.turn('foreR', 0.15); this.turn('armL', 0.6); this.turn('foreL', 0.7); tc = 0.08 }
    if (p.state === 'point') { this.turn('chest', -0.02, 0, 0.30); this.turn('head', 0, 0, -0.15); this.turn('armR', 1.55 + 0.04 * Math.sin(t * 7), 0.02, -0.30); this.turn('foreR', 0); this.turn('armL', -0.1, -0.35); this.turn('foreL', 0.4); tc = 0.08 }
    if (p.state === 'kick') {   // `timer` 0 to 1: up with the knee, then the sole
      const k = p.timer, up = ease(k / 0.36) * (1 - ease((k - 0.72) / 0.28)), out = ease((k - 0.34) / 0.12) * (1 - ease((k - 0.62) / 0.3)); this.sink(0, 0.03 * out, -0.02); this.turn('hips', 0.10 * up + 0.10 * out); this.turn('spine', 0.06 * up); this.turn('chest', 0.05 * up); this.turn('head', -0.12 * up); this.turn('thighL', -0.10 * out); this.turn('thighR', 1.45 * up); this.turn('shinR', -1.75 * up + 1.55 * out); this.turn('footR', 0.35 * up); this.turn('armL', 0.35 * up, -0.95 * up); this.turn('armR', -0.25 * up, 0.75 * up); this.both('fore', 0.9 * up); tc = 0.028
    }
    const took = p.state === 'clutch' ? 1 : p.state === 'snatch' ? p.timer : -1, lunge = took < 0 ? 0 : ease(took / 0.30) * (1 - ease((took - 0.46) / 0.24)), pulled = took < 0 ? 0 : ease((took - 0.46) / 0.24)
    if (took >= 0) { this.sink(0, 0.10 * lunge, -0.03 * lunge); this.turn('spine', -0.10 * lunge + 0.03 * pulled); this.turn('chest', -0.12 * lunge, 0, 0.32 * lunge - 0.10 * pulled); this.turn('head', -0.16 * lunge - 0.14 * pulled, 0, look * (1 - lunge)); this.turn('thighL', 0.30 * lunge); this.turn('shinL', -0.22 * lunge); this.turn('thighR', -0.18 * lunge); this.turn('armL', -0.15 * lunge, -0.3 * lunge); this.turn('foreL', 0.4); this.turn('fingersR', 0, 0.2 + 1.0 * ease((took - 0.26) / 0.1)); tc = 0.045 }
    if (p.state === 'show') { this.turn('neck', -0.10); this.turn('head', -0.30 * (1 - Math.min(1, Math.abs(look))), 0, look * 0.8); this.turn('fingersL', 0, 0.8) }
    const wind = p.state === 'hurl' ? ease(p.timer / 0.36) * (1 - ease((p.timer - 0.40) / 0.12)) : 0, whip = p.state === 'hurl' ? ease((p.timer - 0.40) / 0.20) : 0, rest = p.state === 'hurl' ? ease((p.timer - 0.74) / 0.26) : 0, on = whip * (1 - rest)
    if (p.state === 'hurl') { this.sink(0, -0.10 * wind + 0.16 * on, -0.05 * wind - 0.07 * on); this.turn('hips', 0.06 * wind - 0.12 * on, 0, -0.45 * wind + 0.25 * on); this.turn('spine', 0.12 * wind - 0.22 * on, 0, -0.25 * wind + 0.15 * on); this.turn('chest', 0.10 * wind - 0.20 * on, 0, -0.45 * wind + 0.45 * on); this.turn('head', 0.10 * on, 0, 0.85 * wind - 0.6 * on); this.turn('thighL', 0.75 * wind + 0.45 * on, 0, 0.3 * wind); this.turn('shinL', -0.80 * wind - 0.25 * on); this.turn('thighR', -0.10 * wind - 0.42 * on); this.turn('shinR', -0.10 * wind - 0.35 * on); this.turn('footR', -0.40 * on); this.turn('armL', 1.35 * wind - 0.35 * on, -0.35); this.turn('foreL', 0.25 + 0.5 * on); this.turn('fingersR', 0, p.timer < RELEASE ? 1.2 : 0.1); tc = 0.035 }
    if (p.state === 'scheme') {   // bent forward, the head pushed out, one hand washing the other
      this.turn('spine', -0.20 + breath); this.turn('chest', -0.34 + breath); this.turn('neck', 0.02, 0, look * 0.4); this.turn('head', 0.46, 0.10 * Math.sin(t * 0.9), look * 0.6 + 0.08 * Math.sin(t * 1.7)); this.both('thigh', 0.16, 0, 0.1); this.both('shin', -0.34); this.both('foot', 0.18); this.both('fingers', 0, 0.5); this.flow(dt, 0.12); const c0 = this.at[J.chest].z
      SIDES.forEach((s, k) => this.reach('arm', s, this.throwing.set(sgn[s] * 0.035 + 0.02 * Math.sin(t * 3.1 + k * 2.4), 0.36 + 0.03 * Math.sin(t * 3.1 + k * Math.PI), c0 - 0.20 + 0.025 * Math.cos(t * 3.1 + k * Math.PI)), this.elbow.set(sgn[s] * 0.9, -0.4, -0.5))); return
    }
    const z = this.at[J.armR].z, soon = 1 - Math.exp(-dt / 0.10); this.shown += ((p.state === 'show' ? 1 : 0) - this.shown) * soon; this.aimed += ((p.state === 'aim' ? 1 : 0) - this.aimed) * soon; this.held *= 1 - soon; this.flow(dt, tc)
    if (this.shown > 0.02) { this.where('handL', this.left).lerp(this.throwing.set(-0.13, 0.42, z - 0.28 + breath), this.shown); this.reach('arm', 'L', this.left, this.elbow.set(-0.9, -0.3, -1)) }
    const to = this.right, chest = this.throwing.set(0.13, 0.27, z - 0.17)
    if (took >= 0) { this.held = 1; if (p.grip && !pulled) { this.where('handR', to).lerp(p.grip, ease(took / 0.26)); this.gripped.copy(p.grip) } else to.copy(this.gripped).lerp(chest, pulled); this.last.copy(to) }
    else if (p.state === 'hurl') { this.held = 1; to.copy(chest).lerp(this.knee.set(0.40, -0.34, z + 0.20), ease(p.timer / 0.34)).lerp(this.knee.set(0.16, 0.70, z + 0.12), ease((p.timer - 0.40) / 0.17)).lerp(this.knee.set(-0.10, 0.44, z - 0.55), ease((p.timer - 0.62) / 0.3)); this.last.copy(to) }
    if (p.state === 'applaud') { const u = Math.abs(Math.sin(t * 8.2 + p.phase)) ** 0.8, g = 0.028 + 0.115 * u; SIDES.forEach(s => this.reach('arm', s, this.knee.set(sgn[s] * g, 0.33 + 0.03 * u, z - 0.13 + sgn[s] * 0.018), this.elbow.set(sgn[s] * 0.9, -0.35, -0.85))) }
    if (p.state === 'clap') { const near = Math.min(...CLAPS.map(c => Math.abs(p.timer - c))), g = 0.045 + 0.20 * ease(near / 0.30) * (p.timer > CLAPS[2] + 0.9 ? 0.3 : 1); SIDES.forEach(s => this.reach('arm', s, this.knee.set(sgn[s] * g, 0.40, z - 0.16 + sgn[s] * 0.02), this.elbow.set(sgn[s] * 0.9, -0.3, -0.8))) }
    if (p.state === 'ache') { const e = this.at[J.lids]; this.reach('arm', 'L', this.knee.set(-0.105, e.y + 0.035, e.z + 0.035), this.elbow.set(-1, 0.25, -0.5)); this.reach('arm', 'R', this.knee.set(0.17, 0.36, z - 0.20), this.elbow.set(0.8, -0.3, -1)) }
    if (p.state === 'raise') this.reach('arm', 'R', this.knee.set(0.26, 0.06, z + 0.50 + 0.02 * Math.sin(t * 5)), this.elbow.set(1, 0.3, 0.1))
    if (p.state === 'snap') { const e = this.at[J.lids]; SIDES.forEach(s => this.reach('arm', s, this.knee.set(sgn[s] * 0.075, e.y + 0.15, e.z - 0.035), this.elbow.set(sgn[s] * 0.7, -0.1, -1))) }
    if (p.state === 'shove') { const k = ease(p.timer / 0.22) * (1 - ease((p.timer - 0.5) / 0.5)); SIDES.forEach(s => this.reach('arm', s, this.where(`hand${s}`, this.knee).lerp(this.throwing.set(sgn[s] * 0.15, 0.62, z - 0.10), k), this.elbow.set(sgn[s] * 0.9, -0.4, -0.7))) }
    if (this.held > 0.02) { this.where('handR', to).lerp(this.last, this.held); this.reach('arm', 'R', to, this.elbow.set(0.9, -0.5, -0.8)) }
    if (this.aimed > 0.02) { this.where('handR', this.right).lerp(this.throwing.set(0.09, 0.60, this.at[J.armR].z - 0.01 + breath), this.aimed); this.reach('arm', 'R', this.right, this.elbow.set(0.8, 0, -1)); this.point('R', 1.5708 * this.aimed) }
  }
  private aimed = 0; private shown = 0; private held = 0; private gripped = V(); private last = V()
  /** Turns a hand so that what it holds along the fingers points `a` radians up from hanging; the thumb comes out on top. */
  point(s: 'L' | 'R', a: number, yaw = 0) { const k = J[`hand${s}`], m = this.m[k], p = this.p.setFromMatrixPosition(m); m.makeRotationFromEuler(this.e.set(a, 0, yaw, yaw ? 'ZXY' : 'XYZ')).setPosition(p); this.e.order = 'XYZ'; this.place(J[`fingers${s}`]) }
  /** Thrown on the back, one knee up, arms where they fell. */
  private lie(t: number, g: number, dt: number) {
    const wob = Math.sin(t * 15) * 0.3 * (1 - g); this.fresh(); this.sink(0, -0.30 * g, (-this.at[J.hips].z + 0.13) * g); this.turn('hips', 1.50 * g, wob, 0.1 * this.side); this.turn('spine', -0.05); this.turn('chest', 0.03, 0, 0.12 * this.side); this.turn('neck', -0.05); this.turn('head', 0.02, 0, 0.75 * this.side)
    this.turn('armL', 0.02 + wob, -1.2); this.turn('armR', 0.30 - wob, 0.42); this.turn('foreL', 0.10); this.turn('foreR', 1.30, -0.35); this.turn('thighL', 0.08, -0.20); this.turn('shinL', -0.12); this.turn('thighR', 0.80, 0.18); this.turn('shinR', -1.40); this.turn('footR', -0.4); this.both('fingers', 0, 0.35); this.flow(dt, 0.05)
  }

  /** The lips, in the frame of the head joint. */
  get lips() { const e = this.at[J.lids], h = this.at[J.head]; return this.p.set(0, e.y - h.y + 0.045, e.z - h.z - 0.072) }
  /** Between the eyes and a little in front of them. */
  get sight() { const e = this.at[J.lids], h = this.at[J.head]; return this.p.set(0, e.y - h.y + 0.10, e.z - h.z) }
  private left = V(); private right = V(); private knee = V(); private ankle = V(); private elbow = V(); private hand = new THREE.Quaternion()
  /** Sitting with the seat `seat` metres above the ground. `hands` turns the place of the head into the places of the hands and of what they hold, all in the frame of the figure. */
  sit(o: { seat: number; lean: number; turn: number; nod: number; knees: number; apart: number; sway?: number; tc?: number }, dt: number, hands: (head: THREE.Matrix4, left: V3, right: V3) => void) {
    this.fresh(); const h = this.at[J.hips].z; this.sink(0, -0.02, o.seat + 0.10 - h); this.turn('hips', 0.16 - o.lean * 0.45, o.sway ?? 0); this.turn('spine', -0.24 - o.lean * 0.40, (o.sway ?? 0) * 0.5); this.turn('chest', -0.16 - o.lean * 0.30, 0, o.turn * 0.15); this.turn('neck', 0.18 + o.lean * 0.3 + o.nod * 0.3, 0, o.turn * 0.3); this.turn('head', 0.10 + o.lean * 0.35 + o.nod * 0.7, -(o.sway ?? 0), o.turn * 0.55); this.both('fingers', 0, 0.75); this.flow(dt, o.tc ?? 0.12)
    for (const s of SIDES) { const e = sgn[s], thigh = this.at[J.thighR].z - this.at[J.shinR].z, shin = this.at[J.shinR].z - this.at[J.footR].z; this.where(`thigh${s}`, this.ankle); this.ankle.set(e * (0.13 + o.apart * 0.9), this.ankle.y + thigh * 0.86 + e * o.knees * 0.6, Math.max(0.085, this.ankle.z - shin * 1.5)); this.reach('thigh', s, this.ankle, this.knee.set(e * (0.15 + o.apart), 1, 0.9), this.hand.setFromEuler(this.e.set(0, 0, 0))); this.level(s, e * -0.18) }
    this.left.set(-0.2, 0.3, 0.6); this.right.set(0.2, 0.3, 0.6); hands(this.m[J.head], this.left, this.right)
    this.reach('arm', 'L', this.left, this.elbow.set(-0.9, -0.45, -0.9)); this.reach('arm', 'R', this.right, this.elbow.set(0.9, -0.45, -0.9))
  }
  /** Puts the sole of a foot flat, turned by `z`. */
  level(s: 'L' | 'R', z = 0, x = 0) { const k = J[`foot${s}`], m = this.m[k], p = this.p.setFromMatrixPosition(m); m.makeRotationFromEuler(this.e.set(x, 0, z)).setPosition(p) }

  private grip = [V(), V()]; private pegs = [V(), V()]; private throwing = V()
  /** On the bike. Hips at 0; `hold` and `rest`: the grips and the pegs in the frame of the figure, left first; `swing`: 1 to 0 while the right arm throws. */
  ride(o: { hold: V3[]; rest: V3[]; tuck: number; side: number; look: number; air: number; swing: number; free: number; t: number; /** the right arm points a pistol */ aim?: { k: number; yaw: number; kick: number } }, dt: number) {
    this.fresh(); const h = this.at[J.hips].z, up = o.free; this.sink(0, 0, -h); this.turn('hips', -0.30 - 0.16 * o.tuck + 0.08 * up, 0, 0); this.turn('spine', -0.30 - 0.22 * o.tuck + 0.20 * up, o.side * 0.10); this.turn('chest', -0.22 - 0.12 * o.tuck + 0.24 * up, o.side * 0.06, o.look * 0.10 + (o.swing ? -0.35 * Math.sin(o.swing * Math.PI) : 0)); this.turn('neck', 0.30 + 0.20 * o.tuck - 0.16 * up, -o.side * 0.1, o.look * 0.35); this.turn('head', 0.36 + 0.24 * o.tuck - 0.12 * up, -o.side * 0.3, o.look * 0.55); this.both('fingers', 0, 1.25 - 0.9 * up); this.flow(dt, 0.10)
    SIDES.forEach((s, k) => {
      const e = sgn[s], to = this.grip[k].copy(o.hold[k]); if (up > 0) to.lerp(this.throwing.set(e * (0.62 + 0.04 * Math.sin(o.t * 7 + k)), 0.10, 0.92 + 0.05 * Math.sin(o.t * 9 + k * 2)), up)
      if (s === 'R' && o.swing > 0) { const w = 1 - o.swing, a = Math.sin(Math.min(1, w / 0.38) * Math.PI / 2), f = ease((w - 0.38) / 0.24), r = ease((w - 0.68) / 0.32); to.lerp(this.throwing.set(0.36, -0.16, 0.74), a * (1 - f)); to.lerp(this.throwing.set(0.26, 0.66, 0.60), f * (1 - r)) }
      const aim = s === 'R' && o.aim?.k ? o.aim : null; if (aim) to.lerp(this.throwing.set(0.20 - Math.sin(aim.yaw) * 0.62, 0.14 + Math.cos(aim.yaw) * 0.58 - 0.12 * aim.kick, 0.34 + 0.12 * aim.kick), ease(aim.k))
      this.reach('arm', s, to, this.elbow.set(e * 1.0, -0.55, -0.7 + 0.5 * up)); if (aim) this.point('R', (1.5708 + 0.55 * aim.kick) * ease(aim.k), aim.yaw * aim.k); this.reach('thigh', s, this.pegs[k].copy(o.rest[k]), this.knee.set(e * 0.30, 1, 0.35)); this.level(s, -e * 0.10, -0.10)
    })
  }
  /** Through the air without the bike: arms and legs go their own way. */
  tumble(t: number, dt: number) { this.fresh(); const f = (k: number) => Math.sin(t * 11 + k * 1.9); this.sink(0, 0, -this.at[J.hips].z); this.turn('spine', -0.2 + 0.15 * f(1)); this.turn('chest', -0.1, 0, 0.2 * f(2)); this.turn('head', 0.2 * f(3), 0, 0.3 * f(4)); this.turn('armL', 1.6 + 0.8 * f(5), -0.9); this.turn('armR', 1.9 + 0.8 * f(6), 0.8); this.turn('foreL', 0.8 + 0.4 * f(7)); this.turn('foreR', 0.7 + 0.4 * f(8)); this.turn('thighL', 0.7 + 0.6 * f(9), -0.2); this.turn('thighR', 0.3 + 0.6 * f(10), 0.2); this.turn('shinL', -0.9 + 0.4 * f(11)); this.turn('shinR', -0.7 + 0.4 * f(12)); this.flow(dt, 0.07) }
}
