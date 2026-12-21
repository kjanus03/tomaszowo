/** Full-screen pass: cover art on the landing screen, edges rushing past at speed, a jolt on a hit. Skipped when nothing is going on. */
import * as THREE from 'three'

const NEAR = 0.3, FAR = 3500
const FS = `#define NEAR ${NEAR.toFixed(2)}
#define FAR ${FAR.toFixed(1)}
precision highp float; uniform sampler2D tex; uniform vec2 mid; uniform float blur, flash, aspect, dark, time, style; uniform sampler2D depth; in vec2 uv; out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float far(vec2 p){float z=texture(depth,p).r*2.-1.; return 2.*NEAR*FAR/(FAR+NEAR-z*(FAR-NEAR));}
float grey(vec3 c){return dot(c,vec3(.3,.59,.11));}
// Painted look: flat patches, five tones, warm gradient, ink where depth or tone jumps, dots in the shade.
vec3 art(vec3 plain){vec2 px=1./vec2(textureSize(tex,0)); float k=max(1.,1./px.y/900.); px*=k; vec3 best=plain; float low=1e9;
 for(int q=0;q<4;q++){vec2 s=vec2(q<2?1.:-1.,q%2==0?1.:-1.)*px*1.35; vec3 m=vec3(0.),v=vec3(0.); for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 t=texture(tex,uv+s*vec2(i,j)).rgb; m+=t; v+=t*t;} m/=9.; v=v/9.-m*m; float a=v.r+v.g+v.b; if(a<low){low=a; best=m;}}
 float y=pow(grey(best),.8),b=y*5.5+.15,t=(floor(b)+smoothstep(.38,.62,fract(b)))/5.5; vec3 c=best/max(grey(best),.03)*t; c=max(mix(vec3(t),c,1.55),0.);
 vec3 g=t<.4?mix(vec3(.10,.04,.20),vec3(.72,.17,.36),t/.4):t<.72?mix(vec3(.72,.17,.36),vec3(1.,.55,.22),(t-.4)/.32):mix(vec3(1.,.55,.22),vec3(1.,.93,.66),(t-.72)/.28); c=mix(c,g,.46);
 vec2 h2=mat2(.707,.707,-.707,.707)*gl_FragCoord.xy/(6.5*k); c*=1.-.3*smoothstep(.42,.34,length(fract(h2)-.5))*(1.-smoothstep(.18,.42,t));
 float d=far(uv); if(d>600.){float u=clamp(uv.y+(y-.6)*.35,0.,1.); u=floor(u*7.+.5)/7.; c=mix(mix(vec3(1.,.86,.42),vec3(1.,.50,.24),smoothstep(.45,.68,u)),mix(vec3(.84,.22,.40),vec3(.34,.12,.44),smoothstep(.8,1.,u)),smoothstep(.62,.88,u));}
 float e=0.,l=0.; vec2 w=px*1.15; for(int i=0;i<2;i++){vec2 s=i==0?vec2(w.x,0.):vec2(0.,w.y); e=max(e,abs(far(uv+s)+far(uv-s)-2.*d)/d); l=max(l,abs(grey(texture(tex,uv+s).rgb)-grey(texture(tex,uv-s).rgb)));}
 float ink=max(smoothstep(.035,.1,e)*smoothstep(170.,25.,d),smoothstep(.2,.42,l)*.75*smoothstep(120.,15.,d)); return mix(c,vec3(.07,.035,.1),ink);}
void main(){vec2 d=uv-mid; float e=smoothstep(.16,.85,length(d*vec2(aspect,1.))); float s=blur*e*.14+flash*.018; vec3 c=vec3(0.); float j=h(gl_FragCoord.xy);
 for(int i=0;i<10;i++)c+=texture(tex,uv-d*s*(float(i)+j)/10.).rgb; c/=10.;
 if(flash>.02){vec2 k=d*flash*.02; c.r=mix(c.r,texture(tex,uv-k).r,.7); c.b=mix(c.b,texture(tex,uv+k).b,.7); c*=1.+flash*.16;}
 c*=1.-blur*.28*e*e;
 if(style>.003){float k=clamp(style*1.7-.7*length(d),0.,1.); c=mix(c,art(c),smoothstep(0.,1.,k));}
 if(dark>.01){float y=dot(c,vec3(.3,.59,.11)),b=.5+.5*sin(time*5.2)*sin(time*2.1),v=smoothstep(.15,.95,length((uv-.5)*vec2(1.25,1.15))+.06*b); c=mix(c,vec3(y*1.02,y*.86,y*.84),dark*.72*(1.-smoothstep(.2,.5,c.r-max(c.g,c.b)))); c=mix(c,c*vec3(.75,.10,.08),dark*v*(.8+.2*b)); c*=1.-dark*(.08+.3*v); c+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*.07*dark;}
 o=vec4(c,1.);}`

export class Post {
  private target = new THREE.WebGLRenderTarget(4, 4, { samples: 4, generateMipmaps: false, depthTexture: new THREE.DepthTexture(4, 4) })
  private u = { tex: { value: null as THREE.Texture | null }, mid: { value: new THREE.Vector2(0.5, 0.5) }, blur: { value: 0 }, flash: { value: 0 }, aspect: { value: 1 }, dark: { value: 0 }, time: { value: 0 }, style: { value: 0 }, depth: { value: null as THREE.Texture | null } }
  private scene = new THREE.Scene(); private flat = new THREE.OrthographicCamera(); private size = new THREE.Vector2(); private v = new THREE.Vector3()

  constructor(private r: THREE.WebGLRenderer) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    const q = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; out vec2 uv; void main(){uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS, uniforms: this.u, depthTest: false, depthWrite: false })); q.frustumCulled = false; this.scene.add(q)
  }

  /** Compiles the full-screen shader ahead of the first frame. */
  compile() { return this.r.compileAsync(this.scene, this.flat) }
  /** `blur` and `flash` 0 to 1; `dir` is the direction of travel, the blur streams out of it; `style` 1 is painted, 0 plain. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, blur: number, flash: number, dir: [number, number], dark = 0, time = 0, style = 0) {
    const r = this.r
    if (blur < 0.02 && flash < 0.02 && dark < 0.02 && style < 0.003) { r.render(scene, camera); return }
    r.getDrawingBufferSize(this.size); if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y)
    this.v.set(camera.position.x + dir[0] * 200, camera.position.y + dir[1] * 200, camera.position.z).project(camera); if (this.v.z < 1) this.u.mid.value.set(THREE.MathUtils.clamp(this.v.x * 0.5 + 0.5, 0.2, 0.8), THREE.MathUtils.clamp(this.v.y * 0.5 + 0.5, 0.3, 0.7))
    this.u.tex.value = this.target.texture; this.u.blur.value = blur; this.u.flash.value = flash; this.u.dark.value = dark; this.u.style.value = style; this.u.depth.value = this.target.depthTexture; this.u.time.value = time; this.u.aspect.value = camera.aspect
    r.setRenderTarget(this.target); r.render(scene, camera); r.setRenderTarget(null); r.render(this.scene, this.flat)
  }
}
