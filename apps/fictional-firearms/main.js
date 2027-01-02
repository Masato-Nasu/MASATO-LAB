(()=>{
const VER=new URL(document.currentScript.src).search;
/* 日本語以外の端末では英語で表示する */
const ja=/^ja/i.test(navigator.language||'ja'),L=(a,b)=>ja?a:b;
const $=i=>document.getElementById(i),cv=$('c'),V=THREE.Vector3,rad=Math.PI/180;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);

/* ---- 調整する値 ---- */
const MAX=33;        // 引ける長さ(mm)
const CH=-37;         // 薬室の入口の位置(mm)
const LOADED=0;        // 拾った時に薬室へ弾が入っている確率。0なら必ず空で、引いて離すと入る
const BORE=9.5; // 銃身の中心の高さ
const PEEK={yaw:0,pitch:107*rad,tilt:-33*rad,zoom:.27}; // のぞく時の角度

let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true})}catch{$('hint').textContent=L('この端末では3Dを表示できません','3D is not available in this browser');$('hint').classList.add('on');return}
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,40,4000);

/* 映り込み用の簡単な部屋 */
{const E=new THREE.Scene();E.background=new THREE.Color(0x26282b);
 const b=(c,i,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);E.add(m)};
 b(0xffffff,7,-3,7,5,7,3);b(0xdfe8ff,3,8,2,3,2,7);b(0xffe8cc,1.6,-8,-1,2,3,6);b(0x8a837a,1,0,-6,-2,12,8);
 S.environment=new THREE.PMREMGenerator(R).fromScene(E,.03).texture}
const sun=new THREE.DirectionalLight(0xfff3e2,2.6);sun.position.set(-170,330,480);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-260,right:260,top:260,bottom:-260,near:50,far:1100});sun.shadow.bias=-.0006;sun.shadow.normalBias=.5;sun.shadow.radius=5;
S.add(sun,new THREE.HemisphereLight(0xffffff,0x77706a,.7));

/* 地面 */
const T=new THREE.TextureLoader(),tx=u=>{const t=T.load(u);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,3);t.anisotropy=8;return t};
const K=1371/1147,GH=410,plane=(t,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(GH*K*7,GH*3),new THREE.MeshStandardMaterial({map:t,roughness:1,envMapIntensity:.25,transparent:z>0,opacity:z>0?0:1}));m.position.z=z;m.receiveShadow=true;S.add(m);return m};
const g0=plane(tx('./ground.jpg'+VER),0),g1=plane(tx('./ground-soft.jpg'+VER),.4);

/* 傷とざらつき */
const noise=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');f(x,n);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const worn=noise(512,(x,n)=>{x.fillStyle='#8c8c8c';x.fillRect(0,0,n,n);for(let i=0;i<900;i++){const r=Math.random()*26+3,X=Math.random()*n,Y=Math.random()*n,g=x.createRadialGradient(X,Y,0,X,Y,r),d=Math.random()<.5?'0,0,0':'255,255,255';g.addColorStop(0,`rgba(${d},.09)`);g.addColorStop(1,`rgba(${d},0)`);x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)}
 for(let i=0;i<170;i++){x.strokeStyle=`rgba(255,255,255,${Math.random()*.3})`;x.lineWidth=Math.random()*.9+.2;const X=Math.random()*n,Y=Math.random()*n,l=Math.random()*60;x.beginPath();x.moveTo(X,Y);x.lineTo(X+l,Y+(Math.random()-.5)*14);x.stroke()}});
const grit=noise(256,(x,n)=>{const d=x.createImageData(n,n);for(let i=0;i<d.data.length;i+=4){const v=110+Math.random()*70;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0)});
/* CADには貼り付け座標がないので、3方向から投影する */
const tri=(m,t,s,wear)=>{m.onBeforeCompile=h=>{h.uniforms.tN={value:t};
 h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP,oN;').replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;oN=normal;');
 h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tN;varying vec3 oP,oN;float tr(){vec3 w=pow(abs(oN),vec3(4.));w/=w.x+w.y+w.z+1e-5;vec3 p=oP*'+s.toFixed(4)+';return texture2D(tN,p.zy).r*w.x+texture2D(tN,p.zx).r*w.y+texture2D(tN,p.xy).r*w.z;}')
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat q=tr();roughnessFactor=clamp(roughnessFactor+(.55-q)*'+wear.toFixed(2)+',.12,1.);diffuseColor.rgb*=.55+q*.85;')};
 m.customProgramCacheKey=()=>s+'_'+wear;return m};
/* 樹脂の細かいシボ。貼り付け座標なしで、面の凹凸だけを付ける */
const grain=(c,t,s,amp)=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.7,side:2});m.onBeforeCompile=h=>{h.uniforms.tN={value:t};
 h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP,oN;').replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;oN=normal;');
 h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tN;varying vec3 oP,oN;float tr(){vec3 w=pow(abs(oN),vec3(6.));w/=w.x+w.y+w.z+1e-5;vec3 p=oP*'+s.toFixed(4)+';return texture2D(tN,p.zy).r*w.x+texture2D(tN,p.zx).r*w.y+texture2D(tN,p.xy).r*w.z;}')
 .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float hh=tr();vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 gr=sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2)*'+amp.toFixed(3)+';normal=normalize(abs(det)*normal-gr);diffuseColor.rgb*=.8+hh*.5;}')};
 m.customProgramCacheKey=()=>'g'+s+amp;return m};
const mat=(c,r,m,t,s,w,o={})=>tri(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:2,...o}),t,s,w);
const steel=mat(0x68696d,.44,.8,worn,.011,.7),dark=mat(0x55565a,.42,.75,worn,.02,.6),poly=mat(0x47494b,.82,0,grit,.09,.3),inner=mat(0x7d7a75,.34,1,worn,.02,.5);

/* 銃。向きと薬室の位置は3丁とも揃えてある(+z 銃口、+y 上)
   mid: 眺める中心 / rest: 地面に置いた時の高さ / rear,front: 照門と照星の上端 / grip: 手首 / mag: 弾倉に入る数 / box: つまめる範囲 */
const GUNS={
 '0114':{name:'TYPE 0114',btn:'0114',paint:'0114',mid:[-34,-49],rest:19.5,rear:[31,-105],front:[30,54],mag:17,mw:[-91,-98,33],eye:290,tilt:0,back:3.5,pivot:0,grip:[-45,-85],tip:62,box:[-27,-14,-172,27,32,-102],dot:[27.6,42.2],own:1,
  slide:[0x68696d,.44,.8],body:[0x68696d,.44,.8],grips:0x47494b,mark:{x:-10.69,y:13.45,z:-59,w:18,arc:1}},
 hypenyx:{name:'HYPENYX .45',btn:'HYPENYX',paint:'HYPENYX',mid:[-50,-20],rest:19,rear:[27.5,-93],front:[27.5,39],mag:13,mw:[-119,-94,35.5],eye:180,rod:[-5.9,-22,80,4],lug:47,tilt:1.7,back:4,pivot:51,grip:[-62,-82],tip:88,box:[-24,-8,-128,24,32,-52],fat:1.18,ham:[-8.502,-95.871],
  slide:[0x4d4e51,.5,.62],body:[0x4d4e51,.5,.62],grips:0x3f4143,mark:{x:15.53,y:-22.3,z:-81.6,w:21,down:1},screw:[-17.7,-68.6]},
 g2026:{name:'G2026',btn:'G2026',paint:'G2026',mid:[-36,-30],rest:15.5,rear:[22.55,-94.8],front:[22.55,-41.7],mag:10,mw:[-82,-91,33],mb:-17,eye:170,rod:[-4.1,-16,45,3.7],lug:43.5,tilt:2.1,back:3.6,pivot:44,grip:[-46,-68],tip:52,box:[-22,-4,-126,22,30,-58],insert:1,
  satin:1,slide:[0xc2c4c6,.34,.9],body:[0xc2c4c6,.34,.9],grips:0x3c3d3f,mark:{x:-8.48,y:15.65,z:-21.5,w:22}}};
const ORDER=['0114','hypenyx','g2026'];
/* 口径ごとの性格。up 跳ね上がり, back 押される強さ, k/d 戻る速さと粘り, slide スライドの速さ, snd 音の高さ, hole 跡の大きさ, swing 的の揺れ
   撃った時のスライド: slide 下がる速さ, dwell 一番後ろで止まって見える時間(秒), ret 戻る勢い。実銃は約0.05秒で画面では見えないので、2倍ほどに延ばしてある
   up2 スライドが後ろに当たった衝撃, dn 閉じた時に銃口が下がる強さ */
const CAL={9:{up:2.7,up2:1.1,dn:.9,back:780,k:270,d:23,slide:1500,dwell:.02,ret:12500,snd:1.12,vol:.88,flash:85,hole:30,swing:1.25,ring:1.06,cs:1.08},
 45:{up:2.9,up2:1.4,dn:1.1,back:1080,k:120,d:14.5,slide:1150,dwell:.035,ret:8500,snd:.76,vol:1,flash:125,hole:44,swing:2.5,ring:.84,cs:.8}};
let cal=CAL[9];
let gun=new THREE.Group(),barrel,cur,bolt,round,stack,cfg=GUNS['0114'],id='0114',G;
const add=(o,to=G)=>{o.castShadow=o.receiveShadow=true;to.add(o);return o};
const glow=c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.55,roughness:.4});
/* 握りの石目: 小さな粒を敷き詰めた凹凸 */
const pebble=noise(512,(x,n)=>{x.fillStyle='#2e2e2e';x.fillRect(0,0,n,n);const P=[];for(let k=0;k<9000&&P.length<620;k++){const r=7+Math.random()*7,X=Math.random()*n,Y=Math.random()*n;if(P.every(([a,b,c])=>{let u=Math.abs(a-X),v=Math.abs(b-Y);u=Math.min(u,n-u);v=Math.min(v,n-v);return Math.hypot(u,v)>(r+c)*.86}))P.push([X,Y,r])}
 for(const[X,Y,r]of P){const a=Math.random()*3,e=.75+Math.random()*.25,h=112+Math.random()*62|0;for(const dx of[-n,0,n])for(const dy of[-n,0,n]){if(X+dx<-20||X+dx>n+20||Y+dy<-20||Y+dy>n+20)continue;x.save();x.translate(X+dx,Y+dy);x.rotate(a);x.scale(1,e);const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgb(${h},${h},${h})`);g.addColorStop(.6,`rgb(${h*.8|0},${h*.8|0},${h*.8|0})`);g.addColorStop(1,'rgba(40,40,40,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();x.restore()}}});
pebble.anisotropy=8;
const stipM=new THREE.MeshStandardMaterial({color:0x606264,map:pebble,bumpMap:pebble,bumpScale:3,roughness:.6,side:2}),logoM=new THREE.MeshStandardMaterial({color:0x252627,roughness:.6,side:2,envMapIntensity:.6}),metalM=mat(0x9a9385,.36,.85,worn,.03,.35);
/* 銀のスライドのヘアライン */
const brushed=noise(512,(x,n)=>{x.fillStyle='#8c8c8c';x.fillRect(0,0,n,n);for(let i=0;i<5200;i++){const v=Math.random()<.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${Math.random()*.11})`;const X=Math.random()*n,Y=Math.random()*n,l=60+Math.random()*320;x.fillRect(X,Y,l,1);x.fillRect(X-n,Y,l,1)}});brushed.anisotropy=8;
const magM=mat(0x4a4b4e,.42,.75,worn,.02,.45);
const steelM=mat(0x8b8c8e,.3,.95,worn,.03,.35);
const redM=new THREE.MeshStandardMaterial({color:0xc4281c,roughness:.5}),silverM=mat(0xb8babc,.32,.95,worn,.02,.4);
/* 窓からのぞける所だけの、見た目用の中身 */
const lathe=(pts,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),48),m);o.rotation.x=Math.PI/2;return o};
const brass=mat(0xd9a441,.24,1,worn,.03,.45),copper=mat(0xb8663f,.27,1,worn,.03,.4),nickel=mat(0xb9b4a8,.3,1,worn,.03,.4);
/* 9mm は細く先がとがり気味。.45 は太く短く、先が丸い */
const cartridge=()=>{const g=new THREE.Group(),b=!!cfg.fat;
 g.add(add(lathe(b?[[2.7,.4],[2.76,.02],[2.9,0],[5.45,0],[5.6,.02],[5.95,.35],[5.95,1.3],[5,1.7],[5,2.7],[5.95,3.6],[5.85,22.8]]:[[2.3,.35],[2.36,.02],[2.46,0],[4.5,0],[4.62,.02],[4.95,.3],[4.95,1.2],[4.1,1.6],[4.1,2.5],[4.9,3.3],[4.8,19]],brass),g));
 g.add(add(lathe(b?[[0,.14],[2.35,.14],[2.5,.18],[2.65,.45]]:[[0,.12],[1.95,.12],[2.1,.16],[2.25,.4]],nickel),g));
 g.add(add(lathe(b?[[5.6,22.8],[5.6,25.2],[5.35,27.4],[4.65,29.6],[3.4,31.2],[1.8,32],[0,32.2]]:[[4.5,19],[4.5,21],[4.2,24],[3.3,27],[1.8,28.9],[0,29.5]],copper),g));return g};
/* 書体はヘルベチカ1つ(どの端末でも同じになるよう、必要な字だけ埋め込む) */
const onFont=f=>document.fonts.load('700 100px Heros','ADMIRAL0114').then(f,f);
const markT=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=192;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 onFont(()=>{x.font='700 178px Heros';x.textAlign='center';x.textBaseline='alphabetic';const w=(c,o)=>{x.fillStyle=c;x.fillText('ADMIRAL',512+o*.6,160+o,980)};w('rgba(200,195,188,.16)',2.5);w('#121213',0);t.needsUpdate=true});
 return new THREE.MeshStandardMaterial({map:t,transparent:true,opacity:.6,depthWrite:false,roughness:.6,metalness:.3,side:2,polygonOffset:true,polygonOffsetFactor:-2})})();
/* 刻印 ADMIRAL を面に沿って置く */
const engrave=(m,to)=>{for(const side of m.down?[1,-1]:[1]){const g=new THREE.PlaneGeometry(1,1,1,16),p=g.attributes.position,n=g.attributes.normal,sx=Math.sign(m.x)*side;
 for(let i=0;i<p.count;i++){const a=p.getX(i)*m.w,b=p.getY(i)*m.w*192/1024;let y=m.y+b,z=m.z+a,d=0;
  if(m.down){y=m.y-.918*a*sx+.396*b;z=m.z-.396*a*sx-.918*b}else if(m.arc)d=Math.max(0,y-13.95);
  p.setXYZ(i,m.x*side+d*d/10.6,y,z);n.setXYZ(i,sx,d/5.3,0)}
 to.add(new THREE.Mesh(g,markT))}};
/* 角の擦れ。離れると消え、近づくとうっすら見える */
const edgeM=new THREE.LineBasicMaterial({color:0xb5aa9c,transparent:true,opacity:.03,depthWrite:false});
const built={};
const build=k=>{if(built[k])return built[k];const g=built[k]={},M=MESHES[k];cfg=GUNS[k];G=g.gun=new THREE.Group();g.bolt=new THREE.Group();g.barrel=new THREE.Group();g.mag=new THREE.Group();g.ham=new THREE.Group();if(cfg.ham)g.ham.position.set(0,...cfg.ham);G.add(g.bolt,g.barrel,g.mag,g.ham);
 /* 刻印の底は、地の色を少し暗くしただけの同じ金属 */
 const ik=new THREE.MeshStandardMaterial({color:new THREE.Color(cfg.slide[0]).multiplyScalar(cfg.satin?.36:.3),roughness:.62,metalness:cfg.slide[2]*.8,envMapIntensity:.8});
 const gr=grain(cfg.grips,pebble,.155,.17);
 const mt=(a,w)=>cfg.satin?mat(...a,brushed,.022,.45):mat(...a,worn,.011,w),look={slide:mt(cfg.slide,.7),body:mt(cfg.body,.7),bcomp:mt(cfg.body,.7),grip:gr,mag:gr,tube:magM,dark,sdark:dark,hammer:dark,barrel:inner,ink:ik,sink:ik,stip:stipM,logo:logoM,metal:metalM,black:mat(0x424345,.52,.45,worn,.03,.3),red:redM,silver:silverM,syellow:glow(0xe6e000),sgreen:glow(0x3fd45a),sred:glow(0xe2402a)};
 const u=Uint8Array.from(atob(M.data),c=>c.charCodeAt(0)).buffer;
 for(const m of M.parts){const q=new THREE.BufferGeometry(),p=Float32Array.from(new Int16Array(u,m.p,m.v*3),x=>x*M.s);
  q.setAttribute('position',new THREE.BufferAttribute(p,3));q.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(u,m.m,m.v*4),4,true));
  q.setIndex(new THREE.BufferAttribute(m.b?new Uint32Array(u,m.i,m.f):new Uint16Array(u,m.i,m.f),1));
  if(m.n==='stip'){const w=new Float32Array(m.v*2);for(let i=0;i<m.v;i++){w[2*i]=p[3*i+2]/19;w[2*i+1]=p[3*i+1]/19}q.setAttribute('uv',new THREE.BufferAttribute(w,2))}
  const to=m.n[0]==='s'&&m.n!=='silver'&&m.n!=='stip'?g.bolt:m.n==='barrel'||m.n==='bcomp'?g.barrel:m.n==='mag'||m.n==='tube'?g.mag:m.n==='hammer'?g.ham:G;if(to===g.ham)q.translate(0,-cfg.ham[0],-cfg.ham[1]);add(new THREE.Mesh(q,look[m.n]),to);
  if(m.n==='slide'||m.n==='body'||m.n==='bcomp')to.add(new THREE.LineSegments(new THREE.EdgesGeometry(q,28),edgeM))}
 M.data=null;
 const L=p=>{const o=lathe(p,inner);o.position.y=BORE;add(o,g.barrel)};
 if(cfg.own)L([[4.5,40],[4.5,-9],[5.02,-10],[5.02,CH+1.1],[5.9,CH],[8.8,CH],[9.3,CH+.5],[9.3,-8],[8.6,-6],[8.6,50]]);
 if(cfg.insert)L([[4.5,-12],[5.02,-14],[5.02,CH+1.1],[5.9,CH],[8.1,CH],[8.1,-12]]);
g.round=cartridge();g.barrel.add(g.round);g.round.position.set(0,BORE,CH-.35);
/* 弾倉の上から見える弾と、弾を押さえる縁 */
const ramp=g.barrel;g.stack=[];
 const [mY,mZ,mD]=cfg.mw,mT=-3.6,mS=(-62-mZ)/(mT-mY),fat=cfg.fat||1;/* 弾倉の下端, 上端の高さ, 傾き */
 [[0,-1.2]].forEach(([x,y])=>{const c=cartridge();c.position.set(x,y,-62+(y+1.2)*mS-(cfg.fat?16.1:14.8));g.mag.add(c);g.stack.push(c)});
 /* 弾倉の胴。上の口は水平、胴は握りの傾きに沿う。弾はこの中に収まる。元の筒(tube)がある銃は、mb より上だけ作る */
 {const h=mT-(cfg.mb??mY+3),b=new THREE.BoxGeometry(15.6,h,mD),p=b.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+p.getY(i)*mS);b.computeVertexNormals();
  const m=new THREE.Mesh(b,magM),y=mT-h/2;m.position.set(0,y,-62+(y-mT)*mS);add(m,g.mag);g.magD=new V(0,-1,-mS).normalize()}
for(const k of[-1,1]){const w=new THREE.Mesh(new THREE.BoxGeometry(1.1,5.4,mD-6),magM);w.position.set(k*7.2,-2.2,-63.5);add(w,g.mag)}
/* 弾倉から薬室へ弾を導くスロープ。中央が丸くくぼんだ、磨かれた面 */
{const nx=28,nt=16,pos=[],idx=[],z0=-47,z1=CH+.6,W=8.2;
 for(let t=-1;t<=nt;t++)for(let i=0;i<=nx;i++){const u=Math.max(t,0)/nt,x=(i/nx*2-1)*W,b=mix(-7.5,BORE-5.3,u**.85),rr=mix(6.6,5.3,u),dip=Math.abs(x)<rr?rr-Math.sqrt(rr*rr-x*x):rr;
  pos.push(x,t<0?-22:b+Math.min(dip,mix(4.2,3,u)),mix(z0,z1,u))}
 for(let t=0;t<=nt;t++)for(let i=0;i<nx;i++){const a=t*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 add(new THREE.Mesh(g,mat(0xa39f98,.24,1,worn,.02,.45)),cfg.own?G:ramp)}

 if(cfg.screw)for(const k of[-1,1]){const h=new THREE.Mesh(new THREE.CylinderGeometry(3.1,3.9,1.8,32),silverM),x=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.7,.1,6),dark);h.rotation.z=x.rotation.z=-k*Math.PI/2;h.position.set(k*16,...cfg.screw);x.position.set(k*16.92,...cfg.screw);add(h);add(x)}
 engrave(cfg.mark,k==='0114'?g.bolt:k==='g2026'?g.barrel:G);
 /* スプリングガイドの軸と、縮むバネ。軸は動かず、スライドだけが下がるので前へ突き出して見える */
 if(cfg.rod){const[y,z0,z1,rr]=cfg.rod,o=lathe([[0,z1],[rr-.4,z1],[rr,z1-.5],[rr,z0],[0,z0]],steelM);o.position.y=y;add(o);
  const P=[],N=15;for(let i=0;i<=N*18;i++){const a=i/18*Math.PI*2;P.push(new V(Math.cos(a)*(rr+.85),Math.sin(a)*(rr+.85),i/(N*18)))}
  g.spring=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),N*18,.01,6),steelM);
  /* 針金の太さは縮んでも変えないよう、毎回形を作り直さず太さだけ別に持つ */
  const a=g.spring.geometry.attributes.position,b=g.spring.geometry.attributes.normal;g.wire=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){const nx=b.getX(i),ny=b.getY(i),nz=b.getZ(i);g.wire.set([a.getX(i)+nx*.54,a.getY(i)+ny*.54,nz*.55],i*3);a.setXYZ(i,a.getX(i)+nx*.54,a.getY(i)+ny*.54,a.getZ(i)-nz*.01)}
  g.springZ=Float32Array.from({length:a.count},(_,i)=>a.getZ(i));g.spring.position.set(0,y,z0);g.spring.frustumCulled=false;g.sl=cfg.lug-z0;add(g.spring)}
 if(cfg.dot){const m=new THREE.Mesh(new THREE.CircleGeometry(1.05,20),new THREE.MeshBasicMaterial({color:0xffffff,side:2}));m.position.set(0,...cfg.dot);G.add(m)}
 return g};
/* 地面に白ペンキで書かれた 0114。銃はその上に落ちている */
const paint=[0].map(()=>{const c=document.createElement('canvas');c.width=2048;c.height=700;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 const draw=()=>{const txt=cfg.paint;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,2048,700);x.font='700 900px Heros';x.fillStyle='#efede6';x.textAlign='center';x.textBaseline='alphabetic';const m=x.measureText(txt),k=690/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent);
  const q0=Math.min(k,2036/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight));x.save();x.translate(1024,350);x.scale(q0,q0);x.fillText(txt,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);x.restore();c.k=q0*(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/2048;
  /* 剥げ */x.globalCompositeOperation='destination-out';for(let i=0;i<4200;i++){const q=Math.random()**5*9+.6;x.globalAlpha=.35+Math.random()*.65;x.beginPath();x.ellipse(Math.random()*2048,Math.random()*700,q*(1+Math.random()),q,Math.random()*3,0,7);x.fill()}
  for(let i=0;i<26;i++){let X=Math.random()*2048,Y=Math.random()*700;for(let j=0;j<60;j++){X+=Math.random()*14-7;Y+=Math.random()*14-7;x.globalAlpha=.5;x.beginPath();x.arc(X,Y,Math.random()*4.5,0,7);x.fill()}}t.needsUpdate=true};
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,700/2048),new THREE.MeshStandardMaterial({map:t,transparent:true,opacity:1,roughness:.85,envMapIntensity:.3,depthWrite:false}));m.position.z=.15;m.receiveShadow=true;m.renderOrder=-1;S.add(m);m.draw=()=>{draw();m.k=c.k;lay()};return m});
g1.renderOrder=0;
const lamp=new THREE.PointLight(0xfff1dc,0,130,1.2);S.add(lamp);

/* ---- 状態 ---- */
const B=new THREE.Matrix4().makeBasis(new V(0,0,1),new V(0,1,0),new V(-1,0,0)),QB=new THREE.Quaternion().setFromRotationMatrix(B);
let held=false,lift=0,pull=0,want=0,vel=0,grab=null,manual=false,saved=null,still=0,seen=false,ready=false,key=false,heard='';
const view={yaw:0,pitch:0,tilt:0,zoom:1},goal={yaw:0,pitch:0,tilt:0,zoom:1};
let mag=0,locked=false,cocked=false,hamA=0,mode='hold';
const setMag=n=>{mag=n;stack.forEach((c,i)=>c.visible=i<n)};
let roll=()=>{round.visible=Math.random()<LOADED;seen=false;locked=cocked=feeding=rear=false;setMag(cfg.mag);sweep()};
/* ハンマー。下がるスライドに押されて起き、COCK で止まる。撃つと落ちる
   PUSH: [スライドの下がり(mm), 押される角度(度)] は、部品の断面どうしが当たらない角度を計算したもの */
const COCK=52,PUSH=[[0,0],[2,7],[4,16],[8,31],[13,46],[20,59],[28,66],[33,66]];
const hammer=dt=>{let i=1;while(i<PUSH.length-1&&pull>PUSH[i][0])i++;const[a,b]=PUSH[i-1],[c,d]=PUSH[i],push=mix(b,d,clamp((pull-a)/(c-a),0,1));
 if(push>=COCK)cocked=true;hamA=Math.max(push,cocked?COCK:0,hamA-4200*dt);cur.ham.rotation.x=-hamA*rad};
/* 弾倉の一番上の弾を薬室へ送る */
const feed=()=>{if(!round.visible&&mag>0){setMag(mag-1);round.visible=true;feeding=true}};
/* 薬室の弾は、下がるスライドの爪に引かれて一緒に下がり、OUT まで来ると右へ飛び出す。
   閉まる時は、弾倉の一番上の弾がスライドに押され、スロープを上がって薬室へ入る */
const OUT=MAX-3;let feeding=false,rear=false;const loose=[];
const carry=()=>{if(grab){if(pull>=OUT){rear=true;if(round.visible)toss()}else if(rear&&pull<OUT-4){rear=false;feed()}}
 const ex=Math.max(0,pull-cfg.back),u=feeding?ease(clamp(ex/(OUT-cfg.back),0,1)):0;if(pull<=0)feeding=false;
 round.position.set(0,BORE-10.7*u,CH-.35-ex);round.rotation.x=-.32*Math.sin(Math.PI*u)};
/* 飛び出した弾。地面に落ちて、そこに残る */
const toss=()=>{gun.updateMatrixWorld(true);const g=round.clone(),q=gun.getWorldQuaternion(new THREE.Quaternion()),w=v=>v.applyQuaternion(q);round.getWorldPosition(g.position);round.getWorldQuaternion(g.quaternion);round.visible=false;S.add(g);
 loose.push({g,v:w(new V(-240-Math.random()*110,150+Math.random()*80,40+Math.random()*110)),w:w(new V(Math.random()*3-1.5,-13-Math.random()*5,Math.random()*4-2)),n:0,q:null});
 if(loose.length>18)S.remove(loose.shift().g);hit('tick',.3,0,.9);buzz(14)};
const LOW=()=>cfg.fat?6:5,fall=dt=>{for(const c of loose){if(c.n>3)continue;c.v.z-=3600*dt;c.g.position.addScaledVector(c.v,dt);
 if(c.q)c.g.quaternion.slerp(c.q,1-Math.exp(-dt*22));else{const a=c.w.length();c.g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(c.w.clone().divideScalar(a),a*dt))}
 if(c.g.position.z<LOW()){c.g.position.z=LOW();c.v.z*=-.3;c.v.x*=.5;c.v.y*=.5;if(c.n<3)hit('case',.2/(c.n+1),0,.62+Math.random()*.08);
  if(!c.q){const a=new V(0,0,1).applyQuaternion(c.g.quaternion),b=a.clone().setZ(0);if(b.length()<.05)b.set(1,0,0);c.q=new THREE.Quaternion().setFromUnitVectors(a,b.normalize()).multiply(c.g.quaternion)}c.n++}}};
const sweep=all=>{for(let i=loose.length;i--;){const{g}=loose[i];if(all||Math.abs(g.position.x)<140&&Math.abs(g.position.y)<100){S.remove(g);loose.splice(i,1)}}};
const HOLD={yaw:-24*rad,pitch:26*rad,tilt:0,zoom:1.06};
const say=t=>{if(t)$('hint').textContent=t;$('hint').classList.toggle('on',!!t)};

/* ---- 音 ---- */
let A,out,bank={};
/* 乾いた金属の当たり。短く消える響きを高さばらばらに数十本重ね、余韻(=鐘っぽさ)を残さない */
const strike=({lo,hi,n=46,dec=.012,noise=1,nd=.007,thud=0,len=.16,twice=0})=>{const r=A.sampleRate,N=len*r|0,b=A.createBuffer(1,N,r),d=b.getChannelData(0),w=2*Math.PI/r;
 const one=(o,v)=>{for(let i=0;i<n;i++){const q=lo*Math.pow(hi/lo,Math.random()),t=dec*(.5+Math.random())*Math.pow(lo/q,.35)*r,a=v*(.3+Math.random())*3/Math.sqrt(n),ph=Math.random()*6.28;for(let j=o;j<N;j++){const k=j-o;if(k>t*8)break;d[j]+=a*Math.exp(-k/t)*Math.sin(w*q*k+ph)}}
  let l=0;for(let j=o;j<N;j++){const x=Math.random()*2-1,h=x-l*.7;l=x;d[j]+=v*noise*2.2*h*Math.exp(-(j-o)/(nd*r));if(thud)d[j]+=v*thud*4*Math.exp(-(j-o)/(.011*r))*Math.sin(w*190*(j-o))}};
 one(0,1);if(twice)one(twice*r|0,.55);
 let m=0;for(let j=0;j<N;j++){d[j]=Math.tanh(d[j]*.5);m=Math.max(m,Math.abs(d[j]))}for(let j=0;j<N;j++)d[j]*=Math.min(1,(N-j)/200)/m;return b};
/* 後ろを引く、閉まる音は本物の録音: BigSoundBank "Pistol, cocking #2" (CC0)
   [始まり, 長さ](秒)。play が引き始め、mid が途中、stop が後ろで止まる、close が閉まる(0.047秒後に当たる) */
const CUT={play:[.076,.036],mid:[.1125,.039],stop:[.1525,.06],close:[.2925,.184]},rackFile=fetch('./rack.wav'+VER).then(q=>q.arrayBuffer());
const slice=async()=>{const R0=await A.decodeAudioData((await rackFile).slice(0)),r=R0.sampleRate,src=R0.getChannelData(0);
 for(const k in CUT){const o=CUT[k][0]*r|0,N=CUT[k][1]*r|0,b=A.createBuffer(1,N,r),d=b.getChannelData(0);for(let j=0;j<N;j++)d[j]=(src[o+j]||0)*Math.min(1,j/40,(N-j)/(.006*r));bank[k]=b}};
/* 鉄板に当たった音。ここだけは少し響く */
const plateSnd=()=>{const r=A.sampleRate,N=.6*r|0,b=A.createBuffer(1,N,r),d=b.getChannelData(0);for(const[k,a]of[[1,.7],[1.62,.9],[2.41,.8],[3.33,.6],[4.6,.5],[6.1,.35]])for(let j=0;j<N;j++)d[j]+=a*Math.exp(-j/(.075/Math.sqrt(k)*r))*Math.sin(6.283*760*k*j/r);
 for(let j=0;j<N;j++)d[j]=Math.tanh(.5*d[j]+2*(Math.random()*2-1)*Math.exp(-j/(.004*r)));return b};
const shotSnd=()=>{const r=A.sampleRate,N=1.5*r|0,b=A.createBuffer(1,N,r),d=b.getChannelData(0);let y=0,z=0;
 for(let j=0;j<N;j++){const t=j/r,x=Math.random()*2-1,c=.9*Math.exp(-t/.018)+.12*Math.exp(-t/.25)+.03;y+=(x-y)*Math.min(1,c);z+=(x-z)*.045;
  d[j]=Math.tanh(4.5*y*Math.exp(-t/.032)+2.2*Math.exp(-t/.05)*Math.sin(6.283*(72*t+1.9*(1-Math.exp(-t/.02))))+1.5*z*Math.exp(-t/.3)+(t>.05?1.1*z*Math.exp(-(t-.05)/.22):0))*Math.min(1,(N-j)/3000)}return b};
const audio=()=>{if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();
 out=A.createDynamicsCompressor();out.threshold.value=-10;out.ratio.value=5;out.attack.value=.001;out.release.value=.12;out.connect(A.destination);
 /* 地面と壁の短い返り */
 const e=A.createGain();e.gain.value=.05;for(const t of[.017,.031,.052]){const k=A.createDelay(.1);k.delayTime.value=t;e.connect(k).connect(out)}bank.echo=e;
 bank.tick=strike({lo:1100,hi:4800,noise:.5,n:26,dec:.004,nd:.003,len:.05});
 bank.ground=strike({lo:350,hi:4500,dec:.012,thud:1.1,nd:.012,twice:.05,len:.2});bank.case=strike({lo:3400,hi:9800,n:12,dec:.03,noise:.25,nd:.002,len:.14});
 slice().catch(()=>{});bank.plate=plateSnd();bank.shot=shotSnd();
};
const hit=(k,vol,at=0,rate=1,skip=0)=>{if(!A||!bank[k])return;const s=A.createBufferSource(),g=A.createGain();s.buffer=bank[k];s.playbackRate.value=rate*(.985+Math.random()*.03);g.gain.value=vol;s.connect(g);g.connect(out);g.connect(bank.echo);s.start(A.currentTime+at,skip)};
/* 閉まり切る瞬間に、録音の当たる瞬間を合わせる */
const closing=(p,v)=>hit('close',v,0,1,Math.max(0,.047-Math.acos(28.8/(28.8+p))/22.8));
const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};

/* ---- 操作 ---- */
const pick=()=>{held=true;manual=false;still=0;Object.assign(goal,HOLD);$('pick').classList.remove('on');$('hold').classList.add('on');document.body.classList.add('held');size();say('');hit('tick',.12,0,.8);buzz(12)};
const drop=()=>{if(busy)return;if(grab)letGo();held=false;still=0;Object.assign(goal,{yaw:0,pitch:0,tilt:0,zoom:1});$('pick').classList.add('on');$('hold').classList.remove('on');document.body.classList.remove('held');size();say('');setTimeout(()=>{hit('ground',.5);hit('tick',.12,.07,.7);roll()},420)};
const take=()=>{saved={...goal};manual=false;heard=pull>MAX-1?'stop':'';buzz(8);say('')};
/* 弾倉が空のまま最後まで引くと、離しても開いたまま止まる(ホールドオープン) */
const letGo=()=>{grab=null;want=0;const full=pull>MAX-3;if(full&&!mag&&!round.visible){if(!locked)hit('stop',.5);locked=true}else{if(pull>3)closing(pull,.45+.55*pull/MAX);if(full||rear)feed();locked=false}rear=false;if(saved&&!manual)Object.assign(goal,saved);saved=null;still=0};
$('back').onclick=()=>{audio();drop()};

/* ==== 射撃場(単位はmm) ==== */
const S2=new THREE.Scene(),cam2=new THREE.PerspectiveCamera(33,1,60,40000),EYE=1500;
S2.environment=S.environment;{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#828282');g.addColorStop(.45,'#bdbdbb');g.addColorStop(1,'#c6c4c0');x.fillStyle=g;x.fillRect(0,0,4,256);S2.background=new THREE.CanvasTexture(c);S2.background.colorSpace=THREE.SRGBColorSpace}S2.fog=new THREE.Fog(0xb4b4b2,9000,38000);
const sun2=new THREE.DirectionalLight(0xfff0dc,2.7);sun2.position.set(-3800,6800,-3500);sun2.target.position.set(0,600,-9500);sun2.castShadow=true;sun2.shadow.mapSize.set(2048,2048);
Object.assign(sun2.shadow.camera,{left:-4200,right:4200,top:4200,bottom:-4200,near:500,far:18000});sun2.shadow.bias=-.0005;sun2.shadow.normalBias=12;
const fill=new THREE.DirectionalLight(0xe8eeff,.9);fill.position.set(300,900,1200);S2.add(sun2,sun2.target,fill,new THREE.HemisphereLight(0xe6eef5,0x857b70,.8));
const WALL=-13500,concrete=(w,h,c)=>{const t=T.load('./ground.jpg'+VER);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/2600,h/2170);t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,color:c,roughness:1,envMapIntensity:.3}));m.receiveShadow=true;S2.add(m);return m};
{const f=concrete(8000,22000,0xb9b2a8);f.rotation.x=-Math.PI/2;f.position.set(0,0,-5000);
 const b=concrete(8000,3900,0x9a958e);b.position.set(0,1950,WALL);
 for(const k of[-1,1]){const w=concrete(16000,3900,0x8b8680);w.rotation.y=-k*Math.PI/2;w.position.set(k*3600,1950,WALL+8000)}
 /* 型枠の継ぎ目と丸い穴 */
 const dk=new THREE.MeshStandardMaterial({color:0x4b4843,roughness:1}),line=(x,y,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),dk);m.position.set(x,y,WALL+4);S2.add(m)};
 for(let x=-2700;x<=2700;x+=1800)line(x,1950,14,3900);for(const y of[1300,2600])line(0,y,7200,12);
 for(let x=-3150;x<3600;x+=900)for(const y of[650,1950,3250]){const m=new THREE.Mesh(new THREE.CircleGeometry(34,20),dk);m.position.set(x,y,WALL+5);S2.add(m)}}
const iron=new THREE.MeshStandardMaterial({color:0x3c3a38,roughness:.6,metalness:.6}),bar=(x0,y0,z0,x1,y1,z1,rd,to=S2)=>{const a=new V(x0,y0,z0),d=new V(x1,y1,z1).sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(rd,rd,d.length(),10),iron);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());m.castShadow=m.receiveShadow=true;to.add(m)};
const face=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#e9e4d8';x.fillRect(0,0,512,512);
 x.strokeStyle='#262626';x.lineWidth=16;for(const q of[92,172]){x.beginPath();x.arc(256,256,q,0,7);x.stroke()}x.fillStyle='#262626';x.beginPath();x.arc(256,256,38,0,7);x.fill();
 for(let i=0;i<260;i++){x.fillStyle=`rgba(70,60,52,${Math.random()*.3})`;const a=Math.random()*7,q=Math.sqrt(Math.random())*256;x.beginPath();x.arc(256+q*Math.cos(a),256+q*Math.sin(a),Math.random()*5,0,7);x.fill()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})();
/* 的は1つ。いつも目の高さの正面。構えるたびに距離だけ変わる */
const plates=[];let stand=null;
const place=()=>{if(stand){S2.remove(stand);stand.traverse(o=>{o.geometry?.dispose()})}
 stand=new THREE.Group();S2.add(stand);const z=-mix(7500,10000,Math.random()),x=0,y=EYE,rr=190,g=new THREE.Group(),top=y+620;g.position.set(x,top,z);stand.add(g);
 const e=new THREE.MeshStandardMaterial({color:0x77736c,roughness:.5,metalness:.7}),m=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr,12,56),[e,new THREE.MeshStandardMaterial({map:face,roughness:.65}),e]);m.geometry.rotateY(Math.PI/2);m.geometry.rotateX(Math.PI/2);m.position.y=-620;m.castShadow=m.receiveShadow=true;g.add(m);
 for(const k of[-1,1]){bar(k*rr*.55,-620+rr*.8,0,k*rr*.55,0,0,5,g);bar(x+k*(rr+150),0,z,x+k*(rr+150),top,z,24,stand)}bar(x-rr-170,top,z,x+rr+170,top,z,24,stand);
 plates[0]={g,m,z,r:rr,a:0,v:0,marks:[]}};place();
/* 着弾の跡 */
const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(20,18,16,1)');g.addColorStop(.3,'rgba(60,56,52,.95)');g.addColorStop(.5,'rgba(150,145,138,.6)');g.addColorStop(1,'rgba(170,165,158,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const puffT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<26;i++){const a=Math.random()*7,q=Math.random()*34,X=64+q*Math.cos(a),Y=64+q*Math.sin(a),g=x.createRadialGradient(X,Y,0,X,Y,28);g.addColorStop(0,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}return new THREE.CanvasTexture(c)})();
const flashT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);for(let i=0;i<11;i++){x.rotate(.571+Math.random()*.2);const l=34+Math.random()*28,g=x.createLinearGradient(0,0,l,0);g.addColorStop(0,'rgba(255,240,200,.95)');g.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,-8);x.lineTo(l,0);x.lineTo(0,8);x.fill()}const g=x.createRadialGradient(0,0,0,0,0,30);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,170,60,0)');x.fillStyle=g;x.fillRect(-64,-64,128,128);return new THREE.CanvasTexture(c)})();
const wallMarks=[],mark=(to,list,p,n,size)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:dot,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));m.position.copy(p);m.quaternion.setFromUnitVectors(new V(0,0,1),n);to.add(m);list.push(m);if(list.length>30){const o=list.shift();o.removeFromParent();o.geometry.dispose();o.material.dispose()}};
const puffs=[],puff=(p,v,size,grow,life,c,o)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:puffT,color:c,transparent:true,depthWrite:false,rotation:Math.random()*6}));m.position.copy(p);S2.add(m);puffs.push({m,v,size,grow,life,t:0,o})};
const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:flashT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));flash.visible=false;const boom=new THREE.PointLight(0xffb060,0,3000,1);S2.add(flash,boom);
const cases=[];

/* 目・手首・銃。目から照門と照星の先を結んだ線が、画面の正面になる */
const rig=new THREE.Group(),wrist=new THREE.Group();rig.position.y=EYE;rig.add(wrist);S2.add(rig);cam2.position.y=EYE;
const G0=new THREE.Quaternion(),eyeL=new V(),GRIP=new V(),muzzle=new V(),rearP=new V(),frontP=new V();
/* 銃を持ち替える */
const use=k=>{const g=build(k);gun.removeFromParent();id=k;cfg=GUNS[k];({gun,bolt,barrel,round,stack}=g);magT=0;magTo=0;cur=g;lastS=-1;cal=CAL[cfg.fat?45:9];S.add(gun);
 rearP.set(0,...cfg.rear);frontP.set(0,...cfg.front);const d=frontP.clone().sub(rearP).normalize();
 G0.setFromAxisAngle(new V(0,1,0),Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(new V(1,0,0),Math.atan2(d.y,d.z)));
 eyeL.copy(rearP).addScaledVector(d,-cfg.eye);GRIP.set(0,...cfg.grip).sub(eyeL).applyQuaternion(G0);wrist.position.copy(GRIP);
 muzzle.set(0,BORE,cfg.tip);const b=cfg.box;box.min.set(b[0],b[1],b[2]);box.max.set(b[3],b[4],b[5]);
 pull=0;vel=0;sweep(true);roll();onFont(()=>{if(id===k)paint.forEach(p=>p.draw())});$('model').textContent=cfg.name;
 for(const b of $('pick').children)b.setAttribute('aria-pressed',b.dataset.k===k);if(ready)size()};
/* 型番は必ず1行で置く。縦画面は銃の上、横画面は銃の左 */
let shX=0,shY=0;
const lay=()=>{const a=cam.aspect,h=Math.max(262/a,250),w=h*a,p=paint[0],k=p.k||.3,hp=h/VH;
 if(a<1.25){const W=w-40*hp,H=W*k;p.scale.setScalar(W);const top=h/2-58*hp;shY=Math.max(0,(H+72-top)/1);shY=Math.max(shY,Math.min(H*.35,h*.06));shX=0;p.position.set(0,Math.min(top-H/2+shY,72+H/2+Math.max(0,(top+shY-72-H)*.5)),.15)}
 else{const W=Math.max(80,w-262-60*hp);p.scale.setScalar(W);shX=-(W+20*hp)/2;shY=0;p.position.set(-131-W/2-6,0,.15)}};
/* 地面を横に移動して、隣の銃へ */
let sw=null,lastS=-1,magT=0,magTo=0;
const go=k=>{if(held||sw||busy||!ready||k===id)return;if(!window.MESHES?.[k]){say(L('読み込み中','Loading'));load(k).then(()=>{say('');go(k)});return}
 build(k);cfg=GUNS[id];sw={k,t:0,dir:ORDER.indexOf(k)>ORDER.indexOf(id)?1:-1};say('')};
for(const k of ORDER){const b=document.createElement('button');b.dataset.k=k;b.setAttribute('aria-pressed','false');b.textContent=GUNS[k].btn;$('pick').append(b)}
$('pick').onclick=e=>{const k=e.target.dataset.k;if(k){audio();go(k)}};
const load=k=>load[k]||=new Promise((ok,no)=>{const e=document.createElement('script');e.src='./mesh-'+k+'.js'+VER;e.onload=ok;e.onerror=no;document.body.append(e)});

const tilt={y:0,p:0},aim={y:0,p:0},look={y:0,p:0},kick={p:0,v:0,y:0,z:0,zv:0},lag={y:0,p:0};
let dip=1,dipTo=0,clock=0,sensor=false,q0=null,settle=0,since=0,frames=0,qr=null,busy=false,works=false,aimT=0,warnT=0;
const E1=new THREE.Euler(),qa=new THREE.Quaternion(),fwd=new V();
/* スマホの向き: 構えて持ち方が止まった所を正面として、そこからの動きだけを使う */
const onTilt=e=>{if(e.beta==null||mode!=='aim')return;if(!sensor){sensor=works=true;say('');label()}E1.set(e.beta*rad,e.gamma*rad,e.alpha*rad,'ZXY');
 /* W3C: R=Z(alpha)X(beta)Y(gamma) */
 qa.setFromEuler(E1);const an=(screen.orientation?.angle??window.orientation??0)*rad;qa.multiply(new THREE.Quaternion().setFromAxisAngle(new V(0,0,1),-an));
 const now=performance.now();if(settle){if(!qr||frames<10||qr.angleTo(qa)>1.5*rad){qr=qa.clone();since=now}if(now-since>450||frames>10&&now>settle)settle=0}
 if(!q0||settle)q0=qa.clone().invert();fwd.set(0,0,-1).applyQuaternion(qa).applyQuaternion(q0);
 tilt.y=dir*clamp(Math.atan2(-fwd.x,-fwd.z),-.6,.6);tilt.p=dir*clamp(Math.asin(clamp(fwd.y,-1,1)),-.5,.5)};
/* 1: 携帯の背中が向いた方を狙う / -1: 携帯を傾けた側へ照準が動く */
let dir=-1;try{dir=localStorage.getItem('aimDir')==='1'?1:-1}catch{}
const startTilt=async()=>{try{await window.DeviceOrientationEvent?.requestPermission?.()}catch{}
 if(mode!=='aim'&&!busy)return;
 addEventListener('deviceorientation',onTilt);
 /* 描画が重い間は数えない。薬室が空なら、携帯の話より先にそれを伝える */
 clearTimeout(aimT);const wait=n=>aimT=setTimeout(()=>{if(sensor||mode!=='aim')return;if(frames<30&&n<12)return wait(n+1);if(chambered())noMotion();else warnEmpty();label()},n?500:2000);wait(0)};
const chambered=()=>round.visible||locked||empty();
const noMotion=()=>say(matchMedia('(pointer:coarse)').matches?L('携帯の動きを読めないため、狙えません','Cannot read this phone\'s motion, so aiming is off'):L('スマートフォンで開くと、狙って撃てます','Open this on a phone to aim and fire'));
const warnEmpty=()=>say(L('薬室が空。下ろして、後ろを最後まで引く','Chamber is empty. Lower it and pull the rear all the way back'));
const recenter=wait=>{q0=qr=null;frames=0;settle=wait?performance.now()+3500:0;tilt.y=tilt.p=0};
const show=a=>{$('range').classList.toggle('on',a);$('hold').classList.toggle('on',!a);document.body.classList.toggle('aim',a);size()};
const raise=()=>{if(busy||mode==='aim'||!held)return;if(grab)letGo();busy=true;$('fade').classList.add('on');startTilt();say('');
 setTimeout(()=>{mode='aim';cam2.fov=fov2;sensor=works;say('');place();clearScore();recenter(true);aim.y=aim.p=look.y=look.p=0;dip=1;dipTo=0;wrist.add(gun);gun.quaternion.copy(G0);gun.position.copy(eyeL).applyQuaternion(G0).negate().sub(GRIP);lamp.intensity=0;edgeM.opacity=.06;show(true);label();$('fade').classList.remove('on');busy=false;hit('tick',.12)},190)};
const lower=()=>{if(busy||mode!=='aim'||blow)return;busy=true;clearTimeout(aimT);clearTimeout(doneT);clearTimeout(warnT);$('fade').classList.add('on');removeEventListener('deviceorientation',onTilt);
 setTimeout(()=>{mode='hold';S.add(gun);flash.visible=false;boom.intensity=0;show(false);Object.assign(goal,HOLD);Object.assign(view,HOLD);still=0;seen=true;say('');$('fade').classList.remove('on');busy=false},190)};
$('raise').onclick=()=>{audio();raise()};$('lower').onclick=()=>lower();$('center').onclick=()=>recenter();$('flip').onclick=()=>{dir=-dir;recenter();try{localStorage.setItem('aimDir',dir)}catch{}};
const empty=()=>!round.visible&&mag===0,label=()=>{$('fire').textContent=empty()?L('弾倉を替える','Change mag'):locked?L('閉じる','Close'):L('撃つ','Fire');$('fire').classList.toggle('long',empty());$('fire').disabled=!sensor&&round.visible||done===1||done===2};
/* 弾倉を抜いて、満タンの物を入れる。薬室に1発入っていれば +1 になる */
const change=done=>{if(busy)return;busy=true;magTo=1;hit('mid',.7);buzz(8);setTimeout(()=>{setMag(cfg.mag);magTo=0},620);setTimeout(()=>{hit('mid',.8);hit('stop',.8,.03);buzz(14)},830);setTimeout(()=>{busy=false;done?.()},1000)};
/* 構えたままなら、替えた勢いでスライドも閉じる */
const swap=()=>{dipTo=1;done=0;change(()=>{if(mode!=='aim')return;locked=false;clearScore();feed();pull=MAX-.01;vel=0;closing(MAX,1);dipTo=0;label()})};
$('reload').onclick=()=>{audio();if(!grab&&mode==='hold'&&held)change()};
const port=new V(-13,16,-55),A1=new V(),D1=new V();
/* 点数。的に描いた輪(半径 38・92・172・縁 256、的の半径 190mm)で決める。弾の縁が線に触れていれば内側の点
   合計は、構えるか弾倉を替えると0に戻る */
const RING=[[38,10],[92,8],[172,6],[256,4]];let total=0,shots=0;
const points=(d,r)=>RING.find(([q])=>d-(cfg.fat?5.7:4.5)<=q/256*r)?.[1]??4;
/* 撃ち切ったら銃を下げ、的に寄って結果を見せる。次へ進むのは、もう一度押した時だけ
   done: 1 最後の弾が届くのを待つ / 2 結果が出た直後で、連打を受け付けない / 3 押せば弾倉を替える */
let done=0,doneT=0;
const finish=()=>{doneT=setTimeout(()=>{if(mode!=='aim')return;done=2;dipTo=1;$('score').classList.add('done');$('last').textContent=total;$('total').textContent=L('平均 ','Average ')+(total/shots).toFixed(1);label();doneT=setTimeout(()=>{done=3;label()},900)},650)};
const clearScore=()=>{clearTimeout(doneT);done=0;$('score').classList.remove('done');total=shots=0;for(const m of plates[0].marks.splice(0)){m.removeFromParent();m.geometry.dispose();m.material.dispose()}$('score').classList.remove('on')};
const score=n=>{total+=n;shots++;$('last').textContent=n;$('total').textContent=L('合計 '+total,'Total '+total);$('shots').textContent=L(shots+'発',shots+(shots>1?' shots':' shot'));$('score').classList.add('on');if(done===1)finish()};
const cycled=()=>{if(mode!=='aim'||!spent)return;spent=false;eject();if(mag>0){feed();hit('close',.5,Math.max(0,cal.dwell+Math.sqrt(2*MAX/cal.ret)-.047))}else{locked=true;hit('stop',.6);label()}};
let spent=false,blow=false,rest=0;
const eject=()=>{const g=new THREE.Group();g.add(lathe([[0,.1],[4.6,0],[4.95,.3],[4.95,1.2],[4.1,1.6],[4.1,2.5],[4.9,3.3],[4.8,19],[4.3,19],[4.3,4]],brass));g.children[0].position.y=0;g.scale.setScalar(cfg.fat||1);
 g.position.copy(gun.localToWorld(port.clone()));g.quaternion.copy(gun.getWorldQuaternion(new THREE.Quaternion()));S2.add(g);
 cases.push({g,v:new V(1500+Math.random()*500,1500+Math.random()*500,350+Math.random()*350),w:new V(Math.random()*30-15,Math.random()*30-15,25),n:0,t:0});if(cases.length>16)S2.remove(cases.shift().g)};
const fire=()=>{if(busy||mode!=='aim')return;if(empty())return done===1||done===2?0:swap();if(locked){locked=false;feed();pull=MAX-.01;vel=0;closing(MAX,1);buzz(14);label();return}if(pull>1)return;
 if(!round.visible){cocked=false;hit('play',.9,0,.86);buzz(6);warnEmpty();clearTimeout(warnT);warnT=setTimeout(()=>say(''),3500);return}
 if(!sensor)return noMotion();
 clearTimeout(warnT);say('');S2.updateMatrixWorld(true);
 /* 照門の上端から照星の先へ向かう線の先に当たる */
 A1.copy(gun.localToWorld(rearP.clone()));D1.copy(gun.localToWorld(frontP.clone())).sub(A1).normalize();
 round.visible=false;spent=true;if(!mag)done=1;cocked=false;hamA=0;pull=.01;vel=cal.slide;blow=true;rest=0;kick.v+=cal.up;kick.y+=(Math.random()-.5)*.012;kick.zv+=cal.back;
 hit('shot',cal.vol,0,cal.snd);buzz([28,12,14]);
 const m=gun.localToWorld(muzzle.clone());flash.position.copy(m);flash.material.rotation=Math.random()*6;flash.scale.setScalar(cal.flash+Math.random()*45);flash.visible=true;flashT0=.045;boom.position.copy(m);boom.intensity=900;
 for(let i=0;i<3;i++)puff(m,new V((Math.random()-.5)*200,180+Math.random()*160,-500*Math.random()),50,200,.8,0xcfc9c0,.22);
 let best=null;for(const p of plates){const t=(p.z+6-A1.z)/D1.z,h=A1.clone().addScaledVector(D1,t),c=p.m.getWorldPosition(new V());if(Math.hypot(h.x-c.x,h.y-c.y)<=p.r+3&&(!best||t<best.t))best={p,t,h,c}}
 if(best){const{p,h,c,t}=best;p.v+=cal.swing*(190/p.r)*(.6+.4*(c.y-h.y+p.r)/p.r);setTimeout(()=>{hit('plate',.45,0,cal.ring);if(mode==='aim')score(pt)},t/343+20);
  const l=p.m.worldToLocal(h.clone()),pt=points(Math.hypot(l.x,l.y),p.r);l.z=6.6;mark(p.m,p.marks,l,new V(0,0,1),cal.hole);puff(h,new V(0,60,120),50,220,.4,0xd8d4cc,.8)}
 else{score(0);let t=(WALL-A1.z)/D1.z,n=new V(0,0,1);if(D1.y<0&&-A1.y/D1.y<t){t=-A1.y/D1.y;n=new V(0,1,0)}for(const k of[-1,1])if(D1.x*k>0){const q=(k*3600-A1.x)/D1.x;if(q<t){t=q;n=new V(-k,0,0)}}
  const h=A1.clone().addScaledVector(D1,t);if(h.y<3900){mark(S2,wallMarks,h.clone().addScaledVector(n,8),n,cal.hole*2.6);for(let i=0;i<3;i++)puff(h.clone().addScaledVector(n,40),n.clone().multiplyScalar(300).add(new V((Math.random()-.5)*300,200*Math.random(),0)),120,650,.9,0xb5aea4,.75);setTimeout(()=>hit('ground',.12),t/343+20)}}};
let flashT0=0;
$('fire').addEventListener('pointerdown',e=>{e.preventDefault();audio();fire()});$('fire').addEventListener('click',e=>{if(e.detail===0){audio();fire()}});
const aimStep=dt=>{clock+=dt;frames++;
 const end=done>1,ty=end?0:tilt.y,tp=end?0:tilt.p,k=1-Math.exp(-dt*16),py=aim.y,pp=aim.p;aim.y+=(ty-aim.y)*k;aim.p+=(tp-aim.p)*k;
 const f=1-Math.exp(-dt*9);look.y+=(aim.y-look.y)*f;look.p+=(aim.p-look.p)*f;
 /* 速く振ると照星が遅れ、止めると揃う */
 const g=1-Math.exp(-dt*12);lag.y+=(clamp(-(aim.y-py)/dt*.03,-.035,.035)-lag.y)*g;lag.p+=(clamp(-(aim.p-pp)/dt*.03,-.035,.035)-lag.p)*g;
 kick.v+=(-kick.p*cal.k-kick.v*cal.d)*dt;kick.p+=kick.v*dt;kick.y*=Math.exp(-dt*9);kick.zv+=(-kick.z*cal.k*1.5-kick.zv*cal.d*1.35)*dt;kick.z+=kick.zv*dt;dip+=(dipTo-dip)*(1-Math.exp(-dt*9));
 const sy=Math.sin(clock*1.13)*.0021+Math.sin(clock*2.7+1)*.0009,sp=Math.sin(clock*.93+2)*.0024+Math.sin(clock*2.1)*.0009;
 rig.rotation.set(aim.p+sp,aim.y+sy,0,'YXZ');wrist.rotation.set(lag.p+kick.p-dip*.55,lag.y+kick.y,kick.y*2+dip*.25,'YXZ');wrist.position.copy(GRIP);wrist.position.z+=kick.z;wrist.position.y-=dip*170;
 {const p=plates[0],w=end?2*Math.atan(p.r*1.5/-p.z/Math.min(cam.aspect,1))/rad:fov2,n=cam2.fov+(w-cam2.fov)*(1-Math.exp(-dt*7));if(Math.abs(n-cam2.fov)>.0005){cam2.fov=n;cam2.updateProjectionMatrix()}}
 cam2.rotation.set(look.p+kick.p*.2,look.y,0,'YXZ');
 if(flashT0>0){flashT0-=dt;if(flashT0<=0)flash.visible=false}boom.intensity*=Math.exp(-dt*45);
 for(const p of plates){p.v+=(-p.a*14-p.v*.9)*dt;p.a+=p.v*dt;p.g.rotation.x=p.a}
 for(let i=puffs.length;i--;){const p=puffs[i];p.t+=dt;const q=p.t/p.life;if(q>=1){S2.remove(p.m);p.m.material.dispose();puffs.splice(i,1);continue}p.v.multiplyScalar(Math.exp(-dt*2.5));p.m.position.addScaledVector(p.v,dt);p.m.scale.setScalar(p.size+p.grow*Math.sqrt(q));p.m.material.opacity=p.o*(1-q)}
 for(const c of cases){if(c.n>4)continue;c.v.y-=9800*dt;c.g.position.addScaledVector(c.v,dt);c.g.rotateOnAxis(new V(1,0,0),c.w.x*dt);c.g.rotateOnAxis(new V(0,1,0),c.w.y*dt);
  if(c.g.position.y<6){c.g.position.y=6;c.v.y*=-.38;c.v.x*=.6;c.v.z*=.6;c.w.multiplyScalar(.6);if(c.n<3)hit('case',.22/(c.n+1),0,cal.cs*(.94+Math.random()*.14));c.n++}}
};

const ray=new THREE.Raycaster(),box=new THREE.Box3();
const cast=e=>ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/VH*2),cam);
const onHandle=e=>{cast(e);return ray.ray.clone().applyMatrix4(gun.matrixWorld.clone().invert()).intersectsBox(box)};
const scr2=v=>{const p=gun.localToWorld(v).project(cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*VH]};
let VH=innerHeight,fov2=21.5;
const P=new Map();let pd=0,sx=null;
cv.addEventListener('pointerdown',e=>{if(!ready)return;audio();cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(mode==='aim')return;
 if(!held){if(!sw)sx=e.clientX;return}
 if(!grab&&onHandle(e)){const a=scr2(new V(0,5,-120)),b=scr2(new V(0,5,-160)),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  const px=Math.max(l/40,1.1);grab={id:e.pointerId,x:e.clientX,y:e.clientY,dx:l<12?1:dx/l,dy:l<12?0:dy/l,px:px*1.1,base:pull};want=pull;take()}
 pd=0});
cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(!held)return;
 if(mode==='aim')return;
 if(grab&&grab.id===e.pointerId){const d=((e.clientX-grab.x)*grab.dx+(e.clientY-grab.y)*grab.dy)/grab.px;want=clamp(grab.base+d,0,MAX);return}
 still=0;const f=[...P].filter(([i])=>!grab||i!==grab.id);
 if(f.length>1){const d=Math.hypot(f[0][1][0]-f[1][1][0],f[0][1][1]-f[1][1][1]);if(pd)goal.zoom=clamp(goal.zoom*pd/d,.35,1.5);pd=d}
 else{if(grab)manual=true;goal.yaw=clamp(goal.yaw+dx*.007,-3.4,3.4);goal.pitch=clamp(goal.pitch+dy*.007,-1.4,2.7)}});
const up=e=>{P.delete(e.pointerId);if(!held){if(sx!==null&&e.type==='pointerup'){const d=e.clientX-sx;sx=null;if(Math.abs(d)<12)pick();else if(Math.abs(d)>40)go(ORDER[ORDER.indexOf(id)+(d<0?1:-1)]||id)}return}sx=null;pd=0;if(grab&&grab.id===e.pointerId)letGo()};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();if(held&&mode==='hold')goal.zoom=clamp(goal.zoom*Math.exp(e.deltaY*.001),.35,1.5)},{passive:false});
addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON'&&e.code==='Space'||!ready)return;
 if(mode==='aim'){if(e.code==='Space'){e.preventDefault();if(!e.repeat){audio();fire()}}else if(e.key==='Escape')lower();return}
 if(e.code==='Space'){e.preventDefault();if(e.repeat)return;audio();if(!held)return sw||pick();if(!grab){key=true;take();grab={id:'k'};want=MAX}}
 const m={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,-.15],ArrowDown:[0,.15]}[e.key];if(m&&held){e.preventDefault();if(grab)manual=true;goal.yaw+=m[0];goal.pitch=clamp(goal.pitch+m[1],-1.4,2.7)}});
addEventListener('keyup',e=>{if(e.code==='Space'&&key){key=false;letGo()}});
addEventListener('click',e=>{if(e.detail&&e.target.tagName==='BUTTON')cv.focus({preventScroll:true})});
addEventListener('blur',()=>{if(grab){key=false;letGo()}});

/* ---- 毎フレーム ---- */
const qt=new THREE.Quaternion(),qx=new THREE.Quaternion(),qy=new THREE.Quaternion(),qz=new THREE.Quaternion(),X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
let last=performance.now(),peek=0;
const step=dt=>{
 lift+=((held?1:0)-lift)*(1-Math.exp(-dt*(held?6:9)));
 const before=pull;
 if(grab||locked)blow=false;
 if(grab){vel=0;pull+=(want-pull)*(1-Math.exp(-dt*17));
  for(const[k,at,v]of[['play',1.5,.6],['mid',15,.75],['stop',MAX-.9,1]]){if(before<at&&pull>=at&&!(heard===k)){heard=k;hit(k,v);if(k==='stop')buzz(10)}}if(pull<1)heard=''}
 else if(locked){pull=MAX;vel=0}
 else if(pull>0&&blow){/* 撃った後の往復 */
  if(rest>0){rest-=dt;if(rest<=0)vel=0}else{vel-=(vel>0?4000:cal.ret)*dt;pull+=vel*dt}
  if(pull>=MAX&&vel>0){pull=MAX;vel=0;rest=cal.dwell;kick.v+=cal.up2;kick.zv+=cal.back*.35;cycled()}
  if(pull<=0){pull=0;vel=0;blow=false;kick.v-=cal.dn;kick.zv-=cal.back*.3;buzz(10)}}
 else if(pull>0){vel+=(-15000-pull*520)*dt;pull+=vel*dt;
  if(pull>=MAX&&vel>0){pull=MAX;vel*=-.25;cycled()}
  if(pull<=0){pull=0;const h=Math.min(1,-vel/900);if(-vel>120){buzz([Math.round(8+22*h)]);jolt=h}vel=0}}
 bolt.position.z=-pull;if(cfg.ham)hammer(dt);carry();fall(dt);
 magT+=(magTo-magT)*(1-Math.exp(-dt*(magTo?9:15)));if(cur)cur.mag.position.copy(cur.magD).multiplyScalar(magT*170);
 /* ショートリコイル: 最初の数mmは銃身も一緒に下がり、そこで後ろが沈んで止まる */
 {const b=Math.min(pull,cfg.back),t=-cfg.tilt*rad*ease(clamp((pull-1.2)/(cfg.back+1.2),0,1)),z=cfg.pivot,sn=Math.sin(t),cs=Math.cos(t);
  barrel.rotation.x=t;barrel.position.set(0,BORE-(BORE*cs-z*sn),z-(BORE*sn+z*cs)-b);
  if(cur.spring&&Math.abs(lastS-pull)>.02){lastS=pull;const a=cur.spring.geometry.attributes.position,L=cur.sl-pull;for(let i=0;i<a.count;i++)a.setZ(i,cur.springZ[i]*L+cur.wire[i*3+2]);a.needsUpdate=true}}
 if(mode==='aim')return aimStep(dt);
 const on=grab&&pull>4&&!manual;if(on)Object.assign(goal,PEEK);
 if(pull>20)seen=true;
 const k=1-Math.exp(-dt*(grab?5:7));for(const i in view)view[i]+=(goal[i]-view[i])*k;
 peek+=((pull>4?1:0)-peek)*(1-Math.exp(-dt*5));
 jolt*=Math.exp(-dt*16);
 qx.setFromAxisAngle(X,view.pitch);qy.setFromAxisAngle(Y,view.yaw);qz.setFromAxisAngle(Z,-.1+jolt*.012);
 qt.setFromAxisAngle(Y,view.tilt);gun.quaternion.copy(qz).multiply(qt).multiply(qx).multiply(qy).multiply(QB);
 const c=new V(0,mix(cfg.mid[0],BORE,peek),mix(cfg.mid[1],-55,peek)).applyQuaternion(gun.quaternion);
 const l=ease(clamp(lift,0,1));gun.position.set(-c.x+jolt*1.5,-c.y,mix(cfg.rest,150-c.z,l));
 const a=innerWidth/VH,fit=Math.max(262/a,250)/(2*Math.tan(14*rad));
 let pan=0;if(sw){sw.t+=dt/.55;const t=sw.t;if(t>=.5&&!sw.done){sw.done=1;use(sw.k)}pan=490*sw.dir*(t<.5?4*t*t/1:-4*(1-Math.min(t,1))**2);if(t>=1){sw=null;pan=0;still=0}}
 cam.position.set(pan+mix(shX,0,l),mix(shY,-6,l),fit*mix(1,view.zoom,l)+mix(19,150,l));cam.lookAt(pan+mix(shX,0,l),mix(shY,-6,l),0);
 g1.material.opacity=l;const dk=mix(1,.5,l);g0.material.color.setRGB(.9*dk,.95*dk,dk);g1.material.color.setRGB(.9*dk,.95*dk,dk);
 edgeM.opacity=mix(.03,.15,clamp((1-mix(1,view.zoom,l))/.65,0,1));
 lamp.position.set(45,25,150+95);lamp.intensity=peek*620;
};
let jolt=0;
const frame=t=>{let dt=Math.min(.05,(t-last)/1000);const el=(t-last)/1000;last=t;if(ready)for(const n=Math.ceil(dt/.006)||1,h=dt/n;dt>1e-6;dt-=h)step(h);
 if(ready){still+=el;if(mode==='hold'&&!busy&&!sw&&still>(held?3:.6)&&!grab&&!(held&&seen))say(held?L('後ろをつまんで、右へ引く','Pinch the rear and pull right'):L('触れて拾う','Touch to pick it up'))}
 if(mode==='aim')R.render(S2,cam2);else R.render(S,cam);requestAnimationFrame(frame)};
const size=()=>{const nav=document.querySelector('nav.on');VH=innerHeight-(innerWidth<760&&nav?nav.offsetHeight:0);cv.style.height=VH+'px';R.setSize(innerWidth,VH,false);cam.aspect=innerWidth/VH;cam.updateProjectionMatrix();cam2.aspect=cam.aspect;cam2.fov=fov2=cam.aspect<1?21.5:16.5;cam2.updateProjectionMatrix();
 lay()};
addEventListener('resize',size);size();
const texReady=new Promise(f=>THREE.DefaultLoadingManager.onLoad=f);
Promise.all([load('0114'),texReady]).then(()=>{$('pick').classList.add('on');use('0114');size();ready=true;say('');for(const k of ORDER)load(k)},()=>say(L('読み込めませんでした。開き直してください','Could not load. Please reopen the page')));
requestAnimationFrame(frame);
if(!ja){document.documentElement.lang='en';for(const[i,t]of Object.entries({back:'Down',reload:'Change mag',raise:'Aim',lower:'Lower',center:'Recenter',flip:'Invert',fire:'Fire'}))$(i).textContent=t;$('hint').textContent='Loading';cv.setAttribute('aria-label','A fictional pistol lying on concrete. Space picks it up; hold Space to pull the rear back')}
if('serviceWorker'in navigator&&isSecureContext)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
