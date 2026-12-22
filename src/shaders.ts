/** GLSL ES 3.00 port of viewer/shaders.py. World frame: x east, y north, z up, metres. */
export const LIB = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec3 sunDir, sunCol, ambCol, horCol, camPos; uniform float night, time; uniform sampler2D lightmap, noiseTex; uniform sampler2DShadow shadowTex; uniform mat4 shMat; uniform float fogD; uniform vec3 headPos, headDir; uniform vec4 hell, fire, alien; uniform float haze; uniform vec3 dark; uniform vec4 pit;
// The ground is open there: middle, half a side, angle.
bool hole(vec2 p){if(pit.z<0.)return false; vec2 d=p-pit.xy; float s=sin(pit.w),c=cos(pit.w); vec2 q=abs(vec2(c*d.x+s*d.y,c*d.y-s*d.x)); return max(q.x,q.y)<pit.z;}
const vec2 CS=vec2(1200.,960.), C0=vec2(-500.,-410.);
vec2 coreUV(vec2 p){return (p-C0)/CS;}
// Lamps and windows go out farther than dark.z metres from dark.xy.
float power(vec2 p){return smoothstep(dark.z+16.,dark.z,length(p-dark.xy));}
vec3 street(vec2 p){vec2 u=coreUV(p); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.); vec3 c=texture(lightmap,u).rgb; vec2 q=p-headPos.xy; float a=dot(q,headDir.xy),s=abs(q.x*headDir.y-q.y*headDir.x); float h=smoothstep(.2,3.,a)*exp(-a*.045)*smoothstep(1.,.35,s/(.6+a*.42));
 return (c*c*1.55*power(p)+vec3(1.,.95,.82)*h*.55)*smoothstep(.02,.35,night)+vec3(1.,.05,.015)*hell.w*exp(-dot(p-hell.xy,p-hell.xy)*.045)*mix(.75,.5,night)+vec3(.10,1.,.36)*alien.w*exp(-dot(p-alien.xy,p-alien.xy)*.016)*mix(.2,.75,night);}
vec3 fireAt(vec2 p){float d=length(p-fire.xy); return vec3(1.,.46,.15)*fire.w*mix(.2,.95,night)/(1.+.07*d*d)*smoothstep(26.,12.,d);}
vec3 lamps(vec2 p){return street(p)+fireAt(p);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// The shade of clouds that drift over the village, 1 in the open sun.
float clouds(vec2 p){float k=texture(noiseTex,p*.00093+time*vec2(.0024,.0011)).a*.62+texture(noiseTex,p*.0023+time*vec2(.003,.0014)).a*.38; return mix(1.,.40,smoothstep(.56,.70,k)*(1.-night));}
float shadow(vec3 p,vec3 n){float cl=clouds(p.xy); vec4 s=shMat*vec4(p+n*.12,1.); vec3 q=s.xyz/s.w*.5+.5; vec2 e=abs(q.xy-.5)*2.; if(max(e.x,e.y)>.98||q.z>1.)return cl; if(dot(p-camPos,p-camPos)>1300.)return mix(texture(shadowTex,vec3(q.xy,q.z-.0012)),1.,smoothstep(.8,.98,max(e.x,e.y)))*cl;
 vec2 t=vec2(textureSize(shadowTex,0)),g=q.xy*t,f=fract(g+.5),b=(floor(g+.5)-.5)/t; vec3 u=vec3(4.-3.*f.x,7.,1.+3.*f.x),w=vec3(4.-3.*f.y,7.,1.+3.*f.y),x=vec3((3.-2.*f.x)/u.x-2.,(3.+f.x)/u.y,f.x/u.z+2.)/t.x,y=vec3((3.-2.*f.y)/w.x-2.,(3.+f.y)/w.y,f.y/w.z+2.)/t.y;
 float r=0.; for(int i=0;i<3;i++)for(int j=0;j<3;j++)r+=u[i]*w[j]*texture(shadowTex,vec3(b+vec2(x[i],y[j]),q.z-.0012)); return mix(r/144.,1.,smoothstep(.8,.98,max(e.x,e.y)))*cl;}
// One look only, for leaves and grass that cover each other many times over.
float shade(vec3 p,vec3 n){float cl=clouds(p.xy); vec4 s=shMat*vec4(p+n*.12,1.); vec3 q=s.xyz/s.w*.5+.5; vec2 e=abs(q.xy-.5)*2.; if(max(e.x,e.y)>.98||q.z>1.)return cl; return mix(texture(shadowTex,vec3(q.xy,q.z-.0012)),1.,smoothstep(.8,.98,max(e.x,e.y)))*cl;}
// How bright the camera makes it; the curve that fits it to the screen comes in post.ts.
vec3 expose(vec3 c){return c*mix(.62,2.2,night)*mix(vec3(1.03,1.,.95),vec3(1.04,1.,.97),night);}
// Air: a veil that grows with distance, warm towards the sun, and mist that lies near the ground.
vec3 finish(vec3 c,vec3 p){vec3 r=p-camPos; float d=length(r); vec3 v=r/max(d,.001); float s=max(dot(v,sunDir),0.),f=1.-exp(-d*fogD-pow(d*fogD*.9,2.)); float low=haze*(1.-exp(-max(d-12.,0.)*.0055))*exp(-max(p.z-camPos.z+1.2,0.)*.13);
 vec3 fc=horCol+sunCol*(.12*pow(s,6.)+.05*s*s); return expose(mix(c,fc,1.-(1.-f*.93)*(1.-low)));}
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`

export const VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; in vec3 normal; in vec2 uvs; in vec4 color; in vec4 info;
out vec3 wp, wn; out vec2 uv; out vec4 col; flat out vec4 inf;
void main(){vec4 w=modelMatrix*vec4(position,1.); wp=w.xyz; wn=mat3(modelMatrix)*normal; uv=uvs; col=color; inf=info; gl_Position=projectionMatrix*viewMatrix*w;}`

export const TERRAIN = `${LIB}
uniform sampler2D orto, splat, tint; uniform vec4 tile; uniform int isFar; in vec3 wp, wn; out vec4 o;
void main(){vec2 u=coreUV(wp.xy); vec3 far=isFar==1?texture(orto,(wp.xy-tile.xy)/tile.zw).rgb:texture(orto,u).rgb; vec3 n=normalize(wn); vec3 c; float wet=0.;
 if(isFar==1){ if(u.x>.002&&u.y>.002&&u.x<.998&&u.y<.998)discard; c=far; }
 else{ if(hole(wp.xy))discard; float d=length(wp-camPos); vec4 s=texture(splat,vec2(u.x,1.-u.y)); float g=clamp(1.-dot(s,vec4(1.)),0.,1.); vec3 t=texture(tint,u).rgb; vec2 p=wp.xy;
  vec4 n1=texture(noiseTex,p*.9),n2=texture(noiseTex,p*.13),n3=texture(noiseTex,p*.021+.3);
  float as=.80+.28*n1.r+.14*(n2.g-.5); vec2 q=fract(p/3.); float jt=smoothstep(.0,.012,min(min(q.x,q.y),min(1.-q.x,1.-q.y))); float sl=(.78+.2*n1.g+.25*(h1(floor(p/3.))-.5)*.5)*mix(.55,1.,jt);
  vec2 b=p*vec2(5.,10.); b.x+=.5*mod(floor(b.y),2.); vec2 bf=fract(b); float pv=(.80+.3*(h1(floor(b))-.5)+.1*n1.b)*mix(.62,1.,smoothstep(0.,.1,min(bf.x,bf.y)));
  float di=.62+.7*n1.a*n2.r+.25*(n2.b-.5); float gr=.55+.75*n1.b*.7+.45*(n2.a-.35)+.25*(n3.r-.5);
  float dry=smoothstep(.46,.72,n3.g*.6+n2.b*.4); vec3 gt=mix(t*vec3(.90,1.22,.55)*1.12,vec3(.36,.33,.14),dry*.42);
  vec3 near=(t*as*s.r+t*sl*s.g+t*pv*s.b+t*di*vec3(1.05,.96,.85)*s.a+gt*gr*g); near/=max(.5,dot(s,vec4(1.))+g);
  wet=(s.r*(.55+.7*n1.r)+s.b*.5+s.g*.35)*smoothstep(140.,30.,d); c=mix(near,far*mix(1.,.9+.2*n2.r,.5),smoothstep(22.,95.,d)); n=normalize(n+vec3(n1.rg-.5,0.)*.35*(1.-s.r)*exp(-d*.04)); }
 float sh=isFar==1?clouds(wp.xy):shadow(wp,wn); vec3 l=ambCol*(.75+.25*n.z)+sunCol*max(dot(n,sunDir),0.)*sh+lamps(wp.xy); c*=l; if(wet>.02){vec3 v=normalize(wp-camPos),r=reflect(v,n); float F=pow(1.-max(dot(-v,n),0.),4.); c+=wet*(sunCol*sh*(pow(max(dot(r,sunDir),0.),22.)*.42+pow(max(dot(r,sunDir),0.),180.)*.8)+mix(horCol,ambCol,.4)*.22*(1.-night))*(.06+F);} o=vec4(finish(c,wp),1.);}`

export const BUILD = `${LIB}
in vec3 wp, wn; in vec2 uv; in vec4 col; flat in vec4 inf; out vec4 o; uniform float lit;
void win(float bay,float fh,vec2 sz,float sill,float L,float H,out vec2 cell,out vec2 q,out float ok){float m=.5; float nb=floor((L-2.*m)/bay); float nf=max(1.,floor(H/fh+.35)); float f=H/nf; float off=(L-nb*bay)*.5;
 cell=vec2(floor((uv.x-off)/bay),floor(uv.y/f)); q=vec2(uv.x-off-(cell.x+.5)*bay,uv.y-cell.y*f-sill-sz.y*.5); ok=(nb>=1.&&cell.x>=0.&&cell.x<nb&&cell.y>=0.&&cell.y<nf)?1.:0.; q/=sz*.5;}
void main(){vec3 n=normalize(wn); if(!gl_FrontFacing)n=-n; float st=inf.x,H=inf.y,L=inf.z,sd=inf.w; vec3 c=pow(clamp(col.rgb,0.,1.),vec3(2.2)); vec4 nz=texture(noiseTex,vec2(uv.x+sd*7.,uv.y)*.21),nf=texture(noiseTex,uv*1.3); vec3 em=vec3(0.); float spec=0.; float d=length(wp-camPos);
 if(st>19.5){ if(st>20.5){vec2 g=fract(uv*vec2(9.,9.)+uv.yx*vec2(9.,-9.)); float post=step(fract(uv.x/2.5),.025); float wire=max(step(min(g.x,g.y),.16),post); if(d<45.&&wire<.5)discard; if(d>=45.&&h1(floor(gl_FragCoord.xy))>.35)discard;} else c*=(.8+.3*nf.r)*mix(.6,1.,smoothstep(0.,.02,abs(fract(uv.x/2.)-.5)*2.)); }
 else if(st<-.5){ if(st>-1.5){float r=fract(uv.y*3.2); float w=fract(uv.x*4.); c*=(.72+.35*smoothstep(0.,.35,r)+.12*abs(w-.5))*(.85+.3*nz.r);} else if(st>-2.5)c*=(.82+.3*nz.g)*mix(.85,1.,smoothstep(0.,.015,fract(uv.x))); else if(st<-4.5){vec2 a=abs(uv); if(max(a.x,a.y)<.8){float m=step(.07,a.x)*step(max(a.x,a.y),.70); c=mix(c,vec3(.03),m); em=m*night*step(.8,sd)*vec3(.5,.35,.18);} } else if(st>-3.5){vec2 b=uv*vec2(4.,13.); b.x+=.5*mod(floor(b.y),2.); c*=mix(1.35,.8+.4*h1(floor(b)),step(.08,fract(b.x))*step(.12,fract(b.y)));} else c*=.9+.15*nf.r; }
 else { vec2 cell,q; float ok; vec2 sz; float plinth=.55,pl=.35; vec3 frame=vec3(.82); vec3 base=c*(.88+.2*nz.r+.06*nf.g); base*=mix(.78,1.,smoothstep(0.,2.2,uv.y+nz.b)); bool garage=abs(st-4.)<.5,hall=abs(st-3.)<.5,ruin=abs(st-8.)<.5;
  if(abs(st-1.)<.5&&n.y>.5&&L<14.)base=mix(base,vec3(.16,.18,.09),.62*smoothstep(.35,.75,texture(noiseTex,vec2(uv.x*.02+sd,uv.y*.11)).b+.25*texture(noiseTex,uv*.07).r-.1));
  if(abs(st-1.)<.5){sz=vec2(1.5,1.45);win(3.2,2.8,sz,.95,L,H,cell,q,ok); base*=mix(1.,.93,step(abs(fract(uv.x/6.4)-.5),.012));}
  else if(hall){sz=vec2(3.4,2.2);win(4.6,6.5,sz,2.3,L,H,cell,q,ok);pl=.06;frame=vec3(.35,.36,.34);}
  else if(garage){sz=vec2(2.5,2.15);win(3.2,9.,sz,.32,L,H,cell,q,ok);if(L<6.||h1(vec2(sd,n.x>0.?1.:0.))<.5)ok=0.;}
  else if(abs(st-6.)<.5||ruin){sz=vec2(2.,1.8);win(2.9,3.3,sz,.95,L,H,cell,q,ok);pl=.05;}
  else if(abs(st-5.)<.5){sz=vec2(1.1,2.);win(2.6,4.2,sz,1.2,L,H,cell,q,ok);pl=.0;}
  else if(abs(st-7.)<.5){sz=vec2(2.6,2.2);win(3.2,5.,sz,.4,L,H,cell,q,ok);}
  else if(abs(st-2.)<.5){sz=vec2(1.1,1.5);win(2.5,2.95,sz,1.,L,H,cell,q,ok);}
  else {sz=vec2(1.35,1.35);win(3.1,3.,sz,1.1,L,H,cell,q,ok);if(h1(cell+sd)<.2)ok=0.;}
  if(uv.y>H+.2&&L>6.){ok=step(h1(vec2(sd,3.)),.85);q=vec2((uv.x-L*.5)/.6,(uv.y-H-1.3)/.65);cell=vec2(9.,9.);} 
  bool door=false; float dk=abs(st-1.)<.5||abs(st-2.)<.5?3.:99.; if(st<2.5&&cell.y==0.&&ok>.5&&L>8.&&fract(st)<.03){float want=dk<50.?mod(cell.x+floor(sd*3.),dk):abs(cell.x-floor(sd*3.)); if(want<.5&&(dk<50.||n.x+n.y*.5>.2))door=true;}
  if(fract(st)>.15)ok=0.; if(door){vec2 dq=vec2(q.x*sz.x*.5/.62,(uv.y-1.15)/1.1); ok=0.; if(abs(dq.x)<1.&&abs(dq.y)<1.&&uv.y<2.3){base=mix(vec3(.16,.07,.05),vec3(.10,.13,.12),step(.5,fract(sd*9.)))*(.8+.4*step(.15,abs(dq.x)));base=abs(dq.x)>.88?vec3(.7):base;em+=night*vec3(.12,.09,.05)*smoothstep(.5,1.,dq.y);} if(uv.y>2.35&&uv.y<2.5&&abs(dq.x)<1.6)base=vec3(.22,.12,.10);}
  if(uv.y<plinth)base*=door&&abs(q.x*sz.x)<1.2?1.:.62; c=base; vec2 a=abs(q); float fw=fwidth(q.x)+.0001;
  if(ok>.5&&a.x<1.12&&a.y<1.15&&!garage){ if(a.x>1.||a.y>1.)c=q.y<-1.?vec3(.5):base*1.12; else if(ruin)c=vec3(.02); else { float nb=hall?6.:2.; float bx=abs(fract(q.x*nb*.5)-.5)*2.; float by=hall?abs(fract(q.y*2.)-.5)*2.:0.; float fr=max(smoothstep(.86-fw,.86+fw,max(a.x,a.y)),smoothstep(.90-fw*nb,.90+fw*nb,1.-min(bx,1.-by*step(.5,by)*0.+bx))); 
     vec3 v=normalize(wp-camPos),r=reflect(v,n); float F=.06+.94*pow(1.-max(dot(-v,n),0.),4.); float cur=smoothstep(.3,.75,a.x)*step(.4,h1(cell+sd*3.)); vec3 gl=mix(vec3(.035,.04,.045),vec3(.35,.33,.30),cur*.6)*(ambCol+.2*sunCol)+mix(horCol,ambCol,clamp(r.z,0.,1.))*F*1.2; 
     float on=step(h1(cell*1.7+sd*11.),pl*lit)*night*power(wp.xy); vec3 wc=mix(vec3(1.,.66,.34),vec3(.85,.9,1.),step(.82,h1(cell+sd*5.))); em=mix(gl+on*wc*(.30+.35*h1(cell+sd))*(1.-.45*cur),vec3(0.),fr); spec=1.-fr; c=mix(vec3(0.),frame,fr);} }
  if(ok>.5&&garage&&a.x<1.&&a.y<1.)c=mix(vec3(.16,.20,.17),vec3(.26,.10,.08),step(.5,h1(cell+sd)))*(.8+.3*step(.1,fract(uv.x*5.)))*(a.x<.02?.4:1.);
 }
 vec3 ll=lamps(wp.xy+n.xy*1.6)*(st>-.5||st<-2.5?mix(1.,.12,smoothstep(3.,9.,uv.y)):.03)*(.9-.2*n.z);
 float ws=shadow(wp,n); vec3 l=ambCol*(.62+.38*n.z)+sunCol*max(dot(n,sunDir),0.)*ws+ll; if(spec>0.){vec3 rr=reflect(normalize(wp-camPos),n); em+=spec*sunCol*(pow(max(dot(rr,sunDir),0.),420.)*7.+pow(max(dot(rr,sunDir),0.),24.)*.22)*ws;} o=vec4(finish(c*l+em,wp),1.);}`

export const PROPS = `${LIB}
uniform sampler2D signs; in vec3 wp, wn; in vec2 uv; in vec4 col; flat in vec4 inf; out vec4 o;
void main(){vec3 n=normalize(wn); vec3 v=normalize(wp-camPos); float m=inf.x; if(dot(n,v)>0.&&m>6.5&&m<7.5)n=-n; vec3 c=pow(clamp(col.rgb,0.,1.),vec3(2.2)); vec3 em=vec3(0.); float gl=0.; float d=length(wp-camPos); vec4 n1=texture(noiseTex,wp.xy*.9),n2=texture(noiseTex,wp.xy*.13);
 if(m<.5){if(inf.z>-.5)c*=.86+.22*n1.r; gl=inf.y*.35;}
 else if(m<1.5)gl=1.;
 else if(m<2.5)gl=1.6;
 else if(m<3.5){vec4 a=texture(noiseTex,uv*1.7),b=texture(noiseTex,uv*.45); float k=a.r*.7+a.g*.5+b.b*.4; c*=.25+1.15*smoothstep(.45,1.15,k); n=normalize(n+(a.rgb-.5)*1.3); }
 else if(m<4.5){vec4 t=texture(signs,uv,-1.5); if(t.a<.4)discard; c=t.rgb; em=c*night*.03; gl=.15;}
 else if(m<5.5){vec2 p=wp.xy; float an=inf.z; p=mat2(cos(an),-sin(an),sin(an),cos(an))*p; vec2 b=p*(inf.y>.5?vec2(2.,2.):vec2(5.,10.)); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b); float w=max(fwidth(b.x),fwidth(b.y)); float j=smoothstep(0.,.07+w,min(min(f.x,f.y),min(1.-f.x,1.-f.y))); c*=(.82+.22*(h1(floor(b))-.5)*(1.-min(w,1.))+.16*n1.g+.1*(n2.r-.5))*mix(1.,mix(.62,1.,j),1.-smoothstep(.3,1.,w));}
 else if(m<6.5)c*=(.84+.2*texture(noiseTex,uv*.6).r)*mix(.8,1.,smoothstep(0.,.5,uv.y));
 else if(m>10.5){vec3 an=abs(n); vec2 p=an.z>max(an.x,an.y)?wp.xy:vec2(an.x>an.y?wp.y:wp.x,wp.z); p*=inf.y; vec2 w=fwidth(p); float k=(step(.5,fract(p.x*.5))*2.-1.)*(step(.5,fract(p.y*.5))*2.-1.); k*=1.-smoothstep(.35,.9,max(w.x,w.y)); c=mix(vec3(.012),vec3(.78),k*.5+.5); gl=.12;}
 else if(m>9.5){em=c*inf.y; gl=.5;}
 else if(m>8.5){float k=sin(uv.x*20.)*.5+.5; float far=smoothstep(.15,.6,fwidth(uv.x)*20.); c*=mix(.78+.28*k,.92,far)*(.9+.2*n1.g); gl=.25;}
 else if(m>7.5){float on=step(inf.y,.34)*night*power(wp.xy); em=on*mix(vec3(1.,.66,.34),c*3.,inf.z)*.45; gl=mix(1.4,.6,inf.z);}
 else if(inf.y>.5){vec2 g=abs(fract(uv*20.)-.5),w=fwidth(uv)*20.; float k=max(w.x,w.y); if(k>.15+.08*h1(floor(gl_FragCoord.xy*.5))?h1(floor(gl_FragCoord.xy))>.17:max(g.x,g.y)<.46-min(.04,k*.2))discard; gl=.3;}
 else {vec2 g=fract(uv*vec2(9.,0.)); float bar=step(abs(g.x-.5),.12+min(.3,fwidth(uv.x)*4.)); if(bar<.5)discard;}
 vec3 l=ambCol*(.62+.38*n.z)+sunCol*max(dot(n,sunDir),0.)*shadow(wp,n)+street(wp.xy+n.xy*.8)*(.75+.25*n.z)*(m>.5&&m<2.5?.6:1.)+fireAt(wp.xy)*(.12+max(dot(n,normalize(vec3(fire.xy-wp.xy,.15))),0.)); c*=l;
 if(gl>0.){vec3 r=reflect(v,n); float F=.04+.96*pow(1.-max(dot(-v,n),0.),5.); vec3 env=mix(ambCol*.25,mix(horCol,ambCol,clamp(r.z*1.5,0.,1.)),smoothstep(-.12,.26,r.z)); float sh=shadow(wp,n); c+=env*F*min(gl,1.2)+sunCol*(pow(max(dot(r,sunDir),0.),700.)*5.+pow(max(dot(r,sunDir),0.),40.)*.12)*min(gl,1.)*sh;}
 if(hell.w>.01&&inf.z<-.5&&length(wp.xy-hell.xy)<.8)em+=vec3(1.,.045,.012)*hell.w*.55*pow(1.-abs(dot(n,v)),2.5);
 o=vec4(finish(c+em,wp),1.);}`

export const TREE_VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 viewMatrix, projectionMatrix; uniform float time, crown0; in vec3 position; in vec3 normal; in vec2 uvs; in vec4 color; in vec4 ia, ib; in vec4 info; uniform vec3 camPos;
out vec3 wp, wn; out vec2 uv; out vec4 col; flat out vec4 inf;
void main(){vec4 a=ia,b=ib; float s=sin(b.z*6.283),c=cos(b.z*6.283); mat2 R=mat2(c,s,-s,c); float tr=step(.5,info.w);
 vec2 xy=position.xy*mix(b.x,a.w*.5,tr); float zz=mix(1.-(1.-position.z)*(1.-b.w)/(1.-crown0),position.z,tr); vec3 p=vec3(xy,zz*a.w)+info.xyz*b.x*(1.-tr); p.xy=R*p.xy; float w=position.z*position.z*a.w*.008; p.xy+=w*vec2(sin(time*.9+a.x*.1),cos(time*.7+a.y*.13));
 wp=a.xyz+p; wn=vec3(R*normal.xy,normal.z); uv=uvs; col=vec4(color.rgb*(.78+.44*fract(b.z*37.)),color.a); inf=info; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`

export const TREE = `${LIB}
uniform sampler2D leaf; in vec3 wp, wn; in vec2 uv; in vec4 col; flat in vec4 inf; out vec4 o;
void main(){vec3 c=pow(clamp(col.rgb,0.,1.),vec3(2.2)); vec3 n=normalize(wn); float tr=inf.w; if(tr<.5){float cut=mix(1.02,.42,smoothstep(1.4,4.6,length(wp-camPos))); vec3 gn=normalize(cross(dFdx(wp),dFdy(wp))); if(abs(dot(gn,normalize(wp-camPos)))<.22)discard; vec4 t=texture(leaf,uv); if(t.a<cut)discard; c*=(.55+.9*t.r)*.74;} else {c*=.6+.7*texture(noiseTex,vec2(uv.x*2.,wp.z*.25)).r; if(col.r>.6&&col.b>.55){float bk=texture(noiseTex,vec2(uv.x*.16+wp.x*.05,wp.z*.30)).g; c*=mix(1.,.10,smoothstep(.60,.66,bk+.16*smoothstep(.12,.0,uv.y)));}}
 float ao=tr<.5?col.a:.75; float sh=shade(wp,n*2.); float ndl=dot(n,sunDir); float thru=pow(max(dot(normalize(wp-camPos),sunDir),0.),4.); float dl=tr<.5?max(ndl*.65+.35,0.)*.85+.25*thru:max(ndl,0.); vec2 cu=coreUV(wp.xy);
 if(tr<.5)c=mix(c,c*vec3(1.35,1.45,.55),.45*thru+.18*max(ndl,0.)); vec3 l=ambCol*(.72+.38*n.z)*ao+sunCol*(dl*mix(.12,1.,sh)+(tr<.5?.75*thru*sh:0.))*ao+lamps(wp.xy)*.5*mix(1.,.15,smoothstep(3.,11.,wp.z-(camPos.z-1.7))); o=vec4(finish(c*l,wp),1.);}`

export const DEPTH_VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`

export const DEPTH_FS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
out vec4 o; void main(){o=vec4(1.);}`

export const DEPTH_TREE_FS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform sampler2D leaf; in vec2 uv; flat in vec4 inf; out vec4 o; void main(){ if(inf.w<.5&&texture(leaf,uv).a<.42)discard; o=vec4(1.); }`

export const LAMP_VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 viewMatrix, projectionMatrix; in vec3 position; in vec3 normal; in vec4 color; in vec4 ia, ib; in vec4 info; out vec3 wp, wn; out vec4 col; flat out vec4 b;
void main(){vec4 a=ia; b=ib; float s=sin(b.x),c=cos(b.x); mat2 R=mat2(c,s,-s,c); vec3 p=position; p.z*=a.w; float pk=step(.5,b.w); if((info.w>1.5&&pk<.5)||(info.w>.5&&info.w<1.5&&pk>.5)){gl_Position=vec4(2.,2.,2.,1.);return;} if(info.w<.5&&position.z>.99&&abs(p.x)>.01&&b.y>.5&&abs(normal.x)<.01)p.x=0.; p+=info.xyz; if(info.w>.5&&info.w<1.5&&b.y>.5)p.x-=1.1; p.xy=R*p.xy; wp=a.xyz+p; wn=vec3(R*normal.xy,normal.z); col=color; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`

export const LAMP = `${LIB}
in vec3 wp, wn; in vec4 col; flat in vec4 b; out vec4 o;
void main(){vec3 n=normalize(wn); vec3 l=ambCol*(.6+.4*n.z)+sunCol*max(dot(n,sunDir),0.)*shadow(wp,n)+lamps(wp.xy)*.25; vec3 c=pow(clamp(col.rgb,0.,1.),vec3(2.2))*l; if(col.a<.5)c+=night*b.z*power(wp.xy)*mix(vec3(1.,.5,.14),vec3(1.,.97,.95),b.y)*5.; o=vec4(finish(c,wp),1.);}`

export const GLOW_VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 dark; in vec3 position; in vec4 ia, ib; out vec2 q; flat out vec4 b; out float d;
void main(){vec4 a=ia; b=ib; q=position.xy; float s=sin(b.x),c=cos(b.x); vec3 h=a.xyz+vec3(0.,0.,a.w); if(b.y<.5)h.xy+=vec2(c,s)*1.15; b.z*=smoothstep(dark.z+16.,dark.z,length(h.xy-dark.xy)); vec4 v=viewMatrix*vec4(h,1.); d=length(v.xyz); v.xy+=q*(.9+d*.018); v.xyz*=1.-.4/d; gl_Position=projectionMatrix*v;}`

export const GLOW = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform float night; in vec2 q; flat in vec4 b; in float d; out vec4 o; void main(){float r=length(q); if(r>1.)discard; float g=pow(1.-r,3.)*.55+exp(-r*r*60.)*.9; o=vec4(mix(vec3(1.,.30,.045),vec3(.78,.88,1.),b.y)*g*night*b.z*exp(-d*.0022)*.85,1.);}`

export const SKY_VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 camPos; in vec3 position; out vec3 v; void main(){v=position; gl_Position=(projectionMatrix*viewMatrix*vec4(camPos+position,1.)).xyww;}`

export const SKY = `${LIB}
uniform vec3 zenCol; in vec3 v; out vec4 o;
float puff(vec2 p){return texture(noiseTex,p).a*.50+texture(noiseTex,p*2.3+.2).a*.27+texture(noiseTex,p*5.3+.6).b*.15+texture(noiseTex,p*11.).g*.08;}
void main(){vec3 d=normalize(v); float z=max(d.z,0.); vec3 c=mix(horCol,zenCol,pow(z,.36)); float s=max(dot(d,sunDir),0.); c+=sunCol*(.13*pow(s,6.)+.24*pow(s,80.)); c+=sunCol*smoothstep(.99982,.99992,s)*mix(26.,30.,night);
 if(d.z>.012){vec2 p=d.xy/(d.z+.16)*.036+time*vec2(.00011,.00005); float f=puff(p); vec2 L=normalize(sunDir.xy+vec2(.0001))*.010; float k=smoothstep(.505,.60,f)*smoothstep(.012,.11,d.z),lit=clamp(.55+(f-puff(p+L))*7.-(f-.56)*1.6,0.,1.);
  vec3 cc=mix(ambCol*vec3(.74,.84,1.02)*.86+horCol*.10,ambCol*.60+sunCol*.52,lit)+sunCol*.7*pow(s,9.)*(1.-smoothstep(.52,.62,f)); c=mix(c,mix(cc,horCol,smoothstep(.16,.02,d.z)*.7)*mix(1.,.5,night),k*.94);
  float w=texture(noiseTex,p*vec2(.35,1.1)+.4).b*.6+texture(noiseTex,p*vec2(.9,3.1)).g*.4; c=mix(c,c+sunCol*.10,smoothstep(.5,.75,w)*(1.-k)*(1.-night)*.7);
  vec3 g=floor(d*210.); float st=step(.9988,h1(g.xy+g.z*17.)); c+=st*night*(1.-k)*vec3(.6)*smoothstep(.05,.3,d.z)*h1(g.yz);}
 o=vec4(c*mix(.50,2.1,night),1.);}`

export const GRASS_SIDE = 104
/** Tufts on a grid that follows the bike. `rub`: x, y, reach and strength of whatever presses them down. One in thirty is a June flower. */
export const GRASS_VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 camPos; uniform vec2 mid; uniform vec4 rub; uniform sampler2D hmap, splat, noiseTex; uniform float time; in vec3 position; in vec2 uvs; out vec3 wp; out vec2 uv; flat out float r, bloom;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){const float S=.42; const int N=${GRASS_SIDE}; vec2 c=floor(mid/S)+vec2(float(gl_InstanceID%N),float(gl_InstanceID/N))-float(N/2); r=h1(mod(c,977.)); vec2 p=(c+vec2(h1(c+3.1),h1(c+7.7)))*S; vec2 u=(p-vec2(-500.,-410.))/vec2(1200.,960.);
 vec4 s=texture(splat,vec2(u.x,1.-u.y)); float g=1.-smoothstep(.12,.4,s.r+s.g+s.b+s.a*.75); float d=length(p-mid),pat=texture(noiseTex,p*.013).a; float k=g*smoothstep(21.3,13.,d)*(.34+.60*r)*(.75+.6*smoothstep(.4,.7,pat))*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
 bloom=step(.955-.09*smoothstep(.5,.7,pat),h1(c+19.7))*step(.05,k)*(1.+floor(h1(floor(p*.09)+3.)*2.999+.35*h1(c)));
 float a=r*6.283; vec3 v=position; v.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xy; if(bloom>.5){v.xy*=.42; k=max(k,.5)*.95;} v*=k; vec2 gust=vec2(sin(time*1.3+p.x*.35+p.y*.2),cos(time*1.1+p.y*.4))*(.35+.9*texture(noiseTex,p*.006-time*.02).a); v.xy+=v.z*.42*gust;
 vec2 e=p-rub.xy; float q=smoothstep(rub.z,.15,length(e))*rub.w; v.xy+=normalize(e+.001)*v.z*q*1.5; v.z*=1.-.72*q; float z=texture(hmap,(u*vec2(480.,384.)+.5)/vec2(481.,385.)).r;
 wp=vec3(p,z-.02)+v; uv=uvs; gl_Position=k<.05?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(wp,1.);}`

export const GRASS = `${LIB}
uniform sampler2D leaf, tint; in vec3 wp; in vec2 uv; flat in float r, bloom; out vec4 o;
void main(){vec3 c; float lift=1.; bool head=false; if(hole(wp.xy))discard;
 if(bloom>.5){vec2 q=(uv-vec2(.5,.80))*vec2(1.25,1.); float l=length(q),a=atan(q.y,q.x); float petals=bloom<1.5?.15:bloom<2.5?.13+.05*abs(cos(a*4.)):.15+.03*cos(a*4.); if(l<petals){head=true; c=bloom<1.5?mix(vec3(.95,.52,.02),vec3(1.,.74,.05),l*6.):bloom<2.5?(l<.055?vec3(.95,.60,.04):vec3(.92,.93,.90)):(l<.045?vec3(.03,.02,.02):vec3(.86,.05,.02)); lift=1.15;} else if(abs(uv.x-.5+.03*sin(uv.y*5.+r*9.))<.022&&uv.y<.8)c=vec3(.12,.24,.05); else discard;}
 else {vec4 t=texture(leaf,uv); if(t.a<.4)discard; float dry=smoothstep(.46,.72,texture(noiseTex,wp.xy*.021+.3).g*.6+texture(noiseTex,wp.xy*.13).b*.4); c=mix(texture(tint,coreUV(wp.xy)).rgb*mix(vec3(.84,1.26,.48),vec3(1.10,1.24,.56),r*.7),vec3(.42,.38,.17),dry*.45); c*=(.50+.98*uv.y)*(.68+.62*t.r);}
 vec3 n=vec3(0.,0.,1.); float sh=shade(wp,n),thru=pow(max(dot(normalize(wp-camPos),sunDir),0.),3.); if(!head)c=mix(c,c*vec3(1.35,1.4,.6),thru*uv.y*.6);
 o=vec4(finish(c*(ambCol*(.80+.55*uv.y)+sunCol*(max(sunDir.z,0.)*.95+.75*thru*uv.y)*sh*lift+lamps(wp.xy)),wp),1.);}`

/** Campfire: cards that turn about the vertical axis; `big`: 1 is a fire for seven people. position.z: 0 flame, 1 column of smoke, 2 glow in the air. */
export const FIRE_VS = `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 camPos; uniform vec4 fire; uniform float time, big; in vec3 position; out vec2 q; out vec3 wp; flat out float kind;
void main(){kind=position.z; q=position.xy; vec3 c=fire.xyz; vec2 d=normalize(camPos.xy-c.xy); vec3 r=vec3(-d.y,d.x,0.);
 if(kind<.5)wp=c+r*q.x*.62*big+vec3(0.,0.,.06+q.y*1.5*big);
 else if(kind<1.5)wp=c+r*q.x*(.35+1.9*q.y)*big+vec3(vec2(.9,.35)*q.y*q.y*4.*big,(.9+q.y*15.)*big);
 else {vec3 f=normalize(camPos-(c+vec3(0.,0.,.6))),u=normalize(cross(f,r)); wp=c+vec3(0.,0.,.6)+(r*q.x+u*(q.y*2.-1.))*3.2*big+f*.8;}
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`
export const FIRE = `${LIB}
in vec2 q; in vec3 wp; flat in float kind; out vec4 o;
void main(){
 if(kind<.5){float y=q.y,n=texture(noiseTex,vec2(q.x*.05+.3,y*.045-time*.085)).r,m=texture(noiseTex,vec2(q.x*.085-.2,y*.07-time*.15)).g;
  float x=q.x+(n-.5)*1.5*y+sin(time*7.+y*5.)*.07*y; float w=.80*pow(1.-y,.75)*(.55+.45*smoothstep(0.,.18,y)); float d=abs(x)/max(w,.01)+(m-.5)*1.7*(.35+y)+y*y*.9;
  float a=smoothstep(1.,.45,d),h=smoothstep(.85,.0,d+y*.55); o=vec4((mix(vec3(1.,.07,.004),vec3(1.,.34,.03),a)*a+vec3(.55,.42,.20)*h)*mix(2.2,3.4,night),a*.55); return;}
 if(kind<1.5){float y=q.y,n=texture(noiseTex,vec2(q.x*.05*(.4+y),y*.8-time*.05)).b*.65+texture(noiseTex,vec2(q.x*.09*(.4+y)+.4,y*1.5-time*.09)).b*.35; float a=smoothstep(1.,.1,abs(q.x)+(.5-n)*1.5)*smoothstep(0.,.1,y)*pow(1.-y,1.3)*.5*mix(1.,.45,night)*smoothstep(3.,8.,length(fire.xy-camPos.xy));
  vec3 l=ambCol*1.1+sunCol*.4+vec3(1.,.4,.1)*fire.w*night*exp(-y*9.)*.8; o=vec4(expose(vec3(.60,.60,.62)*l)*a,a); return;}
 float r=length(vec2(q.x,q.y*2.-1.)); float a=max(0.,1.-r); o=vec4(vec3(1.,.13,.012)*a*a*fire.w*mix(.04,.34,night),0.);}`
export const SAND_VS = `precision highp float; precision highp int; uniform mat4 viewMatrix, projectionMatrix; in vec3 position; in float far; out vec3 wp; out float r; void main(){wp=position; r=far; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
/** Trodden sand with grass at its edge. */
export const SAND = `${LIB}
in vec3 wp; in float r; out vec4 o;
void main(){vec4 n=texture(noiseTex,wp.xy*.22),m=texture(noiseTex,wp.xy*.9),k=texture(noiseTex,wp.xy*3.1); float a=smoothstep(1.,.55,r+(n.b-.5)*.75+(m.g-.5)*.22); vec3 c=mix(vec3(.40,.335,.22),vec3(.25,.20,.125),smoothstep(.35,.75,n.r*.6+m.b*.4))*(.72+.4*m.r+.16*(k.r-.5)); vec3 up=normalize(vec3((m.rg-.5)*.5,1.));
 o=vec4(finish(c*(ambCol+sunCol*max(dot(up,sunDir),0.)*shadow(wp,vec3(0.,0.,1.))+lamps(wp.xy)),wp)*a,a);}`

export const ASH_VS = SAND_VS
export const ASH = `${LIB}
in vec3 wp; in float r; out vec4 o;
void main(){float n=texture(noiseTex,wp.xy*.22).b,m=texture(noiseTex,wp.xy*.9).r; float a=smoothstep(1.,.45,r+(n-.5)*1.1); vec3 c=mix(vec3(.030,.027,.025),vec3(.085,.062,.044),smoothstep(.18,.45,r+(n-.5)*.4))*(.7+.6*m); o=vec4(finish(c*(ambCol+sunCol*max(sunDir.z,0.)*shadow(wp,vec3(0.,0.,1.))+lamps(wp.xy)),wp)*a,a);}`
