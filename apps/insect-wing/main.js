(()=>{
/* 日本語以外の端末では英語で表示する */
const ja=/^ja/i.test(navigator.language||'ja');
const $=i=>document.getElementById(i),cv=$('c'),V=THREE.Vector3,Q=THREE.Quaternion,rad=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
/* ---- 仕組みの寸法(mm)。STEP から読んだ値 ---- */
const CR=[4.745,14.23],      // クランクピンの位置 (y,z)。半径15
      ROD=30,                // 連結棒の長さ
      EYE=[18,27],           // 目の中心: 横の位置と、台のピンからの高さ
      HIP=[54.5,57],         // 羽根の支点
      BASE=18.7,             // カムの一番低い半径
      SLOPE=[42,58.16,25,-10.27],EDGE=[15.5,17.5],ARM=3.5, // プッシュロッドの斜面と、その上に乗る腕の太さ
      TWIST0=-.70*rad;       // STEP の姿勢でのひねり

/* カムがプッシュロッドを持ち上げる高さ。底が平らなので、幅の中で一番高い点が当たる */
const LIFT=(()=>{const N=720,o=new Float32Array(N);for(let i=0;i<N;i++){const f=i/N*2*Math.PI;let m=BASE;
 for(let a=0;a<720;a++){const k=a>>1,r=a&1?(WING.cam[k]+WING.cam[(k+1)%360])/2:WING.cam[k],t=a/2*rad+f;if(Math.abs(r*Math.sin(t))<=17.5)m=Math.max(m,r*Math.cos(t))}o[i]=m-BASE}
 const s=o.slice();for(let i=0;i<N;i++){let v=0;for(let j=-3;j<=3;j++)v+=o[(i+j+N)%N];s[i]=v/7}return s})();
const lift=f=>{const x=((f/(2*Math.PI))%1+1)%1*LIFT.length,i=x|0,t=x-i;return LIFT[i]*(1-t)+LIFT[(i+1)%LIFT.length]*t};

const Zv=new V(0,0,1),u=new V(),n=new V(),w=new V(),v3=new V(),e=new V(SLOPE[2],SLOPE[3],0).normalize(),c3=new V(),d3=new V(),Bm=new THREE.Matrix4();
const basis=(ey,t)=>{u.set(HIP[0]-EYE[0],HIP[1]-ey,0).normalize();n.crossVectors(Zv,u);w.copy(Zv).multiplyScalar(Math.cos(t)).addScaledVector(n,Math.sin(t));v3.crossVectors(w,u);return Bm.makeBasis(u,v3,w)};
const Q0=new Q().setFromRotationMatrix(basis(58.155,TWIST0)).invert();
/* 腕が斜面にちょうど触れるひねりの角度を探す。重い球が腕を下へ押している */
const clear=(t,h)=>{w.copy(Zv).multiplyScalar(Math.cos(t)).addScaledVector(n,Math.sin(t));c3.crossVectors(w,e).normalize();if(c3.y<0)c3.negate();let g=1e9;
 for(const z of EDGE){d3.set(HIP[0]-SLOPE[0],HIP[1]-SLOPE[1]-h,-z);g=Math.min(g,d3.dot(c3)-ARM)}return g};
const S={f:0,ey:0,py:0,py0:0,z:0,y:0,h:0,twist:0,flap:0};
const solve=f=>{const c=Math.cos(f),s=Math.sin(f);S.f=f;S.y=CR[0]*c-CR[1]*s;S.z=CR[0]*s+CR[1]*c;S.py=S.y+Math.sqrt(ROD*ROD-S.z*S.z);S.ey=S.py+EYE[1];S.h=lift(f);
 basis(S.ey,0);let a=-1.2,b=1.2;for(let i=0;i<26;i++){const m=(a+b)/2;clear(m,S.h)<0?a=m:b=m}S.twist=b;S.flap=Math.atan2(u.y,u.x);return S};

/* ---- 画面 ---- */
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true})}catch{$('hint').textContent=ja?'この端末では3Dを表示できません':'3D is not available in this browser';document.body.classList.add('no3d');return}
R.setPixelRatio(Math.min(devicePixelRatio,2));R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(24,1,20,4000),side=new THREE.OrthographicCamera(-1,1,1,-1,1,1200);
{const E=new THREE.Scene();E.background=new THREE.Color(0x9c9c9a);const b=(i,x,y,z,W,H)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);E.add(m)};
 b(5,-3,7,5,7,3);b(2.4,8,3,3,2,7);b(1.6,-8,1,2,2,6);b(.12,0,-6,0,14,14);sc.environment=new THREE.PMREMGenerator(R).fromScene(E,.03).texture}
const sun=new THREE.DirectionalLight(0xffffff,1.9);sun.position.set(-120,330,170);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-230,right:230,top:200,bottom:-200,near:50,far:700});sun.shadow.radius=7;sun.shadow.bias=-.0008;sun.shadow.normalBias=.4;sc.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),new THREE.ShadowMaterial({opacity:.2}));floor.rotation.x=-Math.PI/2;floor.position.y=-33.2;floor.receiveShadow=true;sc.add(floor);
const std=(c,r,m,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});
const glass=(c,op)=>std(c,.12,0,{transparent:true,opacity:op,side:2,depthWrite:false,envMapIntensity:1.1});
const steel=std(0xa9abac,.36,.45),dark=std(0x3a3b3c,.42,.6),hole=std(0x77797a,.5,.45,{side:2}),push=std(0x5e6062,.4,.5);
const M={frame:glass(0xdfe6e8,.2),slider:glass(0xdfe6e8,.34),crank:dark,rod:steel,pushR:push,pushL:push,eyeR:steel,eyeL:steel,pupilR:hole,pupilL:hole,wingR:steel,wingL:steel,cam:std(0xf0eeea,.3,.05),handle:std(0x141414,.4,.2),rimR:dark,rimL:dark,filmR:glass(0xdbe6e8,.5),filmL:glass(0xdbe6e8,.5)};
const lineM=new THREE.LineBasicMaterial({color:0x2a2c2e,transparent:true,opacity:.34});
const mk=(x,y,z)=>{const g=new THREE.Group(),i=new THREE.Group();g.position.set(x,y,z);i.position.set(-x,-y,-z);g.add(i);sc.add(g);g.i=i;return g};
const G={frame:mk(0,0,0),crank:mk(0,0,0),slider:mk(0,31.155,0),rod:mk(0,31.155,0),pushR:mk(0,0,0),pushL:mk(0,0,0),eyeR:mk(18,58.155,0),eyeL:mk(-18,58.155,0),wingR:mk(HIP[0],HIP[1],0),wingL:mk(-HIP[0],HIP[1],0)};
const own={cam:'crank',handle:'crank',pupilR:'eyeR',pupilL:'eyeL',rimR:'wingR',filmR:'wingR',rimL:'wingL',filmL:'wingL'};
{const b=Uint8Array.from(atob(WING.data),c=>c.charCodeAt(0)).buffer;for(const p of WING.parts){const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(new Int16Array(b,p.p,p.v*3),x=>x*WING.s),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,p.m,p.v*4),4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,p.i,p.f),1));
 const m=new THREE.Mesh(g,M[p.n]),clear=M[p.n].transparent,to=G[own[p.n]||p.n].i;m.castShadow=!clear||p.n[0]==='f'&&p.n!=='frame';m.receiveShadow=!clear;if(clear)m.renderOrder=p.n==='frame'?3:p.n==='slider'?2:4;to.add(m);
 if(/frame|slider|push|crank|rod|cam/.test(p.n)){const l=new THREE.LineSegments(new THREE.EdgesGeometry(g,30),lineM);l.renderOrder=5;to.add(l)}}WING.data=null;}

const qr=new Q(),mir=(q,o)=>o.set(q.x,-q.y,-q.z,q.w);
const pose=f=>{solve(f);G.crank.rotation.x=f;G.slider.position.y=S.py;G.rod.position.y=S.py;
 const a0=Math.atan2(CR[1],31.155-CR[0]),a=Math.atan2(S.z,S.py-S.y);G.rod.rotation.x=a0-a;
 G.pushR.position.y=G.pushL.position.y=S.h;qr.setFromRotationMatrix(basis(S.ey,S.twist)).multiply(Q0);
 G.wingR.quaternion.copy(qr);G.eyeR.quaternion.copy(qr);mir(qr,G.wingL.quaternion);G.eyeL.quaternion.copy(G.wingL.quaternion);G.eyeR.position.y=G.eyeL.position.y=S.ey};

/* ---- 配置: 縦は上下、横は左右に分ける ---- */
let W=1,H=1,up={},lo={},wide=false;
const size=()=>{W=innerWidth;H=innerHeight;wide=W>H*1.05;R.setSize(W,H,false);
 if(wide){const s=Math.round(Math.min(W*.42,H*.95));up={x:0,y:0,w:W-s,h:H};lo={x:W-s,y:0,w:s,h:H}}else{const s=Math.round(Math.min(H*.45,W*.98));up={x:0,y:0,w:W,h:H-s-48};lo={x:0,y:H-s,w:W,h:s}}
 const nav=$('views');nav.style.top=up.h-(wide?60:0)+'px';nav.style.width=wide?'auto':'100%';const hi=$('hint');hi.style.left=lo.x+20+'px';hi.style.top=lo.y+(wide?18:14)+'px';const ho=$('home');ho.style.top=nav.style.top;ho.style.right=W-up.w+8+'px';const pi=$('pitch');pi.style.right='20px';pi.style.top=hi.style.top;dirty=true};
/* 横から見た図。羽根の先からのぞく向き */
const SY=[-35,107],sideFit=()=>{const mm=Math.max((SY[1]-SY[0])/(lo.h*.94),150/(lo.w*.96)),hy=lo.h*mm/2,hx=lo.w*mm/2,cy=(SY[0]+SY[1])/2+(wide?0:-3);Object.assign(side,{left:-hx,right:hx,top:hy,bottom:-hy});side.position.set(600,cy,8);side.lookAt(0,cy,8);side.updateProjectionMatrix();lo.mm=mm;lo.cx=lo.x+lo.w/2+8/mm;lo.cy=lo.y+lo.h/2+cy/mm;
 /* 時計回りの矢印。クランクの右側を上から下へ */
 const q=41/mm,pt=(a,d=0)=>[lo.cx+(q+d)*Math.cos(a*rad),lo.cy+(q+d)*Math.sin(a*rad)].map(x=>x.toFixed(1)).join(' '),a1=32,h=13/q/rad;
 $('arc').setAttribute('d',`M${pt(-52)}A${q} ${q} 0 0 1 ${pt(a1)}`);$('tip').setAttribute('d',`M${pt(a1,-8)}L${pt(a1,8)}L${pt(a1+h)}Z`)};
const VIEW={all:{t:[0,44,8],yaw:.42,pitch:.2,r:0},eye:{t:[0,53,0],yaw:.16,pitch:.1,r:235},wing:{t:[104,54,4],yaw:.98,pitch:.3,r:430}};
let view='all';const cur={t:new V(0,44,8),yaw:.42,pitch:.2,r:900},goal={t:new V(0,44,8),yaw:.42,pitch:.2,r:900};
const dist=()=>{const a=up.w/up.h,h=Math.tan(cam.fov*rad/2);if(view==='all')return Math.max(190/(h*a),105/h)*(a<1?.94:1.04);if(view==='eye')return Math.max(62/(h*a),46/h);return Math.max(100/(h*a),78/h)};
const setView=k=>{view=k;const p=VIEW[k];goal.t.set(...p.t);goal.yaw=p.yaw;goal.pitch=p.pitch;goal.r=dist();zoom=1;for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.v===k);dirty=true};
$('views').onclick=e=>{if(e.target.dataset.v)setView(e.target.dataset.v)};

/* ---- 指 ---- */
let ang=-1.9,om=matchMedia('(prefers-reduced-motion:reduce)').matches?0:-1.1,auto=true,zoom=1,dirty=true,turn=null,last=0,hist=[];
const P=new Map(),inLo=p=>p.clientX>=lo.x&&p.clientY>=lo.y,at=p=>Math.atan2(p.clientY-lo.cy,p.clientX-lo.cx);
cv.addEventListener('pointerdown',p=>{try{cv.setPointerCapture(p.pointerId)}catch{}if(inLo(p)&&!turn){turn={id:p.pointerId,a:at(p)};auto=false;om=0;hist=[];0}else if(!inLo(p))P.set(p.pointerId,[p.clientX,p.clientY]);dirty=true});
cv.addEventListener('pointermove',p=>{
 if(turn&&turn.id===p.pointerId){if(Math.hypot(p.clientX-lo.cx,p.clientY-lo.cy)<12)return;const a=at(p);let d=a-turn.a;d-=Math.round(d/(2*Math.PI))*2*Math.PI;turn.a=a;ang-=d;hist.push([performance.now(),d]);if(hist.length>8)hist.shift();dirty=true;return}
 const o=P.get(p.pointerId);if(!o)return;if(P.size===2){const q=[...P.values()],b=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]);o[0]=p.clientX;o[1]=p.clientY;const c=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]);if(b>5)zoom=clamp(zoom*b/c,.35,1.8)}
 else{goal.yaw-=(p.clientX-o[0])*.0075;goal.pitch=clamp(goal.pitch+(p.clientY-o[1])*.006,-.12,1.45);o[0]=p.clientX;o[1]=p.clientY}dirty=true});
const upEv=p=>{if(turn&&turn.id===p.pointerId){const t=performance.now(),q=hist.filter(x=>t-x[0]<110);turn=null;if(q.length>1){const s=q.reduce((a,x)=>a+x[1],0)/Math.max(.016,(t-q[0][0])/1000);om=clamp(-s,-22,22)}}P.delete(p.pointerId)};
cv.addEventListener('pointerup',upEv);cv.addEventListener('pointercancel',upEv);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();if(inLo(e)){auto=false;ang-=e.deltaY*.003;0}else zoom=clamp(zoom*Math.exp(e.deltaY*.001),.35,1.8);dirty=true},{passive:false});
addEventListener('keydown',e=>{const d={ArrowRight:-1,ArrowLeft:1}[e.key];if(d){e.preventDefault();auto=false;om=0;ang+=d*.07;0;dirty=true}});

const BG=new THREE.Color(0xe4e4e2),LO=new THREE.Color(0xd3d3d0);
const vp=(b,c,k)=>{const y=H-b.y-b.h;R.setViewport(b.x,y,b.w,b.h);R.setScissor(b.x,y,b.w,b.h);R.setScissorTest(true);R.setClearColor(k,1);R.clear();R.render(sc,c)};
let shown=-1;const draw=()=>{pose(ang);const dg=Math.max(0,Math.round(S.twist/rad));if(dg!==shown)$('deg').textContent=(shown=dg)+'°';cam.aspect=up.w/up.h;cam.setViewOffset(up.w,up.h,0,wide?-14:-30,up.w,up.h);const r=cur.r*zoom,cp=Math.cos(cur.pitch);cam.position.set(cur.t.x+r*Math.sin(cur.yaw)*cp,cur.t.y+r*Math.sin(cur.pitch),cur.t.z+r*Math.cos(cur.yaw)*cp);cam.lookAt(cur.t);
 R.setScissorTest(false);R.setClearColor(BG,1);R.clear();R.shadowMap.autoUpdate=true;floor.visible=true;vp(up,cam,BG);R.shadowMap.autoUpdate=false;floor.visible=false;vp(lo,side,LO)};
const loop=t=>{requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(!turn&&om){ang+=om*dt;if(!auto){om*=Math.exp(-dt*.55);if(Math.abs(om)<.04)om=0}dirty=true}
 const k=1-Math.exp(-dt*7);let m=cur.t.distanceTo(goal.t)+Math.abs(goal.yaw-cur.yaw)*50+Math.abs(goal.pitch-cur.pitch)*50+Math.abs(goal.r-cur.r);if(m>.02){cur.t.lerp(goal.t,k);cur.yaw+=(goal.yaw-cur.yaw)*k;cur.pitch+=(goal.pitch-cur.pitch)*k;cur.r+=(goal.r-cur.r)*k;dirty=true}
 if(dirty){dirty=false;draw()}};
const fit=()=>{size();sideFit();goal.r=dist();dirty=true};addEventListener('resize',fit);fit();cur.r=goal.r;requestAnimationFrame(loop);
if(!ja){document.documentElement.lang='en';$('p1').textContent='A simulation of how insect wings move';$('p2').textContent='The wing pitch changes as it flaps';$('hint').textContent='Turn clockwise';$('plabel').textContent='Wing pitch';
 for(const[k,t]of[['all','Whole'],['eye','Eyes'],['wing','Wing']])document.querySelector(`[data-v=${k}]`).textContent=t;cv.setAttribute('aria-label','An insect wing automaton. Left and right arrow keys turn the crank')}
if('serviceWorker'in navigator&&isSecureContext)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
