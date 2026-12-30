import * as T from './three.module.min.js';
import {DubAudio} from './audio.js?v=23';
import {COURSES,selectedCourse} from './courses.js?v=23';
import {newTilt,screenRoll,pushTilt,centerTilt,readTilt} from './tilt-sensor.js?v=17';
import {buildScenery} from './course-scenery.js?v=16';
import {newDrift,advanceDrift,gridPosition,advanceRival,finishMotion,footprint,resolveTraffic,advanceHandling,countdownAt,newSteering,shapeSteering,advanceSteering,newPedal,recordPedal,consumePedal} from './race-physics.js?v=14';
import {carMaterials} from './car-materials.js?v=22';
import {createFx,leafMaterial,canopyGeometry,frondGeometry,fernGeometry,rockGeometry,rockMaterial,facadeMaterial,signGlow} from './fx.js?v=16';
import {surfaceTexture,shadowTexture,smokeTexture,facadeTexture,makeMountain,useTextureAtlas} from './visuals.js?v=16';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), PI=Math.PI;
const requested=new URLSearchParams(location.search).get('course'),courseKey=Object.hasOwn(COURSES,requested)?requested:'coastal',config=selectedCourse(courseKey);
const audio=new DubAudio(config.audio), world=$('world'), scene=new T.Scene();
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){$('error').textContent='WebGLが利用できません。対応ブラウザで開いてください。';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,navigator.maxTouchPoints>0?1.6:1.5,1700/Math.hypot(innerWidth,innerHeight)));renderer.outputColorSpace=T.SRGBColorSpace;world.append(renderer.domElement);
const cam=new T.PerspectiveCamera(63,1,.35,1400); const night=['tokyo','hongkong','bristol'].includes(courseKey);
const controls=config.points;
const course=new T.CatmullRomCurve3(controls.map(p=>new T.Vector3(...p)),true,'centripetal');course.arcLengthDivisions=4000;course.updateArcLengths();const length=course.getLength(), N=1200, half=config.half;

const fx=createFx({renderer,scene,cam,key:courseKey,length,half,world}); // 光・空・影・仕上げは fx.js
const P=[],F=[],R=[];for(let i=0;i<=N;i++){const u=i/N,p=course.getPointAt(u%1),f=course.getTangentAt(u%1).normalize(),r=new T.Vector3(-f.z,0,f.x).normalize();P.push(p);F.push(f);R.push(r)}
function frame(s){const q=((s%length+length)%length)/length*N,i=Math.floor(q),u=q-i;return {p:P[i].clone().lerp(P[i+1],u),f:F[i].clone().lerp(F[i+1],u).normalize(),r:R[i].clone().lerp(R[i+1],u).normalize()}}
function pos(s,x=0,y=0){const a=frame(s);return a.p.addScaledVector(a.r,x).add(new T.Vector3(0,y,0))}
const mat=(c,roughness=.85)=>new T.MeshStandardMaterial({color:c,roughness,side:T.DoubleSide,envMapIntensity:.25});const asphalt=surfaceTexture('asphalt'),concrete=surfaceTexture('stone'),grass=surfaceTexture('green'),water=surfaceTexture('water');
function strip(name,from,to,h,color,alternating=false){let v=[],idx=[],col=[],uv=[];for(let i=0;i<=N;i++){let a=P[i];for(let o of [from,to]){let p=a.clone().addScaledVector(R[i],o);v.push(p.x,p.y+h,p.z);uv.push(o*.5,i/N*length*.5);let c=new T.Color(alternating?((Math.floor(i/5)%2)?0xe8dfb6:0xb72e25):color);col.push(c.r,c.g,c.b)}if(i<N){let k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(alternating)g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();const m=mat(color);if(name.includes('verge')){m.map=concrete;m.color.set(0xe1d9c7)}if(alternating){m.color.set(0xffffff);m.vertexColors=true}let mesh=new T.Mesh(g,m);mesh.name=name;mesh.receiveShadow=true;if(name==='road')fx.road(mesh,asphalt);scene.add(mesh)}
strip('road',-half,half,0,0x41484b);strip('left verge',-half-1.65,-half,.01,0xc8c4ae);strip('right verge',half,half+1.65,.01,0xc8c4ae);strip('left curb',-half-.26,-half+.18,.045,0xffffff,true);strip('right curb',half-.18,half+.26,.045,0xffffff,true); // 白線は路面の絵に含める
// Steel crash barriers: visible vertical faces, twin rails and raised posts.
function rail(side,h){let v=[],ix=[];for(let i=0;i<=N;i++){let p=P[i].clone().addScaledVector(R[i],side*(half+1.38));for(let k of [-.13,.13])v.push(p.x,p.y+h+k,p.z);if(i<N){let n=i*2;ix.push(n,n+2,n+1,n+1,n+2,n+3)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();let m=new T.MeshStandardMaterial({color:0xb5c4cc,metalness:.65,roughness:.38,side:T.DoubleSide,envMapIntensity:1.1});const w=new T.Mesh(g,m);w.castShadow=w.receiveShadow=true;scene.add(w)}for(let k of [-1,1]){rail(k,.57);rail(k,.94)}
let seed=config.seed;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const box=new T.BoxGeometry(1,1,1), dummy=new T.Object3D();
function instances(g,m,items){if(!items.length)return;const b=new T.InstancedMesh(g,m,items.length);b.castShadow=b.receiveShadow=true;for(let i=0;i<items.length;i++){const a=items[i];dummy.position.copy(a.p);dummy.rotation.set(0,a.rot||0,0);dummy.scale.set(...a.s);dummy.updateMatrix();b.setMatrixAt(i,dummy.matrix);if(a.c)b.setColorAt(i,new T.Color(a.c))}scene.add(b);return b}
let marks=[],posts=[];
for(let s=0;s<length;s+=9){let a=frame(s),rot=Math.atan2(a.f.x,a.f.z);marks.push({p:pos(s,0,.035),s:[.12,.035,4.8],rot});for(let side of [-1,1])posts.push({p:pos(s,side*(half+1.4),.35),s:[.16,1.06,.18],rot})}
instances(box,mat(0xa8aeac),posts);
let photos=Promise.resolve();if(courseKey==='coastal'){
let supports=[],lights=[],trees=[],trunks=[],rocks=[],buildings=[],roofs=[],bases=[],fronds=[];
for(let s=0;s<length;s+=39){let a=frame(s);if(a.p.y>6){let h=a.p.y+14;supports.push({p:pos(s,0,-h/2),s:[2.1,h,2.1]});supports.push({p:pos(s,0,-.85),s:[18,.75,2.4],rot:Math.atan2(a.f.x,a.f.z)})}if(s<length*.33){lights.push({p:pos(s,-12,4.3),s:[.27,8.6,.27]});lights.push({p:pos(s,-10.7,8.5),s:[3,.22,.4],rot:Math.atan2(a.f.x,a.f.z)})}}
for(let i=0;i<350;i++){let s=rnd()*length,a=frame(s),side=rnd()<.5?-1:1,off=side*(16+rnd()*52),p=pos(s,off,0);if(P.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<13))continue;const f=s/length,dist=Math.abs(off),drop=dist<23?lerp(.5,3,(dist-9)/14):dist<42?lerp(3,10,(dist-23)/19):lerp(10,25,(dist-42)/30);let y=f<.3||f>.92?-9.6:Math.max(-13,a.p.y-drop-2.1);if(i%3===0&&s<length*.45&&Math.pow((p.x-250)/350,2)+Math.pow((p.z+60)/330,2)<1.08){let h=14+rnd()*65,w=10+rnd()*16,d=9+rnd()*13,base=-9;let color=[0xdde8eb,0xdac8ac,0x9dbcca,0xb2bac1][i%4];buildings.push({p:new T.Vector3(p.x,base+h/2,p.z),s:[w,h,d],c:color,rot:rnd()<.5?0:PI/2});roofs.push({p:new T.Vector3(p.x,base+h+.4,p.z),s:[w+.5,.8,d+.5]});roofs.push({p:new T.Vector3(p.x,base+h+1.8,p.z),s:[w*.34,2.4,d*.35]});bases.push({p:new T.Vector3(p.x,base+.4,p.z),s:[w+4,.8,d+4]});continue}if((f<.3||f>.92)&&Math.pow((p.x-250)/350,2)+Math.pow((p.z+60)/330,2)>1.02)continue;let h=(f<.3||f>.92?11:6)+rnd()*12;trunks.push({p:new T.Vector3(p.x,y+h*.43,p.z),s:[.75,h*.88,.75]});let green=[0x23583c,0x3a7544,0x5b8b42,0x1f6951][i%4];if(s<length*.37&&i%2===0){for(let j=0;j<7;j++){let a=j/7*PI*2+rnd()*.3;fronds.push({p:new T.Vector3(p.x+Math.sin(a)*h*.18,y+h*.86,p.z+Math.cos(a)*h*.18),s:[h*.17,h*.08,h*.5],rot:a,c:green})}}else{for(let j=0;j<5;j++){let a=j/5*PI*2,r=.15*h;trees.push({p:new T.Vector3(p.x+Math.sin(a)*r,y+h*(.74+(j%3)*.075),p.z+Math.cos(a)*r),s:[h*(.35+rnd()*.2),h*(.35+rnd()*.24),h*(.35+rnd()*.2)],rot:rnd()*PI,c:new T.Color(green).multiplyScalar(.82+rnd()*.32)})}}if(i%3===0)rocks.push({p:new T.Vector3(p.x,y-4,p.z),s:[11+rnd()*14,10+rnd()*12,11+rnd()*14],rot:rnd()*PI,c:0x77906a})}
instances(box,mat(0x9a9d90),supports);instances(box,mat(0xc9d9d3),lights);const facadeMaps=[];for(let k=0;k<3;k++){const map=facadeTexture(k);map.wrapS=map.wrapT=T.RepeatWrapping;const m=facadeMaterial(map);facadeMaps.push(map);instances(box,m,buildings.filter((_,i)=>i%3===k))}instances(box,mat(0xbcc2c1),roofs);instances(box,mat(0x8b9799),bases);instances(new T.CylinderGeometry(.3,.5,1,7),mat(0x645244),trunks);instances(canopyGeometry(18),leafMaterial('leaf'),trees.map(t=>({...t,s:t.s.map(v=>v*1.35),c:new T.Color(t.c).multiplyScalar(2.3)})));instances(frondGeometry(),leafMaterial('palm'),fronds.map(t=>({...t,s:[t.s[0]*.8,t.s[2]*.62,t.s[2]*1.15],c:new T.Color(t.c).multiplyScalar(2.4)})));instances(rockGeometry(3),rockMaterial(),rocks.map(t=>({...t,c:null})));
water.repeat.set(230,230);const sea=new T.Mesh(new T.PlaneGeometry(4500,4500));fx.sea(sea);sea.receiveShadow=true;sea.rotation.x=-PI/2;sea.position.y=-14;scene.add(sea);
// Faceted terrain follows the mountain sections; open bridge spans retain the coastal view.
function terrain(side){let verts=[],colors=[],indices=[],steps=[9.1,23,42,72];let count=0;for(let j=0;j<N;j+=8){const f=j/N;if(f<.30||f>.92)continue;for(let k=0;k<3;k++){let local=[];for(const i of [j,Math.min(j+8,N)])for(const band of [k,k+1]){const off=steps[band],p=P[i].clone().addScaledVector(R[i],side*off);p.y-=band===0?.5:band===1?3+Math.sin(i*.12)*2:band===2?10+Math.sin(i*.08)*5:24;p.y=Math.max(-13,p.y);local.push(p)}for(const ids of [[0,1,2],[1,3,2]]){const c=new T.Color([0xd8e0d5,0xd4dfcf,0xe0e0d6,0xedebde][Math.floor(rnd()*4)]);for(let id of ids){let p=local[id];verts.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);indices.push(count++)}}}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();const uv=[];for(let i=0;i<verts.length;i+=3)uv.push(verts[i]/8,verts[i+2]/8);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));let m=mat(0xffffff);m.vertexColors=true;m.map=grass;const gm=new T.Mesh(g,m);gm.receiveShadow=true;scene.add(gm)}terrain(-1);terrain(1);
const landMap=grass.clone();landMap.repeat.set(65,65);landMap.needsUpdate=true;const landMat=mat(0xd9e1d4);landMat.map=landMap;const island=new T.Mesh(new T.CylinderGeometry(1,1,1,48),landMat);island.scale.set(350,10,330);island.position.set(250,-15,-60);island.receiveShadow=true;scene.add(island);photos=useTextureAtlas({asphalt,grass,land:landMap,facades:facadeMaps}).catch(()=>{});
for(let i=0;i<12;i++){let a=i/12*PI*2,r=990+rnd()*240;scene.add(makeMountain(180+Math.cos(a)*r,Math.sin(a)*r,i+3,520+rnd()*280,90+rnd()*190))}
}else{photos=useTextureAtlas({asphalt,grass}).catch(()=>{});buildScenery({fx,key:courseKey,config,scene,P,length,half,frame,pos,mat,instances,box,rnd,grass,concrete,asphalt})}
// Starting gantry, checkered line and original roadside signage.
function block(p,s,c){let m=new T.Mesh(box,mat(c));m.position.copy(p);m.scale.set(...s);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
const a0=frame(4),angle0=Math.atan2(a0.f.x,a0.f.z);for(let x of [-9,9])block(pos(4,x,4),[.65,8,.65],0xe5dcbb);let gantry=block(pos(4,0,8),[19,1.5,.8],0x1d343a);gantry.rotation.y=angle0;
for(let row=0;row<2;row++)for(let j=0;j<16;j++){let w=half/8,p=pos(-row*.8,(j-7.5)*w,.06);let m=block(p,[w,.07,.8],(j+row)%2?0xf7eee0:0x161b21);m.rotation.y=angle0}
function signTexture(title){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#182e36';g.fillRect(0,0,512,96);g.fillStyle='#f5e949';g.font='italic 900 58px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(title,256,50);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
let sign=new T.Mesh(new T.PlaneGeometry(18,1.5),new T.MeshBasicMaterial({map:signTexture('DUB RACER'),side:T.DoubleSide}));sign.position.copy(pos(3.5,0,8));sign.rotation.y=angle0+PI;scene.add(sign);
// Trackside visual references: directional chevrons and original race signage.
const signCanvas=document.createElement('canvas');signCanvas.width=128;signCanvas.height=64;const sc=signCanvas.getContext('2d');sc.fillStyle='#f7da39';sc.fillRect(0,0,128,64);sc.fillStyle='#16232a';for(let x=5;x<122;x+=40){sc.beginPath();sc.moveTo(x,6);sc.lineTo(x+17,6);sc.lineTo(x+39,32);sc.lineTo(x+17,58);sc.lineTo(x,58);sc.lineTo(x+21,32);sc.closePath();sc.fill()}const chevron=new T.CanvasTexture(signCanvas);chevron.colorSpace=T.SRGBColorSpace;const cm=new T.MeshBasicMaterial({map:chevron,side:T.DoubleSide});
for(let ss=28;ss<length;ss+=24){let a=frame(ss),b=frame(ss+20),turn=wrap(Math.atan2(b.f.x,b.f.z)-Math.atan2(a.f.x,a.f.z));if(Math.abs(turn)<.10)continue;let side=turn>0?1:-1;let m=new T.Mesh(new T.PlaneGeometry(3.1,1.15),cm);m.position.copy(pos(ss,side*(half+1.75),1.65));m.rotation.y=Math.atan2(-a.f.x,-a.f.z)+(turn>0?PI:0);scene.add(m)}
for(let ss=115;ss<length;ss+=210){let a=frame(ss),sponsor=new T.Mesh(new T.PlaneGeometry(8,1.65),new T.MeshBasicMaterial({map:signTexture(['MAZZ MOTORSPORT',config.name,'DUB SOUND SYSTEM'][Math.floor(ss/210)%3]),side:T.DoubleSide}));sponsor.position.copy(pos(ss,half+2.3,1.9));sponsor.rotation.y=Math.atan2(a.f.x,a.f.z)+PI*.5;scene.add(sponsor)}
// Landmark set pieces: steel cable bridge, tunnel and luminous wayfinding.
if(courseKey==='coastal'){
const bridgeStart=length*.46,bridgeEnd=bridgeStart+170;
const towerMat=mat(0xd5e2df,.56),cableMat=new T.MeshStandardMaterial({color:0x7c9da3,metalness:.55,roughness:.48});
const cylinder=new T.CylinderGeometry(.048,.048,1,6),cableParts=[];
function beamBetween(a,b,width=.18){let v=new T.Vector3().subVectors(b,a),m=new T.Mesh(new T.CylinderGeometry(width,width,v.length(),6),cableMat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());scene.add(m)}
for(let ss of [bridgeStart+14,bridgeEnd-14]){for(let side of [-1,1]){let p=pos(ss,side*9.4,11.5),m=new T.Mesh(box,towerMat);m.position.copy(p);m.scale.set(1.4,23,2.3);scene.add(m)}let a=frame(ss),cross=new T.Mesh(box,towerMat);cross.position.copy(pos(ss,0,21.5));cross.scale.set(21,1.25,1.9);cross.rotation.y=Math.atan2(a.f.x,a.f.z);scene.add(cross)}
for(let side of [-1,1]){let points=[];for(let j=0;j<=32;j++){let u=j/32,ss=lerp(bridgeStart,bridgeEnd,u),h=3.6+Math.pow(Math.abs(u-.5)*2,1.6)*19;points.push(pos(ss,side*9.1,h));if(j%2===0&&j>0&&j<32)beamBetween(pos(ss,side*9.1,.9),points[j],.055)}let line=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),64,.12,6,false),cableMat);scene.add(line)}
const tunnelStart=length*.72,tunnelLength=112,tunnelRadius=10.3;
function makeTunnel(){let v=[],ix=[],uv=[],sections=34,rings=16;for(let i=0;i<=sections;i++){const ss=tunnelStart+i/sections*tunnelLength,a=frame(ss);for(let j=0;j<=rings;j++){const angle=j/rings*PI,x=Math.cos(angle)*tunnelRadius,y=Math.sin(angle)*7.9;let p=a.p.clone().addScaledVector(a.r,x);p.y+=y;v.push(p.x,p.y,p.z);uv.push(j/rings,i/sections*8);if(i<sections&&j<rings){let k=i*(rings+1)+j;ix.push(k,k+1,k+rings+1,k+1,k+rings+2,k+rings+1)}}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=new T.MeshStandardMaterial({color:0xa6a69a,map:concrete,side:T.DoubleSide,roughness:.9,envMapIntensity:.12});const tn=new T.Mesh(g,m);tn.castShadow=tn.receiveShadow=true;scene.add(tn);for(let i=5;i<tunnelLength;i+=9){const ss=tunnelStart+i,a=frame(ss),lamp=new T.Mesh(box,signGlow(0xffdca0,5));lamp.position.copy(pos(ss,0,7.64));lamp.rotation.y=Math.atan2(a.f.x,a.f.z);lamp.scale.set(1.9,.12,.65);scene.add(lamp)}}
makeTunnel();
// Street signs, overhead route markers, and highway retaining walls.
for(let ss of [75,length*.22,length*.53,length*.69,length*.90]){const a=frame(ss),rot=Math.atan2(a.f.x,a.f.z);for(let x of [-9,9])block(pos(ss,x,4),[.35,8,.35],0x73858e);let support=block(pos(ss,0,7.8),[18.5,.35,.4],0x73858e);support.rotation.y=rot;const panel=new T.Mesh(new T.PlaneGeometry(6.4,1.5),new T.MeshBasicMaterial({map:signTexture(ss===75?'01  COASTAL':ss>length*.65?'03  TUNNEL':'02  BAY BRIDGE'),side:T.DoubleSide}));panel.position.copy(pos(ss-.25,-2,7));panel.rotation.y=rot+PI;scene.add(panel)}
}
// Mesh is the supplied MAZZ STL, QEM-reduced and quantized to millimetre coordinates.
let carGeo,player;const rivals=[];const paint=[0xf3f3f1,0xeb593c,0x2c99bf,0xf4ba35,0x4dba73,0xad7ddc];
const shadowMap=shadowTexture();
function makeCar(color,geometry=carGeo){const group=new T.Group(),materials=carMaterials(color,night);group.userData.brake=materials.brake;
 const car=new T.Mesh(geometry,materials);car.castShadow=car.receiveShadow=true;group.userData.body=car;group.add(car);
 let shadow=new T.Mesh(new T.PlaneGeometry(3.25,5.9),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));shadow.rotation.x=-PI/2;shadow.position.y=.025;fx.noMirror.push(shadow);group.add(shadow);if(night)lights(group);scene.add(group);return group}
// 夜: 前照灯と尾灯の光
let glowMap=null;function lights(group){glowMap=glowMap||(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.2,'#8a8a8a');q.addColorStop(.55,'#1c1c1c');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();for(const x of[-.72,.72])for(const[z,y,c,k,w]of[[-2.05,.76,0xe6efff,2,1.05],[2.2,.87,0xff1a10,1.1,1]]){const q=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:new T.Color(c).multiplyScalar(k),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));q.position.set(x,y,z);q.scale.set(w,w*.8,1);if(z<0)(group.userData.front??=[]).push(q);group.add(q)}}
const smokeMap=smokeTexture(),smokes=[];for(let i=0;i<32;i++){let sprite=new T.Sprite(new T.SpriteMaterial({map:smokeMap,transparent:true,opacity:0,depthWrite:false,color:0xe9edf0}));sprite.visible=false;scene.add(sprite);smokes.push({sprite,life:0,v:new T.Vector3()})}
let smokeClock=0,smokeIndex=0;
function updateSmoke(dt){smokeClock+=dt;if(player&&drift>.17&&speed>12&&smokeClock>.044){smokeClock=0;for(let side of [-1,1]){const o=smokes[smokeIndex++%smokes.length];o.life=.85;const x=side*.85,z=1.55;player.updateMatrixWorld(true);o.sprite.position.copy(player.localToWorld(new T.Vector3(x,.22,z)));o.v.set((rnd()-.5)*1.8,.8+rnd(),(rnd()-.5)*1.7);o.sprite.scale.setScalar(.55);o.sprite.material.opacity=.55;o.sprite.visible=true}}for(let o of smokes){if(o.life<=0)continue;o.life-=dt;o.sprite.position.addScaledVector(o.v,dt);o.sprite.scale.setScalar(.55+(1-o.life)*2.4);o.sprite.material.opacity=Math.max(0,o.life*.58);if(o.life<=0)o.sprite.visible=false}}
async function getCarGeometry(file){const r=await fetch(file);if(!r.ok)throw Error('車体データ取得失敗');const b=await r.arrayBuffer(),v=new DataView(b),nv=v.getUint32(0,true),nf=v.getUint32(4,true);if(nv<1||nf<1||b.byteLength!==8+nv*6+nf*6)throw Error('車体データが不正');let xyz=new Float32Array(nv*3),ix=new Uint16Array(nf*3);for(let i=0;i<xyz.length;i++)xyz[i]=v.getInt16(8+i*2,true)/1000;for(let i=0;i<ix.length;i++)ix[i]=v.getUint16(8+nv*6+i*2,true);// Classify connected parts of this CAD export: body, canopy, wheels and metallic detail.
const parents=Array.from({length:nv},(_,i)=>i);function root(i){while(i!==parents[i]){parents[i]=parents[parents[i]];i=parents[i]}return i}for(let i=0;i<ix.length;i+=3){let a=root(ix[i]);parents[root(ix[i+1])]=a;parents[root(ix[i+2])]=a}const comp=new Map();for(let i=0;i<nv;i++){let key=root(i),o=comp.get(key)||{min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};for(let j=0;j<3;j++){o.min[j]=Math.min(o.min[j],xyz[i*3+j]);o.max[j]=Math.max(o.max[j],xyz[i*3+j])}comp.set(key,o)}
let bins=[[],[],[],[],[]];for(let i=0;i<ix.length;i+=3){let o=comp.get(root(ix[i])),mi=o.min,ma=o.max,kind=0;if(mi[1]>.8&&ma[1]>1.45&&ma[0]-mi[0]>1.1)kind=1;else if(mi[1]>1.06&&ma[1]<1.3&&ma[0]-mi[0]<.42)kind=4;else if(mi[1]<.05&&ma[1]<.9&&ma[2]-mi[2]<1.1){kind=2;const p=[0,0,0];for(let k=0;k<3;k++)for(let j=0;j<3;j++)p[j]+=xyz[ix[i+k]*3+j]/3;const rad=Math.hypot(p[1]-(mi[1]+ma[1])/2,p[2]-(mi[2]+ma[2])/2);if(rad<.22&&Math.abs(p[0])>Math.max(Math.abs(mi[0]),Math.abs(ma[0]))-.08)kind=3}else if(ma[2]<-1.5&&ma[0]-mi[0]<.2)kind=3;bins[kind].push(ix[i],ix[i+1],ix[i+2])}
const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(xyz,3));geometry.setIndex(new T.BufferAttribute(new Uint16Array(bins.flat()),1));let offset=0;for(let [i,b] of bins.entries()){geometry.addGroup(offset,b.length,i);offset+=b.length}geometry.rotateY(Math.PI);return creased(geometry)}
// 折れ目では面を分けて法線を作る。全部をならすと、窓や吸気口のふちがギザギザに光る
function creased(g,limit=Math.cos(32*PI/180)){const p=g.attributes.position.array,ix=g.index.array,nf=ix.length/3,nv=p.length/3,fn=new Float32Array(nf*3),w=new Float32Array(nf*3),head=new Int32Array(nv).fill(-1),next=new Int32Array(nf*3);
 for(let f=0;f<nf;f++){const v=[0,1,2].map(k=>{const i=ix[f*3+k]*3;return new T.Vector3(p[i],p[i+1],p[i+2])}),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));n.normalize();fn.set([n.x,n.y,n.z],f*3);
  for(let k=0;k<3;k++){const c=f*3+k,a=v[(k+1)%3].clone().sub(v[k]),b=v[(k+2)%3].clone().sub(v[k]);w[c]=a.lengthSq()&&b.lengthSq()?a.angleTo(b):0;next[c]=head[ix[c]];head[ix[c]]=c}}
 const P=[],Nn=[],out=new Uint32Array(ix.length),made=new Map();
 for(let c=0;c<ix.length;c++){const f=c/3|0,i=ix[c];let x=0,y=0,z=0;for(let q=head[i];q>=0;q=next[q]){const h=(q/3|0)*3;if(fn[f*3]*fn[h]+fn[f*3+1]*fn[h+1]+fn[f*3+2]*fn[h+2]<limit)continue;x+=fn[h]*w[q];y+=fn[h+1]*w[q];z+=fn[h+2]*w[q]}
  const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;const key=i+'|'+Math.round(x*200)+'|'+Math.round(y*200)+'|'+Math.round(z*200);let o=made.get(key);if(o===undefined){o=P.length/3;made.set(key,o);P.push(p[i*3],p[i*3+1],p[i*3+2]);Nn.push(x,y,z)}out[c]=o}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));g.setIndex(new T.BufferAttribute(out,1));return g}
async function loadCar(){const [low,high]=await Promise.all([getCarGeometry('./mazz.bin'),getCarGeometry('./mazz-hd.bin').catch(()=>null)]);carGeo=low;player=makeCar(paint[0],high||low);for(let i=0;i<5;i++)rivals.push({mesh:makeCar(paint[i+1]),...gridPosition(i),index:i,baseLane:gridPosition(i).lane});place(player,0,0,0);for(let r of rivals)place(r.mesh,r.s,r.lane,0);await photos;await new Promise(r=>setTimeout(r,60));probe();$('start').disabled=false;$('start').textContent='START RACE'}
// 車体に周りの景色を映す
function probe(){try{const env=fx.probe(pos(courseKey==='tokyo'?length*.06:length*.03,0,3.2));for(const g of [player,...rivals.map(r=>r.mesh)])for(const m of g.userData.body.material){m.envMap=env;m.envMapIntensity*=courseKey==='tokyo'?1.35:1;m.needsUpdate=true}}catch{}}
function place(g,s,x,slip){const a=frame(s);g.position.copy(a.p).addScaledVector(a.r,x);g.position.y+=.035;g.rotation.order='YXZ';g.rotation.y=Math.atan2(-a.f.x,-a.f.z)+slip;g.rotation.x=Math.asin(clamp(a.f.y,-.9,.9));}
$('course').value=courseKey;$('course-subtitle').textContent='MAZZ MIDSHIP · '+config.name;$('intro').textContent=config.subtitle;$('finish-course').textContent=config.name;
$('course').onchange=()=>{const u=new URL(location.href);u.searchParams.set('course',$('course').value);u.searchParams.set('v','16');u.searchParams.set('control',$('control').value);u.searchParams.set('sound',$('music').checked?'1':'0');location.assign(u)};
const mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;let landscapeEnabled=false,landscapeBusy=false,lastPortrait=null;
const keys=new Set(),held={gas:false,brake:false,left:false,right:false};
if(!('ontouchstart' in window)&&navigator.maxTouchPoints===0)$('control').value='touch';
const preferences=new URLSearchParams(location.search);if(['touch','tilt'].includes(preferences.get('control')))$('control').value=preferences.get('control');if(preferences.get('sound')==='0'){$('music').checked=false;$('sound').textContent='×'}
let state='ready',s=0,lateral=0,velocity=0,speed=0,slip=0,drift=0,elapsed=0,roll=0,tiltSensor=newTilt(),tilt=$('control').value==='tilt',head=0,prevAcc=false,lift=0,camMode=0,collision=0,clock=performance.now();
let rectW=0,rectH=0,rectD=0,renderW=0,renderH=0;let driftMachine=newDrift(),finishTimer=0,finishData=null,lastLapTime=0,lastLapIndex=0,lapTimes=[],wallContact=false,countdown=3,goTimer=0,signalNumber=-1,pausedPhase='running',steering=newSteering(),pedal=newPedal(),yawRate=0,gripLoss=0;
function resize(){
 const portrait=innerHeight>innerWidth;
 if(portrait!==lastPortrait){lastPortrait=portrait;tiltSensor=newTilt();roll=0}
 // Never rotate the whole DOM as a fallback: that can crop the menu on Android.
 $('game').classList.remove('landscape-fallback');
 const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;
 rectW=w;rectH=h;rectD=Math.ceil(Math.hypot(w,h));renderW=tilt?rectD:w;renderH=tilt?rectD:h;
 renderer.setSize(renderW,renderH,false);renderer.domElement.style.width=renderW+'px';renderer.domElement.style.height=renderH+'px';cam.aspect=renderW/renderH;cam.fov=2*Math.atan(Math.tan(48*PI/360)*renderH/h)*180/PI;cam.updateProjectionMatrix();fx.resize(w,h,renderW,renderH);
 if(mobile&&portrait&&(state==='running'||state==='countdown'))pause();
 if(mobile&&(state==='ready'||state==='paused')&&!$('start').disabled)$('start').textContent=state==='paused'?'RESUME':'START RACE';
 const blocked=mobile&&portrait;
 $('game').classList.toggle('portrait-blocked',blocked);$('rotate').hidden=!blocked;
 for(const id of ['overlay','hud','results'])$(id).inert=blocked;
}
addEventListener('resize',resize);screen.orientation?.addEventListener('change',()=>{tiltSensor=newTilt();roll=0;resize()});document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)landscapeEnabled=false;resize()});resize();
async function enableLandscape(){
 if(!mobile)return;
 let locked=false;
 try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch{}
 try{if(screen.orientation?.lock){await screen.orientation.lock('landscape');locked=true}}catch{}
 landscapeEnabled=locked||!!document.fullscreenElement;resize();
}
$('landscape-start').onclick=async()=>{
 if(landscapeBusy)return;landscapeBusy=true;$('landscape-start').disabled=true;
 try{await enableLandscape()}finally{landscapeBusy=false;$('landscape-start').disabled=false}
 if(innerHeight>innerWidth)$('rotate-note').textContent='自動で切り替わらない場合は、端末を横向きにしてください。';
};
$('landscape-start').disabled=false;
// Determine gravity relative to physical screen, then use the inverse roll for the rendered world.
function gravity(x,y,type){
 const a=screen.orientation?.angle??window.orientation??0;
 const angle=screenRoll(x,y,a);
 if(angle!==null)pushTilt(tiltSensor,type,angle,performance.now());
}
function orient(e){if(e.beta==null||e.gamma==null)return;let b=e.beta*PI/180,g=e.gamma*PI/180;gravity(Math.sin(g)*Math.cos(b),Math.sin(b),'orientation')}
function motion(e){const a=e.accelerationIncludingGravity;if(a?.x!=null&&a?.y!=null)gravity(a.x/9.81,-a.y/9.81,'motion')}
addEventListener('deviceorientation',orient);addEventListener('devicemotion',motion);
async function sensors(){if(!tilt)return;try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')await DeviceOrientationEvent.requestPermission();if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function')await DeviceMotionEvent.requestPermission()}catch{}centerTilt(tiltSensor)}
function reset(){s=0;lateral=0;velocity=0;speed=0;slip=0;drift=0;elapsed=0;head=0;lift=0;prevAcc=false;collision=0;driftMachine=newDrift();steering=newSteering();pedal=newPedal();yawRate=0;gripLoss=0;finishTimer=0;finishData=null;lastLapTime=0;lastLapIndex=0;lapTimes=[];wallContact=false;countdown=3;goTimer=0;signalNumber=-1;$('start-signal').hidden=true;if(player)place(player,0,0,0);$('finish-banner').hidden=true;$('results').hidden=true;$('hud').classList.remove('coasting');for(let o of smokes){o.life=0;o.sprite.visible=false}for(let i=0;i<rivals.length;i++){Object.assign(rivals[i],gridPosition(i));place(rivals[i].mesh,rivals[i].s,rivals[i].lane,0)}}
function clearInput(){steering=newSteering();pedal=newPedal();driftMachine.requestTime=0;driftMachine.liftArmed=false;driftMachine.prevAccel=false;driftMachine.accelTime=0;keys.clear();for(let k in held){held[k]=false;$(k).classList.remove('active')}}
function showSignal(){
 const phase=countdownAt(countdown),el=$('start-signal');
 el.hidden=false;el.classList.toggle('green',phase.go);
 el.dataset.lights=String(phase.lights);$('signal-text').textContent=phase.go?'GO!':String(phase.number);
 if(signalNumber!==phase.number){signalNumber=phase.number;audio.signal(phase.go)}
}
async function begin(){if($('start').disabled||landscapeBusy)return;
 landscapeBusy=true;$('start').disabled=true;
 if(mobile&&innerHeight>innerWidth){
  if(!landscapeEnabled)await enableLandscape();
  landscapeBusy=false;$('start').disabled=false;resize();return;
 }
 const resume=state==='paused';tilt=$('control').value==='tilt';
 // Audio/sensor permission calls are started inside the actual user gesture.
 const a=audio.start(!resume).catch(()=>{}),sensor=sensors();
 if(mobile&&!landscapeEnabled)await enableLandscape();
 await Promise.all([a,sensor]);audio.setEnabled($('music').checked);
 if(mobile&&innerHeight>innerWidth){audio.suspend();landscapeBusy=false;$('start').disabled=false;resize();return}
 if(!resume){reset();clearInput();state='countdown';showSignal()}
 else{clearInput();state=pausedPhase;if(state==='countdown'){signalNumber=-1;showSignal()}}
 landscapeBusy=false;$('start').disabled=false;$('overlay').hidden=true;$('hud').hidden=false;$('rotate').hidden=true;resize();clock=performance.now()
}
$('start').onclick=begin;$('race-again').onclick=begin;$('return-menu').onclick=()=>{state='ready';reset();$('hud').hidden=true;$('overlay').hidden=false;$('start').textContent='START RACE';$('intro').textContent=config.name+' · 3 LAP RACE';resize()};$('sensitivity').oninput=()=>{$('angle').value=$('sensitivity').value+'°'};$('calibrate').onclick=()=>{centerTilt(tiltSensor);roll=0;steering=newSteering();$('status').textContent='CENTER RESET'};$('camera').onclick=()=>{camMode=(camMode+1)%2};$('sound').onclick=()=>{$('music').checked=!$('music').checked;audio.setEnabled($('music').checked);$('sound').textContent=$('music').checked?'♫':'×'};
function pause(){if(state!=='running'&&state!=='countdown')return;pausedPhase=state;state='paused';$('start-signal').hidden=true;clearInput();audio.suspend();$('overlay').hidden=false;$('start').textContent='RESUME';$('intro').textContent='PAUSED — レースを再開できます。'}
$('pause').onclick=pause;document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',clearInput);
const gasPressed=()=>held.gas||keys.has('arrowup')||keys.has('w');
function pedalEdge(){recordPedal(pedal,gasPressed(),performance.now(),state==='running')}
for(let k of Object.keys(held)){
 let b=$(k);
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held[k]=true;b.classList.add('active');if(k==='gas')pedalEdge()});
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{
  const was=held[k];held[k]=false;b.classList.remove('active');
  if(k==='gas'&&was){if(ev==='pointercancel')pedal=newPedal();else pedalEdge()}
 });
}
addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(k)){e.preventDefault();keys.add(k);if(k==='arrowup'||k==='w')pedalEdge()}if(k==='escape'&&(state==='running'||state==='countdown'))pause();if(k==='c')camMode=(camMode+1)%2});
addEventListener('keyup',e=>{let k=e.key.toLowerCase();keys.delete(k);if(k==='arrowup'||k==='w')pedalEdge()});
function input(){
 const sensor=tilt?readTilt(tiltSensor,performance.now()):{active:false,target:0,source:null};
 const max=Number($('sensitivity').value)*PI/180;
 const steerKey=Number(held.right||keys.has('arrowright')||keys.has('d'))-Number(held.left||keys.has('arrowleft')||keys.has('a'));
 const analog=shapeSteering(sensor.target/max);
 return {...sensor,steer:steerKey||analog,acc:gasPressed(),brake:held.brake||keys.has('arrowdown')||keys.has('s')||keys.has(' ')};
}
function steeringStatus(i){
 if(!tilt)return 'TOUCH / KEYBOARD';
 if(!i.active)return '傾き未検出 · 矢印で操舵';
 const degrees=Math.round(i.target*180/PI);
 return 'TILT '+(degrees>0?'+':'')+degrees+'°';
}
const curvatureLong=new Float32Array(N+1),curvatureShort=new Float32Array(N+1);
function yawAt(s){const q=((s%length+length)%length)/length*N,i=Math.floor(q),u=q-i;return Math.atan2(lerp(F[i].x,F[i+1].x,u),lerp(F[i].z,F[i+1].z,u))}
for(let i=0;i<=N;i++){let ss=i/N*length;curvatureLong[i]=wrap(yawAt(ss+14)-yawAt(ss))/14;curvatureShort[i]=wrap(yawAt(ss+1.5)-yawAt(ss-1.5))/3}
function lookupCurve(s,table){let q=((s%length+length)%length)/length*N,i=Math.floor(q);return lerp(table[i],table[i+1],q-i)}
function trackCurve(progress){return lookupCurve(progress,curvatureLong)}
function updateRivals(dt){
 for(let r of rivals){
  const curve=trackCurve(r.s);const ahead=Math.max(Math.abs(curve),Math.abs(trackCurve(r.s+20)),Math.abs(trackCurve(r.s+42)),Math.abs(trackCurve(r.s+65)));advanceRival(r,dt,s,ahead,length);
  const gap=r.s-s;let desired=r.baseLane+Math.sin(r.s*.007+r.index*1.5)*.52;
  if(gap<0&&gap>-14&&r.speed>speed&&Math.abs(r.lane-lateral)<2.8)desired=lateral>0?-3.1:3.1;
  r.lane=lerp(r.lane,desired,1-Math.exp(-dt*1.65));r.yaw=clamp(curve*r.speed*.55,-.20,.20);
 }
 const own={s,lane:lateral,speed,yaw:slip,vx:velocity};
 resolveTraffic([own,...rivals],length,half);
 s=own.s;lateral=own.lane;speed=own.speed;velocity=own.vx;if(own.hit)collision=.2;
}
function finishRace(){if(state!=='running')return;finishData={time:elapsed,rank:rank(),best:Math.min(...lapTimes),laps:[...lapTimes]};finishTimer=0;state='finishing';$('start-signal').hidden=true;camMode=0;clearInput();audio.finish(3.3);$('finish-banner').hidden=false;$('hud').classList.add('coasting');$('drift').textContent='';$('status').textContent='FINISH';}
function coast(dt){const next=finishMotion(finishTimer,dt,speed);finishTimer=next.elapsed;speed=next.speed;drift=Math.max(0,drift-dt*3);slip=lerp(slip,0,1-Math.exp(-dt*6));velocity=lerp(velocity,-lateral*.6,1-Math.exp(-dt*4));lateral+=velocity*dt;s+=speed*dt;updateRivals(dt);if(next.done){state='finished';audio.suspend();$('finish-banner').hidden=true;$('hud').hidden=true;$('results').hidden=false;$('result-rank').textContent=finishData.rank+'/6';$('result-time').textContent=format(finishData.time);$('result-best').textContent=Number.isFinite(finishData.best)?format(finishData.best):'--:--.-';$('result-laps').textContent=finishData.laps.map((t,i)=>'LAP '+(i+1)+'  '+format(t)).join('   /   ')}}
const originalHandling=new URLSearchParams(location.search).get("handling")==="original";
function physics(dt,i){const previousS=s;elapsed+=dt;const a=frame(s),ahead=frame(s+11),curve=wrap(Math.atan2(ahead.f.x,ahead.f.z)-Math.atan2(a.f.x,a.f.z))/11,dir=advanceSteering(steering,dt,i.steer,speed);advanceDrift(driftMachine,dt,{speed,steer:dir,intent:i.steer,acc:i.acc,brake:i.brake,liftTap:consumePedal(pedal,performance.now())});drift=driftMachine.amount;
 let accel=i.acc?20.5*(1-speed/104):-3.9-speed*.017;if(i.brake)accel-=drift>.2?15:32;accel-=a.f.y*4.8;speed=clamp(speed+accel*dt,0,84);
 const car={s,lane:lateral,speed,head,yaw:slip,vx:velocity,wall:wallContact,driftDir:driftMachine.dir,yawRate};
 advanceHandling(car,dt,{curve,steer:dir,drift,halfWidth:half,original:originalHandling});
 s=car.s;lateral=car.lane;speed=car.speed;head=car.head;velocity=car.vx;wallContact=car.wall;yawRate=car.yawRate;
 slip=car.yaw;gripLoss=car.gripLoss;
 collision=wallContact?.25:Math.max(0,collision-dt);updateRivals(dt);
 const lapIndex=Math.min(3,Math.floor(s/length));if(lapIndex>lastLapIndex){const line=lapIndex*length,fraction=clamp((line-previousS)/Math.max(.001,s-previousS),0,1),crossing=elapsed-dt+dt*fraction;lapTimes.push(crossing-lastLapTime);lastLapTime=crossing;lastLapIndex=lapIndex;if(lapIndex===3){elapsed=crossing;finishRace()}}
}
const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(1).padStart(4,'0');const rank=()=>1+rivals.filter(r=>r.s>s).length;
const look=new T.Vector3();let wasReady=true,camLane=0,camSlack=0,camS=0,camEase=0;
// 車との距離を、コマの間隔に左右されない式で決める。接触で車の位置が飛んだ分だけ、ゆっくり吸収する
function camera(dt){
 const jump=s-camS-speed*dt;camS=s;camSlack=Math.abs(jump)<4&&state==='running'?clamp(camSlack-(Math.abs(jump)>.12?jump:0),-3,3)*Math.exp(-dt*4):0;camLane=lerp(camLane,lateral,1-Math.exp(-dt*7));camEase=state==='running'||state==='finishing'?Math.min(1,camEase+dt/1.2):0;
 const target=pos(s+9,camLane*.67,1.1),p=camMode?pos(s,lateral,1.25):pos(s-9.5-speed*.1+camSlack,camLane*.88,3.8+speed*.009);
 if(state==='ready'){ // タイトル: MAZZのまわりをゆっくり回る。車は画面の右寄りに置く
  const t=clock/1000*.13+.5,a=PI+Math.sin(t)*1.15-.55,q=frame(0),c=pos(0,0,.72),wide=innerWidth>innerHeight*1.25,o=wide?2.05:0;p.copy(c).addScaledVector(q.f,-Math.cos(a)*6.3).addScaledVector(q.r,Math.sin(a)*6.3);p.y+=.55+.35*Math.sin(t*.7);const v=c.clone().sub(p).setY(0).normalize();target.copy(c).addScaledVector(v,.6);target.x+=v.z*o;target.z-=v.x*o;look.copy(target);cam.position.copy(p)}
 else if(wasReady){cam.position.copy(pos(s-15,-1.5,6));look.copy(target)} // 後ろ上から、いつもの位置へ寄る
 else if(camEase<1)cam.position.lerp(p,Math.max(camEase*camEase,1-Math.exp(-dt*(state==='countdown'?2.6:10))));else cam.position.copy(p);if(state==='countdown')look.lerp(target,1-Math.exp(-dt*3.2));else if(state!=='ready')look.copy(target);for(const r of rivals)r.mesh.visible=state!=='ready'; // タイトルはMAZZだけを見せる
 cam.up.set(0,1,0);cam.lookAt(look);wasReady=state==='ready';if(player)player.visible=!camMode||state==='ready'
}
const mapMinX=Math.min(...P.map(p=>p.x)),mapMaxX=Math.max(...P.map(p=>p.x)),mapMinZ=Math.min(...P.map(p=>p.z)),mapMaxZ=Math.max(...P.map(p=>p.z)),mapScale=Math.min(136/(mapMaxX-mapMinX),96/(mapMaxZ-mapMinZ));
function map(){const c=$('map'),g=c.getContext('2d');g.clearRect(0,0,160,120);const trans=p=>[12+(p.x-mapMinX)*mapScale,108-(p.z-mapMinZ)*mapScale];g.strokeStyle='#d9e4d7';g.lineWidth=3;g.beginPath();for(let i=0;i<=N;i+=10){let [x,y]=trans(P[i]);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();for(let r of rivals){let [x,y]=trans(frame(r.s).p);g.fillStyle='#f07f48';g.fillRect(x-2,y-2,4,4)}let [x,y]=trans(frame(s).p);g.fillStyle='#f6e94d';g.beginPath();g.arc(x,y,4,0,PI*2);g.fill()}
let bodyRoll=0,bodyPitch=0,lastSpeed=0;
function paintFrame(dt){ // 見た目だけ: 車体の傾き、タイヤ跡、火花。走りの計算には戻さない
 const q=frame(s),p=pos(s,lateral,0),run=state==='running'||state==='finishing',acc=dt>0&&run?(speed-lastSpeed)/dt:0;lastSpeed=speed;
 bodyRoll=lerp(bodyRoll,run?clamp(velocity*.005,-.026,.026):0,1-Math.exp(-dt*4));bodyPitch=lerp(bodyPitch,run?clamp(acc*.0005,-.012,.009):0,1-Math.exp(-dt*3));
 if(player){const b=player.userData.body;b.rotation.set(bodyPitch,0,bodyRoll);b.position.y=0;
  if(run&&drift>.17&&speed>12){player.updateMatrixWorld(true);fx.skid([-1,1].map(k=>player.localToWorld(new T.Vector3(k*.82,.012,1.35))),q.r,.32+drift*.3)}else fx.skid(null);
  if(run&&wallContact&&speed>8){const k=lateral>0?1:-1;fx.sparks(p.clone().addScaledVector(q.r,k*1.05).add(new T.Vector3(0,.5,0)),q.f.clone().multiplyScalar(speed*.75),4)}}
 if(night)for(const g of [player,...rivals.map(r=>r.mesh)])if(g){const v=new T.Vector3(0,0,-1).applyQuaternion(g.quaternion),k=v.dot(cam.position.clone().sub(g.position).normalize());for(const q of g.userData.front||[]){q.visible=k>.12;q.material.opacity=clamp((k-.12)*2.5,0,1)}} // 前照灯は、前から見たときだけまぶしい
 const n=Math.round(s/30)*30,d=Math.abs(s-n);fx.render(dt,{pos:p,fwd:q.f,right:q.r,speed:run?speed:0,lampPos:pos(n,lateral>0?half-1.5:1.5-half,5.4),lampK:Math.max(0,1-d/15)})}
let lastMap=0, slowFrames=0;
function tick(now){requestAnimationFrame(tick);let dt=clamp((now-clock)/1000,.001,.25);clock=now;if(dt>.034)slowFrames++;else slowFrames=Math.max(0,slowFrames-2);if(slowFrames>=8&&renderer.getPixelRatio()>.55){renderer.setPixelRatio(Math.max(.55,renderer.getPixelRatio()*.86));renderer.setSize(renderW,renderH,false);fx.resize();slowFrames=0}
 let i=input(),targetRoll=(state==='running'||state==='countdown')&&i.active?i.target:0;roll=lerp(roll,clamp(targetRoll,-PI*.48,PI*.48),1-Math.exp(-dt*15));renderer.domElement.style.transform='translate(-50%,-50%) rotate('+(-roll*180/PI).toFixed(2)+'deg)';
 if(state==='countdown'){
  const old=countdown;countdown=Math.max(0,countdown-dt);showSignal();
  $('time').textContent='00:00.0';$('speed').textContent='000';$('meter').style.width='0%';$('position').textContent=rank()+'/6';$('lap').textContent='1/3';
  $('hud').classList.toggle('sensor-active',tilt&&i.active);$('status').textContent=tilt?steeringStatus(i):'START SIGNAL';audio.update(0,i.acc,false);map();
  if(countdown===0){state='running';goTimer=.85;dt=Math.max(0,dt-old)}else dt=0;
 }
 if(state==='running'&&goTimer>0){goTimer=Math.max(0,goTimer-dt);if(goTimer===0)$('start-signal').hidden=true}
 if(state==='running'||state==='finishing'){for(let n=Math.ceil(dt/.014),j=0;j<n;j++){if(state==='running')physics(dt/n,i);else if(state==='finishing')coast(dt/n)}if(player){place(player,s,lateral,slip);player.userData.brake.value=i.brake||state==='finishing'?1:0}for(let r of rivals){place(r.mesh,r.s,r.lane,r.yaw||0);r.mesh.userData.brake.value=0}updateSmoke(dt);world.dataset.sensor=i.source||'none';world.dataset.tiltDegrees=(i.target*180/PI).toFixed(1);world.dataset.rawTiltDegrees=((i.raw??0)*180/PI).toFixed(1);world.dataset.steering=steering.value.toFixed(3);world.dataset.yawRate=yawRate.toFixed(3);world.dataset.slipDegrees=(slip*180/PI).toFixed(1);world.dataset.gripLoss=gripLoss.toFixed(2);world.dataset.drift=drift.toFixed(2);world.dataset.driftPhase=driftMachine.phase;world.dataset.rivalSpeeds=rivals.map(r=>Math.round(r.speed*3.6)).join(',');world.dataset.raceState=state;
 $('speed').textContent=String(Math.round(speed*3.6)).padStart(3,'0');$('meter').style.width=(speed/84*100)+'%';$('position').textContent=(finishData?.rank??rank())+'/6';$('lap').textContent=clamp(Math.floor(s/length)+1,1,3)+'/3';$('time').textContent=format(elapsed);$('drift').textContent=state==='running'&&drift>.17&&speed>12?'D R I F T':'';$('status').textContent=state==='finishing'?'FINISH':wallContact?'GUARDRAIL':gripLoss>.35&&drift<.25?'GRIP LIMIT · LIFT / ACCEL':steeringStatus(i);$('hud').classList.toggle('sensor-active',tilt&&i.active);audio.update(speed,state==='running'&&i.acc,drift>.17);if(now-lastMap>100){lastMap=now;map()}}
 world.dataset.raceState=state;camera(dt);paintFrame(dt)}
cam.position.copy(pos(-11,0,5.5));loadCar().catch(e=>{$('error').textContent=e.message});requestAnimationFrame(tick);
