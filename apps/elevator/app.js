import {createScene} from './photo.js';
import {fresh,restore,selectFloor,startWalk,tick,duration,ease} from './state.js';
import {sound} from './audio.js';

const room=document.querySelector('#room'), world=document.querySelector('#world'), forward=document.querySelector('#forward');
const key='masato-elevator-world-1';
let s=fresh(crypto.getRandomValues(new Uint32Array(1))[0]);
try{
  const p=JSON.parse(localStorage.getItem(key));
  if(p?.version===1 && ['idle','ride','opening','wait','walk','closing'].includes(p.phase) && Number.isFinite(p.t) && Number.isFinite(p.seed)) {
    s=restore(p);
  }
}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
let focal=0,last=0,lastSave=0;
const scene=createScene(room,()=>render());
function resize(){focal=Math.max(130,Math.min(innerWidth,innerHeight)*.7)}
function render(){
  const p=Math.min(1,s.t/duration(s)),q=ease(p);
  const bob=s.phase==='walk'?Math.sin(p*Math.PI*6)*Math.sin(p*Math.PI)*.016:
    s.phase==='ride'?Math.sin(p*Math.PI*2)*Math.exp(-p*6)*.023:0;
  scene(s,q,p,bob);
  forward.hidden=s.phase!=='wait';
}
function changed(prev){
  if(s.phase==='opening' && prev==='ride')sound.chime();
  sound.set(s.seed,s.phase);save();
}
function walk(){if(startWalk(s)){changed('wait');render()}}
let pointer=null, skip=false;
room.addEventListener('pointerdown',e=>{
  sound.unlock();sound.set(s.seed,s.phase);
  skip=false;
  pointer=e.target.closest('.photo-hit') ? null :
    {id:e.pointerId,x:e.clientX,y:e.clientY,yaw:s.yaw,pitch:s.pitch};
});
room.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id||s.phase==='walk')return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  if(!skip && Math.hypot(dx,dy)<6)return;
  skip=true;
  s.yaw=Math.max(-.27,Math.min(.27,pointer.yaw-dx/focal));
  s.pitch=Math.max(-.19,Math.min(.19,pointer.pitch+dy/focal));render();
});
window.addEventListener('pointerup',()=>{pointer=null;save()});
window.addEventListener('pointercancel',()=>{pointer=null;skip=true});
room.addEventListener('click',e=>{
  if(skip)return;
  const b=e.target.closest('[data-floor]');
  if(s.phase==='wait'){walk();return}
  if(e.target.closest('[data-inspect]')){s.focus=true;s.zoom=1;render();save();return}
  if(s.focus && !b){s.focus=false;s.zoom=0;render();save();return}
  if(b && selectFloor(s,Number(b.dataset.floor))){s.focus=false;s.zoom=0;sound.click();changed('idle');render()}
});
forward.onclick=()=>{sound.unlock();walk()};
window.addEventListener('keydown',e=>{
  if(['ArrowUp','w','W','Enter',' '].includes(e.key) && s.phase==='wait'){e.preventDefault();sound.unlock();walk()}
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key) && s.phase!=='walk'){
    e.preventDefault();s.yaw=Math.max(-.27,Math.min(.27,s.yaw+(e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0)));
    s.pitch=Math.max(-.19,Math.min(.19,s.pitch+(e.key==='ArrowUp'?-.10:e.key==='ArrowDown'?.10:0)));render();save()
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
s.yaw=Math.max(-.27,Math.min(.27,s.yaw));s.pitch=Math.max(-.19,Math.min(.19,s.pitch));resize();render();save();requestAnimationFrame(frame);
if('serviceWorker' in navigator){
  const sw=navigator.serviceWorker;
  let controller=sw.controller, reloading=false;
  sw.addEventListener('controllerchange',()=>{
    const next=sw.controller;
    if(controller && next && next!==controller && !reloading){
      reloading=true;save();location.reload();
    }
    controller=next;
  });
  sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    reg.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)reg.update().catch(()=>{});
    });
  }).catch(()=>{});
}
