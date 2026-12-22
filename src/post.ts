/** From one HDR picture to the screen: dark corners, glow, sun shafts, an eye that gets used to the light, one tone curve, colours.
 *  On top of that: speed, a jolt, cover art on the landing screen, and the looks of a security camera, binoculars and a bad memory. */
import * as THREE from 'three'
import type { Look } from './look'

const NEAR = 0.3, FAR = 3500, MIPS = 5
const VS = 'in vec3 position; out vec2 uv; void main(){uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}'
const HEAD = `precision highp float; precision highp int; in vec2 uv; out vec4 o;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
`
const DEPTH = `uniform sampler2D depth; uniform vec2 lens;
float far(float z){z=z*2.-1.; return 2.*${NEAR.toFixed(2)}*${FAR.toFixed(1)}/(${(FAR + NEAR).toFixed(2)}-z*${(FAR - NEAR).toFixed(2)});}
vec3 at(vec2 p){float z=far(texture(depth,p).r); return vec3((p*2.-1.)*lens*z,-z);}
`
/** How much of the sky a point sees, from depth alone: eight looks around it on a spiral, turned differently in every pixel. */
const AO = HEAD + DEPTH + `uniform vec2 px; const float R=.85;
void main(){vec3 p=at(uv); float z=-p.z; if(z>90.){o=vec4(1.,z,0.,1.); return;}
 vec3 l=at(uv-vec2(px.x,0.)),r=at(uv+vec2(px.x,0.)),d=at(uv-vec2(0.,px.y)),u=at(uv+vec2(0.,px.y)); vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p; vec3 n=normalize(cross(dx,dy));
 float a=ign(gl_FragCoord.xy)*6.2832,s=0.,k=min(R/(z*lens.y*2.),.11);
 for(int i=0;i<8;i++){float t=(float(i)+.5)/8.,b=a+float(i)*2.4; vec3 v=at(uv+vec2(cos(b)*lens.y/lens.x,sin(b))*t*k)-p; float q=dot(v,v); s+=max(0.,dot(v,n)-.012*z*.1-.015)/(q+.05)*step(q,R*R*2.2);}
 o=vec4(mix(clamp(1.-s*.30,0.,1.),1.,smoothstep(45.,90.,z)),z,0.,1.);}`
const AO_BLUR = HEAD + `uniform sampler2D tex; uniform vec2 px; void main(){vec2 c=texture(tex,uv).rg; float s=0.,w=0.; for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 q=texture(tex,uv+(vec2(i,j)+.5)*px).rg; float k=max(0.,1.-abs(q.y-c.y)/(.08*c.y+.05))+.001; s+=q.x*k; w+=k;} o=vec4(s/w,c.y,0.,1.);}`
/** Glow: the picture made small step by step and added up again, so that light spills without any threshold. */
const DOWN = HEAD + `uniform sampler2D tex; uniform vec2 px; uniform float first; vec3 t(vec2 d){vec3 c=min(texture(tex,uv+d*px).rgb,vec3(40.)); return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}
void main(){o=vec4(t(vec2(0.))*.25+(t(vec2(-1.,-1.))+t(vec2(1.,-1.))+t(vec2(-1.,1.))+t(vec2(1.,1.)))*.125+(t(vec2(-2.,0.))+t(vec2(2.,0.))+t(vec2(0.,-2.))+t(vec2(0.,2.)))*.0625,1.);}`
const UP = HEAD + `uniform sampler2D tex,big; uniform vec2 px; void main(){vec3 c=vec3(0.); for(int i=0;i<8;i++){float a=float(i)*.7854; c+=texture(tex,uv+vec2(cos(a),sin(a))*px*1.4).rgb;} o=vec4(texture(big,uv).rgb+(c/8.*.8+texture(tex,uv).rgb*.2)*1.15,1.);}`
/** Shafts of light: how much open sky lies between a pixel and the sun. */
const RAYS = HEAD + `uniform sampler2D depth; uniform vec2 sun; void main(){vec2 d=(sun-uv)/22.; float s=0.,w=1.,t=0.; vec2 p=uv+d*ign(gl_FragCoord.xy); for(int i=0;i<22;i++){float in1=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.); s+=w*mix(.35,step(.99999,texture(depth,p).r),in1); t+=w; w*=.965; p+=d;} o=vec4(vec3(s/t),1.);}`
const ADAPT = HEAD + `uniform sampler2D tex,was; uniform float k; void main(){float s=0.; for(int i=0;i<4;i++)for(int j=0;j<3;j++){vec3 c=texture(tex,vec2(.14+.24*float(i),.18+.28*float(j))).rgb; s+=log(dot(c,vec3(.25,.65,.1))+.0008);} float l=exp(s/12.),w=texture(was,vec2(.5)).r; o=vec4(w>0.?mix(w,l,k):l,0.,0.,1.);}`
/** By day glow (.028) and shafts are kept low, and a little is taken from the dark: with more there is a milky veil over everything, worst toward the sun.
 *  Measured: the darkest hundredth of the picture lies at 0.07 of full brightness on photographs of the village, at 0.14 with glow .038 and shafts .052, at 0.11 now. */
const GRADE = HEAD + DEPTH + `uniform sampler2D tex,glow,ao,rays,lum; uniform vec2 mid,sun; uniform vec3 beam; uniform float blur,flash,aspect,dark,time,sharp,shade,night,punch,tv,eyes,past,print,pulse; uniform vec2 px;
vec3 curve(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){vec2 q=uv; float mask=1.;
 if(eyes>.01){vec2 e=(uv-.5)*vec2(aspect,1.); float a=length(vec2(abs(e.x)-.30,e.y)); mask=mix(1.,smoothstep(.435,.405,a),eyes); q=.5+(uv-.5)*(1.-.05*eyes*(1.-a*2.));}
 if(tv>.01){vec2 e=q-.5; q+=e*dot(e,e)*.16*tv; q.x+=tv*.0016*sin(q.y*420.+time*50.)*step(.985,h(vec2(floor(time*9.),floor(q.y*26.))))*9.; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.){o=vec4(0.,0.,0.,1.); return;}}
 if(past>.01){q+=past*.012*vec2(sin(q.y*9.+time*2.1),cos(q.x*7.+time*1.7));}
 vec2 d=q-mid; float e=smoothstep(.16,.85,length(d*vec2(aspect,1.))),s=blur*e*.16+flash*.018; vec3 c;
 if(s>.002){c=vec3(0.); float j=ign(gl_FragCoord.xy); for(int i=0;i<10;i++)c+=texture(tex,q-d*s*(float(i)+j)/10.).rgb; c/=10.;}
 else {c=texture(tex,q).rgb; if(sharp>.01){vec3 a=(texture(tex,q+vec2(px.x,0.)).rgb+texture(tex,q-vec2(px.x,0.)).rgb+texture(tex,q+vec2(0.,px.y)).rgb+texture(tex,q-vec2(0.,px.y)).rgb)*.25; vec3 k=(c-a)*sharp; c+=clamp(k,-c*.35,c*.35);}}
 if(flash>.02){vec2 k=d*flash*.022; c.r=mix(c.r,texture(tex,q-k).r,.7); c.b=mix(c.b,texture(tex,q+k).b,.7);}
 if(past>.01){vec2 k=vec2(.013+.007*sin(time*1.3),.005*cos(time*1.9))*past; c=mix(c,(texture(tex,q+k).rgb+texture(tex,q-k).rgb)*.5,.42*past);}
 float a=mix(1.,texture(ao,q).r,shade); c*=mix(vec3(a),vec3(1.),vec3(.10,.05,0.)*(1.-a));
 c=mix(c,texture(glow,q).rgb,mix(.028,.10,night)+pulse*.05);
 c+=beam*texture(rays,q).r*(.35+.65*smoothstep(1.1,.0,length((q-sun)*vec2(aspect,1.))));
 float l=texture(lum,vec2(.5)).r; c*=mix(clamp(pow(.30/max(l,.02),.42),.80,1.26),1.,night);
 c*=1.+flash*.16; c=curve(max(c-.003*(1.-night),0.));
 float y=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(y),c,mix(1.16,1.08,night)+punch*.1);
 c=mix(c,c*c*(3.-2.*c),mix(.30,.12,night)); c*=mix(vec3(.955,.985,1.045),vec3(1.035,1.005,.955),smoothstep(.08,.75,y));
 c*=1.-(.10+.22*blur)*pow(length((uv-.5)*vec2(1.25,1.1)),2.4)*2.2;
 if(dark>.01){float w=dot(c,vec3(.3,.59,.11)),b=.5+.5*sin(time*5.2)*sin(time*2.1),v=smoothstep(.15,.95,length((uv-.5)*vec2(1.25,1.15))+.06*b); c=mix(c,vec3(w*1.02,w*.86,w*.84),dark*.72*(1.-smoothstep(.2,.5,c.r-max(c.g,c.b)))); c=mix(c,c*vec3(.75,.10,.08),v*dark*.62); c+=dark*.05*(h(gl_FragCoord.xy+time)-.5);}
 if(past>.01){float w=dot(c,vec3(.3,.59,.11)); c=mix(c,mix(vec3(w)*vec3(1.12,.94,.74),c,.55),past); c*=1.-past*.85*smoothstep(.30,.80,length((uv-.5)*vec2(1.2,1.05)));}
 if(tv>.01){float w=dot(c,vec3(.3,.59,.11)); w=mix(w,1.-exp(-w*3.2),night*.9); vec3 g=vec3(.62,1.02,.80)*(w*.95+.035); g*=.82+.18*sin(gl_FragCoord.y*1.7)+.10*sin((uv.y+time*.13)*6.2832); g+=(h(gl_FragCoord.xy*.5+fract(time)*61.)-.5)*.16; float bar=smoothstep(.06,0.,abs(fract(uv.y+time*.07)-.5)); g+=bar*.05; g*=1.-.55*dot((uv-.5)*1.5,(uv-.5)*1.5); c=mix(c,g,tv);}
 if(print>.01){float w=1.-exp(-dot(c,vec3(.36,.52,.12))*mix(2.1,3.4,night)); w=mix(w,w*w*(3.-2.*w),.6); w+=(h(gl_FragCoord.xy*.6)-.5)*.10; w*=1.-.42*smoothstep(.35,.95,length((uv-.5)*vec2(1.15,1.05))); c=mix(c,mix(vec3(.055,.050,.045),vec3(1.,.975,.92),clamp(w,0.,1.)),print);}
 c*=mask; c+=(h(gl_FragCoord.xy+fract(time)*17.)-.5)*mix(.018,.03,night); o=vec4(c,1.);}`
/** Painted look: flat patches, five tones, warm gradient, ink where depth or tone jumps, dots in the shade. */
const ART = HEAD + `uniform sampler2D tex,depth; uniform float aspect,style;
float grey(vec3 c){return dot(c,vec3(.3,.59,.11));}
float far(vec2 p){float z=texture(depth,p).r*2.-1.; return 2.*${NEAR.toFixed(2)}*${FAR.toFixed(1)}/(${(FAR + NEAR).toFixed(2)}-z*${(FAR - NEAR).toFixed(2)});}
vec3 art(vec3 plain){vec2 px=1./vec2(textureSize(tex,0)); float k=max(1.,1./px.y/900.); px*=k; vec3 best=plain; float low=1e9;
 for(int q=0;q<4;q++){vec2 s=vec2(q<2?1.:-1.,q%2==0?1.:-1.)*px*1.35; vec3 m=vec3(0.),v=vec3(0.); for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 t=texture(tex,uv+s*vec2(i,j)).rgb; m+=t; v+=t*t;} m/=9.; v=v/9.-m*m; float a=v.r+v.g+v.b; if(a<low){low=a; best=m;}}
 float y=pow(grey(best),.8),b=y*5.5+.15,t=(floor(b)+smoothstep(.38,.62,fract(b)))/5.5; vec3 c=best/max(grey(best),.03)*t; c=max(mix(vec3(t),c,1.55),0.);
 vec3 g=t<.4?mix(vec3(.10,.04,.20),vec3(.72,.17,.36),t/.4):t<.72?mix(vec3(.72,.17,.36),vec3(1.,.55,.22),(t-.4)/.32):mix(vec3(1.,.55,.22),vec3(1.,.93,.66),(t-.72)/.28); c=mix(c,g,.46);
 vec2 h2=mat2(.707,.707,-.707,.707)*gl_FragCoord.xy/(6.5*k); c*=1.-.3*smoothstep(.42,.34,length(fract(h2)-.5))*(1.-smoothstep(.18,.42,t));
 float d=far(uv); if(d>600.){float u=clamp(uv.y+(y-.6)*.35,0.,1.); u=floor(u*7.+.5)/7.; c=mix(mix(vec3(1.,.86,.42),vec3(1.,.50,.24),smoothstep(.45,.68,u)),mix(vec3(.84,.22,.40),vec3(.34,.12,.44),smoothstep(.8,1.,u)),smoothstep(.62,.88,u));}
 float e=0.,l=0.; vec2 w=px*1.15; for(int i=0;i<2;i++){vec2 s=i==0?vec2(w.x,0.):vec2(0.,w.y); e=max(e,abs(far(uv+s)+far(uv-s)-2.*d)/d); l=max(l,abs(grey(texture(tex,uv+s).rgb)-grey(texture(tex,uv-s).rgb)));}
 float ink=max(smoothstep(.035,.1,e)*smoothstep(170.,25.,d),smoothstep(.2,.42,l)*.75*smoothstep(120.,15.,d)); return mix(c,vec3(.07,.035,.1),ink);}
void main(){vec3 c=texture(tex,uv).rgb; vec2 d=uv-.5; float k=clamp(style*1.7-.7*length(d),0.,1.); o=vec4(mix(c,art(c),smoothstep(0.,1.,k)),1.);}`

type U = Record<string, THREE.IUniform>
/** What one frame needs besides the scene. `blur` and `flash` 0 to 1; `dir`: direction of travel, the blur streams out of it; `style`: 1 painted, 0 plain. */
export interface Frame { blur: number; flash: number; dir: [number, number]; dark: number; time: number; dt: number; style: number; sun: THREE.Vector3; light: THREE.Vector3; night: number; look: Look; quality: { ao: boolean; glow: boolean; rays: boolean } }

export class Post {
  private hdr = (samples: number, depth = false) => { const t = new THREE.WebGLRenderTarget(4, 4, { samples, generateMipmaps: false, format: THREE.RGBFormat, type: THREE.HalfFloatType, depthBuffer: depth, ...(depth ? { depthTexture: new THREE.DepthTexture(4, 4) } : {}) }); t.texture.internalFormat = 'R11F_G11F_B10F'; return t }
  private flatTarget = (type: THREE.TextureDataType = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(4, 4, { generateMipmaps: false, depthBuffer: false, type })
  private target = this.hdr(4, true); private small = Array.from({ length: MIPS }, () => this.hdr(0)); private back = Array.from({ length: MIPS - 1 }, () => this.hdr(0))
  private ao = [this.flatTarget(), this.flatTarget()]; private rays = this.flatTarget(THREE.UnsignedByteType); private lum = [this.flatTarget(), this.flatTarget()]; private plain = this.flatTarget(THREE.UnsignedByteType)
  private white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); private black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); private mean = new THREE.DataTexture(new Uint8Array([77, 77, 77, 255]), 1, 1)
  private scene = new THREE.Scene(); private flat = new THREE.OrthographicCamera(); private size = new THREE.Vector2(); private v = new THREE.Vector3(); private tri = new THREE.BufferGeometry(); private turn = 0; private pulse = 0
  private quad: THREE.Mesh; private f: Record<'ao' | 'aoBlur' | 'down' | 'up' | 'rays' | 'adapt' | 'grade' | 'art', THREE.RawShaderMaterial>

  constructor(private r: THREE.WebGLRenderer) {
    this.white.needsUpdate = this.black.needsUpdate = this.mean.needsUpdate = true
    this.tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    const t = () => ({ value: null as THREE.Texture | null }), n = (value = 0) => ({ value }), v2 = () => ({ value: new THREE.Vector2() }), make = (fragmentShader: string, uniforms: U) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false })
    this.f = {
      ao: make(AO, { depth: t(), lens: v2(), px: v2() }), aoBlur: make(AO_BLUR, { tex: t(), px: v2() }), down: make(DOWN, { tex: t(), px: v2(), first: n() }), up: make(UP, { tex: t(), big: t(), px: v2() }),
      rays: make(RAYS, { depth: t(), sun: v2() }), adapt: make(ADAPT, { tex: t(), was: t(), k: n(1) }), art: make(ART, { tex: t(), depth: t(), aspect: n(1), style: n() }),
      grade: make(GRADE, { tex: t(), glow: t(), ao: t(), rays: t(), lum: t(), depth: t(), lens: v2(), mid: v2(), sun: v2(), px: v2(), beam: { value: new THREE.Vector3() }, blur: n(), flash: n(), aspect: n(1), dark: n(), time: n(), sharp: n(), shade: n(), night: n(), punch: n(), tv: n(), eyes: n(), past: n(), print: n(), pulse: n() }),
    }
    this.quad = new THREE.Mesh(this.tri, this.f.grade); this.quad.frustumCulled = false; this.scene.add(this.quad)
  }

  /** Compiles the full-screen shaders ahead of the first frame. */
  async compile() { const s = new THREE.Scene(); for (const m of Object.values(this.f)) { const q = new THREE.Mesh(this.tri, m); q.frustumCulled = false; s.add(q) } await this.r.compileAsync(s, this.flat) }
  /** A short swell of light: something went well. */
  swell(k = 1) { this.pulse = Math.max(this.pulse, k) }

  /** 4, 2 or 0: how many times each edge is looked at. */
  samples(n: number) { if (this.target.samples === n) return; this.target.samples = n; this.target.dispose() }

  private fit(w: number, h: number) {
    if (this.target.width === w && this.target.height === h) return
    this.target.setSize(w, h); this.plain.setSize(w, h); const half = (n: number) => [Math.max(2, Math.ceil(w / 2 ** n)), Math.max(2, Math.ceil(h / 2 ** n))] as const
    this.small.forEach((t, k) => t.setSize(...half(k + 1))); this.back.forEach((t, k) => t.setSize(...half(k + 1))); for (const t of this.ao) t.setSize(...half(1)); this.rays.setSize(...half(2)); for (const t of this.lum) t.setSize(1, 1)
  }
  private pass(m: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null, set: Record<string, unknown>) {
    for (const [k, v] of Object.entries(set)) { const u = m.uniforms[k]; if (Array.isArray(v)) u.value.set(...v); else u.value = v }
    this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.flat)
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, f: Frame) {
    const r = this.r, q = f.quality; r.getDrawingBufferSize(this.size); const w = this.size.x, h = this.size.y; this.fit(w, h); this.pulse *= Math.exp(-f.dt / 0.25)
    r.setRenderTarget(this.target); r.render(scene, camera)
    const depth = this.target.depthTexture, tan = Math.tan(camera.fov * Math.PI / 360), lens = [tan * camera.aspect, tan], F = this.f
    if (q.ao) { this.pass(F.ao, this.ao[0], { depth, lens, px: [2 / w, 2 / h] }); this.pass(F.aoBlur, this.ao[1], { tex: this.ao[0].texture, px: [2 / w, 2 / h] }) }
    let from = this.target; const sizes = this.small
    for (let k = 0; k < (q.glow ? MIPS : 0); k++) { this.pass(F.down, sizes[k], { tex: from.texture, px: [1 / from.width, 1 / from.height], first: k ? 0 : 1 }); from = sizes[k] }
    if (q.glow) {
      const a = this.lum[this.turn], b = this.lum[this.turn ^= 1]; this.pass(F.adapt, b, { tex: sizes[MIPS - 1].texture, was: a.texture, k: 1 - Math.exp(-f.dt / 0.8) })
      let up = sizes[MIPS - 1]; for (let k = MIPS - 2; k >= 0; k--) { this.pass(F.up, this.back[k], { tex: up.texture, big: sizes[k].texture, px: [1 / up.width, 1 / up.height] }); up = this.back[k] }
    }
    // the sun on the screen; behind the camera or far outside there are no shafts
    this.v.copy(f.sun).multiplyScalar(1000).add(camera.position).project(camera); const front = f.sun.dot(camera.getWorldDirection(new THREE.Vector3())), sx = this.v.x * 0.5 + 0.5, sy = this.v.y * 0.5 + 0.5
    const out = Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)), shafts = q.rays && front > 0.1 ? THREE.MathUtils.clamp((1.15 - out) / 0.6, 0, 1) * (1 - f.night) : 0
    if (shafts > 0.01) this.pass(F.rays, this.rays, { depth, sun: [sx, sy] })
    this.v.set(camera.position.x + f.dir[0] * 200, camera.position.y + f.dir[1] * 200, camera.position.z).project(camera); const mid = F.grade.uniforms.mid.value as THREE.Vector2; if (!mid.x) mid.set(0.5, 0.5); if (this.v.z < 1) mid.set(THREE.MathUtils.clamp(this.v.x * 0.5 + 0.5, 0.2, 0.8), THREE.MathUtils.clamp(this.v.y * 0.5 + 0.5, 0.3, 0.7))
    const L = f.look, beam = F.grade.uniforms.beam.value as THREE.Vector3; beam.copy(f.light).multiplyScalar(0.032 * shafts)
    this.pass(F.grade, f.style > 0.003 ? this.plain : null, {
      tex: this.target.texture, glow: q.glow ? this.back[0].texture : this.target.texture, ao: q.ao ? this.ao[1].texture : this.white, rays: shafts > 0.01 ? this.rays.texture : this.black, lum: q.glow ? this.lum[this.turn].texture : this.mean, depth, lens,
      sun: [sx, sy], px: [1 / w, 1 / h], blur: f.blur, flash: f.flash, aspect: camera.aspect, dark: f.dark, time: f.time, sharp: 0.55, shade: q.ao ? 0.9 : 0, night: f.night, punch: f.style, tv: L.tv, eyes: L.eyes, past: L.past, print: L.print, pulse: this.pulse,
    })
    if (f.style > 0.003) this.pass(F.art, null, { tex: this.plain.texture, depth, aspect: camera.aspect, style: f.style })
    r.setRenderTarget(null)
  }
}
