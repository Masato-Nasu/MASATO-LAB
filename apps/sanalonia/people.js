/* 住人。体はMakeHuman(CC0)の基礎モデルから作り、骨の動きをテクスチャに焼いて一括で描く。 */
import * as T from './vendor/three.module.min.js';
import {U as MU} from './mat.js';const uTime=MU.uT;
export const CLIP={walk:[0,16],stand:[16,2],talk:[18,2],work:[20,2],sit:[22,2],sitwork:[24,2],carry:[26,1],shoulder:[27,1],wave:[28,2],smoke:[30,1],lie:[16,1]};
const SKIN=['#c99777','#b27d5b','#d8ab8b','#9c6a4b','#e0b898'],HAIR=['#2a1c15','#3d281b','#57391f','#1b1513','#6b4a2c'],GREY=['#a39c94','#c2bcb4'];
const SHIRT=['#e9dfcb','#dcd0b8','#efe8d8','#cfc3ad','#b9a98e'],VEST=['#5b3d2c','#3f4a3f','#6d3128','#33405a','#4b4038','#7b5a31'],LOW=['#5a4636','#3c4352','#6a3a2e','#4f5540','#7a6a55','#2f2a2a'],APR=['#d9ceb6','#8c9aa0','#b8a98c','#a1563f'],SCARF=['#a5452f','#d8caa8','#4a5d73','#8a7b3c','#c39a6a'],CLOAK=['#3d3a33','#4b3b2c','#2f3d3b','#5c4a36'];
const lin=h=>{const c=new T.Color(h),l=c.r*.3+c.g*.55+c.b*.15,k=.68;return[l+(c.r-l)*k,l+(c.g-l)*k,l+(c.b-l)*k]},pick=(a,r)=>a[Math.floor(r()*a.length)%a.length];
export class People{
 constructor(meta,buf,patch,max=70,eye=null,tex={}){const SK={woman:[0,1,2,3],elderw:[8,9],girl:[0,1,2],man:[4,5,6,7],man2:[7,5,4],elder:[10,11],boy:[4,5,6]};this.meta=meta;this.kinds={};this.eye=eye;const all=[];for(const[k,c]of Object.entries(meta.chars)){all.push([k,c]);if(c.lo)all.push([k+'_lo',{...c,...c.lo}])}
  for(const[kk,c]of all){const k=kk.replace('_lo',''),A=(d,C,s)=>new T.BufferAttribute(new C(buf,d[0],d[1]),s,C===Int8Array||(C===Uint8Array&&s===4&&d===c.sw)),g=new T.InstancedBufferGeometry();
   g.setAttribute('position',A(c.pos,Float32Array,3));g.setAttribute('normal',A(c.nor,Int8Array,3));g.setAttribute('bi',A(c.si,Uint8Array,4));g.setAttribute('bw',A(c.sw,Uint8Array,4));g.setAttribute('zone',A(c.zone,Uint8Array,1));g.setAttribute('suv',new T.BufferAttribute(new Uint16Array(buf,c.uv[0],c.uv[1]),2,true));g.setIndex(A(c.ix,Uint16Array,1));
   const nb=meta.bones,src=new Float32Array(buf,c.anim[0],c.anim[1]),tx=new T.DataTexture(src,nb*3,c.frames,T.RGBAFormat,T.FloatType);tx.minFilter=tx.magFilter=T.NearestFilter;tx.needsUpdate=true;
   // 色の表: 行=個体の組み合わせ、列=部位
   const R=(s=>()=>(s=s*16807%2147483647)/2147483647)(k.length*977+k.charCodeAt(0)*31),N=12,pal=new Float32Array(16*N*4);
   for(let i=0;i<N;i++){const sk=lin(pick(SKIN,R)),old=k.startsWith('elder'),row=[sk,lin(pick(old?GREY:HAIR,R)),lin(pick(SHIRT,R)),lin(pick(VEST,R)),lin(pick(LOW,R)),lin(R()<.5?'#3a2a20':'#2a2320'),[.62,.58,.54],[.03,.02,.015],lin(pick(APR,R)),lin(k==='elderw'?pick(SCARF,R):pick(['#4a3a2a','#2f2c28','#6d5a40'],R)),lin(pick(CLOAK,R)),[sk[0]*.78,sk[1]*.5,sk[2]*.48],lin(old?'#8d857c':'#33231a'),lin(pick(['#3a281c','#8a4a2c','#574630'],R))];row.forEach((c,j)=>pal.set([...c,1],(i*16+j)*4));const ce=SK[k][i%SK[k].length],dk=ce===2||ce===6||ce===11;pal.set([ce%4,Math.floor(ce/4),.9+R()*.16,1],(i*16+14)*4);if(dk&&!old)pal.set([...lin('#1a1310'),1],(i*16+1)*4)}
   const pt=new T.DataTexture(pal,16,N,T.RGBAFormat,T.FloatType);pt.needsUpdate=true;
   const SKH=`
     attribute uvec4 bi;attribute vec4 bw;attribute vec4 clip;uniform sampler2D uAnim;uniform float uT;
     mat4 bn(uint b,int f){int x=int(b)*3;vec4 a=texelFetch(uAnim,ivec2(x,f),0),c=texelFetch(uAnim,ivec2(x+1,f),0),d=texelFetch(uAnim,ivec2(x+2,f),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
     mat4 sk(int f){return bn(bi.x,f)*bw.x+bn(bi.y,f)*bw.y+bn(bi.z,f)*bw.z+bn(bi.w,f)*bw.w;}`;
   const mat=new T.MeshStandardMaterial({roughness:.85,metalness:0,side:T.DoubleSide}),U={uAnim:{value:tx},uPal:{value:pt},uF0:{value:new T.Vector4(...c.face.slice(0,4))},uF1:{value:new T.Vector2(c.face[4],c.face[5])},tSk:{value:tex.skin},tCl:{value:tex.cloth},tCn:{value:tex.cloth_n},tLn:{value:tex.leather_n}};
   patch(mat,{people:1},s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
     attribute uvec4 bi;attribute vec4 bw;attribute float zone;attribute vec4 clip;attribute float row;uniform sampler2D uAnim,uPal;attribute vec2 suv;varying vec2 vSuv;varying vec3 vPal,vCell,vRn;varying float vZone;varying vec3 vRest;
     mat4 bn(uint b,int f){int x=int(b)*3;vec4 a=texelFetch(uAnim,ivec2(x,f),0),c=texelFetch(uAnim,ivec2(x+1,f),0),d=texelFetch(uAnim,ivec2(x+2,f),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
     mat4 sk(int f){return bn(bi.x,f)*bw.x+bn(bi.y,f)*bw.y+bn(bi.z,f)*bw.z+bn(bi.w,f)*bw.w;}`)
    .replace('#include <beginnormal_vertex>',`int f0,f1;float fm;if(clip.y>2.5){float p=mod(clip.z,clip.y);f0=int(clip.x)+int(p);f1=int(clip.x)+int(mod(floor(p)+1.,clip.y));fm=fract(p);}
     else{f0=int(clip.x);f1=f0+int(clip.y)-1;fm=.5+.5*sin(uT*clip.w+clip.z);fm=fm*fm*(3.-2.*fm);}
     mat4 SK=sk(f0)*(1.-fm)+sk(f1)*fm;vec3 objectNormal=mat3(SK)*normal;`)
    .replace('#include <begin_vertex>',`vec3 transformed=(SK*vec4(position,1.)).xyz;float br=sin(uT*1.6+clip.z*3.);transformed+=objectNormal*(.0025*br*step(1.5,zone)*step(zone,3.5));vRest=position;vZone=zone;vPal=texelFetch(uPal,ivec2(int(zone+.5),int(row)),0).rgb;vSuv=suv;vRn=normal;vCell=texelFetch(uPal,ivec2(14,int(row)),0).rgb;`);
    s.fragmentShader=s.fragmentShader.replace('float gAO=1.,','varying vec3 vPal,vCell,vRn;varying vec2 vSuv;varying float vZone;varying vec3 vRest;uniform sampler2D tSk,tCl,tCn,tLn;uniform vec4 uF0;uniform vec2 uF1;float fold(vec3 p,float z){float th=atan(p.x,p.z),s=abs(p.x);if(z>3.5&&z<4.5||z>7.5&&z<8.5||z>9.5&&z<10.5){float w=fb(vec2(p.x*7.+p.z*5.,p.y*1.4));return sin((z>9.5?p.x*34.:th*13.)+w*7.)*.5*smoothstep(1.15,.75,p.y)*.9+fb(vec2(p.x*16.,p.y*5.+p.z*9.))*.7;}      float a=fb(vec2(p.y*15.+s*9.,p.z*8.+p.x*3.)),b=fb(vec2(p.y*5.-s*13.,s*11.+p.z*6.+4.));return (1.-abs(a*2.-1.))*.75+(1.-abs(b*2.-1.))*.6;}float hh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}\nfloat gAO=1.,')
    .replace('#include <color_fragment>',`#include <color_fragment>
     float cl=step(1.5,vZone)*(1.-step(4.5,vZone))+step(7.5,vZone)*(1.-step(10.5,vZone)),le=step(4.5,vZone)*(1.-step(5.5,vZone))+step(12.5,vZone);vec2 cu=abs(vRn.z)>abs(vRn.x)?vRest.xy:vRest.zy;if(abs(vRn.y)>.8)cu=vRest.xz;cu*=5.2;
     if(vZone<.5){vec2 su=(vCell.xy+clamp(vSuv,.004,.996))*vec2(.25,1./3.);vec3 sk_=texture2D(tSk,vec2(su.x,1.-su.y)).rgb;float l_=dot(sk_,vec3(.35,.5,.15));sk_=mix(vec3(l_)*vec3(1.06,.98,.92),sk_,mix(.62,.9,smoothstep(.05,.3,l_)));diffuseColor.rgb*=sk_*vCell.z;}else diffuseColor.rgb*=vPal;
     if(cl>.5){vec3 w_=texture2D(tCl,cu).rgb;diffuseColor.rgb*=w_.r*1.5;float fd=smoothstep(5.,1.,vFogDist);diffuseColor.rgb*=1.-fd*.18*(1.-texture2D(tCl,cu*3.1).r*1.4);diffuseColor.rgb*=(.80+.28*fb(vRest.xy*3.+vRest.z*2.))*(.80+.24*fold(vRest,vZone));}
     float dirt=smoothstep(.45,0.,vRest.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.15,.11),dirt*.35*cl);
     float ar=abs(vRest.x),er=uF0.z;
     if(vZone<.5&&vRest.z>uF0.w-er*2.){float by=uF0.x+er*(1.95-.5*pow((ar-uF0.y)/(er*1.6),2.));float br=smoothstep(er*.36,er*.14,abs(vRest.y-by))*smoothstep(er*1.9,er*1.2,abs(ar-uF0.y-er*.1));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.17,.12,.09),vec3(.8),step(.5,vCell.z*0.+step(1.5,vCell.y)*.9)),br*(.55+.45*hh(floor(vec3(vRest.x*1400.+vRest.y*700.,0.,0.)))));
      vec2 eq=vec2(ar-uF0.y,vRest.y-uF0.x)/er;diffuseColor.rgb*=1.-.10*smoothstep(1.9,.7,length(eq*vec2(.8,1.)));}
     if(vZone>5.5&&vZone<6.5){float q=length(vec2(ar-uF0.y,vRest.y-uF0.x))/er;diffuseColor.rgb=mix(vec3(.13,.075,.04),diffuseColor.rgb*.8,smoothstep(.5,.58,q));diffuseColor.rgb*=smoothstep(.16,.24,q)*.96+.04;}
     if(vZone>.5&&vZone<1.5)diffuseColor.rgb*=.72+.5*hh(floor(vec3(atan(vRest.x,vRest.z)*60.,0.,0.)));`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     if(vFogDist<7.){float ck=step(1.5,vZone)*(1.-step(4.5,vZone))+step(7.5,vZone)*(1.-step(10.5,vZone)),lk=step(4.5,vZone)*(1.-step(5.5,vZone))+step(12.5,vZone);if(ck>.5){float h=fold(vRest,vZone)*.0105*smoothstep(7.,3.,vFogDist);vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),R1=cross(Y,normal),R2=cross(normal,X);float dt=dot(X,R1);vec3 g=sign(dt)*(dFdx(h)*R1+dFdy(h)*R2);normal=normalize(abs(dt)*normal-g);}if(ck+lk>.5){vec2 cu=abs(vRn.z)>abs(vRn.x)?vRest.xy:vRest.zy;if(abs(vRn.y)>.8)cu=vRest.xz;cu*=5.2;vec3 tn=ck>.5?nrm(texture2D(tCn,cu)):nrm(texture2D(tLn,cu));tn.xy*=1.3*smoothstep(7.,3.,vFogDist);normal=normalize(tbn(normal,-vViewPosition,cu)*tn);}}`)
    .replace('#include <opaque_fragment>',`if(vZone<.5){float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*vec3(.55,.16,.09)*fr*.10*dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.5));}
     #include <opaque_fragment>`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=vZone<.5||abs(vZone-11.)<.5?.48:vZone>5.5&&vZone<7.5?.12:vZone<1.5?.5:abs(vZone-5.)<.5?.6:.95;`)});
   const clip=new T.InstancedBufferAttribute(new Float32Array(max*4),4),row=new T.InstancedBufferAttribute(new Float32Array(max),1),lamp=new T.InstancedBufferAttribute(new Float32Array(max*4).fill(-1),4);g.setAttribute('clip',clip);g.setAttribute('row',row);g.setAttribute('lamp',lamp);for(const a of[clip,row,lamp])a.setUsage(T.DynamicDrawUsage);
   const m=new T.InstancedMesh(g,mat,max);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.count=0;m.receiveShadow=true;const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,{uAnim:{value:tx},uT:uTime});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>'+SKH).replace('#include <begin_vertex>',`int f0,f1;float fm;if(clip.y>2.5){float p=mod(clip.z,clip.y);f0=int(clip.x)+int(p);f1=int(clip.x)+int(mod(floor(p)+1.,clip.y));fm=fract(p);}else{f0=int(clip.x);f1=f0+int(clip.y)-1;fm=.5+.5*sin(uT*clip.w+clip.z);fm=fm*fm*(3.-2.*fm);}mat4 SK=sk(f0)*(1.-fm)+sk(f1)*fm;vec3 transformed=(SK*vec4(position,1.)).xyz;`).replace('#include <clipping_planes_vertex>','if(projectionMatrix[2][3]>-.5)gl_Position=vec4(2.,2.,2.,1.);\n#include <clipping_planes_vertex>')};dm.customProgramCacheKey=()=>'ppld';m.customDepthMaterial=dm;
   g.attributes.bi.gpuType=T.IntType;this.kinds[kk]={m,clip,row,lamp,n:0,base:0,max}}
 }
 reset(all){for(const k of Object.values(this.kinds))k.n=all?(k.base=0):k.base}
 mark(){for(const k of Object.values(this.kinds))k.base=k.n}
 add(kind,mx,clip,phase,row,lamp,speed=1.1){const e=mx.elements,k=this.eye&&this.kinds[kind+'_lo']&&Math.hypot(e[12]-this.eye.x,e[14]-this.eye.z)>9?this.kinds[kind+'_lo']:this.kinds[kind];if(k.n>=k.max)return;const i=k.n++,c=CLIP[clip];k.m.setMatrixAt(i,mx);k.clip.setXYZW(i,c[0],c[1],phase,speed);k.row.setX(i,row%12);lamp?k.lamp.setXYZW(i,...lamp):k.lamp.setXYZW(i,0,0,0,-1)}
 done(){for(const k of Object.values(this.kinds)){k.m.count=k.n;k.m.visible=k.n>0;k.m.instanceMatrix.needsUpdate=k.clip.needsUpdate=k.row.needsUpdate=k.lamp.needsUpdate=true}}
}
