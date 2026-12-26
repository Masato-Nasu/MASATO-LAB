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

// A high-speed 83-m-radius corner is not passable at full grip pace;
// driver-controlled drift can hold it at speed, and slow grip remains valid.
const {advanceHandling,turnRate,countdownAt,newSteering,shapeSteering,advanceSteering,newPedal,recordPedal,consumePedal}=await import('./race-physics.js');
const bend=-.012;
function corner(speed,steer,drift,curve=bend,seconds=2,feedback=false){
 const c={speed,s:0,lane:0,head:0,yaw:0,vx:0,wall:false,driftDir:Math.sign(steer)};let hits=0;const st=newSteering();
 for(let i=0;i<Math.round(seconds/.01);i++){const cmd=feedback?Math.max(-1,Math.min(1,(-curve*c.speed-3.3*c.head-.21*c.lane)/Math.max(.1,turnRate(c.speed,1,drift)))):steer;advanceHandling(c,.01,{curve,steer:advanceSteering(st,.01,cmd,c.speed),drift,halfWidth:7.2});if(c.wall)hits++}
 return {...c,hits};
}
const grip=corner(75,1,0),fast=corner(75,1,1,bend,2,true),slow=corner(45,1,0,bend,2,true);
assert.ok(grip.hits>0&&grip.speed<45);assert.equal(fast.hits,0);assert.equal(fast.speed,75);assert.equal(slow.hits,0);assert.equal(slow.speed,45);
assert.ok(corner(75,0,0,bend,3).hits>0);assert.equal(corner(75,0,0,0,3).speed,75);
const reverse=corner(75,-1,1,.012,2,true);assert.equal(reverse.hits,0);
assert.equal(countdownAt(3).number,3);assert.equal(countdownAt(2).lights,2);assert.equal(countdownAt(1).lights,3);assert.equal(countdownAt(0).go,true);
console.log('PASS: high-speed grip wall contact, drift speed advantage, slow grip, straight and reverse corner, starting signal');

// Real-device jitter, sudden full steering, and sub-frame throttle tap.
const st=newSteering();
for(let i=0;i<500;i++)assert.equal(advanceSteering(st,.01,shapeSteering(Math.sin(i)*.08,.10),75),0);
let prior=0;for(let i=0;i<50;i++){let current=advanceSteering(st,.01,1,75);assert.ok(current-prior<.105);prior=current}
assert.ok(st.value>.95);for(let i=0;i<50;i++)advanceSteering(st,.01,0,75);assert.equal(st.value,0);
let steady={speed:75,s:0,lane:0,head:.045,yaw:0,wall:false,driftDir:0,yawRate:0};for(let i=0;i<120;i++)advanceHandling(steady,.01,{curve:0,steer:0,drift:0,halfWidth:7.2});assert.ok(Math.abs(steady.head)<.003&&Math.abs(steady.lane)<1.1&&!steady.wall);
const p=newPedal();recordPedal(p,true,100);recordPedal(p,false,500);recordPedal(p,true,525);assert.equal(consumePedal(p,540),true);assert.equal(consumePedal(p,541),false);
const instant=newDrift();advanceDrift(instant,.014,{speed:60,steer:.18,intent:.7,acc:true,brake:false,liftTap:true});assert.equal(instant.phase,'slide');assert.ok(instant.amount>.30);
const edge=newDrift();advanceDrift(edge,.014,{speed:60,steer:0,intent:0,acc:true,brake:false,liftTap:true});assert.equal(edge.phase,'grip');advanceDrift(edge,.014,{speed:60,steer:.05,intent:.5,acc:true,brake:false});assert.equal(edge.phase,'slide');assert.ok(edge.amount>.30);
console.log('PASS: dead zone, steering ramp, stable neutral, 25 ms pedal tap, immediate drift entry and buffered intent');
// Five-degree steering must give a useful response within 140ms, yet not snap.
const responsive=newSteering();let responseCar={speed:65,s:0,lane:0,head:0,yaw:0,wall:false,driftDir:0};
for(let i=0;i<10;i++)advanceHandling(responseCar,.014,{curve:0,steer:advanceSteering(responsive,.014,shapeSteering(5/20,.9/20),65),drift:0,halfWidth:7.2});
assert.ok(responsive.value>.16&&responsive.value<.21);assert.ok(responseCar.yaw<-.010&&!responseCar.wall);
console.log('PASS: 5-degree response in 140ms with bounded yaw');

// Linear gains and course-independent, sustained steering rate.
let last=0;for(let a=.9;a<=20;a+=.1){const x=shapeSteering(a/20,.9/20);assert.ok(x>=last-1e-10&&x-last<.007);last=x}
for(const dir of [-1,1])for(const h of [-.3,0,.3]){
 const c={speed:65,s:0,lane:0,head:h,yaw:0,wall:false,driftDir:0,yawRate:0};
 const u=dir*.23;for(let i=0;i<35;i++)advanceHandling(c,.01,{curve:0,steer:u,drift:0,halfWidth:100});
 assert.ok(Math.abs(c.yawRate-turnRate(65,u,0))<.001)
}
console.log('PASS: continuous near-linear gain and fixed yaw rate independent of road-relative heading');

// Ignore tiny neutral bias/noise and follow only shallow road curvature.
// Large curves must still require steering; no lane-centering autopilot.
for(const curve of [0,.0008,-.0008,.0012,-.0012,.002,-.002]){
 const c={speed:75,s:0,lane:.6,head:.01,yaw:0,wall:false,driftDir:0,yawRate:0},steering=newSteering();
 let peak=0;for(let i=0;i<1000;i++){
  const tilt=.52+.31*Math.sin(i*.73);
  const cmd=shapeSteering(tilt/20,.9/20);
  advanceHandling(c,.01,{curve,steer:advanceSteering(steering,.01,cmd,75),drift:0,halfWidth:7.2});peak=Math.max(peak,Math.abs(c.lane-.6));
 }
 console.log('near straight',curve,'lane deviation',peak.toFixed(3));
 assert.ok(!c.wall&&peak<.65&&Math.abs(c.head)<.005)
}
for(const drift of [0,1])for(const speed of [35,55,75]){
 const c={speed,s:0,lane:0,head:0,yaw:0,wall:false,driftDir:1,yawRate:0},st=newSteering();
 let last=0,peak=0;for(let i=0;i<60;i++){
  advanceHandling(c,.01,{curve:-.012,steer:advanceSteering(st,.01,1,speed),drift,halfWidth:100});
  peak=Math.max(peak,Math.abs(c.yawRate));assert.ok(Math.abs(c.yawRate-last)<=.056);last=c.yawRate
 }
 assert.ok(peak<=(drift?1.09:.85)+1e-9)
}
assert.ok(turnRate(75,1,0)<.5&&turnRate(75,1,1)>.9);
console.log('PASS: straight-line stability with neutral noise, bounded corner response, drift turning advantage');
