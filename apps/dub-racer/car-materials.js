// MAZZ MIDSHIPの塗り分け。作者のポートフォリオのCG(masato-lab.com/portfolio/mazz-midship)に合わせ、車体の座標(m)で決める。
// 白い艶消しの車体と屋根・柱、黒いガラス、溝の中の一本のライト、一続きの赤い帯と橙の端、側面の黒い吸気口、濃い灰色の円盤ホイール。
import * as T from './three.module.min.js';
const COMMON=`varying vec3 vL,vN0;uniform float uBrake,uNight;
float bx(float v,float a,float b){float w=fwidth(v)*.75+.0008;return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
float lt(float v,float a){float w=fwidth(v)*.75+.0008;return 1.-smoothstep(a-w,a+w,v);}
float ln(float v,float w){float f=fwidth(v);return (1.-smoothstep(w,w+f*1.2,abs(v)))*min(1.,w*3./f);}
`;
const uniforms=night=>({uBrake:{value:0},uNight:{value:night?1:0}});
function mask(m,u,color,emissive='',normal='',key){
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vN0;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;vN0=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform mat3 normalMatrix;\n'+COMMON)
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat ax=abs(vL.x),y=vL.y,z=vL.z,gloss=0.;vec3 glow=vec3(0.);\n'+color)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,gloss);')
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+normal+(normal?'\nnonPerturbedNormal=normal;':''))
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;\n'+emissive)};
 m.customProgramCacheKey=()=>'mazz-'+key;return m}
const paint=color=>({color,metalness:0,roughness:.46,clearcoat:.45,clearcoatRoughness:.22,envMapIntensity:.8,side:T.DoubleSide});
export function carMaterials(color,night=false){
 const u=uniforms(night);
 const body=mask(new T.MeshPhysicalMaterial(paint(color)),u,`
  // 前: 凹みの奥の面だけが白いライトで、両端が橙。凹みの上下の縁と端の壁は車体の色
  float f=bx(y,.594,.705)*lt(z,-1.97)*lt(ax,.921)*step(vN0.y,.74)*step(-.05,vN0.y)*step(vN0.z,-.45)*step(abs(vN0.x),.6),fa=smoothstep(.765,.772,ax);
  // 後: 一続きの赤い帯。中央は下側が欠けて細い。両端の橙は角を少し回り込み、上の角を面取りして終わる
  float rt=clamp((y-.785)/.176,0.,1.),r=step(1.5,z)*(1.-lt(z,max(2.034,mix(2.005,2.128,rt))))*bx(y,.785+.35*max(0.,2.066-z),.961)*(1.-lt(y,.843)*lt(ax,.54-.08*clamp((y-.785)/.058,0.,1.))),ra=smoothstep(.817,.824,ax);
  float plate=(1.-lt(z,2.05))*lt(ax,.335)*bx(y,.555,.705);
  // 側面の吸気口: 彫り込みの突き当たりの壁が口。縁の丸みは白く残し、手前の床は奥へ向かって陰る
  float zw=.930+(y-.54)*.21,ri=min(.966+(y-.54)*.13,.989),inside=step(.55,ax)*lt(ax,ri+.004)*step(y,.815)*step(.46,y),iny=smoothstep(.50,.54,y)*(1.-smoothstep(.765,.80,y)),intake=inside*smoothstep(zw-.03,zw+.012,z)*lt(z,1.12)*max(iny,smoothstep(zw,zw+.02,z)),ao=inside*iny*lt(z,1.12)*(.38*smoothstep(zw-.40,zw,z)+.55*pow(smoothstep(zw-.12,zw,z),1.5));
  // 扉の合わせ目
  float seam=max(ln(z+.80-.06*(y-.6)-1.4*pow(max(y-.8,0.),2.),.0035)*bx(y,.24,.99),max(ln(z-.862-.02*(y-.95),.0035)*bx(y,.8,1.17),ln(z-.84,.0035)*bx(y,.22,.5)))*step(.6,ax);
  float groove=smoothstep(.572,.594,y)*lt(y,.702)*lt(z,-1.97)*lt(ax,.921)*(1.-f);
  diffuseColor.rgb*=(1.-.42*groove)*(1.-min(.93,ao))*(1.-.72*seam);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),max(plate,intake));
  vec3 fc=mix(vec3(1.),vec3(1.,.42,.005),fa),rcol=mix(vec3(1.,.006,.004),vec3(1.,.42,.005),ra);
  diffuseColor.rgb=mix(diffuseColor.rgb,fc,f);diffuseColor.rgb=mix(diffuseColor.rgb,rcol*.8,r);gloss=max(f,r)*.6;
  glow=f*fc*mix(mix(.55,.22,fa),mix(3.4,.8,fa),uNight)+r*rcol*(mix(.3,.75,uNight)+uBrake*4.2*(1.-ra));
 `,'',`if(f>.5)normal=normalize(normalMatrix*vec3(vL.x*.12,.35,-.93));if(r>.5)normal=normalize(normalMatrix*vec3(sign(vL.x)*smoothstep(.8,1.1,ax),.12,1.15-smoothstep(.8,1.1,ax)*.7));`,'body-v9');
 const canopy=mask(new T.MeshPhysicalMaterial(paint(color)),u,`
  float hw=.80-.44*(y-1.);
  // 前窓: 両わきはAピラー。根元が太く、屋根へ向かって細くなる
  float ws=lt(z,-.2)*lt(ax,hw-.125+.13*(y-1.))*lt(y,1.405-.05*ax*ax)*step(vN0.z,-.12);
  // 後窓: 屋根の折れ目からエンジンフードの際まで、左右も面の端近くまで。上の辺は屋根の丸みに沿わせず、後ろから見て真っすぐにする
  float rb=1.197-.055*ax*ax,rt=1.405-.066*ax*ax,rx=.645+.53*(1.37-y)-.03;vec3 rq=vec3((rt-y)*1.6,y-rb-.012,rx-ax);float rr=.022,ra=min(rq.x,rq.y*1.6),rd=min(max(ra,rr),max(rq.z,rr))-length(max(vec2(rr-ra,rr-rq.z),0.));rd=min(min(ra,rq.z),rd);
  float rw=step(.78,z)*(1.-lt(rd,0.));
  // 横窓: 屋根から折れた内側の面だけ。前後の角は扉の合わせ目に、上端は後窓の上端に揃える
  float sg=smoothstep(-1.,1.,(abs(vN0.x)-.80)/(fwidth(vN0.x)+.012))*lt(z,.863+.55*(1.135-y))*(1.-lt(z,-.722+.86*(y-.985)))*lt(y,1.396-.072*(z-.22)*(z-.22))*step(.4,ax);
  float g=clamp(max(max(ws,rw),sg),0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.014,.016),g);gloss=g;
 `,'',`{vec3 gn=vec3(0.);gn+=ws*normalize(vec3(vL.x*.6,.80,-.60));gn+=rw*normalize(vec3(vL.x*.5,.84,.54));gn+=sg*normalize(vec3(sign(vL.x)*.93,.34,(z-.1)*.16));if(g>.5)normal=normalize(normalMatrix*gn);} // ガラスは滑らかな面として映す
`,'canopy-v13');
 const tyre=mask(new T.MeshStandardMaterial({color:0x343435,roughness:.82,envMapIntensity:.6,side:T.DoubleSide}),u,`
  vec2 wc=vec2(y-.405,z-(z>0.?1.5:-1.36));float wr=length(wc),disc=step(.80,ax)*lt(wr,.318);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.106,.11),disc);diffuseColor.rgb*=1.-.6*disc*max(ln(wr-.312,.006),max(ln(wr-.205,.004),ln(wr-.062,.004)));
 `,'',`if(disc>.5){ // 円盤: 外周の平らな縁、一段沈んだ皿、中心の軸
   float tilt=wr>.215?0.:wr>.19?.75:wr>.066?-.16:wr>.05?.8:0.;vec2 rd=wc/max(wr,.001);vec3 dn=normalize(vec3(sign(vL.x),rd*tilt));normal=normalize(normalMatrix*dn);roughnessFactor=.5;}`,'tyre-v6');
 const metal=mask(new T.MeshStandardMaterial({color:0x3c3d40,metalness:0,roughness:.5,side:T.DoubleSide,envMapIntensity:.6}),u,`
  vec2 wc=vec2(y-.405,z-(z>0.?1.5:-1.36));float wr=length(wc),disc=step(.80,ax)*step(wr,.33);diffuseColor.rgb=vec3(.105,.106,.11)*(disc>.5?1.:.5);diffuseColor.rgb*=1.-.6*disc*max(ln(wr-.205,.004),ln(wr-.062,.004));
 `,'',`if(disc>.5){float tilt=wr>.215?0.:wr>.19?.75:wr>.066?-.16:wr>.05?.8:0.;vec2 rd=wc/max(wr,.001);normal=normalize(normalMatrix*normalize(vec3(sign(vL.x),rd*tilt)));}`,'metal-v6');
 const mirror=new T.MeshPhysicalMaterial({color:0x101112,roughness:.35,clearcoat:.6,side:T.DoubleSide});
 const list=[body,canopy,tyre,metal,mirror];list.brake=u.uBrake;return list}
