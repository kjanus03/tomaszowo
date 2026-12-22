/** Draws particles and skid marks. */
import * as THREE from 'three'
import { type Juice, Particles, Skid } from './juice'
import { material, type Uniforms } from './scene'
import { LIB } from './shaders'

const HEAD = 'precision highp float; precision highp int; uniform mat4 viewMatrix, projectionMatrix;\n'
/** A cloud right in front of the camera is no more than a veil (`near`). */
const DOT_VS = HEAD + `in vec3 position; in vec4 ia, ib; in float age; out vec2 q; out vec3 wp; flat out float kind, t, near;
void main(){kind=ib.w>11.5?2.25:ib.w; t=age; q=position.xy; wp=ia.xyz; vec4 c=viewMatrix*vec4(ia.xyz,1.); float s=ia.w*(kind>.5&&kind<4.5&&kind!=3.?1.+2.6*t:1.); vec2 d=position.xy*s; near=smoothstep(.6,s*3.+2.,-c.z);
 if(kind<.5||kind==3.){vec2 v=(viewMatrix*vec4(ib.xyz,0.)).xy; float l=length(v); vec2 a=l>.01?v/l:vec2(0.,1.); float k=kind<.5?1.+min(l,16.)*.9:1.4; d=(a*position.y*k+vec2(a.y,-a.x)*position.x)*s;}
 c.xy+=d; gl_Position=projectionMatrix*c;}`
const DOT = LIB + `in vec2 q; in vec3 wp; flat in float kind, t, near; out vec4 o;
void main(){float r=length(q); vec3 l=ambCol+sunCol*.35+lamps(wp.xy)*1.2; float g=night>.5?2.1:.6;
 if(kind<.5){float a=max(0.,1.-r)*(1.-t*t); o=vec4(mix(vec3(1.,.15,.006),vec3(1.,.72,.30),a)*a*7.,0.); return;}
 if(kind>10.5){vec2 e=vec2(q.x/max(.18,abs(sin(t*21.+wp.x*3.))),q.y*2.0); if(max(abs(e.x),abs(e.y))>1.)discard; float rim=step(.78,max(abs(e.x),abs(e.y))),m=step(length(e*vec2(1.,.55)),.34); o=vec4(expose(mix(mix(vec3(.16,.26,.11),vec3(.52,.50,.36),rim),vec3(.40,.42,.26),m)*(l*(night>.5?2.2:1.)+.05)),1.)*(1.-smoothstep(.85,1.,t)); return;}
 if(kind>9.5){if(r>1.)discard; o=vec4(expose(mix(vec3(.75,.52,.03),vec3(1.,.86,.30),fract(wp.x*13.3+wp.z*7.1))*(l*(night>.5?1.5:.9)+.10)),1.)*(1.-smoothstep(.75,1.,t)); return;}
 if(kind>8.5){if(r>1.)discard; o=vec4(expose(mix(vec3(.035,.020,.010),vec3(.16,.10,.05),fract(wp.x*17.3+wp.y*9.1))*(l*(night>.5?1.7:.9)+.02)),1.)*(1.-smoothstep(.75,1.,t)); return;}
 if(kind>7.5){float a=max(0.,1.-r); a*=a; o=vec4(mix(vec3(.12,.35,1.),vec3(1.,.30,.02),smoothstep(.0,.35,t))*a*(1.-t)*9.,0.); return;}
 if(kind>6.5){vec2 e=q*vec2(1.,1.9); if(dot(e,e)>1.)discard; float f=.6+.4*sin(t*22.+wp.x*7.); o=vec4(expose(mix(vec3(.05,.13,.015),vec3(.17,.22,.03),fract(wp.y*3.7+wp.x))*(ambCol+sunCol*.45*f)),1.)*(1.-smoothstep(.8,1.,t)); return;}
 if(kind>4.5){float a=max(0.,1.-r); a*=a*(1.-t)*(.6+.4*sin(t*40.+wp.x*9.)); o=vec4((kind>5.5?vec3(.02,1.,.14):vec3(1.,.09,.008))*a*5.,0.); return;}
 if(kind==3.){if(r>1.)discard; o=vec4(vec3(.18,.42,.20)*l*g+1.4*step(.75,fract(t*9.+wp.x*3.)),1.)*(1.-smoothstep(.8,1.,t)); return;}
 float n=texture(noiseTex,q*.11+vec2(wp.x*.13+wp.y*.07,t*.12)).b; float a=smoothstep(1.,.2,r+(.5-n)*1.1)*(1.-t)*min(1.,t*9.+.2)*(kind<1.5?.36:.26)*near*near; if(kind==4.){a*=1.25; o=vec4(vec3(.003,.0004,.0005)*a,a); return;} vec3 c=(kind<1.5?vec3(.40,.34,.25):vec3(.62,.62,.64))*l*g; if(kind>2.1){a*=1.7; c+=vec3(.19,.21,.28)*night;} o=vec4(c*a,a);}`
const MARK_VS = HEAD + 'in vec3 position; in float dark; out float a; out vec3 wp; void main(){a=dark; wp=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}'
const MARK = LIB + 'in float a; in vec3 wp; out vec4 o; void main(){o=vec4(finish(vec3(.004),wp)*a,a);}'

const blend0: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }
/** Draws all of `p` in one go. */
export function makeDots(p: Particles, shared: Uniforms, scene: THREE.Object3D) {
  const N = p.max, blend = blend0
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  const at = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a }, ia = at('ia', 4), ib = at('ib', 4), age = at('age', 1)
  const dots = new THREE.Mesh(g, material(shared, DOT_VS, DOT, {}, blend)); dots.frustumCulled = false; dots.renderOrder = 9; scene.add(dots)

  return () => {
    g.instanceCount = p.alive; dots.visible = p.alive > 0
    for (let k = 0; k < p.alive; k++) { ia.setXYZW(k, p.p[k * 3], p.p[k * 3 + 1], p.p[k * 3 + 2], p.size[k]); ib.setXYZW(k, p.v[k * 3], p.v[k * 3 + 1], p.v[k * 3 + 2], p.kind[k]); age.setX(k, p.age[k] / p.life[k]) }
    if (p.alive) ia.needsUpdate = ib.needsUpdate = age.needsUpdate = true
  }
}
export function makeEffects(juice: Juice, shared: Uniforms, scene: THREE.Scene) {
  const blend = blend0, cloud = makeDots(juice.particles, shared, scene)
  const strips = juice.skids.map(s => {
    const M = Skid.MAX, pos = new THREE.BufferAttribute(new Float32Array(M * 12), 3), dark = new THREE.BufferAttribute(new Float32Array(M * 4), 1), m = new THREE.BufferGeometry(), idx = new Uint16Array(M * 6)
    for (let k = 0; k < M; k++) idx.set([0, 1, 2, 0, 2, 3].map(q => q + k * 4), k * 6)
    m.setIndex(new THREE.BufferAttribute(idx, 1)); m.setAttribute('position', pos); m.setAttribute('dark', dark)
    const marks = new THREE.Mesh(m, material(shared, MARK_VS, MARK, {}, { ...blend, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); marks.frustumCulled = false; marks.renderOrder = 1; scene.add(marks)
    return () => {
      if (!s.dirty) return; s.dirty = false; m.setDrawRange(0, s.length * 6)
      for (let k = 0; k < s.length; k++) {
        const b = k * 6, a = ((k + M - 1) % M) * 6, d = s.data, on = d[b + 5] > 0 && k !== (s.head % M)   // the oldest entry has nothing before it
        const q = on ? a : b; for (const [c, f, e] of [[0, q, -1], [1, q, 1], [2, b, 1], [3, b, -1]]) { pos.setXYZ(k * 4 + c, d[f] + d[f + 3] * e, d[f + 1] + d[f + 4] * e, d[f + 2]); dark.setX(k * 4 + c, on ? (c < 2 ? d[a + 5] || d[b + 5] * 0.3 : d[b + 5]) : 0) }
      }
      pos.needsUpdate = dark.needsUpdate = true
    }
  })

  return () => { cloud(); for (const draw of strips) draw() }
}
