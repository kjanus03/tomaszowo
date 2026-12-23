/** Everybody in the village as they look: bodies, clothes and faces made by `pipeline/people.py` from MakeHuman's CC0 data, on the bones of `rig.ts`. */
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { LoadError, unpack } from './load'
import { BONES, J, type Joint, type Pose, Rig } from './rig'
import { material, type Uniforms } from './scene'
import { LIB } from './shaders'

interface Meta { at?: number; vertices: number; index: number[]; bytes: number[]; joints: number[][] }
/** One person: three meshes over the same vertices, finest first, and where the joints are. */
export interface Flesh { lod: THREE.BufferGeometry[]; joints: number[][]; picture: THREE.Texture }
export type People = Record<string, Flesh>
/** parts of a figure that take a colour of their own */
export const PART = { skin: 0, top: 1, bottom: 2, shoes: 3, hair: 4, extra: 5, eyes: 6 } as const
export type Dye = Partial<Record<keyof typeof PART, number[]>>

const SCALE = 1 / 15000
export async function readPeople(raw: ArrayBuffer, meta: Record<string, Meta>, picture: THREE.Texture): Promise<People> {
  await MeshoptDecoder.ready; const all = new Uint8Array(raw), out: People = {}
  for (const [name, m] of Object.entries(meta)) {
    let at = m.at ?? 0; const take = (k: number) => all.subarray(at, at += m.bytes[k]), n = m.vertices, v = new Uint8Array(n * 24); MeshoptDecoder.decodeVertexBuffer(v, n, 24, take(0))
    const i16 = new Int16Array(v.buffer), u16 = new Uint16Array(v.buffer), i8 = new Int8Array(v.buffer), pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), part = new Uint8Array(n * 4), bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4)
    for (let k = 0; k < n; k++) { const b = k * 24, w = k * 12; for (let c = 0; c < 3; c++) { pos[k * 4 + c] = i16[w + c]; nor[k * 4 + c] = i8[b + 6 + c] } part[k * 4] = v[b + 9]; part[k * 4 + 1] = v[b + 22]; uv[k * 2] = u16[w + 5]; uv[k * 2 + 1] = u16[w + 6]; for (let c = 0; c < 4; c++) { bone[k * 4 + c] = v[b + 14 + c]; weight[k * 4 + c] = v[b + 18 + c] } }
    const shared: [string, THREE.BufferAttribute][] = [['position', new THREE.BufferAttribute(pos, 4)], ['normal', new THREE.BufferAttribute(nor, 4, true)], ['uvs', new THREE.BufferAttribute(uv, 2, true)], ['part', new THREE.BufferAttribute(part, 4)], ['bone', new THREE.BufferAttribute(bone, 4)], ['weight', new THREE.BufferAttribute(weight, 4, true)]]
    const lod = m.index.map((count, k) => { const g = new THREE.BufferGeometry(), idx = new Uint16Array(count), b = new Uint8Array(idx.buffer); MeshoptDecoder.decodeIndexBuffer(b, count, 2, take(k + 1)); for (const [a, q] of shared) g.setAttribute(a, q); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0.9), 1.7); return g })
    out[name] = { lod, joints: m.joints, picture }
  }
  return out
}
/** `file`: domel or cast. */
export async function loadPeople(base: string, file: string): Promise<People> {
  const ok = async (f: string) => { const r = await fetch(base + f).catch(() => null); if (!r?.ok) throw new LoadError(f); return r }
  const [meta, raw, picture] = await Promise.all([ok('people.json').then(r => r.json()), ok(`${file}.bin.gz`).then(r => r.arrayBuffer()).then(b => unpack(new Uint8Array(b))), ok(`${file}.webp`).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))])
  const t = new THREE.Texture(picture); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return readPeople(raw, meta[file], t)
}

const SKINNING = `in vec4 position; in vec4 bone, weight; uniform mat4 bones[${BONES}]; mat4 limb(){return bones[int(bone.x)]*weight.x+bones[int(bone.y)]*weight.y+bones[int(bone.z)]*weight.z+bones[int(bone.w)]*weight.w;}`
const VS = `precision highp float; precision highp int; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; ${SKINNING} in vec4 normal, part; in vec2 uvs; out vec3 wp, wn; out vec2 uv; out float deep; flat out int kind;
void main(){mat4 m=modelMatrix*limb(); vec4 w=m*vec4(position.xyz*${SCALE.toExponential()},1.); wp=w.xyz; wn=mat3(m)*normal.xyz; uv=uvs; deep=part.y/255.; kind=int(part.x+.5); gl_Position=projectionMatrix*viewMatrix*w;}`
/** Skin lets light through where it turns away from the sun, hair shines in a band, eyes are wet, cloth is only cloth.
 *  `SUN`: how much of the sun skin and the rest take by day. With all of it a sunlit face lay at 0.91 of full brightness and a third of it was clipped; a well exposed one is at 0.6 to 0.8. */
const SUN = 'vec2(.52,.66)'
const FS = `${LIB}
uniform sampler2D picture; uniform vec3 dye[8]; uniform float glowing; uniform vec2 phantom; in vec3 wp, wn; in vec2 uv; in float deep; flat in int kind; out vec4 o;
void main(){vec4 t=texture(picture,uv); if(kind==4&&t.a<.34)discard; vec3 n=normalize(wn),v=normalize(wp-camPos); if(dot(n,v)>.12)n=-n; vec3 c=t.rgb*dye[kind]*(kind==0?.74:.84)*mix(vec3(1.),vec3(.085,.028,.024),clamp(deep,0.,1.)); if(kind==0)c=mix(vec3(dot(c,vec3(.34,.56,.10))),c,.84); float sh=shadow(wp,n),nl=dot(n,sunDir),face=max(-dot(n,v),0.),rim=pow(1.-face,4.);
 vec3 lit=kind==0?clamp((nl+vec3(.30,.21,.17))/(1.+vec3(.30,.21,.17)),0.,1.):vec3(kind==4?clamp(nl*.7+.3,0.,1.):max(nl,0.));
 vec3 l=ambCol*(.62+.38*n.z)+sunCol*lit*sh*mix(kind==0?${SUN}.x:${SUN}.y,1.,night)+street(wp.xy+n.xy*.3)*(.75+.25*n.z)+fireAt(wp.xy)*(.10+max(dot(n,normalize(vec3(fire.xy-wp.xy,.35))),0.)*.75)*mix(.6,.62,night); vec3 r=reflect(v,n); float s=max(dot(r,sunDir),0.); vec3 sky=mix(horCol,ambCol,clamp(r.z*1.4,0.,1.)); c*=l;
 if(kind==0)c+=sunCol*sh*(pow(s,18.)*.045+pow(s,70.)*.05)+sky*rim*.10; else if(kind==4)c+=sunCol*sh*pow(max(1.-abs(dot(normalize(sunDir-v),normalize(vec3(n.xy*.25,1.)))),0.),9.)*.10*t.r+sky*rim*.10; else if(kind==6)c+=sunCol*sh*pow(s,240.)*1.6+sky*(.04+.4*rim); else if(kind==3)c+=sunCol*sh*pow(s,40.)*.12+sky*rim*.16; else c+=sky*rim*.07;
 if(kind==6&&glowing>0.&&t.r>.45&&t.g<.35)c+=vec3(1.,.04,.01)*glowing*3.; if(hell.w>.01&&length(wp.xy-hell.xy)<.8)c+=vec3(1.,.045,.012)*hell.w*.55*pow(1.-face,2.5);
 if(phantom.x>0.){float e=pow(1.-face,1.5),low=smoothstep(.10,1.0,wp.z-phantom.y),w=.75+.25*sin(time*7.+wp.z*13.+wp.x*5.); o=vec4(kind==6?vec3(1.6,1.9,2.2)*phantom.x*low:vec3(.30,.50,.86)*(.10+1.05*e)*phantom.x*low*w,.30*phantom.x*low); return;}
 o=vec4(finish(c,wp),1.);}`
const SHADE_VS = `precision highp float; precision highp int; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; ${SKINNING} void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*limb()*vec4(position.xyz*${SCALE.toExponential()},1.);}`
const SHADE_FS = 'precision mediump float; out vec4 o; void main(){o=vec4(1.);}'
const linear = (c: number[]) => new THREE.Vector3(...c.map(q => (q / 255) ** 2.2) as [number, number, number])

/** Somebody. Bones work at once; the flesh may come later. */
export class Human {
  readonly group = new THREE.Group(); readonly shadow = new THREE.Group(); readonly rig = new Rig()
  private mesh: THREE.Mesh | null = null; private shade: THREE.Mesh | null = null; private flesh: Flesh | null = null; private u: Uniforms; private until = 0; private next = 1 + Math.random() * 4; private shut = 0; private clock = 0
  constructor(shared: Uniforms) {
    this.u = { ...shared, bones: { value: this.rig.skin }, picture: { value: null }, dye: { value: Array.from({ length: 8 }, () => new THREE.Vector3(1, 1, 1)) }, glowing: { value: 0 }, phantom: { value: new THREE.Vector2() } }; this.shadow.matrixAutoUpdate = false
  }
  private worn: [Flesh, Dye, number] | null = null
  /** The same person once more. */
  like(o: Human) { return o.worn ? this.dress(...o.worn) : this }
  /** `size`: a little taller or smaller than they were made. */
  dress(f: Flesh | undefined, dye: Dye = {}, size = 1) {
    if (!f) return this; this.flesh = f; this.worn = [f, dye, size]; this.rig.measure(f.joints); this.u.picture.value = f.picture; for (const [k, c] of Object.entries(dye)) (this.u.dye.value as THREE.Vector3[])[PART[k as keyof typeof PART]].copy(linear(c)); this.group.scale.setScalar(size)
    this.mesh = new THREE.Mesh(f.lod[0], material(this.u, VS, FS, {}, { side: THREE.DoubleSide })); this.shade = new THREE.Mesh(f.lod[1], new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SHADE_VS, fragmentShader: SHADE_FS, uniforms: { bones: this.u.bones }, side: THREE.DoubleSide })); this.mesh.matrixAutoUpdate = this.shade.matrixAutoUpdate = false
    this.group.add(this.mesh); this.shadow.add(this.shade); this.done(); return this
  }
  glow(k: number) { this.u.glowing.value = k }
  /** Somebody dead: 0 to 1, how well he can be seen. */
  haunt(k: number) { this.u.phantom.value.set(k, this.group.position.z); const m = this.mesh?.material as THREE.ShaderMaterial | undefined; if (m && !m.transparent) { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.needsUpdate = true; this.mesh!.renderOrder = 7 } }
  /** Fine near the camera, coarse far away. */
  detail(d: number) { if (this.mesh && this.flesh) { const f = this.flesh.lod, k = d < 19 ? 0 : d < 48 ? 1 : 2; this.mesh.geometry = f[k]; this.shade!.geometry = f[k ? 2 : 1] } }
  /** The mouth moves for this long. */
  say(seconds: number) { this.until = this.clock + seconds }
  /** Eyes shut for a moment. */
  wink(seconds: number) { this.shut = 0.08; this.held = seconds }
  private held = 0
  get talking() { return this.clock < this.until }
  /** Blinking, and the mouth while there are words. */
  live(dt: number) {
    this.clock += dt; const r = this.rig; if (this.clock > this.next) { this.shut = 0.16; this.next = this.clock + 1.5 + Math.random() * 4.5 } this.held = Math.max(0, this.held - dt); if (!this.held) this.shut = Math.max(0, this.shut - dt); r.blink = Math.sin(this.shut / 0.16 * Math.PI)
    const t = this.clock, want = t < this.until ? Math.max(0, 0.5 + 0.5 * Math.sin(t * 19) * Math.sin(t * 7.3 + 1) + 0.3 * Math.sin(t * 31)) * Math.min(1, (this.until - t) * 6) : 0; r.mouth += (want - r.mouth) * (1 - Math.exp(-dt / 0.035))
  }
  pose(p: Pose, dt: number) { this.live(dt); this.rig.pose(p, dt); if (this.talking && p.state === 'stand' && !p.squat) this.gesture(); this.done() }
  private to = new THREE.Vector3(); private pole = new THREE.Vector3()
  /** Hands that go with the words. */
  private gesture() { const t = this.clock, k = Math.min(1, (this.until - t) * 3), r = this.rig; for (const s of ['L', 'R'] as const) { const e = s === 'L' ? -1 : 1, a = k * (0.45 + 0.55 * Math.sin(t * 2.3 + e)) * (e > 0 ? 1 : 0.7); if (a < 0.05) continue; r.where(`hand${s}`, this.to).lerp(this.pole.set(e * (0.24 + 0.05 * Math.sin(t * 5.1 + e)), 0.34 + 0.05 * Math.sin(t * 6.3), r.at[J.chest].z - 0.06 + 0.06 * Math.sin(t * 7.7 + e * 2)), a); r.reach('arm', s, this.to, this.pole.set(e * 0.7, -0.8, -0.6)) } }
  /** After any change of the bones. */
  done() { this.rig.finish(); this.group.updateMatrixWorld(); this.shadow.matrix.copy(this.group.matrixWorld); this.shadow.matrixWorldNeedsUpdate = true }
  show(on: boolean, shade = on) { this.group.visible = on; this.shadow.visible = shade }
  private palm = new THREE.Matrix4()
  /** The middle of a palm in the world, for things that are held. At rest the fingers point down. */
  hold(s: 'L' | 'R', out: THREE.Matrix4) { const r = this.rig, h = r.at[J[`hand${s}` as Joint]], f = r.at[J[`fingers${s}` as Joint]]; return out.multiplyMatrices(this.group.matrixWorld, r.m[J[`hand${s}` as Joint]]).multiply(this.palm.makeTranslation((f.x - h.x) * 0.8 - (s === 'R' ? 0.03 : -0.03), (f.y - h.y) * 0.8, (f.z - h.z) * 0.8)) }
}
