/** Figures built from simple shapes and moved by joints in the vertex shader; one draw call each. */
import * as THREE from 'three'
import { loft } from './bikeModel'
import type { Kind, Look, Person } from './people'
import { ARM, reach } from './reach'
import type { Uniforms } from './scene'
import { DEPTH_FS, PROPS } from './shaders'
import { Builder } from './shapes'
import { rng } from './textures'

/** joints: 0 body, 1 head, 2 and 3 arms, 4 and 5 left leg, 6 and 7 right leg, 8 and 9 forearms, 10 what is in the hands */
const BONES = 11, HIP = 0.92, SHOULDER = 0.5, KNEE = 0.44
const HEAD = 'precision highp float; precision highp int; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, bones[11]; in vec3 position; in vec3 normal; in vec2 uvs; in vec4 color, info;\n'
const VS = HEAD + 'out vec3 wp, wn; out vec2 uv; out vec4 col; flat out vec4 inf; void main(){mat4 m=modelMatrix*bones[int(color.a*16.+.5)]; vec4 w=m*vec4(position,1.); wp=w.xyz; wn=mat3(m)*normal; uv=uvs; col=color; inf=info; gl_Position=projectionMatrix*viewMatrix*w;}'
const DEPTH_VS = HEAD + 'void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*bones[int(color.a*16.+.5)]*vec4(position,1.);}'

type RGB = number[]
export const CLOTH = [0, 0, -1, 0], SKIN: RGB[] = [[226, 178, 150], [216, 164, 134], [234, 190, 164], [204, 152, 120]], HAIR: RGB[] = [[58, 42, 32], [34, 28, 26], [104, 74, 46], [176, 138, 84], [150, 146, 142], [88, 46, 30]]
const JEANS: RGB[] = [[72, 92, 128], [96, 116, 146], [44, 52, 74], [58, 60, 66], [112, 104, 88]], WHITE = [238, 236, 230], BLACK = [26, 26, 29]
const TRACK: RGB[] = [[26, 32, 62], [24, 24, 28], [18, 70, 52], [104, 22, 30], [34, 62, 128], [70, 72, 78]], TEE: RGB[] = [[32, 32, 36], [196, 60, 40], [224, 168, 40], [54, 110, 84], [222, 220, 210], [110, 64, 120]], PLAID: RGB[] = [[150, 36, 32], [40, 78, 62], [52, 62, 104], [142, 92, 40], [112, 40, 60], [70, 70, 72]], HOOD: RGB[] = [[196, 74, 60], [226, 176, 70], [120, 128, 140], [44, 86, 74], [92, 72, 128]], BRIGHT: RGB[] = [[226, 84, 138], [72, 186, 190], [236, 196, 70], [150, 104, 190], [240, 240, 236], [226, 100, 60]], COAT: RGB[] = [[92, 70, 92], [72, 82, 70], [120, 84, 64], [64, 70, 92], [106, 40, 50], [128, 118, 102]]

/** Cross-sections up the body: [height, half width, half depth, squareness, how far forward]. */
const tall = (rows: number[][], S = 14) => loft(rows.map(([z, w, d, q = 2.3, y = 0]) => [z, -y, w, d, q]), S).rotateX(Math.PI / 2)

export class Figure extends Builder {
  private from = 0
  /** Everything added since the last call moves with this joint. */
  joint(k: number) { for (; this.from < this.v.length; this.from++) this.v[this.from][11] = k / 16; return this }
  cloth(rows: number[][], c: RGB, S = 14) { return this.add(tall(rows, S), c, CLOTH) as this }
}

function face(b: Figure, skin: RGB, hair: RGB, o: { brows?: RGB; moustache?: boolean } = {}) {
  b.tube([0, 0, -0.06], [0, 0.008, 0.06], 0.052, 0.05, skin, CLOTH, 10, false).ball([0, 0.012, 0.145], [0.077, 0.094, 0.108], skin, CLOTH, 14).ball([0, 0.046, 0.076], [0.052, 0.056, 0.044], skin, CLOTH, 10)
  b.ball([0, 0.112, 0.128], [0.014, 0.019, 0.02], skin, CLOTH, 6).ball([0, 0.098, 0.08], [0.021, 0.008, 0.006], skin.map(c => c * 0.72), CLOTH, 6)
  for (const s of [-1, 1]) { b.ball([s * 0.078, 0.004, 0.135], [0.012, 0.02, 0.028], skin, CLOTH, 6).ball([s * 0.03, 0.097, 0.151], [0.0085, 0.006, 0.009], [34, 28, 26], CLOTH, 6); b.box([s * 0.031, 0.1, 0.174], [0.019, 0.005, 0.0045], o.brows ?? hair, CLOTH) }
  if (o.moustache) b.ball([0, 0.106, 0.094], [0.036, 0.012, 0.011], hair, CLOTH, 8)
}
const crown = (b: Figure, c: RGB, k = 1) => b.ball([0, -0.002, 0.181], [0.084 * k, 0.102 * k, 0.086 * k], c, CLOTH, 12).ball([0, -0.03, 0.135], [0.081 * k, 0.074 * k, 0.08 * k], c, CLOTH, 10)
/** Half-length hair: strands from the crown past the jaw, the face stays free. */
function strands(b: Figure, c: RGB, length: number, seed: number) { const r = rng(seed); for (let k = 0; k < 15; k++) { const a = -0.62 + (k / 14) * (Math.PI + 1.24) + Math.PI, x = Math.cos(a) * 0.082, y = Math.sin(a) * 0.088 - 0.008; b.tube([x * 0.9, y * 0.9, 0.205], [x * (1.05 + 0.15 * r()), y * (1.05 + 0.2 * r()), 0.2 - length * (0.85 + 0.3 * r())], 0.026, 0.013, c.map(q => q * (0.85 + 0.3 * r())), CLOTH, 6) } }
function cap(b: Figure, c: RGB, back: boolean) { const s = back ? -1 : 1; b.add(new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, 0, 1.5).rotateX(Math.PI / 2).scale(0.092, 0.11, 0.082).translate(0, 0.0, 0.19), c, CLOTH).box([0, s * 0.145, 0.197], [0.064, 0.05, 0.006], c.map(q => q * 0.8), CLOTH) }
function bucket(b: Figure, c: RGB) { b.cloth([[0.185, 0.09, 0.106], [0.272, 0.076, 0.084]], c, 12).cloth([[0.168, 0.135, 0.15, 2], [0.2, 0.09, 0.106, 2]], c.map(q => q * 0.9), 12) }

function legs(b: Figure, c: RGB, shoe: RGB, o: { wide?: number; bare?: RGB; sock?: RGB; stripes?: boolean } = {}) {
  const w = o.wide ?? 1
  for (const [s, k] of [[-1, 4], [1, 6]]) {
    b.tube([0, 0, 0.03], [0, 0, -KNEE], 0.088 * w, 0.07 * w, c, CLOTH, 10); if (o.stripes) for (let q = 0; q < 4; q++) b.box([s * (0.082 * w), -0.024 + q * 0.016, -KNEE / 2], [0.006, 0.004, KNEE / 2], WHITE, CLOTH); b.joint(k)
    b.ball([0, 0, 0], [0.069 * w, 0.069 * w, 0.069 * w], o.bare ?? c, CLOTH, 8).tube([0, 0, 0], [0, 0, -0.39], (o.bare ? 0.054 : 0.068 * w), (o.bare ? 0.042 : 0.066 * w * w), o.bare ?? c, CLOTH, 10); if (o.sock) b.tube([0, 0, -0.24], [0, 0, -0.4], 0.052, 0.046, o.sock, CLOTH, 10); if (o.stripes) for (let q = 0; q < 4; q++) b.box([s * 0.07 * w, -0.02 + q * 0.014, -0.19], [0.006, 0.0035, 0.18], WHITE, CLOTH)
    b.box([0, 0.045, -0.425], [0.044, 0.125, 0.032], shoe, CLOTH, 0.85).box([0, 0.045, -0.463], [0.048, 0.13, 0.012], [236, 236, 232], CLOTH).joint(k + 1)
  }
}
function arms(b: Figure, c: RGB, skin: RGB, o: { short?: boolean; wide?: number; stripes?: boolean; bag?: boolean } = {}) {
  const w = o.wide ?? 1
  for (const [s, k] of [[-1, 2], [1, 3]]) {
    const el = [...ARM(s as 1 | -1).upper], hand = [-s * 0.005, 0.075, -0.25]   // the forearm has its origin in the elbow
    b.ball([0, 0, 0], [0.07 * w, 0.072 * w, 0.07 * w], c, CLOTH, 8).tube([0, 0, 0], o.short ? el.map(q => q * 0.7) : el, 0.067 * w, 0.058 * w, c, CLOTH, 8)
    if (o.short) b.tube([0, 0, 0], el, 0.044, 0.038, skin, CLOTH, 8)
    if (o.stripes) for (let q = 0; q < 4; q++) b.tube([s * 0.064, -0.024 + q * 0.016, -0.02], [s * 0.094, -0.024 + q * 0.016, -0.27], 0.005, 0.005, WHITE, CLOTH, 4)
    b.joint(k).ball([0, 0, 0], [0.05, 0.05, 0.05], o.short ? skin : c, CLOTH, 8).tube([0, 0, 0], hand, o.short ? 0.038 : 0.055 * w, o.short ? 0.03 : 0.047 * w, o.short ? skin : c, CLOTH, 8).ball([hand[0], hand[1] + 0.008, hand[2] - 0.035], [0.032, 0.036, 0.05], skin, CLOTH, 8)
    if (o.bag && s > 0) b.box([hand[0] + 0.01, hand[1], hand[2] - 0.24], [0.035, 0.15, 0.13], [188, 40, 52], CLOTH, 0.9).tube([hand[0] + 0.01, hand[1] - 0.07, hand[2] - 0.12], [hand[0] + 0.01, hand[1], hand[2] - 0.05], 0.007, 0.007, [188, 40, 52], CLOTH, 4).tube([hand[0] + 0.01, hand[1] + 0.07, hand[2] - 0.12], [hand[0] + 0.01, hand[1], hand[2] - 0.05], 0.007, 0.007, [188, 40, 52], CLOTH, 4)
    b.joint(k + 6)
  }
}

export const BODY: Record<Kind, (b: Figure, q: Look) => void> = {
  tracksuit(b, q) {
    const c = TRACK[q.top]; b.cloth([[-0.04, 0.17, 0.12], [0.02, 0.186, 0.132], [0.3, 0.205, 0.135], [0.46, 0.2, 0.115], [0.56, 0.08, 0.07]], c).box([0, 0.136, 0.2], [0.006, 0.003, 0.2], WHITE, CLOTH).joint(0)
    face(b, SKIN[q.skin], HAIR[q.hair]); if (q.hat < 3) cap(b, TRACK[(q.top + q.hat + 1) % 6], false); else crown(b, HAIR[q.hair], 0.97); b.joint(1); arms(b, c, SKIN[q.skin], { wide: 1.1, stripes: true }); legs(b, c, WHITE, { wide: 1.08, stripes: true })
  },
  skater(b, q) {
    const c = TEE[q.top]; b.cloth([[-0.14, 0.222, 0.162], [0.1, 0.2, 0.14], [0.32, 0.208, 0.132], [0.46, 0.2, 0.112], [0.54, 0.075, 0.065]], c).box([0, 0.14, 0.26], [0.075, 0.004, 0.06], c.map(v => v > 120 ? 40 : 225), CLOTH).joint(0)
    face(b, SKIN[q.skin], HAIR[q.hair === 4 ? 1 : q.hair]); crown(b, HAIR[q.hair === 4 ? 1 : q.hair]); if (q.hat < 2) cap(b, TEE[(q.top + 2) % 6], true); else if (q.hat === 2) bucket(b, TEE[(q.top + 3) % 6]); else strands(b, HAIR[q.hair === 4 ? 1 : q.hair], 0.1, q.hair); b.joint(1); arms(b, c, SKIN[q.skin], { short: true, wide: 1.25 }); legs(b, JEANS[q.legs], [40, 40, 44], { wide: 1.35 })
  },
  gran(b, q) {
    const c = COAT[q.top]; b.cloth([[-0.56, 0.23, 0.19], [-0.2, 0.22, 0.18], [0.08, 0.205, 0.16], [0.3, 0.215, 0.16], [0.46, 0.19, 0.12], [0.54, 0.08, 0.07]], c).joint(0)
    const k = BRIGHT[(q.hat + q.top) % 6].map(v => v * 0.75); face(b, SKIN[q.skin], [168, 164, 160]); b.ball([0, -0.006, 0.178], [0.092, 0.112, 0.096], k, CLOTH, 12).ball([0, -0.034, 0.13], [0.094, 0.088, 0.096], k, CLOTH, 10).ball([0, -0.065, 0.07], [0.07, 0.05, 0.075], k, CLOTH, 8).box([0, 0.072, 0.024], [0.03, 0.014, 0.014], k, CLOTH).joint(1)
    arms(b, c, SKIN[q.skin], { wide: 1.12, bag: true }); legs(b, [150, 120, 100], [52, 40, 36], { wide: 0.8 })
  },
  dad(b, q) {
    const c = COAT[q.top]; b.cloth([[-0.06, 0.18, 0.14], [0.06, 0.2, 0.19, 2.2, 0.035], [0.18, 0.205, 0.205, 2.2, 0.045], [0.34, 0.205, 0.155, 2.3, 0.01], [0.46, 0.195, 0.115], [0.55, 0.08, 0.07]], c).joint(0)
    face(b, SKIN[q.skin], HAIR[q.hair], { moustache: true }); if (q.hat < 2) b.ball([0, -0.04, 0.135], [0.083, 0.075, 0.07], HAIR[q.hair], CLOTH, 10); else crown(b, HAIR[q.hair], 0.98); b.joint(1)
    arms(b, WHITE, SKIN[q.skin], { short: true, wide: 1.1 }); legs(b, JEANS[4], [96, 66, 44], { wide: 1.08, bare: SKIN[q.skin], sock: WHITE })   // shorts, socks and sandals
  },
  grunge(b, q) {
    const c = PLAID[q.top]; b.cloth([[-0.12, 0.178, 0.125], [0.2, 0.182, 0.128], [0.46, 0.17, 0.108], [0.54, 0.075, 0.065]], BLACK)
    const rows = [[-0.2, 0.208, 0.142], [0.1, 0.198, 0.14], [0.32, 0.206, 0.136], [0.46, 0.2, 0.116], [0.53, 0.1, 0.08]]; for (const s of [-1, 1]) { const g = tall(rows, 16), p = g.getAttribute('position'); for (let k = 0; k < p.count; k++) if (p.getY(k) > 0.02 && p.getX(k) * s < 0.085) p.setXYZ(k, s * 0.085, Math.max(p.getY(k), 0.11), p.getZ(k)); else if (p.getX(k) * s < 0) p.setX(k, 0); g.computeVertexNormals(); b.add(g, c, CLOTH) }
    for (const z of [-0.12, 0, 0.12, 0.24, 0.36]) b.cloth([[z - 0.012, 0.209, 0.146], [z + 0.012, 0.209, 0.146]], c.map(v => v * 0.45), 16); b.box([0, 0.16, 0.16], [0.084, 0.03, 0.34], BLACK, CLOTH).joint(0)
    face(b, SKIN[q.skin], HAIR[q.hair === 4 ? 1 : q.hair]); crown(b, HAIR[q.hair === 4 ? 1 : q.hair], 1.02); strands(b, HAIR[q.hair === 4 ? 1 : q.hair], 0.24, q.hair + 3); b.joint(1); arms(b, c, SKIN[q.skin], { wide: 1.08 }); legs(b, JEANS[q.legs % 3], [70, 48, 34], { wide: 1.12 })
  },
  hoodie(b, q) {
    const c = HOOD[q.top], h = HAIR[q.hair === 4 ? 1 : q.hair]; b.cloth([[-0.12, 0.196, 0.145], [-0.06, 0.188, 0.14], [0.14, 0.188, 0.14], [0.34, 0.2, 0.134], [0.46, 0.19, 0.112], [0.55, 0.085, 0.08]], c).box([0, 0.142, 0.04], [0.11, 0.012, 0.06], c.map(v => v * 0.88), CLOTH, 0.8)
    b.ball([0, -0.085, 0.5], [0.125, 0.085, 0.075], c.map(v => v * 0.92), CLOTH, 10); for (const s of [-1, 1]) b.tube([s * 0.035, 0.096, 0.5], [s * 0.04, 0.143, 0.34], 0.004, 0.004, WHITE, CLOTH, 5); b.joint(0)
    face(b, SKIN[q.skin], h); crown(b, h, 1.03); if (q.hat < 1) strands(b, h, 0.32, q.hair + 9); else if (q.hat < 2) b.tube([0, -0.1, 0.2], [0, -0.17, 0.02], 0.034, 0.014, h, CLOTH, 8); else cap(b, HOOD[(q.top + 2) % 5], true); b.joint(1)
    arms(b, c, SKIN[q.skin], { wide: 1.12 }); legs(b, JEANS[q.legs], WHITE, { wide: 1.02 })
  },
  football(b, q) {
    const c = q.top % 2 ? [200, 34, 40] : WHITE, o = q.top % 2 ? WHITE : [200, 34, 40]; b.cloth([[-0.1, 0.208, 0.146], [0.3, 0.202, 0.132], [0.46, 0.196, 0.112], [0.54, 0.075, 0.065]], c).box([0, -0.13, 0.28], [0.045, 0.008, 0.075], o, CLOTH).box([0, 0.134, 0.3], [0.14, 0.004, 0.018], o, CLOTH).joint(0)
    face(b, SKIN[q.skin], HAIR[q.hair === 4 ? 1 : q.hair]); crown(b, HAIR[q.hair === 4 ? 1 : q.hair], q.hat < 2 ? 0.975 : 1.04); b.joint(1); arms(b, c, SKIN[q.skin], { short: true, wide: 1.12 }); legs(b, o, BLACK, { wide: 1.15, bare: SKIN[q.skin], sock: c })
  },
  girl(b, q) {
    const c = BRIGHT[q.top]; b.cloth([[-0.05, 0.15, 0.112], [0.08, 0.125, 0.095], [0.16, 0.13, 0.1]], SKIN[q.skin]).cloth([[0.14, 0.14, 0.108], [0.3, 0.162, 0.128], [0.45, 0.155, 0.098], [0.53, 0.066, 0.058]], c).cloth([[-0.08, 0.162, 0.122], [0.0, 0.15, 0.115]], JEANS[q.legs]).joint(0)
    face(b, SKIN[q.skin], HAIR[q.hair === 4 ? 1 : q.hair]); crown(b, HAIR[q.hair === 4 ? 1 : q.hair], 1.03); if (q.hat < 2) b.tube([0, -0.1, 0.2], [0, -0.17, 0.02], 0.034, 0.014, HAIR[q.hair === 4 ? 1 : q.hair], CLOTH, 8); else strands(b, HAIR[q.hair === 4 ? 1 : q.hair], 0.3, q.hair + 9); b.tube([0, 0, 0.0], [0, 0, 0.012], 0.056, 0.056, BLACK, CLOTH, 12, false).joint(1)
    arms(b, c, SKIN[q.skin], { short: true, wide: 0.82 }); legs(b, JEANS[q.legs], WHITE, { wide: 1.0 })
  },
}

/** The one by the cross: hood up, half-length dark hair falling out of it, black jeans, pale. */
export function darkFigure(b = new Figure()) {
  const H = [17, 17, 20], pale = [214, 204, 200], hair = [26, 20, 19]
  b.cloth([[-0.1, 0.186, 0.135], [-0.04, 0.176, 0.125], [0.1, 0.19, 0.136], [0.32, 0.206, 0.134], [0.46, 0.196, 0.114], [0.54, 0.09, 0.08]], H).box([0, 0.14, 0.02], [0.11, 0.012, 0.06], [12, 12, 14], CLOTH, 0.8)
  for (const s of [-1, 1]) b.tube([s * 0.035, 0.1, 0.5], [s * 0.04, 0.142, 0.34], 0.004, 0.004, [60, 60, 64], CLOTH, 5); b.joint(0)
  face(b, pale, hair)
  for (const s of [-1, 1]) { b.ball([s * 0.03, 0.1005, 0.151], [0.006, 0.005, 0.0065], [255, 26, 10], [10, 1, 0, 0], 6); for (let k = 0; k < 5; k++) b.tube([s * (0.03 + k * 0.011), 0.088 - k * 0.012, 0.232 - k * 0.006], [s * (0.062 + k * 0.007), 0.096 - k * 0.018, 0.02 + 0.012 * k], 0.013, 0.009, hair, CLOTH, 6) }
  const hood = new THREE.SphereGeometry(1, 18, 14, Math.PI * 1.5 + 0.78, Math.PI * 2 - 1.56).rotateX(Math.PI / 2).scale(0.112, 0.132, 0.142).translate(0, -0.006, 0.142); b.add(hood, H, CLOTH).add(new THREE.SphereGeometry(1, 16, 8, 0, 6.2832, 0, 1.02).rotateX(Math.PI / 2).rotateX(-0.22).scale(0.113, 0.134, 0.143).translate(0, -0.002, 0.143), H, CLOTH).cloth([[-0.05, 0.11, 0.1], [0.03, 0.098, 0.1, 2.2, -0.012]], H).joint(1)
  arms(b, H, pale, { wide: 0.96 }); legs(b, [16, 16, 19], [22, 22, 24], { wide: 0.9 }); return b
}

type Pose = { state: Person['state'] | 'dark' | 'aim'; t: number; phase: number; stride: number; squat: boolean; look: number; timer: number }
const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }

export class Puppet {
  readonly group = new THREE.Group(); readonly shadow: THREE.Mesh
  private bones = Array.from({ length: BONES }, () => new THREE.Matrix4()); private a = new Float32Array(16); private down = 0
  private r = new THREE.Matrix4(); private e = new THREE.Euler()
  constructor(g: THREE.BufferGeometry, shared: Uniforms, signs: THREE.IUniform, scale: [number, number]) {
    const u = { value: this.bones }; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0.9), 1.5)
    const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: PROPS, uniforms: { ...shared, signs, bones: u }, side: THREE.DoubleSide })); this.group.add(m); this.group.scale.set(scale[0], scale[0], scale[1])
    this.shadow = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DEPTH_VS, fragmentShader: DEPTH_FS, uniforms: { bones: u }, side: THREE.DoubleSide })); this.shadow.matrixAutoUpdate = false
  }
  private set(k: number, parent: number, x: number, y: number, z: number, rx: number, ry = 0, rz = 0) { const m = this.bones[k]; this.r.makeRotationFromEuler(this.e.set(rx, ry, rz)).setPosition(x, y, z); parent < 0 ? m.copy(this.r) : m.multiplyMatrices(this.bones[parent], this.r) }

  pose(p: Pose, dt: number) {
    // a: smoothed joint angles, so that every change of state flows
    const a = this.a, s = Math.sin(p.phase), c = Math.cos(p.phase), k = p.stride, want = (i: number, v: number, tc = 0.09) => { a[i] += (v - a[i]) * (1 - Math.exp(-dt / tc)) }, squat = p.squat && p.state === 'stand' ? 1 : 0, sway = Math.sin(p.t * 1.7 + p.phase) * 0.03
    const leap = p.state === 'dodge' ? 1 : 0, mad = p.state === 'angry' ? 1 : 0, fall = p.state === 'down' ? 1 : 0, flail = Math.sin(p.t * 17), aim = p.state === 'aim'
    want(0, HIP - squat * 0.5 - Math.abs(s) * 0.025 * k - leap * 0.12); want(1, squat * -0.42 - 0.04 * k - leap * 0.35 + mad * -0.06 + sway * 0.3); want(2, p.look, 0.25)
    want(3, squat ? 0.95 : leap ? 2.5 : fall ? 1.2 + flail * 0.2 : -s * 0.55 * k + sway); want(4, aim ? 1.52 : squat ? 0.95 : leap ? 2.2 : fall ? 1.5 - flail * 0.2 : mad ? 2.55 + Math.sin(p.t * 13) * 0.28 : s * 0.55 * k - sway, 0.06)
    want(5, squat ? 2.0 : leap ? 0.9 : fall ? 0.5 : s * 0.52 * k); want(6, squat ? -2.35 : leap ? -0.9 : fall ? -0.4 : -Math.max(0, c) * 0.85 * k); want(7, squat ? 1.9 : leap ? -0.5 : fall ? 0.2 : -s * 0.52 * k); want(8, aim ? 0 : squat ? -2.3 : leap ? -0.7 : fall ? -0.2 : -Math.max(0, -c) * 0.85 * k)
    want(9, leap * 0.5 + fall * 0.5 + (p.state === 'dark' ? -0.02 : 0.06)); want(10, squat ? 0.32 : fall * 0.2)
    this.down += (fall ? 1 : -1) * dt / (fall ? 0.28 : 0.7); this.down = Math.min(1, Math.max(0, this.down)); const d = ease(this.down)
    this.set(0, -1, 0, 0, a[0] * (1 - d) + 0.16 * d, a[1] + d * 1.5); this.set(1, 0, 0, 0, 0.56, -a[1] * 0.8 - d * 0.25, 0, a[2])
    this.set(2, 0, -0.2, 0, SHOULDER, a[3], a[9], 0); this.set(3, 0, 0.2, 0, SHOULDER, a[4], -a[9], 0)
    this.set(4, 0, -0.095, 0, 0, a[5] - a[1], a[10], 0); this.set(5, 4, 0, 0, -KNEE, a[6]); this.set(6, 0, 0.095, 0, 0, a[7] - a[1], -a[10], 0); this.set(7, 6, 0, 0, -KNEE, a[8])
    this.bend(0, 0); this.done()
  }
  /** Where joint `k` is, in the frame of the figure (before its own place and size). */
  bone(k: number) { return this.bones[k] }
  private bend(l: number, r: number) { for (const [k, s, e] of [[8, -1, l], [9, 1, r]] as const) this.set(k, k - 6, ...ARM(s).upper, e) }
  private done() {
    this.group.updateMatrixWorld(); this.shadow.matrix.copy(this.group.matrixWorld); this.shadow.matrixWorldNeedsUpdate = true
  }

  private up = new THREE.Matrix4(); private fore = new THREE.Matrix4(); private shoulder = new THREE.Vector3()
  /** Sitting by the fire, `seat` metres above the ground. `hands` turns the place of the head into what the hands hold: prop, left palm, right palm, in the frame of the body. */
  sit(o: { seat: number; lean: number; turn: number; nod: number; knees: number; apart: number }, hands: (head: THREE.Matrix4, prop: THREE.Matrix4, left: THREE.Vector3, right: THREE.Vector3) => void) {
    const B = this.bones; this.set(0, -1, 0, 0, o.seat + 0.09, -o.lean)
    const head = this.r.makeRotationFromEuler(this.e.set(o.lean * 0.6 + o.nod, 0, o.turn)).setPosition(0, 0, 0.56); B[1].multiplyMatrices(B[0], head); hands(head, B[10], this.left, this.right); B[10].premultiply(B[0])
    for (const [k, s, to] of [[2, -1, this.left], [3, 1, this.right]] as const) { reach(this.up, this.fore, this.shoulder.set(s * 0.2, 0, SHOULDER), to, s); B[k].multiplyMatrices(B[0], this.up); B[k + 6].multiplyMatrices(B[0], this.fore) }
    for (const [k, s] of [[4, -1], [6, 1]] as const) { this.set(k, 0, s * 0.095, 0, 0, 1.5 + o.lean, 0, -s * o.apart); this.set(k + 1, k, 0, 0, -KNEE, -1.45 + s * o.knees) }
    this.done()
  }
  private left = new THREE.Vector3(); private right = new THREE.Vector3()
}

/** Draws the villagers; those further than 170 m or without a shadow on screen are skipped. */
export function peopleModels(list: Person[], shared: Uniforms, signs: THREE.IUniform) {
  const group = new THREE.Group(), shadow = new THREE.Group(), all = list.map(q => { const b = new Figure(); BODY[q.look.kind](b, q.look); const p = new Puppet(b.build(), shared, signs, [q.look.wide, q.look.height]); group.add(p.group); shadow.add(p.shadow); return p })
  return {
    group, shadow,
    draw(bike: { x: number; y: number }, t: number, dt: number) {
      list.forEach((q, k) => {
        const p = all[k], d = Math.hypot(q.x - bike.x, q.y - bike.y); p.group.visible = d < 170; p.shadow.visible = d < 70; if (!p.group.visible) return
        q.phase += q.speed * dt * 4.1 / q.look.height; p.group.position.set(q.x, q.y, q.z); p.group.rotation.z = q.heading
        let look = Math.atan2(-(bike.x - q.x), bike.y - q.y) - q.heading; look = Math.atan2(Math.sin(look), Math.cos(look)); p.pose({ state: q.state, t, phase: q.phase, stride: Math.min(1, q.speed / 1.1) * (q.look.kind === 'gran' ? 0.45 : 1), squat: q.look.squats, look: d < 22 && Math.abs(look) < 1.9 ? Math.max(-1.1, Math.min(1.1, look)) : 0, timer: q.timer }, dt)
      })
    },
  }
}
export function darkModel(shared: Uniforms, signs: THREE.IUniform) { return new Puppet(darkFigure().build(), shared, signs, [0.97, 1.04]) }
