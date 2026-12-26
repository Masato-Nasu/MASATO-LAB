import assert from 'node:assert/strict';
import * as T from './three.module.min.js';
import {COURSES} from './courses.js';
import {advanceHandling,newDrift,advanceDrift,classicTarget,cornerTarget,cornerLoad,newSteering,advanceSteering} from './race-physics.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
for(const [key,map] of Object.entries(COURSES)){
 const q=new T.CatmullRomCurve3(map.points.map(p=>new T.Vector3(...p)),true,'centripetal');q.arcLengthDivisions=4000;q.updateArcLengths();const length=q.getLength(),N=1200;
 const tang=[];for(let i=0;i<=N;i++)tang.push(q.getTangentAt(i/N%1));
 function f(s){let z=((s%length+length)%length)/length*N,i=Math.floor(z);return tang[i].clone().lerp(tang[i+1],z-i).normalize();}
 function curvature(s){const a=f(s),b=f(s+11);return wrap(Math.atan2(b.x,b.z)-Math.atan2(a.x,a.z))/11}
 const lapTimes=[];
 for(const strategy of ["grip","drift","full-grip"]){
 const drifting=strategy==="drift";
 const car={s:0,lane:0,speed:0,head:0,yaw:0,vx:0,wall:false,driftDir:0},d=newDrift(),st=newSteering();let t=0,hits=0,slide=0,lift=0;const dt=.014;
 while(car.s<length&&t<200){
  const c=curvature(car.s),v=car.speed;
  let target=84;for(let offset=0;offset<=110;offset+=10){let curve=Math.abs(curvature(car.s+offset));const turnSpeed=Math.sqrt((drifting?78:23)/Math.max(.0001,curve));target=Math.min(target,Math.sqrt(turnSpeed*turnSpeed+2*22*offset))}
  let bend=curvature(car.s+Math.min(12,v*.2));
  if(strategy==="full-grip")target=84;
  let lo=-1,hi=1;const goal=-.8*car.lane-.15*car.vx;
  for(let k=0;k<16;k++){const m=(lo+hi)/2;if(cornerTarget(v,c,car.lane,m,d.amount)<goal)lo=m;else hi=m}
  let steer=(lo+hi)/2,acc=v<target-1,brake=v>target+3;
  // Start an actual lift/reapply action in a high-speed turning section.
  if(drifting&&d.phase==='grip'&&v>27&&Math.abs(bend)>.008&&Math.abs(steer)>.4&&d.accelTime>.12&&!brake&&lift===0)lift=.14;
  if(lift>0){acc=false;brake=false;lift=Math.max(0,lift-dt)}else if(d.liftArmed&&d.liftTime>.055&&d.liftTime<.3){acc=true;brake=false}
  const intent=steer;steer=advanceSteering(st,dt,intent,v);if(drifting)advanceDrift(d,dt,{speed:v,steer,intent,acc,brake});car.driftDir=d.dir;if(d.amount>.17)slide+=dt;
  let a=acc?20.5*(1-v/104):-3.9-v*.017;if(brake)a-=d.amount>.2?15:32;a-=f(car.s).y*4.8;car.speed=clamp(v+a*dt,0,84);
  advanceHandling(car,dt,{curve:c,steer,drift:d.amount,halfWidth:map.half});if(car.wall)hits++;t+=dt;
 }
 assert.ok(car.s>=length, key+' did not complete lap');lapTimes.push(t);if(drifting)assert.ok(slide>0);else assert.equal(slide,0);
 // Full-throttle grip can scrub speed before reaching the wall.
 console.log(key,strategy,'lap',car.s>=length,t.toFixed(1),'wall frames',hits,'drift seconds',slide.toFixed(1))
 }
 assert.ok(lapTimes[1]<lapTimes[0]&&lapTimes[1]<lapTimes[2],key+' drift should offer a faster strategy');
}
