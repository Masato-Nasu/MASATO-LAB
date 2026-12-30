// 机の上のやつら: 3Dの絵。遊びの計算は game.js のまま、ここは描くだけ。3Dを使えない端末では null を返し、game.js の2Dの絵を使う
window.deskView=(cv,CH,PAL)=>{
const T=window.THREE;if(!T)return null;
let ren;try{ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){return null}
const V=1.2,lin=c=>new T.Color(c).convertSRGBToLinear(),rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.autoClear=false;
const scene=new T.Scene(),back=new T.Scene(),cam=new T.PerspectiveCamera(20,1,10,600);
/* ---- 映り込み用の部屋 ---- */
{const s=new T.Scene(),pan=(c,k,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:lin(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 s.background=lin('#2b2740');pan('#ffffff',7,7,3.4,-5,8,5);pan('#a9b8ff',4,3,9,-10,2,-3);pan('#ffd9a8',2.6,4,4,9,3,4);pan('#fff4e6',2.4,14,1.2,0,1.5,11);pan('#5a2a1c',.8,30,30,0,-7,0);
 const g=new T.PMREMGenerator(ren);scene.environment=back.environment=g.fromScene(s,.03).texture;g.dispose()}
/* ---- 絵柄(木目・布・窓) ---- */
const tex=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const wood=(a,b,d,seed)=>tex(1024,512,(g,w,h)=>{const r=rnd(seed);g.fillStyle=a;g.fillRect(0,0,w,h);
 for(let i=0;i<520;i++){const y=r()*h,A=2+r()*9,k=1+Math.floor(r()*2),p=r()*6.28;g.strokeStyle=r()<.55?b:d;g.globalAlpha=.05+r()*.16;g.lineWidth=.6+r()*2.6;for(const o of[-h,0,h]){g.beginPath();for(let x=0;x<=w;x+=32)g.lineTo(x,y+o+Math.sin(x/w*6.2832*k+p)*A);g.stroke()}}
 for(let i=0;i<900;i++){g.globalAlpha=.12+r()*.2;g.fillStyle=b;g.fillRect(r()*w,r()*h,6+r()*26,1)}},true);
const deskT=wood('#6e3a1c','#2e1408','#a5672f',11),shelfT=wood('#a8683d','#6a3a1e','#d49a63',29);
const cloth=tex(256,256,(g,w,h)=>{const r=rnd(5);g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=2)for(let j=0;j<h;j+=2){const v=r()*34+((i+j)/2%2)*12;g.fillStyle=`rgba(40,30,60,${v/255})`;g.fillRect(i,j,2,2)}},true);
/* ---- 部品 ---- */
function bin(){return{p:[],n:[],c:[],u:[],i:[]}}
function put(B,g,col,x=0,y=0,z=0,uv){const o=B.p.length/3,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){B.p.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);B.n.push(n.getX(i),n.getY(i),n.getZ(i));B.c.push(col.r,col.g,col.b);uv?B.u.push(...uv(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i))):B.u.push(u.getX(i),u.getY(i))}for(const k of g.index.array)B.i.push(k+o)}
function geo(B){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(B.n,3));g.setAttribute('color',new T.Float32BufferAttribute(B.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(B.u,2));g.setIndex(B.i);return g}
const cache={};
function round(w,h,d,r){const k=[w,h,d,r].join();if(cache[k])return cache[k];const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal,q=new T.Vector3(),s=[w,h,d];
 for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)].map((a,j)=>{const t=Math.round((a/s[j]+.5)*3);return[-s[j]/2,-s[j]/2+r,s[j]/2-r,s[j]/2][t]}),c=v.map((a,j)=>Math.max(-s[j]/2+r,Math.min(s[j]/2-r,a)));q.set(v[0]-c[0],v[1]-c[1],v[2]-c[2]).normalize();n.setXYZ(i,q.x,q.y,q.z);p.setXYZ(i,c[0]+q.x*r,c[1]+q.y*r,c[2]+q.z*r)}
 return cache[k]=g}
const stud=(()=>{const pts=[[.31,0],[.31,.17],[.27,.215],[0,.215]].map(a=>new T.Vector2(...a)),g=new T.LatheGeometry(pts,18),n=g.attributes.normal,N=[[1,0],[1,0],[.35,.94],[0,1]];for(let i=0;i<n.count;i++){const a=Math.floor(i/4)/18*Math.PI*2,k=N[i%4];n.setXYZ(i,Math.sin(a)*k[0],k[1],Math.cos(a)*k[0])}return g})();
const hue=ch=>{const c=lin(PAL[ch]),m=Math.max(c.r,c.g,c.b),h={};c.getHSL(h);return h.s<.3?c:c.offsetHSL(0,.12,-.02)};
// キャラ: 同じ色の並びを、段ごとに目地をずらした2列×1〜4のブロックに分ける
function figure(k){const{a,w,h}=CH[k],B=bin(),r=rnd(k.length*97+w*31+h);
 a.forEach((row,j)=>{const y=(h-1-j)*V;let i=0;while(i<w){const ch=row[i];if(ch==='.'){i++;continue}let e=i;while(e<w&&row[e]===ch)e++;
   for(let s=i,first=true;s<e;){let L=Math.min(first&&(h-j)%2&&e-i>2?((e-i)%2?1:2):4,e-s);if(e-s-L===1&&L>2)L--;first=false;const c=hue(ch).multiplyScalar(.93+r()*.12);put(B,round(L-.035,V-.03,2-.03,.075),c,s+L/2-w/2,y+V/2,0);s+=L}
   for(let s=i;s<e;s++)if(!j||a[j-1][s]==='.')for(const z of[-.5,.5])put(B,stud,hue(ch),s+.5-w/2,y+V-.02,z);i=e}});
 return geo(B)}
const plastic=new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:0,envMapIntensity:.5});
const GEO={};for(const k in CH)GEO[k]=figure(k);
const mk=(k,m=plastic)=>{const g=new T.Mesh(GEO[k],m);g.castShadow=g.receiveShadow=true;const o=new T.Group();o.add(g);o.g=g;return o};
/* ---- 光 ---- */
const hemi=new T.HemisphereLight(0xbfc4ff,0x6a3420,.42),key=new T.DirectionalLight(0xfff0dc,2.1),moon=new T.DirectionalLight(0x8ea6ff,1.5),glow=new T.PointLight(0xffb45c,0,150,1.6);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=3;key.shadow.bias=-.0006;key.shadow.normalBias=.05;Object.assign(key.shadow.camera,{near:10,far:190});scene.add(hemi,key,key.target,moon,moon.target,glow);
/* ---- 机・本・棚 ---- */
const deskM=new T.MeshStandardMaterial({map:deskT,roughness:.42,envMapIntensity:.38,vertexColors:true}),shelfM=new T.MeshStandardMaterial({map:shelfT,roughness:.5,envMapIntensity:.5,vertexColors:true}),clothM=new T.MeshStandardMaterial({map:cloth,roughness:.82,envMapIntensity:.35,vertexColors:true}),
 metal=new T.MeshStandardMaterial({color:lin('#2a211e'),roughness:.3,metalness:.85,envMapIntensity:1.1}),rope=new T.MeshStandardMaterial({color:lin('#c9ab84'),roughness:.9});
const pageT=tex(8,128,(g,w,h)=>{const r=rnd(3);for(let j=0;j<h;j++){const v=205+r()*45|0;g.fillStyle=`rgb(${v},${v*.95|0},${v*.83|0})`;g.fillRect(0,j,w,1)}},true),pageM=new T.MeshStandardMaterial({map:pageT,roughness:.95,envMapIntensity:.3,vertexColors:true}),goldM=new T.MeshStandardMaterial({color:lin('#d9ab52'),roughness:.32,metalness:.9,envMapIntensity:1.3});
const white=lin('#ffffff'),planks=s=>(x,y,z,nx,ny,nz)=>Math.abs(ny)>.6?[(x+s)/46,z/15]:Math.abs(nx)>.6?[z/46,y/15]:[(x+s)/46,y/15+.37];
const COVER=['#27506b','#8a2f35','#3f6a4b','#c98a2b','#574079','#b8573a','#2f3e5c','#7b8a4a'];
let world=new T.Group(),lampG,shadeM,bulbM,figs=[],hero,heldRef=null,W=0,top=0;scene.add(world);
const ZB=-26,ZF=7; // 机の奥と手前
function book(P,C,G,x0,x1,y,h,r,i){const w=x1-x0,col=lin(COVER[i%COVER.length]),zf=ZF-3.4-r()*1.2,zb=zf-16-r()*3,d=zf-zb,cz=(zf+zb)/2,t=Math.min(.32,h*.16),cx=(x0+x1)/2,sp=r()<.6;
 put(C,round(w,t,d,.1),col,cx,y+t/2,cz,(x,yy,z)=>[x/6,z/6]);put(C,round(w,t,d,.1),col,cx,y+h-t/2,cz,(x,yy,z)=>[x/6,z/6]);
 if(sp){put(C,round(w,h,.9,.28),col,cx,y+h/2,zf-.42,(x,yy,z)=>[x/6,yy/6]);for(const q of[-.36,.36])put(G,round(.34,h*1.004,.1,.03),white,cx+w*q,y+h/2,zf+.01);if(w>12)put(G,round(w*.34,Math.min(.5,h*.16),.1,.03),white,cx,y+h/2,zf+.01)}
 put(P,round(w-.5,h-t*2,d-(sp?1:.7),.05),white,cx,y+h/2,cz-(sp?.2:0),(x,yy,z,nx)=>[x/8,yy/3.2])}
function load(l,gr,sl,fs){
 world.traverse(o=>{if(o.own)o.geometry.dispose()});scene.remove(world);world=new T.Group();scene.add(world);W=gr.length;top=gr[W-1];heldRef=null;
 const D=bin(),S=bin(),P=bin(),C=bin(),G=bin(),R=rnd(W*7+sl.length*13+5);let x=0,bi=Math.floor(R()*8);const runs=[];l.g.forEach(([w,h])=>{const q=runs[runs.length-1];if(q&&q.h===h)q.w+=w;else runs.push({x,w,h});x+=w});
 // 台: 高さ0以下は机の板、高いところは机の上に積んだ本
 let s=0;const base=h=>h>0?0:h;const seg=[];for(const r of runs){const b=r.h<-50?-99:base(r.h),q=seg[seg.length-1];if(q&&q.b===b)q.w+=r.w;else seg.push({x:r.x,w:r.w,b})}
 seg.forEach((g,i)=>{if(g.b<-50)return;const L=i?g.x:g.x-60,E=i===seg.length-1?g.x+g.w+60:g.x+g.w,w=E-L,y=g.b*V;
  put(D,round(w,1.7,ZF-ZB,.22),white,(L+E)/2,y-.85,(ZF+ZB)/2,planks(L));put(D,round(w-.7,60,ZF-ZB-1.6,.1),lin('#a89a90'),(L+E)/2,y-31.6,(ZF+ZB)/2-.2,planks(L+9));
  for(let k=L+14;k<E-9;k+=28){put(D,round(Math.min(24,E-k-2),8,.5,.18),lin('#ccc0b4'),k+Math.min(24,E-k-2)/2,y-7,ZF-.95,planks(k));put(G,new T.SphereGeometry(.75,16,12),white,k+Math.min(24,E-k-2)/2,y-7,ZF-.2)}});
 runs.forEach((r,i)=>{if(r.h<=0)return;const x0=i?r.x:r.x-14,x1=i===runs.length-1?r.x+r.w+16:r.x+r.w,H=r.h*V,n=Math.max(1,Math.round(H/3.9)),part=[...Array(n)].map(()=>.75+R()*.5),t=part.reduce((a,b)=>a+b);let y=0;part.forEach(p=>{const h=H*p/t;book(P,C,G,x0,x1,y,h,R,bi++);y+=h})});
 for(const[X,w,y,h]of sl){put(S,round(w,h*V,13,.2),white,X+w/2,(y+h/2)*V,-.6,planks(X));for(const q of[2,w-2])for(const z of[-5,3.5]){const c=new T.Mesh(new T.CylinderGeometry(.16,.16,160,7),rope);c.position.set(X+q,(y+h)*V+80,z);world.add(c)}}
 for(const[B,m]of[[D,deskM],[S,shelfM],[P,pageM],[C,clothM],[G,goldM]])if(B.p.length){const o=new T.Mesh(geo(B),m);o.own=1;o.castShadow=o.receiveShadow=true;world.add(o)}
 // ランプ
 lampG=new T.Group();const pt=a=>a.map(q=>new T.Vector2(...q)),foot=new T.Mesh(new T.LatheGeometry(pt([[0,.85],[.45,.85],[.6,.7],[2.3,.5],[2.6,.3],[2.6,0],[0,0]].reverse()),40),metal),pole=new T.Mesh(new T.CylinderGeometry(.24,.28,11,14),metal);pole.position.y=5.7;foot.castShadow=pole.castShadow=true;
 const st=tex(512,256,(g,w,h)=>{const q=rnd(8);for(let i=0;i<8;i++){const y=i*h/8;g.fillStyle=i%3===1?'#b04a52':i%2?'#c9bda9':'#ded3bf';g.fillRect(0,y,w,h/8);for(let k=0;k<w;k+=8){g.fillStyle=`rgba(40,20,20,${.08+q()*.16})`;g.fillRect(k+(i%2)*4,y,2,h/8)}for(let k=0;k<120;k++){g.fillStyle=`rgba(255,255,255,${q()*.16})`;g.fillRect(q()*w,y+q()*h/8,3+q()*9,1)}g.fillStyle='rgba(30,10,12,.4)';g.fillRect(0,y+h/8-2,w,2)}});
 shadeM=new T.MeshStandardMaterial({map:st,emissiveMap:st,emissive:lin('#ffb765'),emissiveIntensity:0,roughness:.9,side:T.DoubleSide,envMapIntensity:.4});const sh=new T.Mesh(new T.CylinderGeometry(2.5,5.3,7.4,48,1,true),shadeM);sh.position.y=12.6;sh.castShadow=true;
 bulbM=new T.MeshBasicMaterial({color:0x332211});const bulb=new T.Mesh(new T.SphereGeometry(1,18,14),bulbM);bulb.position.y=10.6;for(const[y,r]of[[16.3,2.5],[8.9,5.3]]){const o=new T.Mesh(new T.TorusGeometry(r,.13,8,48),metal);o.rotation.x=Math.PI/2;o.position.y=y;lampG.add(o)}
 lampG.add(foot,pole,sh,bulb);lampG.position.set(W-4,top*V,-9);world.add(lampG);glow.position.set(W-5,top*V+13,1);
 figs=fs.map(f=>{const o=mk(f.k);o.f=f;world.add(o);return o});hero=mk('yellow');hero.yaw=.3;world.add(hero);
 for(const d of dust)d.t=9;party=0;snap=true}
let snap=true,party=0;
/* ---- 置く場所の影絵、選んだ相手の印 ---- */
const gm=[new T.MeshBasicMaterial({colorWrite:false}),new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.42,roughness:.3,depthFunc:T.LessEqualDepth,emissive:lin('#ffffff'),emissiveIntensity:.12})];
const ghost=new T.Group(),gA=new T.Mesh(GEO.green,gm[0]),gB=new T.Mesh(GEO.green,gm[1]);gA.renderOrder=3;gB.renderOrder=4;ghost.add(gA,gB);ghost.visible=false;scene.add(ghost);
const mark=new T.Mesh(new T.ConeGeometry(.95,1.5,4).rotateX(Math.PI),new T.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.55,roughness:.4}));mark.visible=false;scene.add(mark);
/* ---- 着地のほこりと、着いたときに降るブロック ---- */
const dm=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:lin('#e6cfc0'),transparent:true,opacity:.28,depthWrite:false}),24);dm.frustumCulled=false;scene.add(dm);const dust=Array.from({length:24},()=>({t:9,x:0,y:0,vx:0,vy:0,s:1}));let di=0;
const CB=bin();put(CB,round(1.96,V*.6,1,.07),white);for(const z of[-.5,.5])put(CB,stud,white,z,V*.3-.02,0);const conf=new T.InstancedMesh(geo(CB),new T.MeshStandardMaterial({roughness:.24,envMapIntensity:.7}),70);conf.castShadow=true;conf.frustumCulled=false;conf.visible=false;scene.add(conf);const bits=Array.from({length:70},(_,i)=>({}));{const cs=['Y','R','B','G','O','W','T'];for(let i=0;i<70;i++)conf.setColorAt(i,lin(PAL[cs[i%7]]))}
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),A3=new T.Vector3(),B3=new T.Vector3();
function puff(x,y,n=7){for(let i=0;i<n;i++){const d=dust[di++%24];Object.assign(d,{t:0,x:x+(Math.random()-.5)*5,y:y*V+.2,vx:(Math.random()-.5)*13,vy:1+Math.random()*3,s:.35+Math.random()*.5})}}
/* ---- ぼかした背景: 夜の窓、壁、本棚の小物 ---- */
const wallM=new T.MeshStandardMaterial({color:lin('#6f64a4'),map:cloth,roughness:1,envMapIntensity:.25});cloth.repeat.set(1,1);
const wallT=cloth.clone();wallT.needsUpdate=true;wallT.repeat.set(40,20);wallM.map=wallT;
const night=tex(512,640,(g,w,h)=>{const r=rnd(77),s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#141a4a');s.addColorStop(.55,'#38458f');s.addColorStop(.8,'#8a78b4');s.addColorStop(1,'#d79a93');g.fillStyle=s;g.fillRect(0,0,w,h);const dot=(x,y,q,c)=>{const e=g.createRadialGradient(x,y,q*.6,x,y,q);e.addColorStop(0,c);e.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));g.fillStyle=e;g.fillRect(x-q,y-q,q*2,q*2)};
 dot(360,130,46,'rgba(255,248,224,1)');dot(360,130,120,'rgba(200,210,255,.25)');for(let i=0;i<40;i++)dot(r()*w,r()*h*.5,2,'rgba(255,255,255,.8)');for(let i=0;i<14;i++){const x=i*40-10,H=60+r()*150;g.fillStyle='#1c1d44';g.fillRect(x,h-H,44,H);for(let k=0;k<9;k++)if(r()<.6)dot(x+6+r()*32,h-H+8+r()*(H-10),7+r()*6,r()<.7?'rgba(255,200,110,.9)':'rgba(255,120,130,.8)')}});
{const wall=new T.Mesh(new T.PlaneGeometry(900,400),wallM);wall.position.z=-64;back.add(wall);
 const frame=new T.MeshStandardMaterial({color:lin('#e9dfe6'),roughness:.6,envMapIntensity:.4}),nm=new T.MeshBasicMaterial({map:night}),bx=(w,h,d,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);back.add(o);return o},st=c=>new T.MeshStandardMaterial({color:lin(c),roughness:.6,envMapIntensity:.4});
 const cs=COVER.map(st),r=rnd(41),pot=st('#c46a45'),leaf=st('#3f7d46'),white2=st('#eee6da');
 for(let n=-1;n<5;n++){const X=n*92+22;const p=new T.Mesh(new T.PlaneGeometry(40,52),nm);p.position.set(X,52,-63);back.add(p);bx(44,2.4,3,X,78.5,-62,frame);bx(47,3,5,X,25,-61,frame);for(const q of[-21,0,21])bx(q?2.6:1.6,54,3,X+q,52,-62,frame);bx(40,1.6,2.6,X,56,-62,frame);
  for(const q of[-1,1]){const c=new T.Mesh(new T.CylinderGeometry(5,6.5,64,20,1,false),st('#8d4a63'));c.scale.z=.35;c.position.set(X+q*26,50,-58);back.add(c)}
  // 棚と本と鉢
  const S=X+46;bx(30,1.5,12,S,36,-57,cs[3]);let x=S-13;while(x<S+3){const w=1.8+r()*2,h=11+r()*6;const b=bx(w,h,8,x+w/2,36.7+h/2,-57,cs[r()*8|0]);if(r()<.2)b.rotation.z=-.12;x+=w+.15}
  const c=new T.Mesh(new T.CylinderGeometry(3.4,2.5,5.4,20),pot);c.position.set(S+9,39.6,-57);back.add(c);for(let i=0;i<9;i++){const l=new T.Mesh(new T.SphereGeometry(1,10,8),leaf),a=i/9*6.28;l.scale.set(1.3,4.4,.7);l.position.set(S+9+Math.cos(a)*2.6,45+Math.sin(i*2.3)*1.6,-57+Math.sin(a)*2);l.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.6);back.add(l)}
  bx(22,17,1.4,S,60,-63,white2);bx(18,13,1.6,S,60,-62.9,cs[(n+9)%8]);const sun=new T.Mesh(new T.CircleGeometry(3.6,24),st('#f2c14a'));sun.position.set(S+2,61,-62);back.add(sun)}}
const bh=new T.HemisphereLight(0xb9bdff,0x5a3340,.62),bl=new T.PointLight(0xffb060,0,190,1.4);back.add(bh,bl);
const RT=()=>new T.WebGLRenderTarget(4,4,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,encoding:T.sRGBEncoding}),ra=RT(),rb=new T.WebGLRenderTarget(4,4,{depthBuffer:false}),rc=new T.WebGLRenderTarget(4,4,{depthBuffer:false});
const qs=new T.Scene(),qc=new T.Camera(),qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}';
const blur=new T.ShaderMaterial({uniforms:{m:{value:null},d:{value:new T.Vector2()}},vertexShader:vs,fragmentShader:'uniform sampler2D m;uniform vec2 d;varying vec2 v;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-6;i<=6;i++){float f=float(i),w=exp(-f*f/16.);c+=texture2D(m,v+d*f).rgb*w;s+=w;}gl_FragColor=vec4(c/s,1.);}',depthTest:false,depthWrite:false});
const show=new T.ShaderMaterial({uniforms:{m:{value:null},t:{value:0},l:{value:0}},vertexShader:vs,fragmentShader:'uniform sampler2D m;uniform float t,l;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=texture2D(m,v).rgb;c*=1.-.22*pow(length(v-.5)*1.25,2.)*(1.-l*.6);c+=(h(gl_FragCoord.xy+t)-.5)/170.;gl_FragColor=vec4(c,1.);}',depthTest:false,depthWrite:false});
let vw=0,vh=0,dpr=1,cap=2,slow=0,frames=0;
function size(w,h){vw=w;vh=h;dpr=Math.min(cap,window.devicePixelRatio||1);ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=w/h;const k=Math.max(110,Math.round(Math.min(w,h)*.55)),q=k/Math.min(w,h);for(const r of[ra,rb,rc])r.setSize(Math.round(w*q),Math.round(h*q));snap=true}
// s: 遊びの状態  o: 画面の位置 {u:1マスのpx, cx, cy}
function draw(s,o,dt){
 if(!vw||!hero)return;const{p,held,won,lit,time}=s,L=lit;
 // 重い端末では、解像度を下げて滑らかさを優先する
 if(++frames>40){slow+=((dt>1/38?1:0)-slow)*.03;if(slow>.6&&cap>1){cap=Math.max(1,cap-.35);slow=0;frames=0;size(vw,vh)}}
 const X=(o.cx+vw/2)/o.u,Y=(vh/2+o.cy)/o.u,hh=vh/o.u,dist=hh/2/Math.tan(cam.fov*Math.PI/360),el=.13;cam.position.set(X+Math.sin(-.05)*dist,Y+Math.sin(el)*dist,Math.cos(el)*dist);cam.near=Math.max(5,dist-60);cam.far=dist+220;cam.lookAt(X,Y,0);cam.updateProjectionMatrix();
 const hop=i=>won?Math.abs(Math.sin(won*7+i))*1.6:0,k=1-Math.exp(-dt*12);
 // 主人公: 歩く向きへ体をひねり、よちよち揺れる
 const mv=p.walk>0,sw=mv?Math.sin(p.walk*1.6):0,face=won?0:p.dir*(mv?.62:.34);hero.yaw+=(face-hero.yaw)*k;const lap=figs.some(q=>q.f!==held&&q.f.k==='tall'&&p.x+6>q.f.x&&p.x-6<q.f.x+q.f.w&&p.dy<q.f.y+q.f.h-.5);hero.z=(hero.z||0)+((lap?2.3:0)-(hero.z||0))*k; // 長いやつと重なる所では手前に出る
 hero.position.set(p.x,(p.dy+hop(3)*.8+(mv&&p.g?Math.abs(sw)*.32:0))*V,hero.z);hero.rotation.set(p.g?0:Math.max(-.14,Math.min(.14,-p.vy*.0028)),hero.yaw,sw*-.05);
 figs.forEach((q,i)=>{const f=q.f,h=f===held;let y=f.dy+(h?hop(3)*.8+(mv&&p.g?Math.abs(sw)*.32:0):hop(i));q.position.set(f.dx+f.w/2,y*V,0);const t=h?hero.yaw*.55:0;q.yaw=(q.yaw||0)+(t-(q.yaw||0))*k;q.rotation.set(0,q.yaw+(won?Math.sin(won*3+i)*.25:0),h?sw*-.04:f===s.target?Math.sin(time*9)*.02:0);
  if(!h&&q.vy>12&&f.vy===0)puff(f.dx+f.w/2,f.y,8);q.vy=h?0:f.vy});
 if(hero.vy<-22&&p.g)puff(p.x,p.dy);hero.vy=p.g?0:p.vy;
 const g=s.ghost;ghost.visible=!!g;if(g){gA.geometry=gB.geometry=GEO[g.k];ghost.position.set(g.x+g.w/2,g.y*V,.02);gm[1].opacity=.5+.12*Math.sin(time*5)}
 const t=s.target;mark.visible=!!t;if(t){mark.position.set(t.dx+t.w/2,(t.dy+t.h)*V+2.1+Math.sin(time*6)*.35,0);mark.rotation.y=time*2.4}
 dust.forEach((d,i)=>{d.t+=dt;const a=d.t/.5,z=a<1?d.s*(.5+a*1.6)*(1-a*a):0;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx*=.94;M.makeScale(z,z,z).setPosition(d.x,d.y,1.6);dm.setMatrixAt(i,M)});dm.instanceMatrix.needsUpdate=true;
 if(won&&!party){party=1;conf.visible=true;for(const b of bits)Object.assign(b,{x:X+(Math.random()-.5)*Math.min(70,vw/o.u+8),y:Y+hh*(.5+Math.random()*.9),z:-9+Math.random()*15,v:9+Math.random()*10,a:Math.random()*6,b:Math.random()*6,s:.55+Math.random()*.5})}else if(!won){party=0;conf.visible=false}
 if(party){bits.forEach((b,i)=>{b.y-=b.v*dt;b.a+=dt*2.6;b.b+=dt*1.9;M.compose(A3.set(b.x+Math.sin(b.a)*.6,b.y,b.z),Q.setFromEuler(E.set(b.a,b.b,0)),B3.setScalar(b.s));conf.setMatrixAt(i,M)});conf.instanceMatrix.needsUpdate=true}
 // 光: 着くまでは月明かりの机、着くとランプが部屋を染める
 key.position.set(X-26,Y+62,58);key.target.position.set(X,Y-4,0);const R=Math.max(hh*.62,vw/o.u*.66)+6,c=key.shadow.camera;if(Math.abs(c.right-R)>.5){c.left=c.bottom=-R;c.right=c.top=R;c.updateProjectionMatrix()}
 { // 影のちらつきを防ぐため、影の升目に合わせて動かす
  const st=R*2/2048*8;for(const v of[key.position,key.target.position]){v.x=Math.round(v.x/st)*st;v.y=Math.round(v.y/st)*st}}
 moon.position.set(X-40,Y+30,-46);moon.target.position.set(X,Y,0);key.intensity=1.16-.36*L;moon.intensity=.95-.6*L;hemi.intensity=.26+.06*L;
 const f=L*(1+.025*Math.sin(time*13)*Math.sin(time*7));glow.intensity=.35+f*1.5;shadeM.emissiveIntensity=.2+f*1.5;bulbM.color.setRGB(.5+f*3,.3+f*2.2,.12+f*1.3);
 bl.position.set(W-5,top*V+12,-34);bl.intensity=.5+f*2.6;bh.intensity=.62+.1*L;ren.toneMappingExposure=1.02;
 ren.shadowMap.autoUpdate=false;ren.setRenderTarget(ra);ren.clear();ren.render(back,cam);
 const bd=1.1/ra.height,pass=(m,a,b,x,y)=>{m.uniforms.m.value=a.texture;m.uniforms.d.value.set(x,y);qm.material=m;ren.setRenderTarget(b);ren.render(qs,qc)};pass(blur,ra,rb,bd*ra.height/ra.width,0);pass(blur,rb,rc,0,bd);
 ren.setRenderTarget(null);ren.clear();show.uniforms.m.value=rc.texture;show.uniforms.t.value=time%7;show.uniforms.l.value=L;qm.material=show;ren.render(qs,qc);ren.shadowMap.autoUpdate=true;ren.render(scene,cam)}
return{load,size,draw}};
