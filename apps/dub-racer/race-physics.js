// Pure state machines for the arcade simulation. All units: seconds, metres, m/s.
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
export function newDrift(){return {phase:'grip',amount:0,dir:0,timer:0,neutral:0,lift:0,prevAccel:false,prevBrake:false}}
export function advanceDrift(d,dt,{speed,steer,acc,brake}){
 const magnitude=Math.abs(steer),direction=Math.sign(steer);
 const brakeTap=brake&&!d.prevBrake, gasTap=acc&&!d.prevAccel;
 if(d.prevAccel&&!acc&&speed>20)d.lift=.62;
 const liftTap=gasTap&&d.lift>0;
 d.lift=Math.max(0,d.lift-dt);d.prevAccel=acc;d.prevBrake=brake;
 if(d.phase==='grip'){
  if(speed>23&&magnitude>.44&&(acc||brakeTap||liftTap)){
   d.phase='slide';d.dir=direction;d.timer=0;d.neutral=0;d.lift=0;
  }
 }else if(d.phase==='slide'){
  d.timer+=dt;
  if(d.timer>=1.35||magnitude<.18||direction!==d.dir||speed<14){
   d.phase='recover';d.timer=0;d.neutral=0;
  }
 }else if(d.phase==='recover'){
  d.timer+=dt;
  d.neutral=magnitude<.19?d.neutral+dt:0;
  if(d.timer>.62&&d.amount<.04&&(d.neutral>.18||((brakeTap||liftTap)&&speed>23&&magnitude>.44))){
   d.phase='grip';d.timer=0;d.dir=0;
  }
 }
 const target=d.phase==='slide'?1:0;
 d.amount+= (target-d.amount)*(1-Math.exp(-dt*(target?7:8)));
 if(d.amount<.006&&target===0)d.amount=0;
 return d;
}
export function gridPosition(i){return {s:7+Math.floor(i/2)*7,lane:i%2?2.7:-2.7,speed:0,target:81+i*1.35,accel:18.8+i*.45}}
export function rivalSpeedTarget(r,playerS,curvature,lapLength){
 const bend=cap(Math.abs(curvature)*75,0,1);
 const gap=playerS-r.s;
 const paceCorrection=cap(gap/90,-2.2,3.6);
 const variation=Math.sin(r.s*.013+r.target)*1.25;
 return cap(r.target-bend*(9.2+(r.target-81)*.75)+paceCorrection+variation,59,89);
}
export function advanceRival(r,dt,playerS,curvature,lapLength){
 const target=rivalSpeedTarget(r,playerS,curvature,lapLength);
 const acceleration=r.speed<target?r.accel*(1-r.speed/(target+12)):-24;
 const next=r.speed+acceleration*dt;
 r.speed=cap(r.speed<target?Math.min(next,target):Math.max(next,target),0,89);
 r.s+=r.speed*dt;return r;
}
export function finishMotion(elapsed,dt,speed){const t=Math.min(3.6,elapsed+dt);return {elapsed:t,speed:Math.max(0,speed-dt*(12+5*t)),done:t>=3.6}}
