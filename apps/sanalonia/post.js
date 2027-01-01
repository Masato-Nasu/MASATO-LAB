/* 仕上げ: 物のすき間の陰(AO)、光のにじみ、階調、鮮鋭化 */
import * as T from './vendor/three.module.min.js';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
 constructor(ren,cam,o){this.ren=ren;this.cam=cam;this.o=o;this.s=new T.Scene();this.c=new T.OrthographicCamera(-1,1,1,-1,0,1);this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s.add(this.q);
  const M=(fs,un)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false}),tx=()=>({value:null}),v2=()=>({value:new T.Vector2()});
  this.ao=M(`varying vec2 u;uniform sampler2D tD;uniform vec2 px,pr;uniform float n,f,rad;uniform mat4 ip;
   float z(vec2 p){float d=texture2D(tD,p).x*2.-1.;return 2.*n*f/(f+n-d*(f-n));}
   vec3 P(vec2 p){float q=z(p);return vec3((p*2.-1.)*pr*q,-q);}
   void main(){float d=z(u);if(d>70.){gl_FragColor=vec4(1.,d/120.,0.,1.);return;}vec3 p=vec3((u*2.-1.)*pr*d,-d);
    vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,e=p-P(u-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(e.z)?c:e;vec3 N=normalize(cross(dx,dy));
    vec2 g=floor(gl_FragCoord.xy);float r0=fract(52.9829189*fract(dot(g,vec2(.06711056,.00583715))))*6.2832;float s=0.,w=0.;float R=rad*(1.+d*.03);vec2 sc=R/(d*pr*2.);sc=min(sc,vec2(.22));
    for(int i=0;i<SN;i++){float t=(float(i)+.6)/float(SN);float an=r0+float(i)*2.39996;vec2 q=u+vec2(cos(an),sin(an))*sc*t*t*1.05;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;vec3 v=P(q)-p;float l2=dot(v,v);float k=max(dot(v,N)-.012*d*.35-.006,0.)/(sqrt(l2)+1e-4);float fo=max(1.-l2/(R*R*1.6),0.);s+=k*fo;w+=1.;}
    gl_FragColor=vec4(clamp(1.-s/max(w,1.)*2.5,0.,1.),d/120.,0.,1.);}`,{tD:tx(),px:v2(),pr:v2(),n:{value:.1},f:{value:7000},rad:{value:.55},ip:{value:new T.Matrix4()}});this.ao.defines={SN:10};
  this.bl=M(`varying vec2 u;uniform sampler2D tA;uniform vec2 d;void main(){vec2 c=texture2D(tA,u).xy;float s=c.x,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(tA,u+d*float(i)).xy;float k=exp(-abs(q.y-c.y)*120./(.06+c.y*3.))*exp(-float(i*i)*.12);s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`,{tA:tx(),d:v2()});
  this.dn=M(`varying vec2 u;uniform sampler2D t;uniform vec2 h;uniform float th;void main(){vec3 s=texture2D(t,u).rgb*4.;s+=texture2D(t,u-h).rgb+texture2D(t,u+h).rgb+texture2D(t,u+vec2(h.x,-h.y)).rgb+texture2D(t,u-vec2(h.x,-h.y)).rgb;s/=8.;s=min(s,vec3(24.));if(th>0.){float l=max(s.r,max(s.g,s.b));s*=max(l-th,0.)/max(l,1e-3);}gl_FragColor=vec4(s,1.);}`,{t:tx(),h:v2(),th:{value:0}});
  this.up=M(`varying vec2 u;uniform sampler2D t,t2;uniform vec2 h;void main(){vec3 s=texture2D(t,u+vec2(-h.x*2.,0.)).rgb+texture2D(t,u+vec2(h.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,h.y*2.)).rgb+texture2D(t,u-vec2(0.,h.y*2.)).rgb;s+=2.*(texture2D(t,u+h).rgb+texture2D(t,u-h).rgb+texture2D(t,u+vec2(h.x,-h.y)).rgb+texture2D(t,u-vec2(h.x,-h.y)).rgb);gl_FragColor=vec4(s/12.*.8+texture2D(t2,u).rgb,1.);}`,{t:tx(),t2:tx(),h:v2()});
  this.fx=M(`varying vec2 u;uniform sampler2D tC,tA,tB;uniform vec2 px;uniform float ex,ti,aoK,nt;
   vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
   vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(O*fit(I*c),0.,1.);}
   vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
   void main(){vec3 c=texture2D(tC,u).rgb;vec3 a=texture2D(tC,u+vec2(px.x,0.)).rgb,b=texture2D(tC,u-vec2(px.x,0.)).rgb,d=texture2D(tC,u+vec2(0.,px.y)).rgb,e=texture2D(tC,u-vec2(0.,px.y)).rgb;
    vec3 m=(tm(a)+tm(b)+tm(d)+tm(e))*.25,t=tm(c);vec3 sh=clamp(t+(t-m)*.42,min(min(tm(a),tm(b)),min(tm(d),min(tm(e),t))),max(max(tm(a),tm(b)),max(tm(d),max(tm(e),t))));c=sh/max(1.-max(sh.r,max(sh.g,sh.b)),.004);
    float ao=texture2D(tA,u).x;ao=mix(1.,ao,aoK*smoothstep(3.5,.6,dot(c,vec3(.333))));c*=mix(vec3(ao),vec3(1.),vec3(.10,.06,.04)*(1.-ao));
    c+=texture2D(tB,u).rgb*.075;vec2 v=u-.5;c*=1.-dot(v,v)*.52;c=aces(c*ex/.6);
    float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c*mix(vec3(.965,.99,1.045),vec3(1.025,1.,.965),smoothstep(.05,.7,l)),vec3(l),.04);
    c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
    float g=fract(sin(dot(gl_FragCoord.xy+ti,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*(.016+.012*nt)*(1.-l*.6);gl_FragColor=vec4(c,1.);}`,{tC:tx(),tA:tx(),tB:tx(),px:v2(),ex:{value:1},ti:{value:0},aoK:{value:1},nt:{value:0}});
  this.white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);this.white.needsUpdate=true;this.level=0}
 size(w,h,lv){if(this.w===w&&this.h===h&&this.level===lv)return;this.w=w;this.h=h;this.level=lv;for(const t of this.rts||[])t.dispose();const hf={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false},R=(a,b,o={})=>new T.WebGLRenderTarget(Math.max(1,a|0),Math.max(1,b|0),{...hf,...o});
  const dt=new T.DepthTexture(w,h,T.UnsignedIntType);this.m=R(w,h,{depthBuffer:true,samples:this.o.msaa,depthTexture:dt});this.a=R(w/2,h/2,{type:T.UnsignedByteType});this.b=R(w/2,h/2,{type:T.UnsignedByteType});this.d=[1,2,3,4,5].map(i=>R(w/2**i,h/2**i));this.p=[1,2,3,4].map(i=>R(w/2**i,h/2**i));this.rts=[this.m,this.a,this.b,...this.d,...this.p]}
 pass(m,t){this.q.material=m;this.ren.setRenderTarget(t);this.ren.render(this.s,this.c)}
 render(scene,cam,ti,ex,nt){const{ren}=this,w=this.w,h=this.h;const ac=ren.autoClear;ren.autoClear=true;ren.setRenderTarget(this.m);ren.render(scene,cam);const sh=ren.shadowMap.needsUpdate;ren.autoClear=false;
  if(this.level<2){const A=this.ao.uniforms;A.tD.value=this.m.depthTexture;A.px.value.set(2/w,2/h);const t=Math.tan(cam.fov*Math.PI/360);A.pr.value.set(t*cam.aspect,t);A.n.value=cam.near;A.f.value=cam.far;this.pass(this.ao,this.a);const B=this.bl.uniforms;B.tA.value=this.a.texture;B.d.value.set(2/w,0);this.pass(this.bl,this.b);B.tA.value=this.b.texture;B.d.value.set(0,2/h);this.pass(this.bl,this.a)}
  let s=this.m;const D=this.dn.uniforms;this.d.forEach((t,i)=>{D.t.value=s.texture;D.h.value.set(.5/t.width,.5/t.height);D.th.value=i?0:.9;this.pass(this.dn,t);s=t});const U=this.up.uniforms;for(let i=3;i>=0;i--){U.t.value=s.texture;U.t2.value=this.d[i].texture;U.h.value.set(.5/s.width,.5/s.height);this.pass(this.up,this.p[i]);s=this.p[i]}
  const F=this.fx.uniforms;F.tC.value=this.m.texture;F.tA.value=this.level<2?this.a.texture:this.white;F.tB.value=s.texture;F.px.value.set(1/w,1/h);F.ex.value=ex;F.ti.value=ti*60%97;F.nt.value=nt;this.pass(this.fx,null);ren.autoClear=ac}}
