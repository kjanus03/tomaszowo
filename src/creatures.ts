/** Dogs and hens: how they are drawn and how they move. */
import * as THREE from 'three'
import { DOGS, type Hide, hide } from './animals'
import { material, type Uniforms } from './scene'
import { DEPTH_FS, PROPS } from './shaders'
import { CLOTH } from './shapes'

const BONES = 7, HEAD = 'precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, limbs[' + BONES + ']; in vec3 position, normal; in vec4 held; mat4 limb(){return limbs[int(held.x)]*held.z+limbs[int(held.y)]*held.w;}'
const BODY = `${HEAD} in vec2 uvs; in vec4 color, info; out vec3 wp, wn; out vec2 uv; out vec4 col; flat out vec4 inf; void main(){mat4 m=modelMatrix*limb(); vec4 w=m*vec4(position,1.); wp=w.xyz; wn=mat3(m)*normal; uv=uvs; col=color; inf=info; gl_Position=projectionMatrix*viewMatrix*w;}`
const SHADE = `${HEAD} void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*limb()*vec4(position,1.);}`

/** The skins of all of them, made beside the game; `ready` for each as it comes. */
export function breed(ready: (kind: number | 'hen', g: THREE.BufferGeometry) => void) {
  const kinds: (number | 'hen')[] = ['hen', 0, 1, 2], dress = (kind: number | 'hen', h: Hide) => { const g = new THREE.BufferGeometry(), n = h.position.length / 3; for (const [k, a, size] of [['position', h.position, 3], ['normal', h.normal, 3], ['color', h.color, 4], ['held', h.held, 4], ['uvs', new Float32Array(n * 2), 2], ['info', new Float32Array(n * 4).map((_, k) => CLOTH[k % 4]), 4]] as const) g.setAttribute(k, new THREE.BufferAttribute(a, size)); g.setIndex(new THREE.BufferAttribute(h.index, 1)); ready(kind, g) }
  try { const w = new Worker(new URL('./sculptor.ts', import.meta.url), { type: 'module' }); let left = kinds.length; w.onmessage = e => { dress(e.data.kind, e.data.h); if (!--left) w.terminate() }; w.onerror = () => { w.terminate(); kinds.forEach((k, i) => window.setTimeout(() => dress(k, hide(k)), i * 400)) }; for (const k of kinds) w.postMessage(k) } catch { for (const k of kinds) dress(k, hide(k)) }
}

/** One animal. */
export class Creature {
  readonly group = new THREE.Group(); readonly shadow = new THREE.Group(); private limbs = Array.from({ length: BONES }, () => new THREE.Matrix4()); private joint: number[][]; private phase = 0; private sit = 0; private S: number
  constructor(shared: Uniforms, readonly kind: number | 'hen', readonly geometry: THREE.BufferGeometry) {
    const g = geometry
    const u = { limbs: { value: this.limbs }, signs: { value: null } }, breed = kind === 'hen' ? null : DOGS[kind], S = this.S = breed?.size ?? 1, low = breed ? (1 - breed.legs) * 0.24 : 0, L = breed?.legs ?? 1
    this.joint = breed ? [[0, -0.21, 0.36 - low], [0, 0.19, 0.44 - low], [0, -0.27, 0.43 - low], [-0.068, 0.155, 0.34 * L], [0.068, 0.155, 0.34 * L], [-0.066, -0.20, 0.34 * L], [0.066, -0.20, 0.34 * L]].map(p => p.map(q => q * S)) : [[0, 0, 0.15], [0, 0.08, 0.23], [-0.034, 0, 0.13], [0.034, 0, 0.13], [0, 0, 0], [0, 0, 0], [0, 0, 0]]
    const mesh = new THREE.Mesh(g, material(shared, BODY, PROPS, u, { side: THREE.DoubleSide })), shade = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SHADE, fragmentShader: DEPTH_FS, uniforms: { limbs: u.limbs }, side: THREE.DoubleSide })); mesh.frustumCulled = shade.frustumCulled = false; this.group.add(mesh); this.shadow.add(shade); this.shadow.matrixAutoUpdate = false
  }
  private r = new THREE.Matrix4(); private e = new THREE.Euler(); private body = new THREE.Matrix4(); private p = new THREE.Vector3(); private o = new THREE.Matrix4()
  /** Turns bone `k` about its joint, carried by the body or not. */
  private turn(k: number, x: number, y = 0, z = 0, carried = true) { const [a, b, c] = this.joint[k]; this.p.set(a, b, c); if (carried) this.p.applyMatrix4(this.body); this.r.makeRotationFromEuler(this.e.set(x, y, z)); if (carried && k < 3) this.r.premultiply(this.o.extractRotation(this.body)); this.r.setPosition(this.p); this.limbs[k].multiplyMatrices(this.r, this.o.makeTranslation(-a, -b, -c)) }
  /** hair on the end of the tail, as long as nobody has cut it off */ private tuft: THREE.Mesh | null = null
  brush(g: THREE.BufferGeometry, m: THREE.Material) { const [, y, z] = this.joint[2]; this.tuft = new THREE.Mesh(g.translate(0, y, z), m); this.tuft.matrixAutoUpdate = false; this.group.add(this.tuft) }
  /** Cut off, or not yet. */
  shorn(yes: boolean) { if (this.tuft) this.tuft.visible = !yes }
  show(on: boolean) { this.group.visible = this.shadow.visible = on }
  /** `glad`: the tail; `sit`: it waits; `peck`: 0 to 1, how far the head is down. */
  draw(x: number, y: number, z: number, heading: number, v: number, t: number, dt: number, o: { glad?: number; sit?: boolean; peck?: number; look?: number; bark?: number } = {}) {
    this.group.position.set(x, y, z); this.group.rotation.z = heading; const k = Math.min(1, v / (this.kind === 'hen' ? 0.5 : 1.2)), S = this.S; this.phase += v * dt * (this.kind === 'hen' ? 26 : 7.5 / S); const s = Math.sin(this.phase), c = Math.cos(this.phase); this.sit += ((o.sit && v < 0.2 ? 1 : 0) - this.sit) * (1 - Math.exp(-dt / 0.14)); const w = this.sit, [, hy, hz] = this.joint[0]
    if (this.kind === 'hen') {
      this.body.makeTranslation(0, 0, 0.006 * Math.abs(s) * k); this.turn(0, -(o.peck ?? 0) * 0.55, 0.05 * s * k); this.body.copy(this.limbs[0]); this.turn(1, -(o.peck ?? 0) * 1.35 + 0.10 * c * k, 0, o.look ?? 0); this.body.identity(); this.turn(2, 0.7 * s * k); this.turn(3, -0.7 * s * k)
    } else {
      const pitch = 0.62 * w + 0.03 * s * k, drop = -0.36 * S * Math.sin(0.62 * w) * 0.98 + 0.012 * S * Math.abs(c) * k; this.body.makeRotationX(pitch).setPosition(0, hy - hy * Math.cos(pitch) + hz * Math.sin(pitch), hz - hy * Math.sin(pitch) - hz * Math.cos(pitch) + drop); this.limbs[0].copy(this.body)
      this.turn(1, -0.50 * w + 0.05 * Math.sin(t * 1.7) + 0.35 * (o.bark ?? 0), 0, (o.look ?? 0) + 0.10 * Math.sin(t * 0.9) * (1 - k)); this.turn(2, -0.5 * w, 0, Math.sin(t * (9 + 6 * (o.glad ?? 0))) * (0.12 + 0.55 * (o.glad ?? 0)))
      this.turn(3, 0.62 * s * k); this.turn(4, -0.62 * s * k); this.turn(5, -0.60 * s * k + 1.25 * w); this.turn(6, 0.60 * s * k + 1.25 * w)
    }
    if (this.tuft) { this.tuft.matrix.copy(this.limbs[2]); this.tuft.matrixWorldNeedsUpdate = true }
    this.group.updateMatrixWorld(); this.shadow.matrix.copy(this.group.matrixWorld); this.shadow.matrixWorldNeedsUpdate = true
  }
}
