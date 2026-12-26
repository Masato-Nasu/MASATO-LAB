// Pure state machines for the arcade simulation. All units: seconds, metres, m/s.
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
// Restore the direct input of V1/V2. The original lateral movement supplies
// the natural response time; no extra steering gate, curve or yaw integrator.
export function newSteering(){return {value:0}}
export function shapeSteering(raw){return cap(raw,-1,1)}
export function advanceSteering(st,dt,target,speed=0){st.value=cap(target,-1,1);return st.value}
// Capture real throttle edges even when a short tap falls between render frames.
export function newPedal(){return {down:false,pressedAt:0,releasedAt:null,eligible:false,queuedAt:null}}
export function recordPedal(p,down,now,enabled=true){
 if(down===p.down)return;
 if(down){
  if(enabled&&p.eligible&&p.releasedAt!==null&&now-p.releasedAt>=18&&now-p.releasedAt<=950)p.queuedAt=now;
  p.pressedAt=now;p.releasedAt=null;p.eligible=false;
 }else{
  p.eligible=enabled&&now-p.pressedAt>=65;p.releasedAt=now;
 }
 p.down=down;
}
export function consumePedal(p,now){
 const tap=p.queuedAt!==null&&now-p.queuedAt<=350;p.queuedAt=null;return tap;
}
export function newDrift(){return {phase:'grip',amount:0,dir:0,liftTime:0,liftArmed:false,prevAccel:false,accelTime:0,requestTime:0}}
export function advanceDrift(d,dt,{speed,steer,intent=steer,acc,brake,liftTap=false}){
 const magnitude=Math.abs(intent),direction=Math.sign(intent);
 const reapplied=acc&&!d.prevAccel;
 if(d.prevAccel&&!acc){d.liftArmed=d.accelTime>.065&&speed>23;d.liftTime=0;d.requestTime=0}
 if(!acc&&d.liftArmed){d.liftTime+=dt;if(d.liftTime>.95||brake)d.liftArmed=false}
 // A real edge-recorded pedal tap can be shorter than one rendered frame.
 if((reapplied&&d.liftArmed&&d.liftTime>=.022&&d.liftTime<=.95)||liftTap){
  if(speed>23&&acc&&!brake)d.requestTime=.20;
 }
 if(reapplied)d.liftArmed=false;
 if(d.requestTime>0&&acc&&!brake&&speed>23&&magnitude>.19&&d.phase!=='slide'){
   d.phase='slide';d.dir=direction;d.requestTime=0;d.amount=Math.max(d.amount,.30);
 }
 d.requestTime=brake||!acc?0:Math.max(0,d.requestTime-dt);
 d.accelTime=acc?d.accelTime+dt:0;d.prevAccel=acc;
 let target=0;
 if(d.phase==='slide'){
  if(speed<12||direction!==d.dir||magnitude<.085)d.phase='grip';
  else target=cap((magnitude-.085)/.53,.32,1)*cap((speed-12)/15,0,1);
 }
 // Prompt response (visual / drift state) with independent yaw acceleration below.
 d.amount+=(target-d.amount)*(1-Math.exp(-dt*(target>d.amount?15:8)));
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
// Road-relative movement restored from the verified V1/V2 source.
// V2 (default) is the first refined arcade physics. V1 is available for
// comparison. Current lift/reapply drift and yaw-aware collision stay intact.
export function classicTarget(speed,curve,lane,steer,drift=0,original=false){
 const d=cap(drift,0,1),dir=cap(steer,-1,1);
 if(original){
  const centrifugal=cap(curve*speed*speed*.43,-12,12);
  return speed<.4?0:(dir*(3+speed*.235)+centrifugal)*(1+.28*d);
 }
 const centrifugal=cap(curve*speed*speed*.16,-5,5);
 const desire=dir*(1.8+speed*.085)*(1-d*.32)+centrifugal*(.65+d*.4);
 const center=-lane*(d>.15?.16:.32);
 return speed<.4?0:cap(desire+center,-5.7,5.7);
}
// Tire demand grows with speed squared. Keep the exact classic steering
// below the limit; only excessive demand produces a progressive outward push.
// These are generous arcade, not real-world acceleration limits.
export function cornerLoad(speed,curve,drift=0){
 const demand=Math.abs(curve)*speed*speed,limit=24+72*cap(drift,0,1);
 const excess=Math.max(0,demand-limit),x=cap(excess/26,0,1);
 return {demand,limit,excess,loss:x*x*(3-2*x)};
}
export function cornerTarget(speed,curve,lane,steer,drift=0){
 const {loss,excess}=cornerLoad(speed,curve,drift);
 const grip=classicTarget(speed,curve,lane,steer*(1-.87*loss),drift,false);
 return cap(grip+Math.sign(curve)*Math.min(5.7,excess*.14),-5.7,5.7);
}
export function advanceHandling(car,dt,{curve,steer,drift,halfWidth,original=false}){
 const d=cap(drift,0,1),dir=cap(steer,-1,1),speed=car.speed;
 const load=original?{loss:0}:cornerLoad(speed,curve,d);
 const target=original?classicTarget(speed,curve,car.lane,dir,d,true):cornerTarget(speed,curve,car.lane,dir,d);
 car.gripLoss=load.loss;
 const response=original?(d>.15?3.2:8):(d>.15?2.6:7);
 car.vx=(car.vx||0)+(target-(car.vx||0))*(1-Math.exp(-dt*response));
 car.lane+=car.vx*dt;
 const oldYaw=car.yaw||0;
 const targetYaw=original?-dir*(.13+.35*d)-cap(car.vx/80,-.12,.12):-dir*(.14+d*.76)-cap(car.vx/65,-.1,.1);
 car.yaw=oldYaw+(targetYaw-oldYaw)*(1-Math.exp(-dt*(original?7:d>.15?5:9)));
 car.yawRate=(car.yaw-oldYaw)/dt;car.head=0;
 const bound=halfWidth-footprint(car.yaw).x;
 const hit=Math.abs(car.lane)>bound;
 if(hit){car.lane=cap(car.lane,-bound,bound);car.vx*=original?-.26:-.18;car.speed=Math.max(0,speed-((original?19:d>.15?5:13)+18*load.loss)*dt)}
 // Excess lateral load also scrubs speed. Braking early or drifting avoids
 // this loss; wall-riding on full throttle cannot be the fastest strategy.
 car.speed=Math.max(0,car.speed-36*load.loss*dt);
 car.wall=hit;car.s+=car.speed*dt;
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
