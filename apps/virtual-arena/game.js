{
const $=i=>document.getElementById(i), D=Math.PI/180, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), now=()=>performance.now();
const cfg={full:9,dash:40,swipe:22,unit:'ailes',lv:5};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('virtual-arena:settings')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('virtual-arena:settings',JSON.stringify(cfg))}catch(e){}};

/* ---------- 傾き ---------- */
// pitch:前が+ / roll:右が+ / turn:右回しが+ (すべて度)
const S={level:0,on:false,sensor:false,pitch:0,roll:0,turn:0,x:0,y:0,t:0,jumps:0,shots:0,hits:0};
let R=null,R0=null,angle0=0,lastOri=0;
// 縦のままの携帯では、ページ側を回して横画面にする。turn: 1=携帯の上端が左 / -1=上端が右 / 0=回さない
const view={w:1,h:1,turn:0,side:1};S.view=view;
const screenAngle=()=>((screen.orientation?.angle??window.orientation??0)+view.turn*90)*D;
function pickSide(){ // 重力の向きから、どちら側に倒して持っているかを見る
  if(!R||!view.turn)return;const a=(screen.orientation?.angle??0)*D,up=R[6]*Math.cos(a)-R[7]*Math.sin(a);
  if(Math.abs(up)>.2&&Math.sign(up)!==view.side){view.side=Math.sign(up);fit()}
}
function matrix(a,b,g){ // 端末座標→地面座標 (W3C Z-X'-Y'')
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
  return [ca*cg-sa*sb*sg,-cb*sa,ca*sg+cg*sa*sb, cg*sa+ca*sb*sg,ca*cb,sa*sg-ca*cg*sb, -cb*sg,sb,cb*cg];
}
const mul=(A,B,tA,tB)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++){let s=0;for(let k=0;k<3;k++)s+=(tA?A[k*3+i]:A[i*3+k])*(tB?B[j*3+k]:B[k*3+j]);o.push(s)}return o};
function rotvec(M){
  const a=Math.acos(clamp((M[0]+M[4]+M[8]-1)/2,-1,1)),k=a<1e-4?.5:a/(2*Math.sin(a));
  return [(M[7]-M[5])*k,(M[2]-M[6])*k,(M[3]-M[1])*k];
}
function recenter(){if(R){R0=R.slice();angle0=screenAngle()}S.x=S.y=S.t=S.pitch=S.roll=S.turn=0}
const curve=d=>{const m=Math.abs(d),dz=2.5;return m<dz?0:Math.sign(d)*Math.min(1,(m-dz)/(cfg.full-dz))};
let dashAt=-1e9,dashX=0,dashY=0,prev=null,lead=null;
function onOri(e){
  if(e.beta==null)return;
  const n=now(),dt=clamp((n-lastOri)/1000,.001,.1);lastOri=n;S.sensor=true;
  R=matrix((e.alpha||0)*D,e.beta*D,e.gamma*D);
  const th=screenAngle();
  if(!R0||th!==angle0){recenter();prev=lead=null}
  const v=rotvec(mul(R0,R,true,false)),c=Math.cos(th),s=Math.sin(th);
  // 横は、画面の左右を倒す動きとハンドルのように傾ける動きの合計。どちらの癖で傾けても横へ動く
  const p=-(v[0]*c-v[1]*s)/D, t=-v[2]/D, r=(v[0]*s+v[1]*c)/D+t;
  S.pitch=p;S.roll=r;S.turn=t;
  { // 重力の向きから、画面が水平からどれだけ傾いているかを見る。平らに寝かせた持ち方では向きが定まらないので補正を弱める
    const ux=R[6]*c-R[7]*s,uy=R[6]*s+R[7]*c,w=clamp((Math.hypot(ux,uy)-.08)/.12,0,1),q=clamp(Math.atan2(ux,uy),-1.05,1.05)*w;
    S.level+=(q-S.level)*(1-Math.exp(-dt/.025))}
  // 傾く速さから少し先の角度を読み、手が動き切る前に機体を動かす
  if(lead){const f=1-Math.exp(-dt/.03);[p,r,t].forEach((v,j)=>{lead.v[j]+=(clamp((v-lead.a[j])/dt,-300,300)-lead.v[j])*f;lead.a[j]=v})}else lead={a:[p,r,t],v:[0,0,0]};
  S.y=curve(p+lead.v[0]*.06);S.x=curve(r+lead.v[1]*.06);
  // 静止している間だけ、方位のずれを中立へ吸収する
  if(!S.x&&!S.y){
    const w=rotvec(mul(R,R0,false,true))[2]*Math.min(1,dt/4),cw=Math.cos(w),sw=Math.sin(w);
    R0=mul([cw,-sw,0,sw,cw,0,0,0,1],R0);
  }
  if(prev&&n-prev.n>=24){
    const h=(n-prev.n)/1000,vp=(p-prev.p)/h,vr=(r-prev.r)/h,m=Math.hypot(p,r);
    if(m>3.5&&(vp*p+vr*r)/m>cfg.dash*(Math.abs(r)>Math.abs(p)?.75:1))dash(r/m,p/m);
    prev={n,p,r};
  }else if(!prev)prev={n,p,r};
}
function dash(x,y){
  // 同じ向きの連発は少し待つ。向きを変える切り返しはすぐ出せる
  const n=now(),same=x*dashX+y*dashY>.5;if(n-dashAt<(same?380:110))return;
  dashAt=n;dashX=x;dashY=y;P.on=true;S.dashes=(S.dashes||0)+1;
  P.vx=(Math.cos(P.ch)*x-Math.sin(P.h)*y)*U.dash;P.vz=(-Math.sin(P.ch)*x-Math.cos(P.h)*y)*U.dash}

/* ---------- 3D ---------- */
// 3Dを使えないブラウザでは、何も出ないままにせず案内を出す
const ren=(()=>{try{return new THREE.WebGLRenderer({canvas:$('view'),antialias:true})}catch(e){
  const p=document.createElement('p'),a=document.createElement('a');p.id='nogl';p.textContent='このブラウザでは3Dを表示できないため、VIRTUAL ARENAを始められません。携帯のChromeやSafariで開いてください。';a.id='home';a.href='/tools-other';a.textContent='MASATO LAB';
  document.body.replaceChildren(p,a);document.body.className='nogl';throw e}})();ren.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x1738c9,45,120);
const cam=new THREE.PerspectiveCamera(58,1,.4,320);
const hemi=new THREE.HemisphereLight(0xffffff,0x7f8fc0,.5),sun=new THREE.DirectionalLight(0xffffff,1);scene.add(hemi,sun);
const gfx=GFX(ren,scene,cam,sun,hemi),glowM=(c,k=2.5,o)=>new THREE.MeshBasicMaterial({color:gfx.H(c,k),...o}),ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}; // 絵づくりは gfx.js
const mat=c=>gfx.panel({color:c,s:1.1,world:true,rough:.55,metal:.25}),box=(w,h,d,c,x,y,z,p)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
/* ---------- 舞台 ---------- */
// 相手の機体ごとに1つ。lim:広さ g:重力 obs:[x,z,幅,奥行,高さ] 遮る物 pads:修復床
const STAGES={
 ailes:{name:'成層圏',tip:'跳躍が高く、長くなる',sky:0x1738c9,floor:0xa9b3c6,line:0x1738c9,sub:0xc6cddb,ring:0x1738c9,fog:[45,120],lim:42,g:.72,obs:[]},
 crow:{name:'廃ビル街',tip:'柱は弾を防ぐ',sky:0x4b1d55,floor:0x9285a3,line:0x5a3a70,sub:0x7f7191,ring:0xffffff,fog:[32,95],lim:29,g:1,wall:0x2b2036,edge:0xff5fb4,hp:9,
  obs:[[-9,3,2.4,2.4,9],[9,3,2.4,2.4,9],[-7,-17,2.4,2.4,9],[7,-17,2.4,2.4,9],[-19,-7,2.4,2.4,9],[19,-7,2.4,2.4,9],[-17,15,2.4,2.4,9],[17,15,2.4,2.4,9],[0,26,2.4,2.4,9],[0,-25,2.4,2.4,9]]},
 bastion:{name:'砲台跡',tip:'防壁に隠れて砲撃をしのぐ',sky:0x7b4a26,floor:0xcfb084,line:0x94703f,sub:0xbd9c6d,ring:0x3d2a14,fog:[45,120],lim:42,g:1,wall:0x6d6a52,edge:0x2f2c1e,hp:16,
  obs:[[-10,8,8,2,3.6],[10,8,8,2,3.6],[0,-19,9,2,3.6],[-20,-4,2,9,3.6],[20,-4,2,9,3.6],[-14,24,8,2,3.6],[14,24,8,2,3.6],[-16,-26,8,2,3.6],[16,-26,8,2,3.6]]},
 lumina:{name:'救護区画',tip:'光る床に乗ると機体が直る。敵も直る',sky:0x0c6675,floor:0xdfe8ea,line:0x54a9b4,sub:0xb9d5d9,ring:0x0c6675,fog:[42,110],lim:35,g:1,wall:0xf3f6f7,edge:0xf08a1c,hp:12,
  obs:[[-13,-2,3,7,3.2],[13,-2,3,7,3.2]],pads:[[-20,14],[20,14],[0,-24]]}};
let ST=STAGES.ailes,LIM=42,stageId='',obs=[],pads=[];const world=new THREE.Group();scene.add(world);S.stage=()=>stageId;
const chips=Array.from({length:24},()=>{const m=box(.7,.7,.7,0xffffff,0,0,0,scene);m.scale.set(.5+Math.random(),.4+Math.random()*.7,.5+Math.random());m.visible=false;return{m,t:9,x:0,y:0,z:0}});let chipI=0;
function rnd(n){return()=>(n=(n*16807)%2147483647)/2147483647}
function setStage(id){
  if(id===stageId){for(const o of obs){o.hp=ST.hp;o.burn=0;o.up=true;o.m.visible=true}for(const o of pads)o.at=0;return}
  stageId=id;ST=STAGES[id];LIM=ST.lim;world.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});world.clear();gfx.stage(id,world,LIM);
  const q=rnd(7),pan=o=>gfx.panel({world:true,...o}),add=(g,m,x,y,z,p=world,cast=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o},B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  // 遮る物: 当たりの大きさは obs の値のまま、見た目だけを作り込む
  const look={crow:{color:0x5a4a72,s:1.2,rough:.5,metal:.3,dirt:.55},bastion:{color:0xa39f90,s:2.6,rough:.9,metal:.02,dirt:.5,line:.35},lumina:{color:0xe8eef0,s:1.05,rough:.3,metal:.1,dirt:.08}}[id];
  obs=ST.obs.map(([x,z,w,d,h])=>{const m=add(B(w,h,d),pan(look),x,h/2,z);m.material.transparent=true;const k=(W,H,D,mt,X,Y,Z)=>add(B(W,H,D),mt,X,Y,Z,m,!mt.isMeshBasicMaterial);
    if(id==='crow'){for(const y of[-2.4,.2,2.8])k(w+.1,.12,d+.1,glowM(ST.edge,3.4),0,y,0);const e=pan({color:0x2a2238,s:.6});k(w+.5,.7,d+.5,e,0,-h/2+.35,0);k(w+.4,.45,d+.4,e,0,h/2-.2,0);for(const a of[-1,1])for(const b of[-1,1])k(.34,h,.34,e,a*w/2,0,b*d/2)}
    if(id==='bastion'){const e=pan({color:0x7f7c6c,s:3,rough:.9,metal:.02,dirt:.5,line:.25}),n=Math.round(Math.max(w,d)/2),L=w>d;k(w+.5,.55,d+.5,e,0,h/2-.28,0);k(w+.8,.6,d+.8,e,0,-h/2+.3,0);for(let j=0;j<=n;j++){const t=(j/n-.5)*((L?w:d)-.4);k(L?.42:w+.36,h-.6,L?d+.36:.42,e,L?t:0,-.1,L?0:t)}for(const a of[-1,1])k(L?.5:w+.1,.5,L?d+.1:.5,glowM(0xff8a2a,2.2),L?a*(w/2-1.1):0,.35,L?0:a*(d/2-1.1))}
    if(id==='lumina'){k(w+.1,.16,d+.1,glowM(0x2ff0e8,2.6),0,h/2-.5,0);k(w+.14,.5,d+.14,pan({color:ST.edge,s:.8,rough:.4}),0,-h/2+.55,0);const c=glowM(ST.edge,1.5);for(const a of[-1,1]){k(.06,1.5,.46,c,a*(w/2+.02),.1,0);k(.06,.46,1.5,c,a*(w/2+.02),.1,0)}}
    return{x,z,w:w/2,d:d/2,h,m,hp:ST.hp,burn:0,up:true}});
  pads=(ST.pads||[]).map(([x,z])=>{const g=new THREE.Group(),c=()=>new THREE.MeshBasicMaterial({color:gfx.H(0x18e0c4,2.4),...ADD,opacity:.9}),a=new THREE.Mesh(new THREE.RingGeometry(2.7,3.2,40),c()),b=new THREE.Mesh(new THREE.PlaneGeometry(3,.9),c()),d=new THREE.Mesh(new THREE.PlaneGeometry(.9,3),c());for(const m of[a,b,d]){m.rotation.x=-Math.PI/2;g.add(m)}b.position.y=.01;g.position.set(x,.07,z);world.add(g);return{x,z,g,at:0}});
  // 場外の景色
  const far=(n,f)=>{for(let j=0;j<n;j++){const a=(j+q()*.6)/n*Math.PI*2;f(a,q(),q())}};
  const OUT=LIM*1.42+11,DEC=world.children.length; // カメラが下がれる一番遠い所
  if(id==='ailes'){ // 雲海に浮かぶ足場。縁に灯り、下は一面の雲
    const cg=new THREE.SphereGeometry(1,14,10),cm=new THREE.MeshStandardMaterial({color:0xf4f8ff,roughness:1,envMapIntensity:.6,emissive:0x5a78b8,emissiveIntensity:.35});far(60,(a,u,v)=>{const R=66+u*90,o=add(cg,cm,Math.cos(a*7)*R,-15+v*5,Math.sin(a*7)*R,world,false);o.scale.set(15+v*18,4+u*5,13+u*14);o.receiveShadow=false});add(new THREE.CircleGeometry(240,40),new THREE.MeshBasicMaterial({color:0xc4dcfb}),0,-16,0,world,false).rotation.x=-Math.PI/2;
    const e=pan({color:0xd7deea,s:1.4,metal:.4}),d=pan({color:0x44506a,s:1,metal:.5});for(const[sx,sz]of[[1,0],[-1,0],[0,1],[0,-1]])for(let j=-3;j<=3;j++){const x=sx?sx*(LIM+3.4):j*13,z=sz?sz*(LIM+3.4):j*13;add(B(sx?1.2:3,1.4,sx?3:1.2),e,x,.4,z);add(B(.3,.24,.3),glowM(j%2?0xff5a3c:0x6fd0ff,5),x,1.25,z,world,false)}
    for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x*(LIM+14),Z=z*(LIM+14);add(new THREE.CylinderGeometry(1.4,2.4,15,8),e,X,4,Z);add(new THREE.CylinderGeometry(2.3,1.5,1.4,8),d,X,12,Z);add(new THREE.CylinderGeometry(1.52,1.52,.5,8),glowM(0x59c8ff,3.5),X,9.4,Z,world,false);add(new THREE.CylinderGeometry(.07,.12,7,6),d,X,16,Z)}}
  if(id==='crow'){ // 窓明かりの残るビルの谷間
    const bm=[0x2a2140,0x1f1a33,0x33244a].map((c,j)=>pan({color:c,s:3,rough:.6,win:[.3,.2,.42][j],winC:[0xffb45e,0xff7ab8,0x9fb8ff][j],dirt:.5})),nm=[0xff3fa6,0x38d8ff,0xffa03c].map(c=>glowM(c,3.2));
    far(26,(a,u,v)=>{const w=8+u*5,h=16+v*30,R=OUT+7+u*9,o=add(B(w,h,8+v*5),bm[v*3|0],Math.cos(a)*R,h/2-3,Math.sin(a)*R,world,false);o.lookAt(0,o.position.y,0);if(u>.35)add(B(v>.5?.7:w*.6,v>.5?h*.42:1.1,.3),nm[(u*17|0)%3],(q()-.5)*w*.6,h*(v>.5?.05:.18)-2,(8+v*5)/2+.2,o,false);if(v>.6)add(new THREE.CylinderGeometry(.08,.14,9,5),bm[1],0,h/2+4,0,o,false)});
    far(22,(a,u,v)=>{const h=40+v*46,o=add(B(14+u*10,h,12),bm[u*3|0],Math.cos(a)*(94+u*18),h/2-6,Math.sin(a)*(94+u*18),world,false);o.lookAt(0,o.position.y,0)});
    add(new THREE.CircleGeometry(240,40),pan({color:0x1b1428,s:7,rough:.6,dirt:.5}),0,-9,0,world,false).rotation.x=-Math.PI/2;
    const e=pan({color:0x3a3048,s:1});for(const[sx,sz]of[[1,0],[-1,0],[0,1],[0,-1]]){const L=LIM+2.2;add(B(sx?.6:L*2,1.3,sx?L*2:.6),e,sx*L,.65,sz*L);add(B(sx?.16:L*2,.1,sx?L*2:.16),glowM(0xff4fae,3),sx*L,1.36,sz*L,world,false)}}
  if(id==='bastion'){ // 夕日の砂漠に残る砲台
    const rk=pan({color:0x9a6a42,s:4,rough:1,metal:0,dirt:.5,line:.12}),con=pan({color:0x8a8468,s:2,rough:.9,metal:.05,dirt:.6}),gm=pan({color:0x4d4a3a,s:1.1,rough:.5,metal:.6,dirt:.5});
    far(26,(a,u,v)=>{const R=78+u*46,h=12+v*24,o=add(new THREE.CylinderGeometry(7+u*7,15+v*14,h,7,3),rk,Math.cos(a)*R,h/2-5,Math.sin(a)*R,world,false),p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){const k=1+(Math.sin(j*12.9+a*9)*.5)*.22;p.setXYZ(j,p.getX(j)*k,p.getY(j)+Math.sin(j*7.1+a)*1.3,p.getZ(j)*k)}o.geometry.computeVertexNormals();o.rotation.y=u*3});
    add(new THREE.CircleGeometry(240,40),pan({color:0xb58a5a,s:9,rough:1,metal:0,line:0,dirt:.35}),0,-3.5,0,world,false).rotation.x=-Math.PI/2;
    for(const[x,z]of[[-66,-22],[66,-22],[0,-68],[-40,63],[40,63]]){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);g.lookAt(0,0,0);add(new THREE.CylinderGeometry(6,7.6,6,10),con,0,2,0,g);add(new THREE.CylinderGeometry(6.4,6.4,.8,10),con,0,5.3,0,g);add(new THREE.SphereGeometry(4.3,12,8,0,6.3,0,1.6),gm,0,5.6,0,g);for(const s of[-1.2,1.2]){const b=add(new THREE.CylinderGeometry(.55,.75,14,12),gm,s,9.4,7,g);b.rotation.x=1.25;const k=add(new THREE.CylinderGeometry(.95,.95,1.7,12),gm,s,11.5,13.2,g);k.rotation.x=1.25}add(B(3.4,.5,.2),glowM(0xff8a2a,3),0,4.2,6.9,g,false)}
    const w=pan({color:0x7d785e,s:1.8,rough:.9,dirt:.6});for(const[sx,sz]of[[1,0],[-1,0],[0,1],[0,-1]])for(let j=-4;j<=4;j++){if(q()<.22)continue;const L=LIM+3,h=1.4+q()*2.2,o=add(B(sx?1.6:8.4,h,sx?8.4:1.6),w,sx?sx*L:j*9.6,h/2-.2,sz?sz*L:j*9.6);o.rotation.y=(q()-.5)*.1}}
  if(id==='lumina'){ // 光の入る救護施設
    const wm=pan({color:0xe6eef0,s:1.6,rough:.32,metal:.12,dirt:.06}),dk=pan({color:0x2b5a66,s:1.2,rough:.35,metal:.4}),gl=new THREE.MeshStandardMaterial({color:0x8fe6ee,roughness:.06,metalness:.4,transparent:true,opacity:.34,envMapIntensity:1.6,depthWrite:false}),or=glowM(0xff8a1c,2.2),tq=glowM(0x2ff0e8,2.8);
    far(14,(a,u,v)=>{const R=OUT+6+u*3,h=10+v*6,g=new THREE.Group();g.position.set(Math.cos(a)*R,0,Math.sin(a)*R);world.add(g);g.lookAt(0,0,0);add(B(11,h,8),wm,0,h/2-1,0,g);add(B(11.4,.7,8.4),dk,0,h-1,0,g);add(B(11.1,.2,8.1),tq,0,h-2.1,0,g,false);add(B(9,2.6,.3),dk,0,h*.36,4,g);add(B(8.6,.14,.36),tq,0,h*.36+1.1,4.02,g,false);add(B(2.4,.7,.2),or,3.3,h-3.6,4.1,g,false);add(B(.7,2.4,.2),or,3.3,h-3.6,4.1,g,false)});
    far(16,(a,u,v)=>{const x=Math.cos(a)*(LIM+8),z=Math.sin(a)*(LIM+8);const o=add(new THREE.TorusGeometry(LIM+8,.32,6,40,1.25),wm,0,0,0,world,false);o.rotation.y=-a;});
    for(const[sx,sz]of[[1,0],[-1,0],[0,1],[0,-1]]){const L=LIM+2.4;add(B(sx?.24:L*2,2,sx?L*2:.24),gl,sx*L,1,sz*L,world,false);add(B(sx?.4:L*2,.16,sx?L*2:.4),tq,sx*L,2.05,sz*L,world,false);add(B(sx?.7:L*2,.4,sx?L*2:.7),wm,sx*L,.2,sz*L)}}
  screens=world.children.slice(DEC).filter(o=>!o.geometry?.type?.startsWith('Torus')&&!o.material?.isMeshBasicMaterial).map(o=>({o,b:new THREE.Box3().setFromObject(o).expandByScalar(1)})).filter(q=>q.b.max.y>2.6&&q.b.max.x-q.b.min.x<60);
}
// 場外の物も、カメラと機体の間に入ったら消す
let screens=[];const ray=new THREE.Ray(),rv=new THREE.Vector3(),rh=new THREE.Vector3();
function clearView(){const c=cam.position;for(const q of screens){let hide=q.b.containsPoint(c);for(const e of[P,F]){if(hide)break;rv.set(e.x,e.y+2,e.z).sub(c);const d=rv.length();ray.set(c,rv.divideScalar(d));hide=!!ray.intersectBox(q.b,rh)&&rh.distanceTo(c)<d}q.o.visible=!hide}}
const look0={crow:0x5a4a72,bastion:0x8f8b72,lumina:0xe8eef0};
function shatter(o){if(!o.up)return;o.up=o.m.visible=false;gfx.smoke(o.x,1.2,o.z,16,8,3.4,look0[stageId],.5);gfx.spark(o.x,o.h*.5,o.z,ST.edge||0xffffff,14,16);S.broken=(S.broken||0)+1;for(let j=0;j<8;j++){const c=chips[chipI++%24];c.t=0;c.m.visible=true;c.m.material.color.setHex(look0[stageId]||ST.wall);c.m.position.set(o.x+(Math.random()-.5)*o.w*2,o.h*Math.random(),o.z+(Math.random()-.5)*o.d*2);c.x=(Math.random()-.5)*18;c.y=6+Math.random()*10;c.z=(Math.random()-.5)*18}}
const REACHO=1.3;
function bump(a,smash){ // 機体と遮る物。突進・大技・吹き飛びは壁を壊し、それ以外は滑って回り込む
  let hit=false;for(const o of obs){if(!o.up||a.y>o.h-.4)continue;const nx=clamp(a.x,o.x-o.w,o.x+o.w),nz=clamp(a.z,o.z-o.d,o.z+o.d),dx=a.x-nx,dz=a.z-nz,d=Math.hypot(dx,dz);if(d>=REACHO)continue;
    if(smash){shatter(o);continue}hit=true;
    if(d>.001){a.x=nx+dx/d*REACHO;a.z=nz+dz/d*REACHO}else{const px=o.w-Math.abs(a.x-o.x),pz=o.d-Math.abs(a.z-o.z);if(px<pz)a.x=o.x+(a.x<o.x?-1:1)*(o.w+REACHO);else a.z=o.z+(a.z<o.z?-1:1)*(o.d+REACHO)}}
  return hit}
const within=(o,x,z,m)=>Math.abs(x-o.x)<o.w+m&&Math.abs(z-o.z)<o.d+m;
function blocked(p,vx,vz,dt,n){ // 弾が壁に当たったか。壁は撃たれ続けると崩れる
  for(const o of obs)if(o.up&&p.y<o.h&&(within(o,p.x,p.z,.1)||within(o,p.x-vx*dt/2,p.z-vz*dt/2,.1))){o.hp-=n;S.guard=(S.guard||0)+1;if(o.hp<=0)shatter(o);return true}return false}
function lineHit(ax,az,bx,bz,m=0){for(let j=1;j<24;j++){const t=j/24,x=ax+(bx-ax)*t,z=az+(bz-az)*t;for(const o of obs)if(o.up&&within(o,x,z,m))return{o,t}}return null}
function razeLane(ox,oz,ux,uz,w){for(const o of obs)if(o.up&&(o.x-ox)*ux+(o.z-oz)*uz>0&&Math.abs((o.x-ox)*uz-(o.z-oz)*ux)<w+Math.min(o.w,o.d))shatter(o)}
function stageMove(dt){
  for(const c of chips)if(c.m.visible){c.t+=dt;c.y-=40*dt;c.m.position.x+=c.x*dt;c.m.position.y+=c.y*dt;c.m.position.z+=c.z*dt;c.m.rotation.x+=9*dt;c.m.rotation.z+=7*dt;if(c.t>.8||c.m.position.y<-1)c.m.visible=false}
  for(const o of pads){const ready=time>=o.at;o.g.children.forEach(m=>m.material.opacity=ready?.75+.2*Math.sin(time*4):.16);if(!ready||S.end||T.on)continue;
    if(P.y<.5&&P.hp<U.hp&&Math.hypot(P.x-o.x,P.z-o.z)<3.2){P.hp=Math.min(U.hp,P.hp+2);o.at=time+14;S.mends=(S.mends||0)+1;say('修復',700)}
    else if(!F.down&&F.hp<V.foeHp&&Math.hypot(F.x-o.x,F.z-o.z)<3.2){F.hp=Math.min(V.foeHp,F.hp+V.foeHp*.05);o.at=time+14;say('敵が修復',700)}}
}
function seeThrough(dt){ // カメラと機体の間に入った柱は透かす
  const c=cam.position;for(const o of obs){if(!o.up)continue;let hide=within(o,c.x,c.z,3)&&c.y<o.h+2;for(const e of[P,F])for(let j=1;j<12&&!hide;j++){const t=j/12,y=c.y+(e.y+1.5-c.y)*t;if(y<o.h&&within(o,c.x+(e.x-c.x)*t,c.z+(e.z-c.z)*t,1.5))hide=true}
    const k=o.m.material;k.opacity+=((hide?.1:1)-k.opacity)*(1-Math.exp(-dt*12));const dim=k.opacity<.6;for(const m of o.m.children)if(m.isMesh)m.visible=!dim}
}
/* ---------- 機体 ---------- */
// sp:移動 dash:ダッシュ jump:跳躍 hp:体力 reach:近接の届く距離 cd:攻撃の間隔 air:空中で跳べる回数 dodge/hop:敵になったとき弾を避ける・輪を跳ぶ割合
// near:近接が得意 reach:刃が届く距離 charge:突進の速さ hit:一太刀 cd:次の一太刀まで stag:体勢を崩す回数
const UNITS={
 ailes:{name:'AILES',ult:'光翼突撃',near:1,sp:1.2,dash:44,jump:40,hp:13,foeHp:255,reach:8.5,charge:54,hit:4.8,cd:.4,stag:2,ring:6,air:1,dodge:.45,hop:.45,foe:[3,3,2,0],text:'空中決闘型。大技は、光の翼で突っ込む「光翼突撃」。空中でもう一度跳べる。'},
 crow:{name:'クロウ',ult:'必殺突進',near:1,sp:1.35,dash:48,jump:36,hp:15,foeHp:235,reach:6.5,charge:58,hit:3,cd:.17,stag:4,ring:7,air:0,dodge:.55,hop:.5,foe:[2,2,3,3],text:'近接格闘型。左で爪。大技は、体力を大きく奪う6連撃「必殺突進」。右でニードル連射。'},
 bastion:{name:'グラウンドバスティオン',ult:'レーザー',sp:.62,dash:27,jump:25,hp:16,foeHp:335,reach:6.5,charge:36,hit:6.5,cd:.65,stag:2,ring:4,air:0,dodge:.12,hop:.1,foe:[1,4,0,4],text:'重砲撃型。左で打撃アーム、右で砲撃。大技はレーザー。右を1.6秒押して離しても出る。遅い。'},
 lumina:{name:'ルミナ',ult:'六機一斉射撃',sp:1,dash:38,jump:36,hp:8,foeHp:275,reach:6.5,charge:46,hit:5.5,cd:.38,stag:3,ring:5,air:0,dodge:.3,hop:.35,foe:[1,0,0,1],text:'支援救助型。大技は、6機のドローンで囲む「六機一斉射撃」。6秒ごとに自分を修復する。'}};
if(!UNITS[cfg.unit])cfg.unit='ailes';
const mech=new THREE.Group();scene.add(mech);let me=null,you=null,U=UNITS[cfg.unit],V=null,foeId='';
const free=o=>o.traverse(m=>{m.geometry?.dispose()});
function drones(J){J.dr=[1,-1].map(()=>{const g=new THREE.Group();const a=new THREE.Mesh(new THREE.OctahedronGeometry(.3,1),new THREE.MeshStandardMaterial({color:0xf7bf14,roughness:.3,metalness:.4,flatShading:true}));a.castShadow=true;const e=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),glowM(0x2bdde8,4));e.position.z=-.24;g.add(a,e);J.root.add(g);return g})}
function mount(parent,id,old){if(old){parent.remove(old.root);free(old.root)}const J=makeUnit(id);J.id=id;if(id==='lumina')drones(J);parent.add(J.root);gfx.arm(J);J.act=-9;J.side=1;return J}
function setUnit(id){cfg.unit=id;U=UNITS[id];me=mount(mech,id,me);for(const b of document.querySelectorAll('[data-u]'))b.setAttribute('aria-pressed',b.dataset.u===id);$('about').textContent=U.text}
// 関節の動き。v:前後左右の速さ(0-1)  a:攻撃からの時間
function pose(J,t,{run=0,air=false,dash=false,stun=false,aim=false}){
  const a=t-J.act,k=clamp(1-a/.22,0,1),L=J.legL,R=J.legR,b=J.body,heavy=J.id==='bastion',w=air||dash||heavy?0:Math.sin(t*13)*run*.5;
  L.rotation.x=w+(air?.35:dash?-.5:0);R.rotation.x=-w-(air?.25:dash?.7:0);if(heavy)L.rotation.x=R.rotation.x=0;
  b.rotation.set(J.id==='crow'?-.12-run*.12:0,0,0);b.position.y=(b.userData.pivot[1])+Math.sin(t*3)*.03-(stun?.25:0);if(stun)b.rotation.x=-.35;
  J.armL.rotation.set(-w*.5,0,0);J.armR.rotation.set(w*.5,0,0);
  const cutting=J.mode==='cut'&&a<.22;if(J.id==='ailes'){J.armR.position.z=cutting||J.mode==='rush'?-1.3*(J.mode==='rush'?1:k):0;b.rotation.y=cutting?.45*k:0;J.armR.rotation.x=0;if(J.mode==='dive'&&P.dive===2){b.rotation.x=-1.25;L.rotation.x=R.rotation.x=-.9;b.position.y+=.5}const s=J.mode==='dive'?1.25:dash||air?.55:.05+.04*Math.sin(t*2);J.wingR.rotation.z=s;J.wingL.rotation.z=-s}
  if(J.id==='crow'){const A=J.side>0?J.armR:J.armL;if(cutting){A.rotation.x=2.3-3.2*(1-k);A.rotation.z=-J.side*.5*k;b.rotation.y=J.side*.5*(k-.5)}if(aim||J.mode==='gun'&&a<.3){J.armL.rotation.x=J.armR.rotation.x=-.9}if(dash)J.armL.rotation.x=J.armR.rotation.x=-.8}
  if(heavy){const g=J.mode==='gun'?k:0;J.gun.position.z=J.gun.userData.pz+.6*g;b.rotation.x=.08*g;J.armR.position.z=cutting?-1.5*k:0;b.rotation.y=cutting?.5*k:0}
  if(J.id==='lumina'){J.armL.position.z=cutting?-1.4*k:0;J.armL.rotation.x=cutting?.9*k:J.mode==='rush'?.5:0;if(cutting)b.rotation.y=-.5*k;J.dr.forEach((g,i)=>{const q=t*1.5+i*Math.PI;g.position.set(Math.cos(q)*2,3.9+Math.sin(t*2.3+i)*.2,Math.sin(q)*1.3+.4)})}
}
const blob=()=>{const m=new THREE.Mesh(new THREE.CircleGeometry(1.5,24),new THREE.MeshBasicMaterial({color:0x04060f,transparent:true,opacity:.1,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.04;gfx.noMirror.push(m);scene.add(m);return m};
const shadow=blob(),foe=new THREE.Group(),foeSh=blob();scene.add(foe);

const P={six:0,sixAt:0,sx:0,sz:0,struck:false,again:0,lag:0,dx:0,dz:0,fang:false,flurry:0,nova:0,next:0,load:0,beam:0,burn:0,on:false,pass:false,back:false,wx:0,wz:0,bx:0,by:0,ch:0,ultAt:0,want:-1,dive:0,diveAt:0,ringAt:0,rush:0,cut:0,hp:10,air:0,mend:0,lx:0,lz:0,cx:0,cz:16,x:0,z:16,y:0,vx:0,vz:0,vy:0,h:0},shots=[];S.P=P;
/* ---------- 操作の練習 ---------- */
// a:図の動き  need:達成までの量  got(i,dt):進んだ量(毎フレーム)  n:数を数える項目
const T={on:false,k:0,list:[],sweep:false};S.T=T;
const both=(ax,g)=>(i,dt)=>{T.p=T.p||[0,0];if(i[ax]>.45)T.p[0]+=dt;if(i[ax]<-.45)T.p[1]+=dt;return Math.min(.35,T.p[0])+Math.min(.35,T.p[1])};
const LESSON=[
 {a:'fb',t:'前後に傾ける',h:'奥へ倒すと敵に近づき、手前へ起こすと離れます。両方やってみてください。',need:.7,got:both('y')},
 {a:'lr',t:'左右に傾ける',h:'横に滑って動きます。弾はこれでかわします。',need:.7,got:both('x')},
 {a:'flick',t:'鋭く傾けて、そのまま保つ',h:'傾けている間ダッシュが続きます。敵を通り越すと、敵へ向き直って後ろ向きに滑ります。',need:.8,got:(i,dt)=>T.p=(T.p||0)+(P.on?dt:0)},
 {a:'lr',t:'横へ鋭く傾ける',h:'横ダッシュです。画面の向きは変わらず、真横へ走ります。',need:.4,got:(i,dt)=>T.p=(T.p||0)+(P.on&&Math.abs(dashX)>.6?dt:0)},
 {a:'Rh',t:'右側を押し続ける',h:'押している間、撃ち続けます。',need:8,n:'shots'},
 {a:'Lp',t:'左側を押して離す',h:'敵へ突進して斬り、倒します。突進中は弾が当たりません。',need:1,n:'slash'},
 {a:'Lu',t:'左側を上へドラッグ',h:'輪を放ちます。当たると敵が一瞬止まります。',need:1,n:'casts'},
 {a:'Ru',t:'右側を上へドラッグ',h:'跳びます。赤い輪はこれで越えます。',need:1,n:'jumps'},
 {a:'Rd',t:'跳んで、そのまま下へ',h:'右側を上へ、続けて下へ動かすと急降下します。',need:1,n:'drops'},
 {a:'back',t:'円が赤くなったら下がる',h:'敵の薙ぎ払いです。手前へ起こして円の外へ。空振りした敵は隙だらけです。',need:1,n:'dodge',sweep:true}];
const EXTRA=Object.fromEntries([['ailes','光翼突撃','dives','翼を開いて舞い上がり、敵へ突っ込みます。'],['crow','必殺突進','fangs','敵へ飛び込んで6連撃します。'],['bastion','レーザー','beams','右を1.6秒押して離しても出せます。'],['lumina','六機一斉射撃','sixes','6機のドローンが敵を囲んで撃ちます。']].map(([k,t,n,h])=>[k,{a:'UU',t:'大技: '+t,h:'両方の親指を、同時に上へドラッグします。'+h,need:1,n}]));
function train(){T.on=true;duel();T.list=[...LESSON,...(EXTRA[cfg.unit]?[EXTRA[cfg.unit]]:[])];T.k=-1;$('tut').hidden=false;$('hud').classList.add('practice');lesson()}
function lesson(){
  T.k++;const l=T.list[T.k];if(!l){endTrain();return}
  T.p=0;T.ok=0;T.sweep=!!l.sweep;T.base=S[l.n]||0;P.ultAt=0;$('tut').dataset.a=l.a;$('tT').textContent=l.t;$('tH').textContent=l.h;$('tP').style.width='0';$('tN').textContent=`次へ ${T.k+1}/${T.list.length}`;
}
function endTrain(){T.on=T.sweep=false;$('tut').hidden=true;$('hud').classList.remove('practice');cfg.trained=1;save();duel();say('対戦開始',1200)}
function coach(i,dt){
  if(!T.on)return;const l=T.list[T.k];if(T.ok){if(time>T.ok)lesson();return}
  const g=l.n?(S[l.n]||0)-T.base:l.got(i,dt);$('tP').style.width=clamp(g/l.need,0,1)*100+'%';
  if(g>=l.need){T.ok=time+1;$('tT').textContent='できました'}
}
/* ---------- 敵の攻撃 ---------- */
// 輪: 地面を広がる。跳んで越える / 弾: 今いる場所へ3発。横へ避ける
const foeShots=[],rings=[];let nextAt=3,windup=0,kind=0,burst=0,burstAt=0,safeUntil=0,hurtUntil=0,hurt=0;
S.hurtN=0;S.dodge=0;S.slash=0;S.casts=0;S.dashes=0;S.foeShots=foeShots;S.rings=rings;
const ringGeo=new THREE.CylinderGeometry(1,1,1.5,64,1,true);
function addRing(){const m=new THREE.Mesh(ringGeo,gfx.ringMat(0xff4b2e));m.position.set(foe.position.x,.75,foe.position.z);scene.add(m);rings.push({m,r:1.5,done:false})}
function addShot(n=1){
  const m=new THREE.Mesh(new THREE.SphereGeometry(n<1?.42:.7,14,10),glowM(0xff4b2e,4.5));gfx.aura(m,0xff4b2e,n<1?2.6:4);gfx.flash(foe.position.x,2.4,foe.position.z,0xff4b2e,2);
  const e=S.far()/46*(.35+Math.random()*.6),dx=P.x+P.vx*e-foe.position.x,dz=P.z+P.vz*e-foe.position.z,d=Math.hypot(dx,dz)||1;m.position.set(foe.position.x,2.4,foe.position.z);scene.add(m);you.act=time;you.mode='gun';foeShots.push({m,n,vx:dx/d*46,vz:dz/d*46,t:0});
}
function damage(n=1){
  if(time<safeUntil||S.end)return;const light=n<1;if(T.on){safeUntil=time+.8;hurt=.6;return}S.hurtN++;P.hp=Math.max(0,P.hp-n*K.dmg);safeUntil=time+(light?.15:.7);hurtUntil=time+(light?.15:.7);hurt=Math.max(hurt,light?.25:.6);gfx.spark(P.x,P.y+2.3,P.z,0xffa050,light?6:20,14);if(!light)gfx.flash(P.x,P.y+2.4,P.z,0xff5030,4);
  if(!P.hp)finish(false);
}
function wound(n,big){ // big:大技。倒れていても起き上がり中でも当たる
  if(S.end||!big&&(F.down>0||time<F.safe))return;if(T.on){flash=.18;S.hits+=n;return}if(big)n*=K.res;F.hp=Math.max(0,F.hp-n);S.hits+=n;flash=.18;if(!F.hp)finish(true);
}
const LIE=1.25,RISE=.45; // 倒れている時間と起き上がる時間(秒)。その間と直後は攻撃が当たらない
function topple(v=26,big){
  if(S.end||!big&&(F.down>0||time<F.safe))return;const d=S.far()||1;F.down=LIE+RISE;F.big=false;F.stun=F.rush=F.beam=F.hop=0;windup=burst=0;F.vx=(F.x-P.x)/d*v;F.vz=(F.z-P.z)/d*v;F.vy=9;F.y=Math.max(F.y,.01);gfx.boom(F.x,F.y+2.2,F.z,0xffb060,big?1.3:.6);S.downs=(S.downs||0)+1;
}
function finish(win){{const L=win?F:P;gfx.boom(L.x,L.y+2.2,L.z,0xff8a3a,1.8);setTimeout(()=>{if(S.end)gfx.boom(L.x+1,1.6,L.z,0xffc070,1.1)},260)}P.six=P.dive=0;P.beam=P.load=F.beam=0;P.flurry=0;S.end=time;S.win=win;windup=burst=0;F.rush=0;if(win){S.lost=0;S.nextFoe='';if(cfg.lv<10)cfg.lv++}else{S.lost=(S.lost||0)+1;S.nextFoe=foeId;if(S.lost>1&&cfg.lv>1){cfg.lv--;S.lost=0}}save();
  const tail=win?`次は Lv.${cfg.lv}`:`Lv.${cfg.lv} でもう一度`;say(win?'勝利':'敗北');setTimeout(()=>{if(S.end)say((S.win?'勝利':'敗北')+' — 触れると'+tail)},1300)}
const clear=(l)=>{for(const o of l)if(o.m){scene.remove(o.m);o.m.material.dispose()}l.length=0};
// 敵の強さ。上がるほど、間を置かず攻め、よく避け、移動しながら撃ち、大技も使う
const K={};S.K=K;
function setLevel(lv){
  const t=(lv-1)/9,m=(a,b)=>a+(b-a)*t;Object.assign(K,{hp:m(1,1.55),gap:m(1,.3),wind:m(1,.66),dmg:m(1,1.6),dodge:m(.8,1.6),stun:m(1,.5),sp:m(1,1.4),res:m(1,.72),chain:m(0,.6),spray:lv>1?m(2.8,.75):0,ult:lv>2?m(17,8):0});
}
function duel(id){ // 相手を決めて最初から
  const ids=Object.keys(UNITS).filter(k=>k!==cfg.unit&&k!==foeId);foeId=id||ids[Math.random()*ids.length|0];setLevel(T.on?1:cfg.lv);V={...UNITS[foeId]};V.foeHp=Math.round(V.foeHp*K.hp);V.dodge*=K.dodge;V.hop=Math.min(.9,V.hop*K.dodge);you=mount(foe,foeId,you);
  clear(shots);clear(foeShots);clear(rings);clear(waves);Object.assign(P,{x:0,z:16,cx:0,cz:16,y:0,vx:0,vz:0,vy:0,h:0,hp:U.hp,mend:time+6,air:0,ringAt:0,rush:0,cut:0,fang:false,flurry:0,nova:0,load:0,beam:0,burn:0,on:false,pass:false,back:false,ch:0,ultAt:0,want:-1,dive:0,diveAt:0,six:0,sixAt:0,again:0});Object.assign(F,{y:0,vy:0,big:false,hop:0,beam:0,down:0,safe:0,angry:0,x:0,z:-8,vx:0,vz:0,stun:0,rush:0,pick:0,want:18,hp:V.foeHp});
  windup=burst=0;nextAt=time+2.5;S.end=0;S.foe=foeId;$('nameP').textContent=U.name;$('nameF').textContent=(T.on?'':`Lv.${cfg.lv} `)+V.name;F.ultAt=time+(K.ult?5+K.ult*.4:1e9);F.sprayAt=time+3;clear(marks);setStage(S.on&&!T.on?foeId:'ailes');say('');if(S.on&&!T.on)say(`${ST.name} — ${ST.tip}`,2400);
}

// 敵の足元の円=間合い。中に入れば斬れるが、薙ぎ払いも届く
const REACH=9,F={x:0,z:-8,vx:0,vz:0,want:18,side:1,pick:0,stun:0,rush:0,dx:0,dz:0,hp:50,hop:0,rest:0,combo:0,comboAt:-9,firm:0,big:false,ultAt:0,sprayAt:0,sprayN:0,beam:0,angry:0,down:0,safe:0,y:0,vy:0,numb:0};S.F=F;S.far=()=>Math.hypot(P.x-F.x,P.z-F.z);
const RINGC={ailes:0x3fb4ff,crow:0xd9b8ff,bastion:0xffd08a,lumina:0x19d8d0},flat=(g,c,o)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=.06;gfx.noMirror.push(m);scene.add(m);return m};
const reach=flat(new THREE.RingGeometry(REACH-.16,REACH,96),0x1738c9,.9),disc=flat(new THREE.CircleGeometry(REACH,56),0xff4b2e,0);disc.material.color.multiplyScalar(1.7);
const lane=new THREE.Group(),laneM=new THREE.Mesh(new THREE.PlaneGeometry(4,30),glowM(0xff4b2e,1.8,{transparent:true,opacity:.45,depthWrite:false}));
laneM.rotation.x=-Math.PI/2;laneM.position.set(0,.07,15);lane.add(laneM);lane.visible=false;gfx.noMirror.push(lane);scene.add(lane);
let subAt=-9,salvo=0,swing=1,arcAt=-9,actAt=-9,gunAt=-9,discAt=-9;
function shove(v){const d=S.far()||1;P.vx=(P.x-F.x)/d*v;P.vz=(P.z-F.z)/d*v}
const front=()=>{const dx=F.x-P.x,dz=F.z-P.z,d=Math.hypot(dx,dz)||1;return(-Math.sin(P.h)*dx-Math.cos(P.h)*dz)/d};
/* 斬撃の光: 三日月の軌跡、槍の閃光、当たった所の火花 */
const fxMat=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false,blending:THREE.AdditiveBlending});
const strip=(n,f)=>{const v=[];for(let j=0;j<n;j++){const[a,b]=f(j/n),[c,d]=f((j+1)/n);v.push(...a,...b,...c,...b,...d,...c)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));return g};
const moon=w=>strip(26,t=>{const a=(t-.5)*2.7,e=w*Math.sin(Math.PI*Math.pow(t,1.5)),c=Math.cos(a),s=Math.sin(a);return[[s*3.9,c*3.9,0],[s*(3.9-e),c*(3.9-e),0]]}); // 後ろが細く前が太い三日月
const spark=strip(16,t=>{const f=q=>{const a=q*Math.PI*2,k=Math.round(q*16)%4===0?1:Math.round(q*16)%2===0?.45:.14;return[Math.sin(a)*k,Math.cos(a)*k,0]};return[f(t),[0,0,0]]});
const lanceGeo=strip(12,t=>[[.42*Math.sin(Math.PI*Math.pow(t,.6)),0,-t*13],[-.42*Math.sin(Math.PI*Math.pow(t,.6)),0,-t*13]]);
const M1=moon(1.9),M2=moon(.8),fxPool=Array.from({length:8},()=>{const g=new THREE.Group(),spin=new THREE.Group(),a=new THREE.Mesh(M1,fxMat(0xffffff,1)),b=new THREE.Mesh(M2,fxMat(0xffffff,1)),k=new THREE.Mesh(spark,fxMat(0xffffff,1)),l=new THREE.Mesh(lanceGeo,fxMat(0xffffff,1)),l2=new THREE.Mesh(lanceGeo,fxMat(0xffffff,1));l2.rotation.z=Math.PI/2;for(const m of[a,b,k,l,l2])m.renderOrder=5;spin.add(a,b);g.add(spin,l,l2);g.visible=k.visible=false;g.rotation.order='YXZ';scene.add(g);scene.add(k);return{g,spin,a,b,k,l,l2,t:-9}});let fxI=0;
const FXC={ailes:0x35e6ff,crow:0xff3fa6,bastion:0xffa02e,lumina:0x35e6ff};
function slashFx(roll,big=1){
  const o=fxPool[fxI++%8],lance=cfg.unit==='ailes',s=Math.sin(P.h),c=Math.cos(P.h),d=Math.min(S.far(),7);o.t=time;o.roll=roll;o.big=big;o.dir=swing;
  o.spin.visible=!lance;o.l.visible=o.l2.visible=lance;for(const m of[o.a,o.l])m.material.color.set(FXC[cfg.unit]).multiplyScalar(4);for(const m of[o.b,o.l2,o.k])m.material.color.setRGB(3.4,3.4,3.4);gfx.spark(F.x+s,F.y+2.4,F.z+c,FXC[cfg.unit],16,20,.5);gfx.flash(F.x+s*2,F.y+2.6,F.z+c*2,FXC[cfg.unit],4.5);o.g.visible=o.k.visible=true;
  o.g.position.set(P.x-s*(lance?1:d*.45),P.y+2.3,P.z-c*(lance?1:d*.45));o.g.rotation.set(lance?0:-.35,P.h,0);o.k.position.set(F.x+s*1.2,F.y+2.4,F.z+c*1.2);o.kr=Math.random()*1.5;S.fx=(S.fx||0)+1;
}
function drawFx(){
  for(const o of fxPool){const a=(time-o.t)/.3;if(a>=1){o.g.visible=o.k.visible=false;continue}
    const e=1-Math.pow(1-Math.min(1,a*2.2),3),fade=a<.35?1:1-(a-.35)/.65;o.spin.rotation.z=o.roll+o.dir*(1.5-2.2*e);o.spin.scale.set(o.dir*o.big*(1+a*.2),o.big*(1+a*.2),1);
    o.l.scale.z=o.l2.scale.z=e;o.a.material.opacity=o.l.material.opacity=.8*fade;o.b.material.opacity=o.l2.material.opacity=fade;
    o.k.quaternion.copy(cam.quaternion);o.k.rotateZ(o.kr);const q=(1.5+4.2*e)*o.big;o.k.scale.set(q,q,1);o.k.material.opacity=a<.55?1-a/.55:0}
}
function stab(m){ // 一太刀。mは突進の勢い
  P.cut=time+U.cd;arcAt=time;me.act=time;me.mode='cut';swing=-swing;me.side=swing;S.swings=(S.swings||0)+1;
  slashFx((Math.random()-.5)*.9,m>1?1.25:1);if(Math.abs(P.y-F.y)>5)return;
  const d=S.far()||1;S.slash++;F.combo=time-F.comboAt<1?F.combo+1:1;F.comboAt=time;
  const fell=m>1||F.combo>=U.stag;if(fell)F.combo=0; // 突進で決まるか、続けて斬ると倒れる
  wound(U.hit*m*(F.stun>0?1.4:1));const k=F.stun>0?4:cfg.unit==='crow'?9:18;F.vx=(F.x-P.x)/d*k;F.vz=(F.z-P.z)/d*k;shove(-8);if(fell)topple();
}
const DIVE={rise:.5,fly:.75,v:92,power:.36}; // 溜め・飛ぶ時間(秒)、速さ、奪う割合
const bird=new THREE.Group();{ // 光の鳥
  const add=(pts,c,o)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));bird.add(new THREE.Mesh(g,glowM(c,2.6,{...ADD,opacity:o,side:THREE.DoubleSide})))};
  for(const m of[1,-1]){add([[0,0,-5.5],[m*7.5,1.2,3.5],[0,.3,1.5]],0x2bdde8,.55);add([[0,0,-4],[m*5,.4,5.5],[0,.2,2]],0x4f7dff,.5);add([[0,.1,-6.5],[m*2.2,.5,1],[0,.9,1]],0xffffff,.75)}
  add([[0,.2,1],[1.3,.2,9],[-1.3,.2,9]],0x2bdde8,.4);bird.visible=false;scene.add(bird)}
const beamGeo=new THREE.CylinderGeometry(1,1,1,16,1,true).rotateX(Math.PI/2).translate(0,0,.5);
function makeBeam(c){const g=new THREE.Group(),add=(r,col,o)=>{const m=new THREE.Mesh(beamGeo,glowM(col,col===0xffffff?3.4:2,{...ADD,opacity:o,side:THREE.DoubleSide}));m.scale.set(r,r,1);g.add(m)};add(.55,0xffffff,1);add(1,c,.55);add(1.5,c,.22);g.visible=false;scene.add(g);return g}
/* ルミナの大技: 6機のドローンが敵を囲んで一斉に撃つ。本人は盾の中で少し修復する */
const SIX={open:.55,fire:1,power:.25},swarm=[],swBeam=[],shield=new THREE.Mesh(new THREE.IcosahedronGeometry(3.3,2),glowM(0x2bdde8,1.3,{...ADD,opacity:.2}));
shield.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.32,1)),new THREE.LineBasicMaterial({color:gfx.H(0xaaf6ff,2),transparent:true,opacity:.7})));shield.visible=false;scene.add(shield);
for(let j=0;j<6;j++){const g=new THREE.Group(),a=new THREE.Mesh(new THREE.OctahedronGeometry(.5,1),new THREE.MeshStandardMaterial({color:0xf7bf14,roughness:.3,metalness:.4,flatShading:true})),e=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),glowM(0x2bdde8,4));e.position.z=.4;g.add(a,e);g.visible=false;scene.add(g);swarm.push(g);swBeam.push(makeBeam(0x2bdde8))}
function startSix(){P.six=SIX.open+SIX.fire;P.ultAt=time+ULT.lumina;P.on=false;P.burn=0;P.sx=F.x;P.sz=F.z;P.hp=Math.min(U.hp,P.hp+1);me.act=time;me.mode='gun';S.sixes=(S.sixes||0)+1;seize(1.2)}
function sixMove(dt){
  if(!(P.six>0)){shield.visible=false;for(let j=0;j<6;j++)swarm[j].visible=swBeam[j].visible=false;return}
  P.six=Math.max(0,P.six-dt);safeUntil=Math.max(safeUntil,time+.1);shield.visible=true;shield.position.set(P.x,P.y+2.3,P.z);shield.rotation.y=time;
  const q=clamp(1-(P.six-SIX.fire)/SIX.open,0,1),fire=P.six<SIX.fire&&P.six>0,dx=F.x-P.sx,dz=F.z-P.sz,d=Math.hypot(dx,dz),v=Math.min(d,(fire?13:60)*dt);if(d>.01){P.sx+=dx/d*v;P.sz+=dz/d*v}
  for(let j=0;j<6;j++){const a=j/6*Math.PI*2+time*1.6,x=P.sx+Math.cos(a)*6.5,z=P.sz+Math.sin(a)*6.5,y=5.2+(j%2)*1.4,g=swarm[j],b=swBeam[j];g.visible=true;
    g.position.set(P.x+(x-P.x)*q,P.y+3+(y-P.y-3)*q+Math.sin(q*Math.PI)*3,P.z+(z-P.z)*q);g.lookAt(P.sx,1.5,P.sz);b.visible=fire;
    if(fire){b.position.copy(g.position);b.lookAt(P.sx,1.2,P.sz);const w=.42*(1+.2*Math.sin(time*80+j));b.scale.set(w,w,Math.hypot(6.5,y-1.2))}}
  if(fire&&d<3){wound(V.foeHp*SIX.power/SIX.fire*dt,true);P.burn+=dt;if(!F.down)F.stun=Math.max(F.stun,.15)}
  if(!P.six&&P.burn>SIX.fire*.5)topple(18,true);
}
function startDive(){P.dive=1;P.diveT=time+DIVE.rise;P.ultAt=time+ULT.ailes;P.on=false;me.mode='dive';S.dives=(S.dives||0)+1;seize(1.4)}
function diveMove(dt){ // 1:舞い上がって翼を開く 2:飛行形態で突っ込む
  safeUntil=Math.max(safeUntil,time+.1);const d=S.far()||1,ux=(F.x-P.x)/d,uz=(F.z-P.z)/d;
  if(P.dive===1){P.vx*=.9;P.vz*=.9;P.vy=(11.5-P.y)*7;P.h=Math.atan2(-ux,-uz);if(time>P.diveT){P.dive=2;P.diveT=time+DIVE.fly;P.dx=ux;P.dz=uz;P.diveS=(P.y-1.2)/Math.max(6,d)}}
  else{const k=1-Math.exp(-dt*7);if(!P.struck&&d>5&&ux*P.dx+uz*P.dz>0){P.dx+=(ux-P.dx)*k;P.dz+=(uz-P.dz)*k;const l=Math.hypot(P.dx,P.dz);P.dx/=l;P.dz/=l;P.diveS=Math.max(0,P.y-1.2)/Math.max(4,d-3)}P.vx=P.dx*DIVE.v;P.vz=P.dz*DIVE.v;P.vy=P.y>1.2?-P.diveS*DIVE.v:0;P.h=Math.atan2(-P.dx,-P.dz);
    if(d<5.2&&!P.struck&&P.y<8){P.struck=true;const got=true;wound(V.foeHp*DIVE.power,true);if(got)S.diveHits=(S.diveHits||0)+1;topple(38,true);flash=.35}
    if(time>P.diveT||Math.abs(P.x)>=LIM&&P.x*P.dx>0||Math.abs(P.z)>=LIM&&P.z*P.dz>0){P.dive=0;P.cut=time+(P.struck?.3:1);P.lag=P.struck?0:time+.8;P.struck=false;me.mode=''}}
}
function startFang(){P.fang=true;P.rush=.8;const q=S.far()||1;P.dx=(F.x-P.x)/q;P.dz=(F.z-P.z)/q;P.ultAt=time+ULT.crow;me.mode='rush';S.rushes=(S.rushes||0)+1;seize(.9)}
// 大技。出せない瞬間に入力しても0.6秒は覚えておき、出せるようになったら出す
const ULT={ailes:11,crow:9,bastion:10,lumina:15};
function seize(sec){ // 敵の攻撃を止め、大技が届くまで動けなくする
  windup=burst=0;F.big=false;F.rush=F.hop=F.beam=0;F.vx=F.vz=0;if(F.down>0)F.down=Math.max(F.down,RISE+sec);else F.stun=Math.max(F.stun,sec);nextAt=Math.max(nextAt,time+sec);
  S.slow=now()+300;$('cut').textContent=U.ult;$('cut').className='';void $('cut').offsetWidth;$('cut').className='go me';
}
function ultimate(){if(!S.on||S.end)return;P.want=time+.9;tryUlt()}
function tryUlt(){
  if(time>P.want||S.end)return;if(P.flurry>0||P.beam>0||P.dive>0||P.six>0||time<P.lag||time<P.ultAt)return;
  P.want=-1;P.rush=0;P.cut=0;P.on=P.pass=P.back=false;
  if(cfg.unit==='ailes')startDive();else if(cfg.unit==='lumina')startSix();else if(cfg.unit==='crow')startFang();else fireBeam();
}
const airUlt=()=>P.y>0&&time>P.ultAt&&(cfg.unit==='ailes'||cfg.unit==='lumina');
function knife(){ // 左: 敵へ突進して斬る。すでに近ければそのまま斬る
  if(P.rush>0||P.flurry>0||P.beam>0||P.dive>0||P.six>0||time<P.cut)return;
  if(S.far()<U.reach&&front()>.2)stab(1);else{if(time<P.again)return;P.again=time+(cfg.unit==='crow'?1.1:1.7);if(!F.down&&!F.stun&&!windup&&F.rush<=0&&Math.random()<V.dodge*.7){F.hop=.24;F.side=-F.side}P.fang=false;P.rush=.5;const q=S.far()||1;P.dx=(F.x-P.x)/q;P.dz=(F.z-P.z)/q;me.mode='rush';S.rushes=(S.rushes||0)+1}
}
const FANG=.23,BEAM={t:.85,power:.2,load:1.6}; // 必殺突進の奪う割合、レーザーの長さ・奪う割合・溜め
function flurry(){ // 必殺突進が当たったあとの6連撃
  P.vx=P.vz=0;F.stun=Math.max(F.stun,.35);F.rush=0;windup=0;F.vx=F.vz=0;P.cut=time+.4;safeUntil=Math.max(safeUntil,time+.3);
  if(time<P.next)return;P.next=time+.07;P.flurry--;me.act=arcAt=time;me.mode='cut';swing=-swing;me.side=swing;wound(V.foeHp*FANG/6,true);
  slashFx(Math.random()*6.28,1.15);
  if(!P.flurry){const d=S.far()||1;F.vx=(F.x-P.x)/d*30;F.vz=(F.z-P.z)/d*30;shove(20);topple(32,true)}
}
/* レーザー */
const myBeam=makeBeam(0xffa62b),foeBeam=makeBeam(0xff3b1f),orb=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),glowM(0xffd9a0,5));orb.visible=false;scene.add(orb);
const inBeam=(x,z,ox,oz,ux,uz,w)=>{const dx=x-ox,dz=z-oz;return dx*ux+dz*uz>0&&Math.abs(dx*uz-dz*ux)<w};
function drawBeam(g,x,y,z,ux,uz,d,left){g.visible=true;g.position.set(x,y,z);g.lookAt(x+ux*d,2.2,z+uz*d);const w=Math.min(1,left*6)*(1+.12*Math.sin(time*90));g.scale.set(w,w,90);gfx.flash(x+ux*3,y,z+uz*3,g===myBeam?0xffa62b:0xff3b1f,5)}
function lasers(dt){
  const s=Math.sin(P.h),c=Math.cos(P.h),mx=P.x+c-s*2.1,mz=P.z-s-c*2.1,my=P.y+3.4;
  orb.visible=P.load>.15&&!P.beam;if(orb.visible){orb.position.set(mx,my,mz);orb.scale.setScalar(P.load*(P.load>=1?.6+.08*Math.sin(time*40):.5))}
  myBeam.visible=false;if(P.beam>0){P.beam=Math.max(0,P.beam-dt);me.act=time-.05;me.mode='gun';drawBeam(myBeam,mx,my,mz,-s,-c,Math.max(8,S.far()-2),P.beam);
    razeLane(mx,mz,-s,-c,1);if(inBeam(F.x,F.z,mx,mz,-s,-c,2.8)&&F.y<6){wound(V.foeHp*BEAM.power/BEAM.t*dt,true);gfx.spark(F.x,F.y+2.4,F.z,0xffb347,4,20,.6);S.lit=(S.lit||0)+dt;F.vx*=.9;F.vz*=.9;P.burn+=dt}if(P.beam<=0&&P.burn>BEAM.t*.45)topple(20,true)}
  foeBeam.visible=false;if(F.beam>0&&!S.end){F.beam-=dt;F.vx=F.vz=0;if(F.big){const a=Math.atan2(F.dx,F.dz),t=Math.atan2(P.x-F.x,P.z-F.z),e=Math.atan2(Math.sin(t-a),Math.cos(t-a)),q=a+clamp(e,-1.1*dt,1.1*dt);F.dx=Math.sin(q);F.dz=Math.cos(q)} // 大技は薙ぐように追う
    you.act=time-.05;you.mode='gun';const ox=F.x+F.dx*2,oz=F.z+F.dz*2;drawBeam(foeBeam,ox,3.4,oz,F.dx,F.dz,30,F.beam);let cover=null;if(F.big)razeLane(ox,oz,F.dx,F.dz,1);else{cover=lineHit(ox,oz,ox+F.dx*60,oz+F.dz*60,.4);if(cover){foeBeam.scale.z=Math.max(1,cover.t*60);cover.o.burn+=dt;if(cover.o.burn>.66)shatter(cover.o)}}
    if(!(cover&&(P.x-ox)*F.dx+(P.z-oz)*F.dz>cover.t*60)&&inBeam(P.x,P.z,ox,oz,F.dx,F.dz,1.9)&&P.y<4&&!(P.rush>0))damage(F.big?4:3);if(F.beam<=0){F.stun=.9*K.stun;F.big=false}}
}
function fireBeam(){P.h=Math.atan2(P.x-F.x,P.z-F.z);P.load=0;P.ultAt=time+ULT.bastion;P.beam=BEAM.t;P.burn=0;S.beams=(S.beams||0)+1;seize(.7)}
function rushMove(dt){
  const d=S.far()||1,ux=(F.x-P.x)/d,uz=(F.z-P.z)/d;P.rush-=dt;
  if(P.fang){const k=1-Math.exp(-dt*5);P.dx+=(ux-P.dx)*k;P.dz+=(uz-P.dz)*k;P.vx=P.dx*80;P.vz=P.dz*80}else{const k=1-Math.exp(-dt*7);P.dx+=(ux-P.dx)*k;P.dz+=(uz-P.dz)*k;P.vx=P.dx*U.charge;P.vz=P.dz*U.charge}P.h=Math.atan2(-ux,-uz);if(P.y>0)P.vy=(F.y-P.y)*7;
  if(d<U.reach-1.5&&Math.abs(P.y-F.y)<5){P.rush=0;if(P.fang){P.flurry=6;P.next=time;S.fangs=(S.fangs||0)+1}else stab(1.6)}else if(P.rush<=0){P.rush=0;P.cut=time+(P.fang?.8:.35);if(P.fang)P.ultAt=time+ULT.crow/2;me.mode=''}
}
function choose(d){const q=Math.random();if(q<.45&&d>9)return V.foe[Math.random()*4|0];return d<11?(q<.75?2:0):d<24?(q<.45?3:q<.75?0:1):(q<.4?3:q<.75?1:0)}
function foeMove(dt){
  const dx=P.x-F.x,dz=P.z-F.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
  if(S.end&&S.win){const k=Math.exp(-dt*5);F.vx*=k;F.vz*=k;F.rush=F.hop=F.beam=F.stun=0} // 負けた敵は、倒れたらもう動かない
  else if(F.down>0){F.down-=dt;const k=Math.exp(-dt*3.5);F.vx*=k;F.vz*=k;if(F.down<=0){F.down=0;F.safe=time+.5;F.pick=0;nextAt=time+.05;F.angry=time+3}}
  else if(F.rush>0){F.rush-=dt;const v=F.big?66:foeId==='crow'?60:42;if(F.big&&d>5){const k=1-Math.exp(-dt*2.4);F.dx+=(ux-F.dx)*k;F.dz+=(uz-F.dz)*k}F.vx=F.dx*v;F.vz=F.dz*v;if(d<(F.big?4.2:3.6)&&P.y<3)damage(F.big?4.5:foeId==='crow'?3:2);if(F.rush<=0){F.stun=(F.big?1.1:.9)*K.stun;F.big=false}}
  else{
    let tx=0,tz=0;F.stun=Math.max(0,F.stun-dt);
    if(F.hop>0){F.hop-=dt;F.vx=-uz*36*F.side;F.vz=ux*36*F.side}
    if(!F.stun&&!windup&&!(F.hop>0)&&!(F.beam>0)){
      if(time>F.pick){F.pick=time+(.9+Math.random()*1.1)*(.5+K.gap*.5);F.want=(U.near?[6,9,16,24]:[4,6,9,17])[Math.random()*4|0];F.side=Math.random()<.5?-1:1;if(T.on)F.want=T.sweep?5:15} // 詰める・離れるを繰り返す
      const m=(9+V.sp*6)*K.sp,v=clamp((d-F.want)*2.5,-m,m);const w=4+(K.sp-1)*18;tx=ux*v-uz*w*F.side;tz=uz*v+ux*w*F.side;
      if(K.spray&&!T.on&&S.on&&!S.end&&time>F.sprayAt&&d>5){F.sprayN=(F.sprayN||0)+1;addShot(.5);if(F.sprayN>=3){F.sprayN=0;F.sprayAt=time+K.spray*(.7+Math.random()*.6)}else F.sprayAt=time+.13} // 動きながら撃つ
    }
    const k=F.hop>0?0:1-Math.exp(-dt*6);F.vx+=(tx-F.vx)*k;F.vz+=(tz-F.vz)*k;
  }
  F.x=clamp(F.x+F.vx*dt,5-LIM,LIM-5);F.z=clamp(F.z+F.vz*dt,5-LIM,LIM-5);if(bump(F,F.rush>0||F.down>0&&Math.hypot(F.vx,F.vz)>8)&&time>(F.turnAt||0)){F.turnAt=time+.7;F.side=-F.side}
  const e=S.far()||1;if(P.pass&&e<3.4&&P.y<3){const cx=Math.cos(P.h),cz=-Math.sin(P.h),q=(P.x-F.x)*cx+(P.z-F.z)*cz>=0?1:-1;P.x+=cx*q*dt*26;P.z+=cz*q*dt*26} // 脇をすり抜ける
  else if(e<3&&P.y<3&&!(P.dive>0)){P.x=F.x+(P.x-F.x)/e*3;P.z=F.z+(P.z-F.z)/e*3}
  if(F.y>0){F.vy-=60*grav()*dt;F.y=Math.max(0,F.y+F.vy*dt)}foe.position.set(F.x,F.y,F.z);const mv=Math.hypot(F.vx,F.vz);if(!S.end)foe.rotation.set(F.rush>0?-.35:0,F.beam>0||windup&&kind>2?Math.atan2(-F.dx,-F.dz):Math.atan2(-ux,-uz),F.stun?Math.sin(time*30)*.05:0,'YXZ');if(!(S.end&&S.win&&time-S.end>.5))pose(you,time,{run:S.end&&S.win?0:clamp(mv/10,0,1),air:F.y>0,dash:F.rush>0||F.hop>0,stun:F.stun>0,aim:!!windup});if(F.down>0&&!S.end){const q=F.down>RISE?clamp((LIE+RISE-F.down)/.28,0,1):F.down/RISE;foe.rotation.x=1.5*q;foe.position.y+=.45*q}if(S.end&&S.win){const q=clamp((time-S.end)/.5,F.down>0?1:0,1);foe.rotation.x=1.5*q;foe.position.y=.45*q}
  reach.position.x=disc.position.x=F.x;reach.position.z=disc.position.z=F.z;reach.material.color.setHex(d<REACH?0xff4b2e:RINGC[foeId]).multiplyScalar(d<REACH?3:1.7);
  disc.material.opacity=windup&&kind===2?.15+.45*(1-(windup-time)/.6):Math.max(0,.9-(time-discAt)*4);
  lane.visible=!!windup&&kind>2&&!(kind===5&&foeId==='lumina');
  drawFx();
}
/* 敵の大技: AILESとクロウは追ってくる突撃、バスティオンは薙ぎ払うレーザー、ルミナは足元への連続射撃 */
const marks=[],columnGeo=new THREE.CylinderGeometry(1,1,40,28,1,true);
function foeUlt(){
  F.big=true;if(foeId==='bastion')F.beam=1.35;else if(foeId==='lumina'){F.big=false;F.stun=.5;for(let j=0;j<4;j++)marks.push({t:time+.75+j*.42,lock:time+.4+j*.42,r:4.6,m:null})}else F.rush=.85;
}
function moveMarks(dt){
  for(let j=marks.length;j--;){const o=marks[j];
    if(!o.m){if(time<o.lock-.4)continue;o.m=new THREE.Mesh(new THREE.CircleGeometry(o.r,40),glowM(0xff4b2e,2,{transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide}));o.m.rotation.x=-Math.PI/2;o.m.position.set(P.x,.09,P.z);scene.add(o.m)}
    if(time<o.lock){o.m.position.x=P.x;o.m.position.z=P.z}else if(!o.b&&time>=o.t){o.b=true;o.m.geometry=columnGeo;o.m.rotation.x=0;o.m.position.y=20;o.m.scale.set(o.r,1,o.r);o.m.material.opacity=.75;gfx.boom(o.m.position.x,1,o.m.position.z,0xff5a30,1.1);if(Math.hypot(P.x-o.m.position.x,P.z-o.m.position.z)<o.r&&P.y<9)damage(3)}
    if(o.b)o.m.material.opacity=Math.max(0,.75-(time-o.t)*3);if(time>o.t+.25){scene.remove(o.m);o.m.material.dispose();marks.splice(j,1)}}
}
function attack(dt){
  const d=S.far();
  if(!S.on||S.end||T.on&&!T.sweep){nextAt=time+(T.on?.8:2.5);windup=0}
  else if(!windup&&!burst&&!F.stun&&!F.down&&F.rush<=0&&!(F.beam>0)&&time>nextAt){
    kind=T.on?2:S.force??choose(d);if(!T.on&&K.ult&&time>F.ultAt&&d<34&&S.force===undefined){kind=5;F.ultAt=time+K.ult*(.85+Math.random()*.3);$('cut').textContent=V.ult;$('cut').className='';void $('cut').offsetWidth;$('cut').className='go foe';S.foeUlts=(S.foeUlts||0)+1}
    windup=time+(kind===5?1:kind===4?.85:kind===2?.6:.5)*K.wind;S.kind=kind;S.kind=kind;
    if(kind>2){lane.scale.set(kind===4||kind===5?.9:1,1,kind===4||kind===5&&foeId==='bastion'?2.6:1);F.dx=(P.x-F.x)/d;F.dz=(P.z-F.z)/d;lane.position.set(F.x,0,F.z);lane.rotation.y=Math.atan2(F.dx,F.dz)}
  }else if(windup&&time>windup){
    windup=0;nextAt=time+((time<F.angry?.15:U.near?.5:.3)+Math.random()*.6)*K.gap;if(Math.random()<K.chain)nextAt=time+.05;
    if(kind===0)addRing();else if(kind===1){burst=4;burstAt=time}
    else if(kind===2){discAt=time;F.stun=.7*K.stun;you.act=time;you.mode='cut';if(d<REACH&&P.y<3){damage(2);shove(34)}else if(d<REACH+9)S.dodge++}
    else if(kind===5)foeUlt();
    else if(kind===4)F.beam=.7;
    else F.rush=foeId==='crow'?.55:.7;
  }
  if(burst&&time>=burstAt){addShot();burst--;burstAt=time+.16}
  for(let j=rings.length;j--;){const o=rings[j];o.r+=27*dt;o.m.scale.set(o.r,1,o.r);
    const d=Math.hypot(P.x-o.m.position.x,P.z-o.m.position.z);
    if(!o.done){if(Math.abs(d-o.r)<.9&&P.y<1.3){o.done=true;damage()}else if(o.r>d+.9){o.done=true;S.dodge++}}
    if(o.r>75){scene.remove(o.m);o.m.material.dispose();rings.splice(j,1)}}
  for(let j=foeShots.length;j--;){const o=foeShots[j];o.t+=dt;o.m.position.x+=o.vx*dt;o.m.position.z+=o.vz*dt;
    const wall=blocked(o.m.position,o.vx,o.vz,dt,o.n*1.5),hit=!wall&&Math.hypot(o.m.position.x-P.x,o.m.position.z-P.z)<1.4&&P.y<2.6&&!(P.rush>0||P.flurry>0||U.near&&now()-dashAt<260);if(hit)damage(o.n);if(wall||hit)gfx.spark(o.m.position.x,2.3,o.m.position.z,0xff4b2e,9,13);
    if(wall||hit||o.t>2.6){if(!hit)S.dodge++;scene.remove(o.m);o.m.geometry.dispose();o.m.material.dispose();foeShots.splice(j,1)}}
  hurt=Math.max(0,hurt-dt*1.2);$('hurt').style.opacity=hurt; // 光の点滅が続かないよう、ゆっくり消す
}
const grav=()=>T.on?1:ST.g;
let wantJump=-1e9;
const kick=()=>{gfx.smoke(P.x,Math.max(.2,P.y),P.z,8,7,1.7);gfx.wave(P.x,Math.max(.12,P.y),P.z,FXC[cfg.unit],3.2,true,.3)};
function jump(){
  if(P.y>0){if(P.air>0){P.air--;P.vy=U.jump*.85;kick();S.jumps++;S.airs=(S.airs||0)+1}else wantJump=now();return} // AILESは空中でもう一度跳べる
  wantJump=-1e9;P.air=U.air;P.vy=U.jump;kick();P.y=.01;S.jumps++} // 着地直前の入力は覚えておく
function drop(){if(P.y>0){P.vy=-75;S.drops=(S.drops||0)+1}}
const RING=1.8; // 輪の間隔(秒)
const waves=[];S.waves=waves;
function castRing(){
  if(!S.on||S.end||time<P.ringAt)return;P.ringAt=time+RING;if(P.rush>0){P.rush=0;me.mode=''} // 突進しかけていたら取り消す
  S.casts++;
  const m=new THREE.Mesh(ringGeo,gfx.ringMat(0x35f0f5));gfx.flash(P.x,1.5,P.z,0x35f0f5,3);gfx.wave(P.x,.12,P.z,0x35f0f5,5);m.position.set(P.x,.75,P.z);scene.add(m);waves.push({m,r:1.5,done:false});
}
function autofire(dt){ // 押している間は撃ち続ける
  if(!S.on||S.end)return;for(const o of touches.values())if(o.hold)fire(o.side);if(keys.KeyJ)fire(-1);if(keys.KeyK)fire(1);
  if(cfg.unit==='bastion'&&!P.beam){const held=keys.KeyK||[...touches.values()].some(o=>o.hold&&o.side>0);if(held&&time>P.ultAt)P.load=Math.min(1,P.load+dt/BEAM.load);else if(P.load>=1)fireBeam();else P.load=0}
}
function moveWaves(dt){
  for(let j=waves.length;j--;){const o=waves[j];o.r+=34*dt;o.m.scale.set(o.r,1,o.r);o.m.material.opacity=.9*(1-o.r/34);
    const d=Math.hypot(F.x-o.m.position.x,F.z-o.m.position.z);
    if(!o.saw&&d-o.r<8){o.saw=1;if(F.y<=0&&!F.down&&!F.stun&&!windup&&F.rush<=0&&Math.random()<V.hop){F.vy=20;F.y=.01}} // 敵も輪を跳び越える
    if(!o.done&&o.r>d-.9){o.done=true;if(F.y<1.3&&d<32){wound(U.ring*(d<12?1.4:1));if(F.rush<=0)F.stun=Math.max(F.stun,.6)}}
    if(o.r>33){scene.remove(o.m);o.m.material.dispose();waves.splice(j,1)}}
}
const shotGeo=new THREE.SphereGeometry(1,10,8),boltGeo=new THREE.CylinderGeometry(.16,.16,2.2,8).rotateX(Math.PI/2);
function shoot(o){ // turn>0 なら追尾する
  const c=Math.cos(P.h),s=Math.sin(P.h),m=new THREE.Mesh(o.bolt?boltGeo:shotGeo,glowM(o.color,5));if(!o.bolt)m.scale.setScalar(o.r);gfx.aura(m,o.color,o.bolt?1.7:o.r*5.5);
  m.position.set(P.x+c*o.x-s*1.6,P.y+o.y,P.z-s*o.x-c*1.6);const a=(o.a||0)+P.h;
  const dx=F.x-m.position.x,dz=F.z-m.position.z,dy=F.y+2.2-m.position.y,d=Math.hypot(dx,dz)||1;let vx=-Math.sin(a),vz=-Math.cos(a),vy=o.up||0;
  if(!o.turn&&(dx*vx+dz*vz)/d>.9){vx=dx/d;vz=dz/d;vy=dy/d} // 正面に近ければ敵へ寄せる
  gfx.spark(m.position.x,m.position.y,m.position.z,o.color,o.r>.5?8:2,o.r>.5?12:7,.35);gfx.flash(m.position.x,m.position.y,m.position.z,o.color,o.r>.5?3.5:1.3);scene.add(m);shots.push({m,c:o.color,vx,vy,vz,t:0,v:o.v,n:o.n,turn:o.turn||0,big:o.r>.5,stop:o.stop||0,roll:Math.random(),x0:m.position.x,z0:m.position.z});S.shots++;
}
function fire(side){
  if(S.end){if(time-S.end>1.3)duel(S.nextFoe);return}
  if(side<0){knife();return}
  if(P.rush>0||P.flurry>0||P.beam>0||P.dive>0||P.six>0||time-actAt<.12)return;const gun=(t,f)=>{if(time-gunAt>=t){gunAt=time;f()}};
  const was=S.shots;
  if(cfg.unit==='ailes')gun(.13,()=>shoot({x:.8,y:1.9,bolt:1,color:0x3df2f7,v:78,n:.8}));
  else if(cfg.unit==='crow')gun(.14,()=>{swing=-swing;shoot({x:swing*.9,y:1.6,bolt:1,color:0xff4bab,v:68,n:.45,stop:.45})});
  else if(cfg.unit==='bastion'){
    gun(.42,()=>{shoot({x:1,y:3.3,r:.55,color:0xffb347,v:80,n:1.9});P.vx+=Math.sin(P.h)*5;P.vz+=Math.cos(P.h)*5});
    if(time-subAt>.34){subAt=time;salvo=(salvo+1)%3;shoot({x:-1,y:3.6,r:.24,color:0xff7a1a,v:34,n:.6,turn:4,a:(1-salvo)*.5,up:.45})}
  }else{
    gun(.13,()=>shoot({x:1,y:1.9,bolt:1,color:0x2bdde8,v:75,n:.5}));
    if(time-subAt>.4){subAt=time;swing=-swing;shoot({x:swing*2,y:4,r:.24,color:0xf7bf14,v:30,n:1,turn:5,a:-swing*.5})}
  }
  if(S.shots>was){me.act=time;me.mode='gun'}
}
// 左=突進してナイフ、右=連射。右は空中で下へドラッグすると急降下
const swiped={},touches=new Map(),local=e=>view.turn===1?[e.clientY,innerWidth-e.clientX]:view.turn===-1?[innerHeight-e.clientY,e.clientX]:[e.clientX,e.clientY];
$('view').addEventListener('pointerdown',e=>{
  if(!S.on)return;const[x,y]=local(e);
  // 触れただけか、上へのドラッグかを少しだけ待って見分ける。左上=輪、右上=跳躍
  const side=x<view.w/2?-1:1;if(side<0&&airUlt()){ultimate();return} // 空中では左に触れるだけでも大技
  const o={y,at:y,side,moved:false},settle=()=>{
    o.timer=0;if(o.moved)return;if(o.y-o.at>3&&!o.late){o.late=true;o.timer=setTimeout(settle,130);return} // 上へ動き始めていたら、もう少し待つ
    o.hold=true;fire(side)};
  o.timer=setTimeout(settle,side<0?150:70); // 左は離した瞬間か、0.15秒押し続けたとき
  touches.set(e.pointerId,o);
});
addEventListener('pointermove',e=>{
  const o=touches.get(e.pointerId);if(!o)return;const y=o.at=local(e)[1];
  if(o.y-y>cfg.swipe&&o.dir!==1){o.dir=1;o.moved=true;o.y=y;swiped[o.side]=now();if(o.side<0)o.hold=false;
    if(now()-(swiped[-o.side]||-1e9)<650){swiped[1]=swiped[-1]=-1e9;ultimate()}else if(o.side<0)castRing();else jump()}
  else if(y-o.y>cfg.swipe&&o.dir!==-1){o.dir=-1;o.moved=true;o.y=y;if(o.side>0)drop()}
  else if(o.dir===1)o.y=Math.min(o.y,y);else if(o.dir===-1)o.y=Math.max(o.y,y); // 折り返した点から測るので、指を離さず上下できる
  if(o.moved&&o.timer){clearTimeout(o.timer);o.timer=0}
});
// ドラッグをスクロール扱いさせない
for(const t of['touchstart','touchmove'])$('view').addEventListener(t,e=>e.preventDefault(),{passive:false});
const lift=e=>{const o=touches.get(e.pointerId);if(!o)return;touches.delete(e.pointerId);if(o.timer){clearTimeout(o.timer);if(e.type==='pointerup'&&!o.moved)fire(o.side)}};
addEventListener('pointerup',lift);addEventListener('pointercancel',lift);

const keys={};
addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
addEventListener('keydown',e=>{if(e.repeat)return;keys[e.code]=1;if(!S.on)return;if(e.code==='Space'){e.preventDefault();P.y>0?drop():jump()}if(e.code==='KeyJ')fire(-1);if(e.code==='KeyL')castRing();if(e.code==='KeyU')ultimate();if(e.code==='KeyK')fire(1);if(e.code==='ShiftLeft'){const i=input(),m=Math.hypot(i.x,i.y);if(m)dash(i.x/m,i.y/m)}});
addEventListener('keyup',e=>{keys[e.code]=0});
const input=()=>{const k=(a,b)=>(keys[a]?1:0)-(keys[b]?1:0);return{x:clamp(S.x+k('KeyD','KeyA'),-1,1),y:clamp(S.y+k('KeyW','KeyS'),-1,1),t:clamp(S.t+k('KeyE','KeyQ'),-1,1)}};

let time=0,flash=0;const HOLD=.5;
function step(dt){
  time+=dt;const n=now(),i=input(),c=Math.cos(P.h),s=Math.sin(P.h),air=P.y>0,lean=Math.hypot(i.x,i.y);
  if(P.on&&(n-dashAt>260&&lean<.42||S.end||P.beam>0||P.dive>0||P.six>0))P.on=P.pass=P.back=false; // 傾きを戻すまでダッシュは続く
  if(P.back&&lean>.3&&(i.x*P.bx+i.y*P.by)/lean<.6)P.back=false; // 傾きの向きを変えたら、普通のダッシュに戻る
  if(P.on&&!P.back&&n-dashAt>140&&lean>.3){const k=1-Math.exp(-dt*8);dashX+=(i.x/lean-dashX)*k;dashY+=(i.y/lean-dashY)*k} // 途中で傾きの向きを変えると曲がる
  const dashing=P.on;
  if(P.rush>0)rushMove(dt);if(P.flurry>0)flurry();if(P.dive>0)diveMove(dt);const sp=S.end&&!S.win?0:P.beam>0||time<P.lag?.12:U.sp;let tx=i.x*16*sp,ty=i.y*17*sp;if(dashing){tx=dashX*U.dash;ty=dashY*U.dash}
  const rushing=P.rush>0||P.flurry>0||P.dive>0;
  if(cfg.unit==='lumina'&&S.on&&!S.end&&time>P.mend){P.mend=time+6;if(P.hp<U.hp){P.hp++;S.mended=(S.mended||0)+1}}
  const k=1-Math.exp(-dt*(dashing?30:air?9:Math.hypot(i.x,i.y)<.05?26:20));
  // 横はカメラの向き、前後は敵の向きを基準にする。横へは円を描かず、まっすぐ走る
  let gx=Math.cos(P.ch)*tx-s*ty,gz=-Math.sin(P.ch)*tx-c*ty;if(P.back){gx=P.wx*U.dash;gz=P.wz*U.dash} // 進む向きは地面に対して固定
  if(!rushing){P.vx+=(gx-P.vx)*k;P.vz+=(gz-P.vz)*k}
  P.x=clamp(P.x+P.vx*dt,-LIM,LIM);P.z=clamp(P.z+P.vz*dt,-LIM,LIM);bump(P,rushing);
  const ex=foe.position.x-P.x,ez=foe.position.z-P.z;
  // 前ダッシュで敵とすれ違う間は向きを保ち、通り越したら振り返ってそのまま走り続ける
  const near=Math.hypot(ex,ez),ahead=(-Math.sin(P.h)*ex-Math.cos(P.h)*ez)/(near||1),fwd=dashing&&dashY>.5;
  if(!fwd)P.pass=P.back=false;else if(!P.pass&&!P.back&&near<8&&ahead>0)P.pass=true;else if(P.pass&&ahead<0&&near>3.4){P.pass=false;P.back=true;P.wx=-Math.sin(P.h);P.wz=-Math.cos(P.h);P.bx=i.x/(lean||1);P.by=i.y/(lean||1);S.turns=(S.turns||0)+1}
  if(P.back&&(Math.abs(P.x)>=LIM||Math.abs(P.z)>=LIM))P.on=P.back=false;
  if(P.dive>0)P.y=Math.max(.9,P.y+P.vy*dt);
  else if(air){if(!rushing)P.vy-=70*grav()*dt;P.y=Math.max(0,P.y+P.vy*dt);if(!P.y){if(n-wantJump<160)jump()}
    let d=Math.atan2(-ex,-ez)-P.h;d=Math.atan2(Math.sin(d),Math.cos(d));if(!P.pass)P.h+=d*(1-Math.exp(-dt*(P.back?13:16))); // 跳ぶと敵へ向き直る
  }else{
    P.h-=i.t*3.8*dt;let d=Math.atan2(-ex,-ez)-P.h;d=Math.atan2(Math.sin(d),Math.cos(d));
    if(P.back)P.h+=d*(1-Math.exp(-dt*13));else if(!P.pass&&Math.abs(i.t)<.05)P.h+=d*(1-Math.exp(-dt*(P.beam>0?5:Math.abs(d)>1.3?2.5:dashing?9:5))); // 回していない間は敵を正面に保つ。前後の傾きが、そのまま間合いになる
  }
  mech.position.set(P.x,P.y,P.z);
  const fy=P.back?-Math.sin(P.h)*P.wx-Math.cos(P.h)*P.wz:dashY,fx=P.back?Math.cos(P.h)*P.wx-Math.sin(P.h)*P.wz:dashX;
  P.lx+=((rushing?.42:dashing?fy*.42:i.y*.2)-P.lx)*(1-Math.exp(-dt*30));P.lz+=((dashing?fx*.42:i.x*.2)-P.lz)*(1-Math.exp(-dt*30));mech.rotation.set(-P.lx,P.h,-P.lz,'YXZ');
  bird.visible=P.dive>0&&S.on;if(bird.visible){const g=P.dive===1?clamp(1-(P.diveT-time)/DIVE.rise,0,1):1;bird.position.set(P.x,P.y+2.2,P.z);bird.rotation.set(P.dive===2?-Math.atan(P.vy<0?P.diveS:0):.25,P.h,0,'YXZ');bird.scale.set(g*(1+.05*Math.sin(time*50)),1,g*(P.dive===2?1.15:.6))}
  pose(me,time,{run:clamp(Math.hypot(P.vx,P.vz)/12,0,1),air,dash:dashing||rushing});if(S.end&&!S.win)mech.rotation.x=1.45*clamp((time-S.end)/.5,0,1);
  shadow.position.x=P.x;shadow.position.z=P.z;shadow.scale.setScalar(1/(1+P.y*.12));
  foeMove(dt);  coach(i,dt);foeMove(dt);moveWaves(dt);autofire(dt);lasers(dt);sixMove(dt);stageMove(dt);tryUlt();moveMarks(dt);  foeSh.position.x=foe.position.x;foeSh.position.z=foe.position.z;
  flash=Math.max(0,flash-dt);attack(dt);you.mat.emissive.setHex(time<F.safe?0x303030:flash>0?0xa0a0a0:windup||F.rush>0?0xa81c0c:F.stun?0x2a3f9a:0);foe.scale.setScalar(1.12+flash*.4);me.mat.emissive.setHex(time<hurtUntil&&!S.end?0x7a1208:0);
  for(let j=shots.length;j--;){const o=shots[j],p=o.m.position;o.t+=dt;
    if(o.turn){const dx=F.x-p.x,dy=F.y+2.2-p.y,dz=F.z-p.z,d=Math.hypot(dx,dy,dz)||1,k=Math.min(1,o.turn*dt*(1+o.t*2));o.vx+=(dx/d-o.vx)*k;o.vy+=(dy/d-o.vy)*k;o.vz+=(dz/d-o.vz)*k}
    p.x+=o.vx*o.v*dt;p.y+=o.vy*o.v*dt;p.z+=o.vz*o.v*dt;o.m.lookAt(p.x+o.vx,p.y+o.vy,p.z+o.vz);
    const wall=blocked(p,o.vx*o.v,o.vz*o.v,dt,o.n),hit=!wall&&Math.hypot(p.x-F.x,p.z-F.z)<(o.big?2.3:1.8)&&Math.abs(p.y-F.y-2.2)<2.9;
    if(!o.seen&&Math.hypot(p.x-F.x,p.z-F.z)<16){o.seen=1;if(o.roll<V.dodge*.35&&!F.down&&!windup&&!F.stun&&F.rush<=0&&time>F.rest){F.hop=.2;F.rest=time+.55;F.side=-F.side}} // 敵は弾を見て横へ避ける
    if(hit){const fl=Math.hypot(p.x-o.x0,p.z-o.z0);wound(o.n*(fl<12?1.3:fl<20?1:.5));if(F.rush<=0&&(o.big||o.stop)&&time>F.numb){F.numb=time+2.4;F.stun=Math.max(F.stun,o.big?.4:o.stop)}} // 弾は遠いほど弱い
    if(wall||hit){gfx.spark(p.x,p.y,p.z,o.c,o.big?18:6,o.big?18:12,.42);gfx.flash(p.x,p.y,p.z,o.c,o.big?4:1.5);if(o.big){gfx.wave(p.x,p.y,p.z,o.c,3.4,false,.3);gfx.smoke(p.x,p.y,p.z,4,5,1.8,0x6a6460,.35)}}
    if(wall||hit||o.t>2.6||p.y<-1){scene.remove(o.m);o.m.material.dispose();shots.splice(j,1)}}
  if(!S.on){ // 開始画面: 選んだ機体を右に立たせて回す
    mech.position.set(0,0,0);mech.rotation.set(0,time*.6,0);foe.visible=foeSh.visible=reach.visible=false;shadow.position.set(0,.04,0);
    cam.fov=34;cam.position.set(view.w>560?-2.9:0,1.5,10.6);cam.lookAt(view.w>560?-2.9:0,2.25,0);cam.updateProjectionMatrix();return}
  foe.visible=foeSh.visible=reach.visible=true;
  { // 横に動いている間はカメラの向きを保ち、敵が画面の端へ寄ったときだけ追う。止まると、ゆっくり正面へ戻す
    let q=P.h-P.ch;q=Math.atan2(Math.sin(q),Math.cos(q));const side=!P.back&&!rushing&&(dashing?Math.abs(dashX)>.5:Math.abs(i.x)>.15&&Math.abs(i.x)>Math.abs(i.y)*.6);
    P.hold=side?HOLD:Math.max(0,(P.hold||0)-dt*1.6);const e=Math.sign(q)*Math.max(0,Math.abs(q)-P.hold);P.ch+=e*(1-Math.exp(-dt*(P.back?9:side?7:10)))}
  const C=Math.cos(P.ch),Z=Math.sin(P.ch),far=view.w>view.h?9.5:13;
  // カメラは少し遅れて追う。機体が画面の中で飛び出して見える
  const q=1-Math.exp(-dt*(view.w>view.h?12:22));P.cx+=(P.x-P.cx)*q;P.cz+=(P.z-P.cz)*q;
  // 横画面では肩越しに見る。正面の敵と弾が自機に隠れない
  const off=view.w>view.h?2.6:0;
  cam.position.set(P.cx+Z*far+C*off,7.4+P.y*.95,P.cz+C*far-Z*off);cam.lookAt(P.cx-Z*8+C*off,1.4+P.y*.7,P.cz-C*8-Z*off);cam.rotateZ(S.level); // 携帯を斜めにしても、地平線は水平のまま
  seeThrough(dt);clearView();const fv=P.dive===2?82:dashing||rushing?70:58;cam.fov+=(fv-cam.fov)*(1-Math.exp(-dt*14));cam.updateProjectionMatrix();
}
const G=$('gauge').getContext('2d');
function hud(){
  const i=input();G.clearRect(0,0,260,200);G.lineWidth=2;G.fillStyle='#050b2a66';G.beginPath();G.arc(80,80,73,0,7);G.fill();G.strokeStyle='#9fd4ff55';for(const q of[24,48]){G.beginPath();G.arc(80,80,q,0,7);G.stroke()}
  G.strokeStyle='#cfe9ff';G.lineWidth=3;for(let j=0;j<4;j++){G.beginPath();G.arc(80,80,72,j*Math.PI/2+.18,(j+1)*Math.PI/2-.18);G.stroke()}
  const m=Math.max(1,Math.hypot(i.x,i.y)),gx=80+i.x/m*66,gy=80-i.y/m*66,gc=P.on?'#ff5a3c':'#8fe9ff';G.strokeStyle=gc;G.lineWidth=5;G.beginPath();G.moveTo(80,80);G.lineTo(gx,gy);G.stroke();G.shadowColor=gc;G.shadowBlur=16;G.fillStyle='#fff';G.beginPath();G.arc(gx,gy,10,0,7);G.fill();G.shadowBlur=0;
  {const w=ULT[cfg.unit],ok=time>=P.ultAt,q=ok?1:clamp(1-(P.ultAt-time)/w,0,1),e=$('ult');e.dataset.ok=ok;e.firstChild.style.width=q*100+'%';e.lastChild.textContent=ok?`${U.ult}  両親指を上へ`:U.ult}$('hpP').style.width=P.hp/U.hp*100+'%';$('hpF').style.width=F.hp/V.foeHp*100+'%';if($('gP')){$('gP').style.width=P.hp/U.hp*100+'%';$('gF').style.width=F.hp/V.foeHp*100+'%';}$('read').textContent=(time<P.ringAt?'輪 充填中':'輪 使える')+(cfg.unit==='bastion'&&P.load>0?P.load>=1?' / 離すとレーザー':` / レーザー ${Math.round(P.load*100)}%`:'')+`  回避 ${S.dodge}  被弾 ${S.hurtN}`;
}
function fit(){
  const tall=innerHeight>innerWidth&&matchMedia('(pointer:coarse)').matches,w=tall?innerHeight:innerWidth,h=tall?innerWidth:innerHeight,g=$('stage');
  view.w=w;view.h=h;view.turn=tall?view.side:0;g.dataset.turn=view.turn;g.dataset.narrow=w<=560;
  g.style.cssText=`width:${w}px;height:${h}px;transform:translate(-50%,-50%) rotate(${view.turn*90}deg)`;
  gfx.resize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',fit);fit();
setUnit(cfg.unit);duel();
let last=now();
function loop(){const n=now(),raw=(n-last)/1000,dt=Math.min(.05,raw);last=n;let d=0;if($('tune').hidden){d=S.on?(n<S.slow?dt*.12:dt):dt*.4;step(d)}if(S.on)hud();gfx.pace(raw);gfx.frame(d,{time,P,F,on:S.on,me,you,dash:S.on&&(P.on||P.rush>0||P.dive>0),fdash:F.rush>0||F.hop>0});gfx.render();requestAnimationFrame(loop)}
loop();

/* ---------- 開始と調整 ---------- */
const listen=()=>{addEventListener('deviceorientation',onOri)};
function say(t,ms){$('msg').textContent=t;if(ms)setTimeout(()=>{if($('msg').textContent===t)$('msg').textContent=''},ms)}
const begin=async practice=>{
  let ok=true;$('go').disabled=$('train').disabled=true;
  try{
    const asks=[window.DeviceOrientationEvent].filter(E=>E&&E.requestPermission).map(E=>E.requestPermission());
    if((await Promise.all(asks)).some(r=>r!=='granted'))ok=false;
  }catch(e){ok=false}
  listen();
  if(matchMedia('(pointer:coarse)').matches)try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch(e){}
  await new Promise(r=>setTimeout(r,1000));
  $('go').disabled=$('train').disabled=false;
  const touch=matchMedia('(pointer:coarse)').matches;
  if(!S.sensor&&touch){$('note').textContent=ok?'傾きセンサーの値が届きません。LINEなどのアプリ内で開いている場合は、ChromeやSafariで開き直してください。':'センサーの使用が許可されませんでした。ページを開き直し、動きと方向のセンサーを許可してください。';return}
  pickSide();recenter();$('start').hidden=true;$('hud').hidden=false;S.on=true;S.duel=duel;practice||!cfg.trained?train():duel();
  if(!S.sensor)say('キー操作: WASD 移動 / QE 旋回 / Shift ダッシュ / Space 跳躍・急降下 / J ナイフ / K 連射 / L 輪 / U 大技',6000);
};
$('go').onclick=()=>begin(false);$('train').onclick=()=>begin(true);
// ドラッグ直後はclickが届かないことがあるので、指を離した時点で反応させる
const press=(id,f)=>{$(id).onclick=f;$(id).addEventListener('touchend',e=>{e.preventDefault();f()},{passive:false})};
for(const b of document.querySelectorAll('[data-u]'))b.onclick=()=>{setUnit(b.dataset.u);save();if(S.on)T.on?train():duel()};
press('center',()=>{pickSide();recenter();say('中立を取り直しました',900)});
const LV=['','入門','入門','やさしい','ふつう','ふつう','手ごわい','手ごわい','強い','とても強い','最強'];
const show=()=>{for(const k of['lv0','lv1']){$(k).value=cfg.lv;$(k+'V').textContent=`Lv.${cfg.lv} ${LV[cfg.lv]}`}for(const[k,u]of[['full','°'],['dash','°/秒'],['swipe','']]){$(k).value=cfg[k];$(k+'V').textContent=cfg[k]+u}};
for(const k of['full','dash','swipe'])$(k).oninput=()=>{cfg[k]=+$(k).value;save();show()};
$('lv0').oninput=()=>{cfg.lv=+$('lv0').value;save();show()};$('lv1').oninput=()=>{cfg.lv=+$('lv1').value;S.relevel=true;save();show()};
press('open',()=>{show();$('tune').hidden=false});press('close',()=>{$('tune').hidden=true;recenter();if(S.relevel){S.relevel=false;if(!T.on)duel(foeId)}});
press('again',()=>{$('tune').hidden=true;recenter();train()});press('tN',lesson);press('tQ',endTrain);
show();
}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
