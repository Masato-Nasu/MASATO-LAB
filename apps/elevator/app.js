import {fresh,selectFloor,startWalk,tick,duration,ease} from './state.js';
import {createCabin} from './cabins.js';
import {attachMaterials} from './world.js';
import {sound} from './audio.js';

const room=document.querySelector('#room'), world=document.querySelector('#world'), forward=document.querySelector('#forward');
const key='masato-elevator-world-1';
let s=fresh(crypto.getRandomValues(new Uint32Array(1))[0]);
try{
  const p=JSON.parse(localStorage.getItem(key));
  if(p?.version===1 && ['idle','ride','opening','wait','walk','closing'].includes(p.phase) && Number.isFinite(p.t) && Number.isFinite(p.seed)) s=p;
}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
let current, next, focal=0, last=0, lastSave=0;
function cabin(seed){
  const c=createCabin(seed);
  world.append(c.element);
  c.surface=attachMaterials(c,seed);
  c.seed=seed;
  return c;
}
function release(c){c.surface.dispose();c.element.remove()}
function interiors(){
  if(current?.seed!==s.seed || (s.phase==='closing' && next)){
    if(current)release(current);
    current=next?.seed===s.seed?next:cabin(s.seed);
    if(current===next)next=null;
    current.element.style.transform='translateZ(0px)';
  }
  if(s.next!==null && !next){
    next=cabin(s.next);
    next.element.inert=true;
    next.element.style.transform='translateZ(-'+distance()+'px)';
  }
  current.element.inert=s.phase!=='idle';
}
function distance(){return (current.depth+next.depth)/2+3}
function resize(){
  focal=Math.max(105,Math.min(innerWidth*.59,innerHeight*.55));
  room.style.setProperty('--lens',focal+'px');
}
function render(){
  interiors();
  const p=Math.min(1,s.t/duration(s)), q=ease(p);
  const open=s.phase==='opening'?q:['wait','walk'].includes(s.phase)?1:0;
  current.setDoors(open,s.phase==='closing'?1-q:0);
  current.setDisplay(s.floor,s.phase==='ride'?s.target:null);
  let z=current.depth*.34, bob=0, yaw=s.yaw, pitch=s.pitch;
  if(next){
    next.setDoors(0,1);next.setDisplay(s.target,null);
    if(s.phase==='walk'){
      z+=( -distance()+next.depth*.34-z)*q;
      yaw=s.walkYaw*(1-q);pitch=s.walkPitch*(1-q);
      bob=Math.sin(p*Math.PI*6)*Math.sin(p*Math.PI)*1.6;
    }
  }
  if(s.phase==='ride') bob=(Math.exp(-p*11)*Math.sin(p*16)-Math.exp(-(1-p)*11)*Math.sin((1-p)*16))*2.3;
  world.style.transform='rotateX('+pitch+'rad) rotateY('+yaw+'rad) translate3d(0,'+bob+'px,'+(-z)+'px)';
  forward.hidden=s.phase!=='wait';
  current.surface.update(performance.now()/1000,yaw,pitch,open);
  if(next)next.surface.update(performance.now()/1000,yaw,pitch,0);
}
function changed(prev){
  if(s.phase==='opening' && prev==='ride')sound.chime();
  sound.set(s.seed,s.phase);save();
}
function walk(){if(startWalk(s)){changed('wait');render()}}
let pointer=null, skip=false;
room.addEventListener('pointerdown',e=>{
  sound.unlock();sound.set(s.seed,s.phase);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:s.yaw,pitch:s.pitch};skip=false;
});
room.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id||s.phase==='walk')return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(!skip && Math.hypot(dx,dy)<6)return;
  skip=true;
  s.yaw=pointer.yaw-dx/focal;
  s.pitch=Math.max(-1.1,Math.min(1.1,pointer.pitch+dy/focal));render();
});
window.addEventListener('pointerup',()=>{pointer=null;save()});
window.addEventListener('pointercancel',()=>{pointer=null;skip=true});
room.addEventListener('click',e=>{
  if(skip)return;
  const b=e.target.closest('[data-floor]');
  if(s.phase==='wait'){walk();return}
  if(b && selectFloor(s,Number(b.dataset.floor))){sound.click();changed('idle');render()}
});
forward.onclick=()=>{sound.unlock();walk()};
window.addEventListener('keydown',e=>{
  if(['ArrowUp','w','W','Enter',' '].includes(e.key) && s.phase==='wait'){e.preventDefault();sound.unlock();walk()}
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key) && s.phase!=='walk'){
    e.preventDefault();s.yaw+=(e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0);
    s.pitch=Math.max(-1.1,Math.min(1.1,s.pitch+(e.key==='ArrowUp'?-.10:e.key==='ArrowDown'?.10:0)));render();save()
  }else if(e.key==='Enter'||e.key===' '){sound.unlock()}
});
function frame(now){
  if(!document.hidden){
    const prev=s.phase;
    tick(s,last?(now-last)/1000:0);
    if(prev!==s.phase)changed(prev);
    if(!['wait','idle'].includes(s.phase)||prev!==s.phase)render();
    if(now-lastSave>250 && !['wait','idle'].includes(s.phase)){save();lastSave=now}
    last=now;
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){save();sound.suspend()}else sound.set(s.seed,s.phase)});
window.addEventListener('pagehide',save);
window.addEventListener('resize',()=>{resize();render()});
resize();render();save();requestAnimationFrame(frame);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
