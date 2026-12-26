// Pure state machines for the arcade simulation. All units: seconds, metres, m/s.
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
// A lift-and-reapply gesture is required; steady acceleration never initiates a drift.
// No slide duration limit. Grip returns progressively as the driver unwinds/countersteers.
export function newDrift(){return {phase:'grip',amount:0,dir:0,liftTime:0,liftArmed:false,prevAccel:false,accelTime:0}}
export function advanceDrift(d,dt,{speed,steer,acc,brake}){
 const magnitude=Math.abs(steer),direction=Math.sign(steer);
 const reapplied=acc&&!d.prevAccel;
 if(d.prevAccel&&!acc){d.liftArmed=d.accelTime>.10&&speed>23;d.liftTime=0}
 if(!acc&&d.liftArmed){d.liftTime+=dt;if(d.liftTime>.95||brake)d.liftArmed=false}
 if(reapplied){
  if(d.liftArmed&&d.liftTime>=.055&&d.liftTime<=.95&&speed>23&&magnitude>.36&&!brake){
   d.phase='slide';d.dir=direction;
  }
  d.liftArmed=false;
 }
 d.accelTime=acc?d.accelTime+dt:0;d.prevAccel=acc;
 let target=0;
 if(d.phase==='slide'){
  if(speed<12||direction!==d.dir||magnitude<.12)d.phase='grip';
  else target=cap((magnitude-.12)/.55,0,1)*cap((speed-12)/15,0,1);
 }
 d.amount+=(target-d.amount)*(1-Math.exp(-dt*(target>d.amount?6:4.2)));
 if(d.amount<.006&&target===0){d.amount=0;if(d.phase==='grip')d.dir=0}
 return d;
}
// Conservative yaw-aware projected bounds of the actual 2.236 x 4.5 m mesh.
// Small margins cover curvature and mesh details. Operating in track coordinates also
// handles the start/finish seam; the step size is limited by the caller.
export function footprint(yaw=0){
 const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
 return {x:1.118*c+2.25*s+.13,z:2.25*c+1.118*s+.16};
}
export function wrappedGap(a,b,length){return ((b-a+length/2)%length+length)%length-length/2}
export function overlap(a,b,length){
 const A=footprint(a.yaw),B=footprint(b.yaw),dx=b.lane-a.lane,dz=wrappedGap(a.s,b.s,length);
 return {x:A.x+B.x-Math.abs(dx),z:A.z+B.z-Math.abs(dz),dx,dz};
}
export function resolveTraffic(cars,length,halfWidth){
 const clampLane=c=>{const limit=halfWidth-footprint(c.yaw).x;c.lane=cap(c.lane,-limit,limit)};
 for(const c of cars){c.hit=false;clampLane(c)}
 for(let pass=0;pass<24;pass++){
  let found=false;
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
   const a=cars[i],b=cars[j],o=overlap(a,b,length);
   if(o.x<=.0001||o.z<=.0001)continue;
   found=true;a.hit=b.hit=true;
   if(pass<4&&o.x<o.z&&(Math.abs(o.dx)>.8||Math.abs(o.dz)<.8)){
    const sign=o.dx>=0?1:-1,need=o.x+.035;
    const al=halfWidth-footprint(a.yaw).x,bl=halfWidth-footprint(b.yaw).x;
    const roomA=al+sign*a.lane,roomB=bl-sign*b.lane;
    if(roomA+roomB>=need){
     const da=cap(need/2,Math.max(0,need-roomB),roomA);
     a.lane-=sign*da;b.lane+=sign*(need-da);
     if(Number.isFinite(a.vx)&&a.vx*sign>0)a.vx=0;
     if(Number.isFinite(b.vx)&&b.vx*sign<0)b.vx=0;
     continue;
    }
   }
   // Rear-end contact: the trailing car loses its excess closing speed and
   // is displaced behind the leader, not allowed to pass through it.
   const trailing=o.dz>=0?a:b,leading=o.dz>=0?b:a;
   trailing.s-=o.z+.035;
   if(trailing.speed>leading.speed)trailing.speed=Math.max(0,leading.speed-.6);
  }
  if(!found)break;
 }
 return cars;
}
export function gridPosition(i){return {s:7+Math.floor(i/2)*7,lane:i%2?2.7:-2.7,speed:0,target:81+i*1.35,accel:18.8+i*.45}}
// Arcade driver chooses heading; the road does NOT automatically rotate the car.
// Drift provides a larger usable turning envelope at speed (not a real-world tire model).
export function turnRate(speed,steer,drift){
 const v=Math.max(0,speed),d=cap(drift,0,1);
 const lateralAccel=28+85*d;
 const maxCurvature=.031+.017*d;
 const rate=Math.min(v*maxCurvature,lateralAccel/Math.max(1,v),1.65);
 return cap(steer,-1,1)*rate;
}
export function advanceHandling(car,dt,{curve,steer,drift,halfWidth}){
 const speed=car.speed,oldHead=car.head,driver=turnRate(speed,steer,drift);
 // Frenet frame: positive heading points right; the curve sign is track yaw.
 const factor=cap(1+curve*car.lane,.65,1.35);
 const ds=Math.max(0,speed*Math.cos(oldHead+driver*dt*.5)*dt/factor);
 const heading=cap(oldHead+driver*dt+curve*ds,-1.25,1.25);
 const mid=(oldHead+heading)*.5;
 car.s+=ds;car.lane+=speed*Math.sin(mid)*dt;
 car.head=heading;car.vx=speed*Math.sin(heading);
 car.yaw=-heading-(car.driftDir||0)*drift*.48;
 // A guardrail costs real speed; holding the throttle against it won't be fast.
 const bound=halfWidth-footprint(car.yaw).x;
 const side=Math.sign(car.lane);
 const hit=Math.abs(car.lane)>bound;
 if(hit){
  const outward=Math.max(0,car.vx*side);
  car.lane=side*bound;
  if(!car.wall)car.speed*=cap(.78-outward*.007,.43,.78);
  car.speed=Math.max(0,car.speed-(24+outward*.65)*dt);
  if(car.head*side>0)car.head*=Math.exp(-dt*8);
  car.vx=car.speed*Math.sin(car.head);car.yaw=-car.head-(car.driftDir||0)*drift*.48;
 }
 car.wall=hit;
 return car;
}
export function countdownAt(remaining){
 const n=Math.max(0,Math.ceil(remaining));
 return {number:n,lights:n===0?3:4-Math.min(3,n),go:n===0};
}
export function rivalSpeedTarget(r,playerS,curvature,lapLength){
 const curve=Math.max(.0001,Math.abs(curvature));
 const gap=playerS-r.s;
 const paceCorrection=cap(gap/110,-1.8,2.2);
 const variation=Math.sin(r.s*.013+r.target)*.75;
 const corner=Math.sqrt((48+(r.target-81)*1.55)/curve);
 return cap(Math.min(r.target+paceCorrection+variation,corner+1.5),25,86);
}
export function advanceRival(r,dt,playerS,curvature,lapLength){
 const target=rivalSpeedTarget(r,playerS,curvature,lapLength);
 const acceleration=r.speed<target?r.accel*(1-r.speed/(target+12)):-38;
 const next=r.speed+acceleration*dt;
 r.speed=cap(r.speed<target?Math.min(next,target):Math.max(next,target),0,89);
 r.s+=r.speed*dt;return r;
}
export function finishMotion(elapsed,dt,speed){const t=Math.min(3.6,elapsed+dt);return {elapsed:t,speed:Math.max(0,speed-dt*(12+5*t)),done:t>=3.6}}
