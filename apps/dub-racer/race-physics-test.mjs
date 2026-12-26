import assert from 'node:assert/strict';
import {newDrift,advanceDrift,gridPosition,advanceRival,finishMotion,resolveTraffic,overlap,footprint} from './race-physics.js';
const d=newDrift();
const drive=(t,steer,acc=true,speed=55,brake=false)=>{for(let n=0;n<Math.ceil(t/.01);n++)advanceDrift(d,.01,{speed,steer,acc,brake})};
drive(10,.9);assert.equal(d.phase,'grip');assert.equal(d.amount,0);
drive(.12,.9,false);drive(.5,.9);assert.equal(d.phase,'slide');assert.ok(d.amount>.9);
drive(8,.9);assert.equal(d.phase,'slide');assert.ok(d.amount>.95);
drive(.8,0);assert.equal(d.phase,'grip');assert.ok(d.amount<.04);
drive(5,-.9);assert.equal(d.phase,'grip');assert.equal(d.amount,0);
drive(.12,-.9,false);drive(.5,-.9);assert.equal(d.dir,-1);assert.equal(d.phase,'slide');
drive(.9,1);assert.equal(d.phase,'grip');assert.ok(d.amount<.04);
drive(.1,1,false);drive(1.1,1,false);drive(.5,1);assert.equal(d.phase,'grip');
const length=1000,half=7.2;
const car=(s,lane,speed,yaw=0)=>({s,lane,speed,yaw,vx:0});
function separated(cars){for(let i=0;i<cars.length;i++){assert.ok(Math.abs(cars[i].lane)+footprint(cars[i].yaw).x<=half+1e-6);for(let j=i+1;j<cars.length;j++){const o=overlap(cars[i],cars[j],length);assert.ok(o.x<=.00011||o.z<=.00011,JSON.stringify({i,j,o,cars}))}}}
let cars=[car(10,0,80),car(13,0,45)];resolveTraffic(cars,length,half);separated(cars);assert.ok(cars[0].speed<45);
cars=[car(10,0,50,.7),car(10,2,50,-.2)];resolveTraffic(cars,length,half);separated(cars);
cars=[car(999,0,80),car(1,0,55)];resolveTraffic(cars,length,half);separated(cars);assert.ok(cars[0].speed<55);
cars=Array.from({length:6},(_,i)=>car(100+i*.1,6,80-i*4,i===0?.7:0));resolveTraffic(cars,length,half);separated(cars);
cars=[car(10,0,84,.65),car(38,0,20),car(40,3,35),car(60,-2,30),car(65,5,32),car(70,-5,40)];
for(let i=0;i<1000;i++){for(const c of cars)c.s+=c.speed*.014;resolveTraffic(cars,length,half);separated(cars)}
let r=gridPosition(4);for(let i=0;i<1200;i++)advanceRival(r,.016,0,0,2000);assert.ok(r.speed>75&&r.speed<89);
let f={elapsed:0,speed:80,done:false};while(!f.done)f=finishMotion(f.elapsed,.016,f.speed);assert.equal(f.elapsed,3.6);assert.ok(f.speed<10);
console.log('PASS: no auto-drift, lift/reapply, no timeout, steering release, rear/side/seam/6-car collision, 1000 substeps, AI pace, finish');


// Compare both historical grip formulas on identical courses/inputs without
// guardrail contact. The only deliberate changes are collision bounds and
// the already-tested current drift state.
const {advanceHandling,classicTarget,countdownAt,newSteering,shapeSteering,advanceSteering,newPedal,recordPedal,consumePedal}=await import('./race-physics.js');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
for(const original of [false,true])for(const speed of [10,35,75])for(const curve of [0,-.002,.009])for(const dir of [-.3,0,.3]){
 let lane=.5,velocity=.1,yaw=.03,s=0;
 const c={speed,lane,vx:velocity,yaw,s,wall:false};const dt=.014;
 for(let i=0;i<100;i++){
  const centrifugal=original?clamp(curve*speed*speed*.43,-12,12):clamp(curve*speed*speed*.16,-5,5);
  const desire=original?dir*(3+speed*.235)+centrifugal:clamp(dir*(1.8+speed*.085)+centrifugal*.65-lane*.32,-5.7,5.7);
  velocity+=(desire-velocity)*(1-Math.exp(-dt*(original?8:7)));lane+=velocity*dt;
  const targetYaw=original?-dir*.13-clamp(velocity/80,-.12,.12):-dir*.14-clamp(velocity/65,-.1,.1);
  yaw+=(targetYaw-yaw)*(1-Math.exp(-dt*(original?7:9)));s+=speed*dt;
  advanceHandling(c,dt,{curve,steer:dir,drift:0,halfWidth:100,original});
  assert.ok(Math.abs(c.lane-lane)<1e-10&&Math.abs(c.vx-velocity)<1e-10&&Math.abs(c.yaw-yaw)<1e-10&&Math.abs(c.s-s)<1e-8);
 }
}
for(const original of [false,true]){
 const c={speed:75,lane:0,s:0,vx:0,yaw:0,wall:false};
 for(let i=0;i<1000;i++)advanceHandling(c,.014,{curve:0,steer:0,drift:0,halfWidth:7.2,original});
 assert.equal(c.lane,0);assert.equal(c.vx,0);assert.equal(c.yaw,0);assert.ok(!c.wall);
}
const st=newSteering();for(const x of [-1,-.2,0,.02,.2,1])assert.equal(advanceSteering(st,.014,shapeSteering(x)),x);
assert.equal(countdownAt(3).number,3);assert.equal(countdownAt(0).go,true);
const p=newPedal();recordPedal(p,true,100);recordPedal(p,false,500);recordPedal(p,true,525);assert.equal(consumePedal(p,540),true);assert.equal(consumePedal(p,541),false);
console.log('PASS: V1/V2 exact grip equations (5,400 steps), straight neutral, direct steering, countdown and fast pedal tap');
