/** Rain: over everything near the camera, or a very small one over one person. */
import * as THREE from 'three'
import { material, type Uniforms } from './scene'
import { LIB } from './shaders'

const VS = `precision highp float; precision highp int; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 camPos, mid, size; uniform float time, wrap; in vec3 position, seed; out vec2 q; out vec3 wp;
void main(){float s=.75+.5*fract(seed.x*37.),f=fract(seed.z-time*s*9./size.z); vec3 p; vec2 w=vec2(.9,.4)*wrap*(1.-f)*size.z*.12; if(wrap>.5)p.xy=mod(seed.xy*size.xy+w-camPos.xy,size.xy)-size.xy*.5+camPos.xy; else {float a=seed.x*6.2832,r=sqrt(seed.y)*size.x*.5; p.xy=mid.xy+vec2(cos(a),sin(a))*r;} p.z=mid.z+f*size.z;
 vec3 r=normalize(cross(vec3(0.,0.,1.),camPos-p)); q=position.xy; float l=mix(.16,.62,wrap); wp=p+r*position.x*mix(.0035,.0075,wrap)+vec3(-.06*wrap,-.03*wrap,1.)*position.y*l; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`
const FS = `${LIB}
in vec2 q; in vec3 wp; out vec4 o; uniform float amount; void main(){float a=(1.-abs(q.x))*(1.-q.y)*amount*smoothstep(.8,4.,length(wp-camPos)); vec3 l=ambCol*2.6+sunCol*.25+street(wp.xy)*1.6+vec3(.02,.03,.05); o=vec4(l*a*.40,a*.08);}`

export class Rain {
  readonly mesh: THREE.Mesh; private u; private want = 0
  /** `wide`: metres of the storm; without it a small column over one head */
  constructor(shared: Uniforms, n: number, private wide = true) {
    const g = new THREE.InstancedBufferGeometry(), s = new Float32Array(n * 3); for (let k = 0; k < s.length; k++) s[k] = Math.random(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 3)); g.instanceCount = n
    this.u = { mid: { value: new THREE.Vector3() }, size: { value: wide ? new THREE.Vector3(22, 22, 9) : new THREE.Vector3(0.75, 0.75, 1.9) }, wrap: { value: wide ? 1 : 0 }, amount: { value: 0 } }
    this.mesh = new THREE.Mesh(g, material(shared, VS, FS, this.u, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.visible = false
  }
  set(k: number, now = false) { this.want = k; if (now) this.u.amount.value = k }
  get on() { return this.u.amount.value > 0.01 }
  /** `x, y, z`: the ground under the middle. */
  draw(x: number, y: number, z: number, dt: number) { const a = this.u.amount; a.value += (this.want - a.value) * (1 - Math.exp(-dt / (this.wide ? 0.5 : 0.2))); this.mesh.visible = a.value > 0.01; this.u.mid.value.set(x, y, z) }
}
