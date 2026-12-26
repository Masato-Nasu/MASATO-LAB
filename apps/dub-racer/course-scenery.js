import * as T from './three.module.min.js';
import {facadeTexture,surfaceTexture,makeMountain} from './visuals.js?v=3';
const PI=Math.PI;
export function buildScenery({key,config,scene,P,length,half,frame,pos,mat,instances,box,rnd,grass,concrete,asphalt}){
 const jungle=key==='jungle',bristol=key==='bristol',hk=key==='hongkong',tokyo=key==='tokyo',night=!jungle;
 const buildings=[],caps=[],details=[],windows=[],poles=[],lamps=[],trees=[],trunks=[],rocks=[],grassBanks=[],signs=[],beams=[];
 const groundY=jungle?-22:-8;
 const ground=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.MeshStandardMaterial({color:jungle?0x244d30:bristol?0x444743:0x232b39,map:jungle?grass:concrete,roughness:.92}));ground.rotation.x=-PI/2;ground.position.y=groundY;scene.add(ground);
 const facade=facadeTexture(0),leafMap=surfaceTexture('green');if(!bristol){facade.wrapT=T.RepeatWrapping;facade.repeat.y=2.6;}
 // Use generated atlas when it has loaded; keep a usable fallback while loading/offline.
 const atlas=new Image();atlas.src='./city-atlas.jpg?v=5';
 atlas.onload=()=>{let w=atlas.naturalWidth/2,h=atlas.naturalHeight/2;for(let [t,x,y] of [[facade,tokyo?0:hk?1:0,bristol?1:0],[leafMap,1,1]]){let c=document.createElement('canvas');c.width=c.height=512;let g=c.getContext('2d');g.drawImage(atlas,x*w+2,y*h+2,w-4,h-4,0,0,512,512);t.image=c;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;}};
 const fm=new T.MeshStandardMaterial({map:facade,color:0xe5e2d9,roughness:.82,emissive:night?0x282835:0x000000,emissiveMap:night?facade:null,emissiveIntensity:night?.8:0,side:T.DoubleSide});
 const roofMat=mat(bristol?0x4b4543:0x273747),detailMat=mat(bristol?0xc3b8a3:0x5a6873),lampMat=new T.MeshBasicMaterial({color:0xffd99a,toneMapped:false});
 const palettes=bristol?[0xd2c2a8,0xbcae95,0xded4b9,0xc2ad91]:hk?[0x9bada2,0xbdb3a0,0xabb4c9,0xc59c8e]:[0xa7bed6,0x8b94a6,0x7c9dac,0xc3c8d3];
 function item(p,s,rot=0,c){return {p,s,rot,c}}
 function clear(p,extent=13){return !P.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<extent);}
 function adjacent(s,side,d,y){return pos(s,side*d,y)}
 // Track-side terrain hugs the road in jungle and street-level neighbourhoods.
 const strips=[];
 for(let side of [-1,1]){
  let v=[],uv=[],ix=[];const step=6,bands=[half+1.65,17,35,72,120];
  for(let i=0;i<P.length;i+=step){const ss=i/(P.length-1)*length;for(let j=0;j<bands.length;j++){
   let offset=bands[j],p=pos(ss,side*offset,0),rise=j===0?-.12:jungle?(j===1?2:j===2?10:j===3?26:35)*(.35+.65*Math.sin(ss*.016)**2):j===1?-1.0:j===2?-3:Math.max(groundY-p.y,-12);
   p.y+=rise;v.push(p.x,p.y,p.z);uv.push(p.x/9,p.z/9);
   if(i+step<P.length&&j<bands.length-1){let k=i/step*bands.length+j;ix.push(k,k+1,k+bands.length,k+1,k+1+bands.length,k+bands.length)}
  }}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();let m=mat(jungle?0x6b9b59:bristol?0x827c68:0x646b76);m.map=jungle?grass:concrete;scene.add(new T.Mesh(g,m));
 }
 if(jungle){
  // Dense layered vegetation, rocks, palms and distant ridges.
  for(let i=0;i<850;i++){let ss=rnd()*length,side=rnd()>.5?1:-1,off=half+3.5+rnd()*67,p=adjacent(ss,side,off,0);if(!clear(p,half+2.8))continue;
   let h=7+rnd()*24,base=p.y+(off<17?.3:off<35?3:9),c=[0x245c3a,0x316d43,0x477b3a,0x20794c,0x558f42][i%5];
   trunks.push(item(new T.Vector3(p.x,base+h*.38,p.z),[.8,h*.8,.8]));
   for(let j=0;j<4;j++){let a=j*PI*.5+rnd();trees.push(item(new T.Vector3(p.x+Math.cos(a)*h*.13,base+h*(.72+j*.07),p.z+Math.sin(a)*h*.13),[h*.42,h*.37,h*.44],a,c));}
   if(i%6===0&&off>half+13)rocks.push(item(new T.Vector3(p.x,base-2,p.z),[8+rnd()*12,8+rnd()*15,8+rnd()*8],rnd()*PI,0x606d59));
  }
  const foliage=new T.MeshStandardMaterial({map:leafMap,color:0xffffff,roughness:1,flatShading:true});instances(new T.IcosahedronGeometry(.5,2),foliage,trees);instances(new T.CylinderGeometry(.22,.42,1,6),mat(0x5c4b35),trunks);instances(new T.IcosahedronGeometry(.5,1),mat(0xffffff),rocks);
  for(let j=0;j<14;j++){let a=j/14*PI*2;scene.add(makeMountain(140+Math.cos(a)*680,Math.sin(a)*680,j+72,460+rnd()*250,130+rnd()*210));}
  // Waterfall on a rock face above the gorge, with translucent moving-water ribbons.
  for(let q of [.26,.66]){let ss=length*q,a=frame(ss),side=q<.5?1:-1;let center=pos(ss,side*26,15);let cliff=new T.Mesh(new T.IcosahedronGeometry(1,2),mat(0x59665b));cliff.position.copy(center);cliff.scale.set(13,31,13);scene.add(cliff);for(let j=0;j<9;j++){let r=new T.Mesh(new T.PlaneGeometry(1.5+j*.12,36),new T.MeshBasicMaterial({color:j%2?0xd7f5f5:0x9fdddd,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}));r.position.copy(pos(ss+(j-4)*1.1,side*15.3,16));r.rotation.y=Math.atan2(a.r.x,a.r.z);r.rotation.z=(j-4)*.022;scene.add(r)}}
 }else{
  // Each city's silhouette and street wall differs: Bristol terraces vs dense Kowloon vs Tokyo towers.
  for(let ss=8;ss<length;ss+=bristol?11:hk?15:20){let a=frame(ss),rot=Math.atan2(a.f.x,a.f.z);for(let side of [-1,1]){
   let off=half+(bristol?8:hk?11:15)+rnd()*3,p=pos(ss,side*off,0),w=bristol?8+rnd()*3:hk?12+rnd()*6:15+rnd()*14,d=bristol?8:hk?10+rnd()*6:14+rnd()*14;
   if(!clear(p,half+3.3))continue;let h=bristol?9+rnd()*5:hk?27+rnd()*40:29+rnd()*75,base=bristol||hk?p.y-2:groundY;
   buildings.push(item(new T.Vector3(p.x,base+h/2,p.z),[d,h,w],rot,palettes[(Math.floor(ss/11)+ (side+1))%4]));
   caps.push(item(new T.Vector3(p.x,base+h+.28,p.z),[d+.5,.56,w+.6],rot));
   if(bristol){for(let k=1;k<=3;k++)details.push(item(new T.Vector3(p.x,base+k*h/4,p.z),[d+.16,.17,w+.16],rot));caps.push(item(new T.Vector3(p.x,base+h+.85,p.z),[d*.68,1.5,w*.75],rot));}
   else{caps.push(item(new T.Vector3(p.x,base+h+1.4,p.z),[d*.44,2.8,w*.35],rot));if(hk)for(let k=1;k<5;k++)details.push(item(new T.Vector3(p.x,base+k*h/5,p.z),[d+.5,.33,w+.5],rot));}
   if((Math.floor(ss/15)%3===0)||bristol){let b=pos(ss,side*(half+2.5),3.8);poles.push(item(b,[.14,7.6,.14],rot));lamps.push(item(pos(ss,side*(half+1.1),7.5),[1.9,.18,.45],rot));}
  }}
  // Distant towers supply a fully three-dimensional skyline.
  if(!bristol)for(let i=0;i<135;i++){let ss=rnd()*length,side=rnd()>.5?1:-1,p=pos(ss,side*(35+rnd()*120),0);if(!clear(p,24))continue;let h=32+rnd()*(hk?100:130),w=16+rnd()*20;buildings.push(item(new T.Vector3(p.x,groundY+h/2,p.z),[w,h,w*.8],rnd()*PI*.5,palettes[i%4]));caps.push(item(new T.Vector3(p.x,groundY+h+.65,p.z),[w*.8,1.3,w*.6]));}
  instances(box,fm,buildings);instances(box,roofMat,caps);instances(box,detailMat,details);instances(box,mat(0x525f6a),poles);instances(box,lampMat,lamps);
  // Local, original signs inspired by named places; custom glyphs and lightboxes.
  const words=tokyo?['新宿 SHINJUKU','首都高速','出口 EXIT','都心環状','渋谷 SHIBUYA','DUB FM']:hk?['彌敦道 NATHAN RD','九龍 KOWLOON','茶餐廳','音響 DUB','夜市 NIGHT MARKET','旺角 MONG KOK']:['WHITELADIES ROAD','CLIFTON DOWN','BLACKBOY HILL','THE DOWNS','PARK STREET','CLIFTON VILLAGE'];
  const neon=[0xff466b,0x56dfe5,0xffd15a,0x9d8eff,0x47e299];
  function signMat(label,index){let c=document.createElement('canvas');c.width=512;c.height=128;let g=c.getContext('2d');g.fillStyle=bristol?'#20252a':tokyo?'#0b523e':'#21152d';g.fillRect(0,0,512,128);g.strokeStyle=bristol?'#d3c8a4':tokyo?'#edf6ff':'#ffcf8d';g.lineWidth=5;g.strokeRect(5,5,502,118);g.font='bold '+(label.length>17?36:46)+'px sans-serif';g.fillStyle=bristol?'#fff2d1':tokyo?'#e9fff5':['#ff7999','#6dffff','#ffe083','#c2a6ff','#8dffb8'][index%5];g.textAlign='center';g.textBaseline='middle';g.fillText(label,256,64,482);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t,side:T.DoubleSide,toneMapped:false});}
  const sms=words.map(signMat);
  for(let ss=bristol?27:20;ss<length;ss+=bristol?145:hk?25:95){let j=Math.floor(ss/(bristol?145:hk?25:95)),a=frame(ss),rot=Math.atan2(a.f.x,a.f.z),side=j%2?1:-1,width=hk?6.9:tokyo?8.2:5.5,height=hk?2.35:1.45;
   const m=new T.Mesh(new T.PlaneGeometry(width,height),sms[j%sms.length]);m.position.copy(pos(ss,side*(hk?half+1.7:tokyo?2.2:half+2.25),hk?5.8:tokyo?8.2:2.8));m.rotation.y=rot+PI;scene.add(m);
   if(hk){beams.push(item(pos(ss,side*(half+6),6.95),[10,.21,.2],rot));const under=new T.Mesh(box,new T.MeshBasicMaterial({color:neon[j%5],toneMapped:false}));under.position.copy(pos(ss,side*(half+1.7),4.68));under.scale.set(width,.085,.1);under.rotation.y=rot;scene.add(under);}
   if(tokyo){beams.push(item(pos(ss,0,9.2),[2*(half+2),.34,.35],rot));for(let side of [-1,1])beams.push(item(pos(ss,side*(half+2),4.6),[.35,9.2,.35],rot))}
  }instances(box,detailMat,beams);
  if(tokyo){ // stylised tower skyline and red obstruction beacons
   const p=pos(length*.16,65,0);p.y=groundY;for(let i=0;i<12;i++){let t=i/12,r=18*(1-t)+2,section=new T.Mesh(new T.CylinderGeometry(r*.60,r*.7,12,4,1,true),new T.MeshBasicMaterial({color:i%2?0xff5b49:0xe7e1ce,wireframe:true}));section.position.copy(p);section.position.y+=6+i*12;scene.add(section)}let beacon=new T.Mesh(new T.SphereGeometry(2,7,5),new T.MeshBasicMaterial({color:0xff3333,toneMapped:false}));beacon.position.copy(p);beacon.position.y+=147;scene.add(beacon);}
  if(bristol){ // Clifton-inspired stone bridge portal and suspension wires, original geometry.
   const start=length*.53,end=start+86;const stone=mat(0xbab29d),wire=mat(0x575b63);
   for(let ss of [start,end]){const a=frame(ss),rot=Math.atan2(a.f.x,a.f.z);for(let side of [-1,1]){let tower=new T.Mesh(box,stone);tower.position.copy(pos(ss,side*(half+2.2),10));tower.scale.set(3.8,20,5);tower.rotation.y=rot;scene.add(tower)}let top=new T.Mesh(box,stone);top.position.copy(pos(ss,0,18));top.scale.set(2*(half+3),3.3,5);top.rotation.y=rot;scene.add(top)}
   for(let side of [-1,1]){let ps=[];for(let i=0;i<=20;i++){let u=i/20;ps.push(pos(start+u*(end-start),side*(half+1.7),4+13*(2*u-1)**2));if(i%2===0){let p=ps.at(-1),base=pos(start+u*(end-start),side*(half+1.7),.8),m=new T.Mesh(new T.CylinderGeometry(.045,.045,p.y-base.y,5),wire);m.position.copy(p).lerp(base,.5);scene.add(m)}}scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ps),40,.13,6,false),wire))}
  }
 }
}
