/* 材質。光・灯り・霞・壁ぎわの陰を共通で足す。 */
import * as T from './vendor/three.module.min.js';
export const U={uT:{value:0},uNight:{value:0},uLamp:{value:1},uSunD:{value:new T.Vector3(0,1,0)},uFogC:{value:new T.Color()},uFogS:{value:new T.Color()},uFogD:{value:.0011},uIn:{value:.3},uHQ:{value:1},uLmp:{value:new T.Vector4(0,-99,0,0)},uSky:{value:null},uSkyR:{value:0},uSkyK:{value:1}};
const COMMON_F=`
varying vec4 vL;varying vec3 vW,vLw;varying float vFogDist;uniform float uT,uNight,uLamp,uFogD,uIn,uHQ;uniform vec4 uLmp;vec3 nrm(vec4 t){vec2 q=t.xy*2.-1.;return vec3(q,sqrt(max(1.-dot(q,q),.05)));}uniform vec3 uSunD,uFogC,uFogS;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.14+vn(p*9.1)*.08;}
mat3 tbn(vec3 N,vec3 p,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 q=cross(b,N),r=cross(N,a),t=q*c.x+r*d.x,s=q*c.y+r*d.y;float m=max(dot(t,t),dot(s,s));float k=m==0.?0.:inversesqrt(m);return mat3(t*k,s*k,N);}
float gAO=1.,gGlow=0.,gSh=1.;vec3 gN=vec3(0.,0.,1.);float gR=.9;`;
export function patch(m,o={},extra){m.fog=false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.tex||{});
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
  attribute vec4 lamp;varying vec4 vL;varying vec3 vW,vLw;varying float vFogDist;uniform float uT;${o.vHead||''}`)
 .replace('#include <begin_vertex>',`#include <begin_vertex>\n${o.vBegin||''}`)
 .replace('#include <project_vertex>',`#include <project_vertex>
  vec4 wq=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  wq=instanceMatrix*wq;
  #endif
  vW=(modelMatrix*wq).xyz;vLw=${o.noLamp?'vec3(0.)':'lamp.xyz'};vFogDist=-mvPosition.z;vL=vec4(${o.noLamp?'vec3(0.),-1.':'(viewMatrix*vec4(lamp.xyz,1.)).xyz-mvPosition.xyz,lamp.w'});${o.vEnd||''}`);
 let f=s.fragmentShader.replace('#include <common>',`#include <common>${COMMON_F}${o.fHead||''}`)
 .replace('#include <color_fragment>',`#include <color_fragment>\n${o.fColor||''}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${o.fNormal||''}`)
 .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${o.fRough||''}`)
 .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  if(vL.w>-.5){reflectedLight.indirectDiffuse*=uIn;reflectedLight.indirectSpecular*=uIn*.7;
   float d2=dot(vL.xyz,vL.xyz);vec3 ld=vL.xyz*inversesqrt(max(d2,1e-4));float nl=max(dot(normal,ld),0.)*.86+.14;
   float fl=.93+.07*sin(uT*8.7+vL.w*40.)*sin(uT*5.1+vL.w*9.);
   vec3 li=vec3(1.,.60,.28)*fl*uLamp*mix(1.,vL.w,uNight)*1.55/(1.+d2*.26);
   #if NUM_SPOT_LIGHT_SHADOWS>0
   if(uLmp.w>.5&&distance(vLw,uLmp.xyz)<.08){vec3 sc=vSpotLightCoord[0].xyz/vSpotLightCoord[0].w;if(vSpotLightCoord[0].w>0.&&all(greaterThan(sc.xy,vec2(.004)))&&all(lessThan(sc.xy,vec2(.996)))){const float TN=3.22;float hz=2.7/(9.-sc.z*8.7),tr=length(sc.xy-.5)*2.*TN;float sw=0.,ra=h2(gl_FragCoord.xy)*6.283,pr=.004+.0045*min(hz,3.)/3.;float bs=.045+(pr*2.*TN*.75+.007)*hz/max(tr,.6);for(int i=0;i<8;i++){float an=ra+float(i)*2.4;vec2 o=vec2(cos(an),sin(an))*sqrt((float(i)+.5)/8.)*pr;float zs=2.7/(9.-unpackRGBAToDepth(texture2D(spotShadowMap[0],sc.xy+o))*8.7);sw+=step(hz-bs,zs);}sw=mix(1.,sw/8.,smoothstep(TN*.97,TN*.72,tr));li*=mix(.24,1.,sw);}}
   #endif
   reflectedLight.directDiffuse+=diffuseColor.rgb*li*nl;vec3 hv=normalize(ld+normalize(vViewPosition));float a2=material.roughness*material.roughness;a2*=a2;float nh=max(dot(normal,hv),0.);float dg=nh*nh*(a2-1.)+1.;reflectedLight.directSpecular+=li*nl*.04*a2/(dg*dg+1e-5)*.9;}
  reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO;reflectedLight.directDiffuse*=mix(1.,gAO,.45);if(vL.w<-.5){reflectedLight.directDiffuse*=gSh;reflectedLight.directSpecular*=gSh;}`)
 .replace('#include <opaque_fragment>',`outgoingLight+=vec3(1.,.5,.16)*gGlow;${o.fEnd||''}
  {float fd=length(vW-cameraPosition);float hz=exp(-max(vW.y,0.)*.004);float ff=1.-exp(-pow(fd*uFogD,1.15)*(.45+.55*hz));vec3 vd=(vW-cameraPosition)/max(fd,1e-3);vec3 fc=mix(uFogC,uFogS,pow(max(dot(vd,uSunD),0.),5.)*.75);outgoingLight=mix(outgoingLight,fc,clamp(ff,0.,1.));}
  #include <opaque_fragment>`);
 s.fragmentShader=f;if(extra)extra(s)};m.customProgramCacheKey=()=>(o.key||'')+JSON.stringify(Object.keys(o));return m}
/* 街の壁・床。kind: 0=石積み 1=石畳 2=漆喰の内壁 3=外壁(窓と漆喰の混在) 4=板 */
export function cityMat(tx){return patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92,metalness:0,shadowSide:T.DoubleSide}),{key:'city',
 tex:{tWall:{value:tx.wall},tWallN:{value:tx.wall_n},tPave:{value:tx.pave},tPaveN:{value:tx.pave_n},tWallH:{value:tx.wall_h},tPaveH:{value:tx.pave_h},tPl:{value:tx.plaster},tPlN:{value:tx.plaster_n},tWood:{value:tx.floor},tWoodN:{value:tx.floor_n}},
 vHead:'attribute vec4 fa,ed;varying vec4 vF,vE;varying vec3 vNw;varying vec2 vQ;attribute vec2 st;',vEnd:'vF=fa;vE=ed;vNw=normal;vQ=st;',
 fHead:`varying vec4 vF,vE;varying vec3 vNw;varying vec2 vQ;uniform sampler2D tWallH,tPaveH,tWall,tWallN,tPave,tPaveN,tPl,tPlN,tWood,tWoodN;
  vec3 smp(sampler2D a,vec2 u,vec2 x,vec2 y){return textureGrad(a,u,x,y).rgb;}vec4 smn(sampler2D a,vec2 u,vec2 x,vec2 y){vec4 t=textureGrad(a,u,x,y);return vec4(nrm(t),t.z);}
  float pSh=1.;vec2 para(sampler2D h,vec2 u,vec2 x,vec2 y,vec3 v,float d,vec3 L){float ny=clamp(v.z,.18,1.);vec2 st=-v.xy/ny*d/10.;float z=1.,s=.1;vec2 q=u;float a=textureGrad(h,q,x,y).r,pa=a,pz=z;for(int i=0;i<10;i++){if(a>=z)break;pa=a;pz=z;q+=st;z-=s;a=textureGrad(h,q,x,y).r;}float t=clamp((pz-pa)/max(pz-pa+a-z,1e-4),0.,1.);q-=st*(1.-t);a=mix(pa,a,t);
   if(L.z>.05){vec2 ls=L.xy/L.z*d*.25;float o=0.;for(int i=1;i<=4;i++){float f=float(i)/4.;o=max(o,textureGrad(h,q+ls*f,x,y).r-(a+f*.25)*1.02);}pSh=1.-clamp(o*5.,0.,.75);}return q;}
  float edge(float d,float k){return exp(-max(d,0.)*k);}`,
 fColor:`float kd=vE.w;vec2 dx=dFdx(vQ),dy=dFdy(vQ);vec2 uv0=vQ;vec3 vts=vec3(0.,0.,1.),lts=vec3(0.);bool pom=uHQ>.5&&vFogDist<9.&&(kd<1.5||kd>2.5&&kd<3.5);if(pom){vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(dot(fN,vViewPosition)<0.)fN=-fN;mat3 M=tbn(fN,-vViewPosition,vQ);vts=normalize(vViewPosition)*M;lts=vec3(0.);
   #if NUM_DIR_LIGHTS>0
   lts=directionalLights[0].direction*M;
   #endif
  }float pfd=smoothstep(9.,5.,vFogDist);float rgh=.9;vec2 aaw=fwidth(vF.xy)*.8+.003;vec3 tc;vec3 tn;vec2 uvq=vQ;
  float big=fb(vQ*.23+floor(vF.w+.5));float seed=floor(vF.w+.5);
  if(kd<.5||kd>2.5&&kd<3.5){vec2 u=vQ/3.7;float pm=0.;
    if(kd>2.5){float pl=h3(vec3(seed,3.,1.));if(pl>.56){float nz=fb(vQ*.55+seed)*1.25+fb(vQ*3.)*.22;float low=exp(-vF.y*.5)*.42;pm=smoothstep(.34,.39,nz-low+(pl-.56)*.9-.12);}}
    if(pom&&pm<.5)u=para(tWallH,u,dx/3.7,dy/3.7,vts,.0085*pfd,lts);
    vec3 a=pm<.99?smp(tWall,u,dx/3.7,dy/3.7):vec3(0.);vec4 an=pm<.99?smn(tWallN,u,dx/3.7,dy/3.7):vec4(0.,0.,1.,.9);
    vec2 v=vQ/3.1;vec3 b=pm>.01?smp(tPl,v,dx/3.1,dy/3.1):vec3(0.);vec4 bn=pm>.01?smn(tPlN,v,dx/3.1,dy/3.1):vec4(0.,0.,1.,.9);
    b*=mix(vec3(1.),mix(vec3(1.02,.93,.80),vec3(.93,.94,.92),h3(vec3(seed,7.,2.))),.8);
    tc=mix(a,b,pm);tn=mix(an.xyz,bn.xyz,pm);rgh=mix(an.w,bn.w,pm);float rim=pm*(1.-pm)*4.;tc*=1.-.35*rim;}
  else if(kd<1.5){vec2 u=vQ/4.4;if(pom)u=para(tPaveH,u,dx/4.4,dy/4.4,vts,.0072*pfd,lts);tc=smp(tPave,u,dx/4.4,dy/4.4);vec4 n_=smn(tPaveN,u,dx/4.4,dy/4.4);tn=n_.xyz;rgh=n_.w;}
  else if(kd<2.5){vec2 u=vQ/3.1;tc=mix(vec3(.60,.53,.43),smp(tPl,u,dx/3.1,dy/3.1),.62)*1.04;vec4 n_=smn(tPlN,u,dx/3.1,dy/3.1);tn=n_.xyz;rgh=n_.w;tn.xy*=.6;}
  else{vec2 u=vQ/2.9;tc=smp(tWood,u,dx/2.9,dy/2.9)*1.5;vec4 n_=smn(tWoodN,u,dx/2.9,dy/2.9);tn=n_.xyz;rgh=n_.w*.85;}
  {float nr=smoothstep(1.6,.25,vFogDist);if(nr>0.)tc*=1.+nr*((vn(vQ*190.)-.5)*.22+(vn(vQ*520.)-.5)*.2);}gR=rgh;
  diffuseColor.rgb*=tc*(.80+.42*big);gN=tn;gSh=pSh;
  // 壁ぎわの陰。辺の印: 1=下 2=上 4=左 8=右
  {float m=vE.z;vec2 q=vF.xy;float a=1.;if(mod(m,2.)>.5)a*=1.-.5*edge(q.y,2.6);if(mod(floor(m/2.),2.)>.5)a*=1.-.42*edge(vE.y-q.y,2.6);if(mod(floor(m/4.),2.)>.5)a*=1.-.42*edge(q.x,2.6);if(mod(floor(m/8.),2.)>.5)a*=1.-.42*edge(vE.x-q.x,2.6);gAO=a;}
  if(kd<.5||kd>2.5&&kd<3.5){float ht=vF.y;float st_=fb(vec2(vQ.x*1.7,vQ.y*.16)+seed);diffuseColor.rgb*=1.-.28*smoothstep(.5,.75,st_)*smoothstep(0.,2.,vE.y-ht+1.5);
   if(vL.w<-.5){float damp=exp(-ht*1.5)*(.55+.6*fb(vQ*1.3));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.53,.44),clamp(damp,0.,.8));}}
  if(kd>2.5&&kd<3.5&&vF.w>.5){vec2 m=vec2(vF.z,2.9);vec2 g=vF.xy/m,id=floor(g);float h=h3(vec3(id,seed));
   if(h>.30&&vF.y<vE.y-1.2){vec2 f=(g-id)*m-vec2(m.x*(.5+.14*(fract(h*17.)-.5)),1.5);vec2 hs=vec2(.34+.13*fract(h*7.),.5+.14*fract(h*13.));
    float arc=fract(h*5.)>.5?1.:0.;float top=hs.y-arc*(f.x*f.x)/(hs.x*hs.x)*.16;
    vec2 aa=aaw;float ins=smoothstep(hs.x+aa.x,hs.x-aa.x,abs(f.x))*smoothstep(-hs.y-aa.y,-hs.y+aa.y,f.y)*smoothstep(top+aa.y,top-aa.y,f.y);
    vec3 N=normalize(vNw),V=normalize(vW-cameraPosition),Tn=normalize(cross(vec3(0.,1.,0.),N));float c=max(-dot(V,N),.07);
    vec2 b=f+vec2(dot(V,Tn),V.y)*(.27/c);float pane=step(abs(b.x),hs.x)*step(-hs.y,b.y)*step(b.y,hs.y);
    float lit=step(.42,fract(h*31.));vec2 mu=abs(b);float mull=max(smoothstep(.035,.02,abs(b.x)),smoothstep(.035,.02,abs(b.y-.08)));mull=max(mull,smoothstep(.055,.045,min(hs.x-mu.x,hs.y-mu.y)));
    // 石の枠・まぐさ・窓台
    vec2 o2=abs(f)-hs;float sur=smoothstep(.17+aa.x,.17-aa.x,max(o2.x,o2.y))*(1.-ins);float jn=step(.94,fract(f.y*3.1+.03))*step(hs.x,abs(f.x))+step(.94,fract(f.x*3.3))*step(hs.y,abs(f.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.41,.34)*(.8+.4*fb(vQ*6.))*(1.-.5*jn),sur*.85);if(sur>.5)gN=mix(gN,vec3(0.,0.,1.),.6);
    float sh=step(.62,fract(h*11.));if(sh>.5&&m.x>2.){float sx=abs(f.x)-hs.x-.03;float w=hs.x*.98;float inS=step(0.,sx)*step(sx,w)*step(abs(f.y),hs.y+.03);if(inS>.5){float pl=fract(sx/w*3.);vec3 wc=mix(vec3(.22,.14,.085),mix(vec3(.13,.19,.17),vec3(.30,.13,.08),fract(h*19.)),step(.4,fract(h*23.)));diffuseColor.rgb=wc*(.75+.5*fb(vec2(vQ.x*9.,vQ.y*1.2)))*(1.-.6*smoothstep(.08,0.,min(pl,1.-pl)))*(1.-.5*step(.9,fract((f.y+hs.y)*1.25)));gN=vec3(0.,0.,1.);}}
    vec3 inner=mix(diffuseColor.rgb*.42,mix(vec3(.02,.018,.016),vec3(.12,.075,.045),mull),pane);diffuseColor.rgb=mix(diffuseColor.rgb,inner,ins);if(ins*pane>.5){gR=.25;gN=vec3(0.,0.,1.);}
    gGlow=ins*mix(.16,1.-.85*mull,pane)*lit*uNight*(.5+.5*fract(h*47.))*1.5;
    diffuseColor.rgb*=1.-.35*smoothstep(.0,.5,-f.y-hs.y-.15)*smoothstep(1.3,.3,-f.y-hs.y)*smoothstep(hs.x+.1,hs.x-.1,abs(f.x))*fb(vec2(vQ.x*6.,vQ.y*.5));}}`,
 fNormal:`{vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));fN*=sign(dot(fN,normal));mat3 M=tbn(fN,-vViewPosition,uvq);vec3 q=gN;q.xy*=1.15;normal=normalize(M*q);if(dot(normal,normalize(vViewPosition))<-.2)normal=fN;}`,
 fRough:'roughnessFactor=gR;'})}
/* 家具など。物の寸法に合わせて木目や布目を貼る */
export function propMat(kind,tx){const wood=kind==='wood',cl=kind==='cloth',st=kind==='stone',S=wood?'1.15':cl?'.34':st?'3.':'1.',t=wood?tx.wood:cl?tx.cloth:st?tx.wall:tx.clay,n=wood?tx.wood_n:cl?tx.cloth_n:st?tx.wall_n:tx.clay_n;
 return patch(new T.MeshStandardMaterial({roughness:wood?.68:cl?.96:st?.95:.55,side:cl?T.DoubleSide:T.FrontSide}),{key:'prop'+kind,tex:t?{tA:{value:t},tB:{value:n}}:{},
  vHead:'varying vec3 vP,vPn;varying float vR;',vEnd:`
  #ifdef USE_INSTANCING
  vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vR=fract(instanceMatrix[3].x*3.7+instanceMatrix[3].y*5.1+instanceMatrix[3].z*2.3);
  #else
  vec3 sc=vec3(1.);vR=.3;
  #endif
  vP=position*sc;vPn=normal/sc;`,
  fHead:`varying vec3 vP,vPn;varying float vR;${t?'uniform sampler2D tA,tB;':''}vec2 pu;`,
  fColor:`{vec3 a=abs(normalize(vPn));vec3 p=vP;${wood?`pu=a.y>.6?(vP.x*0.+p.zx):a.x>a.z?p.zy:p.xy;${''}if(a.y>.6)pu=p.zx;`:'pu=a.y>.6?p.xz:a.x>a.z?p.zy:p.xy;'}pu=pu/${S}+vR*vec2(3.1,7.7);
   ${t?`vec3 t=texture2D(tA,pu).rgb;${wood?'{float l=dot(t,vec3(.35,.5,.15));t=mix(vec3(l)*vec3(1.08,1.,.88),t,.62);diffuseColor.rgb*=t*2.25;}':cl?'diffuseColor.rgb*=t*1.45;':st?'diffuseColor.rgb*=t*1.25;':'diffuseColor.rgb*=t*1.6;'}vec4 tn=texture2D(tB,pu);gN=nrm(tn);gR=tn.z;`:`float q=fb(vP.xy*9.+vP.z*7.+vR*20.);diffuseColor.rgb*=.72+.5*q;`}
   gAO=1.;}`,
  fNormal:t?`{mat3 M=tbn(normal,-vViewPosition,pu);vec3 q=gN;q.xy*=${cl?'.8':wood?'1.1':'.9'};normal=normalize(M*q);}`:'',fRough:wood||cl||st?'roughnessFactor=gR;':'roughnessFactor=gR*.9;'})}
export function landMat(tx){return patch(new T.MeshStandardMaterial({vertexColors:true,roughness:1}),{key:'land',noLamp:1,tex:{tG:{value:tx.ground},tGN:{value:tx.ground_n},tR:{value:tx.rock},tRN:{value:tx.rock_n},tP:{value:tx.dirt}},
 vHead:'varying vec3 vNw;',vEnd:'vNw=normal;',fHead:`varying vec3 vNw;uniform sampler2D tG,tGN,tR,tRN,tP;vec3 wn;
  vec3 rk(sampler2D s,float k){vec3 a=pow(abs(wn),vec3(5.));a/=a.x+a.y+a.z;return texture2D(s,vW.zy*k).rgb*a.x+texture2D(s,vW.xz*k).rgb*a.y+texture2D(s,vW.xy*k).rgb*a.z;}`,
 fColor:`wn=normalize(vNw);float sl=1.-wn.y+(fb(vW.xz*.08)-.5)*.22;float rkM=smoothstep(.20,.36,sl);float far_=smoothstep(40.,260.,vFogDist);
  vec3 g=mix(texture2D(tG,vW.xz/5.5).rgb,texture2D(tG,vW.xz/37.).rgb,.35+.4*far_)*1.25;vec3 dirt=texture2D(tP,vW.xz/3.1).rgb*1.5*(.75+.5*fb(vW.xz*.7));g=mix(g,dirt,vColor.r);
  vec3 r1=mix(rk(tR,1./9.),rk(tR,1./47.),.35+.45*far_)*1.12;r1*=.78+.45*fb(vec2(vW.x+vW.z,vW.y*3.)*.05);r1=mix(r1,g,smoothstep(.62,.9,wn.y+fb(vW.xz*.3)*.3)*.8);
  diffuseColor.rgb=mix(g,r1,rkM);float wet=smoothstep(-.1,-1.1,vW.y);diffuseColor.rgb*=1.-.5*wet;gR=1.-.5*wet;{vec4 q=mix(texture2D(tGN,vW.xz/5.5),vec4(rk(tRN,1./9.),1.),rkM);gN=nrm(q);gR*=.6+.4*q.z;}`,
 fNormal:`{vec2 uq=rkM>.5?(abs(wn.x)>abs(wn.z)?vW.zy:vW.xy):vW.xz;mat3 M=tbn(normal,-vViewPosition,uq);vec3 q=gN;q.xy*=mix(.8,1.3,rkM)*(1.-.5*far_);normal=normalize(M*q);}`,fRough:'roughnessFactor=gR;'})}
export function leafMat(t,sway=1){const m=patch(new T.MeshStandardMaterial({map:t,alphaTest:.42,side:T.DoubleSide,roughness:.9}),{key:'leaf'+sway,noLamp:1,
 vHead:'varying float vTn;',vBegin:`{vec3 o=vec3(0.);
  #ifdef USE_INSTANCING
  o=instanceMatrix[3].xyz;
  #endif
  float s=${sway.toFixed(2)};transformed.x+=sin(uT*1.3+o.x*.4+position.y*.9)*.045*s*position.y*.35;transformed.z+=cos(uT*1.1+o.z*.5+position.x*.8)*.035*s*position.y*.35;vTn=fract(o.x*.137+o.z*.311);}`,
 fHead:'varying float vTn;',fColor:'diffuseColor.rgb*=mix(vec3(.74,.78,.62),vec3(1.08,.96,.72),vTn);',
 fEnd:`outgoingLight+=diffuseColor.rgb*uFogS*pow(max(dot(normalize(vW-cameraPosition),uSunD),0.),3.)*.35*(1.-uNight);`});return m}
export function waterMat(){return patch(new T.MeshStandardMaterial({color:'#2f4a46',roughness:.09,metalness:.0,transparent:true,opacity:.93}),{key:'water',noLamp:1,
 fHead:'float wh(vec2 p){return fb(p*.35+vec2(uT*.22,uT*.05))+.55*fb(p*1.1+vec2(uT*.5,-uT*.11))+.2*fb(p*3.1+vec2(uT*.9,uT*.2));}',
 fColor:'float foam=smoothstep(.70,.82,fb(vW.xz*.55+vec2(uT*.35,0.))*.6+fb(vW.xz*2.3+vec2(uT*.8,0.))*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.62,.58),foam*.35);',
 fNormal:'{float e=.12;float h=wh(vW.xz);vec3 wn=normalize(vec3((h-wh(vW.xz+vec2(e,0.)))*.9/e*.35,1.,(h-wh(vW.xz+vec2(0.,e)))*.9/e*.35));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}'})}
