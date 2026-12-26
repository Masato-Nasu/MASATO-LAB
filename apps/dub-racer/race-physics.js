// Pure state machines for the arcade simulation. All units: seconds, metres, m/s.
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=x=>{x=cap(x,0,1);return x*x*(3-2*x)};
// A lift-and-reapply gesture is required; steady acceleration never initiates a drift.
// No slide duration limit. Grip returns progressively as the driver unwinds/countersteers.
export function newSteering(){return {value:0}}
// Small linear dead-zone and bounded, nearly linear steering gain.
export function shapeSteering(raw,dead=.10){
 const x=cap(Math.abs(raw),0,1);
 if(x<=dead)return 0;
 const n=(x-dead)/(1-dead);
 return Math.sign(raw)*(n*(.78+.22*n));
}
export function advanceSteering(st,dt,target,speed=0){
 const desired=cap(target,-1,1),releasing=Math.abs(desired)<Math.abs(st.value)||desired*st.value<0;
 // Smoothing is in simulation time, not dependent on the phone frame rate.
 const tau=releasing?.032:.046;
 const slew=releasing?9.0:6.0+1.2*(1-cap(speed/84,0,1));
 const change=(desired-st.value)*(1-Math.exp(-dt/tau));
 st.value+=cap(change,-slew*dt,slew*dt);
 if(Math.abs(st.value)<.003&&desired===0)st.value=0;
 return st.value;
}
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
// Arcade driver chooses heading; the road does NOT automatically rotate the car.
// Drift provides a larger usable turning envelope at speed (not a real-world tire model).
export function turnRate(speed,steer,drift){
 const v=Math.max(0,speed),d=cap(drift,0,1);
 const lateralAccel=30+54*d;
 const maxCurvature=.019+.010*d;
 const rate=Math.min(v*maxCurvature,lateralAccel/Math.max(1,v),.85+.24*d);
 return cap(steer,-1,1)*rate;
}
export function advanceHandling(car,dt,{curve,steer,drift,halfWidth}){
 const speed=car.speed,oldHead=car.head;
 // Gentle straight-line assistance only: the car follows the tangent on
 // nearly straight road at neutral, but never follows meaningful corners.
 const straight=1-smooth((Math.abs(curve)-.0022)/.0022);
 const neutral=1-smooth(Math.abs(steer)/.22);
 const assist=straight*neutral*(1-drift);
 const align=cap(-oldHead*5.5,-.34,.34);
 const roadComp=cap(-curve*speed,-.20,.20);
 const targetRate=turnRate(speed,steer,drift)+assist*(align+roadComp);
 const oldRate=car.yawRate??0;
 const tau=Math.abs(targetRate)<Math.abs(oldRate)||targetRate*oldRate<0?.04:.062;
 const maxChange=(targetRate*oldRate<0?7.5:5.5)*dt;
 const driver=oldRate+cap((targetRate-oldRate)*(1-Math.exp(-dt/tau)),-maxChange,maxChange);
 car.yawRate=driver;
 // Frenet frame: positive heading points right; the curve sign is track yaw.
 const factor=cap(1+curve*car.lane,.65,1.35);
 const ds=Math.max(0,speed*Math.cos(oldHead+driver*dt*.5)*dt/factor);
 const heading=cap(oldHead+driver*dt+curve*ds,-1.25,1.25);
 const mid=(oldHead+heading)*.5;
 car.s+=ds;car.lane+=speed*Math.sin(mid)*dt;
 car.head=heading;car.vx=speed*Math.sin(heading);
 car.yaw=-heading-(car.driftDir||0)*drift*.24-steer*.045*(1-drift*.7);
 // A guardrail costs real speed; holding the throttle against it won't be fast.
 const bound=halfWidth-footprint(car.yaw).x;
 const side=Math.sign(car.lane);
 const hit=Math.abs(car.lane)>bound;
 if(hit){
  const outward=Math.max(0,car.vx*side);
  car.lane=side*bound;
  if(!car.wall)car.speed*=cap(.78-outward*.007,.43,.78);
  car.speed=Math.max(0,car.speed-(24+outward*.65)*dt);
  if(car.head*side>0)car.head*=Math.exp(-dt*9);if(car.yawRate*side>0)car.yawRate*=Math.exp(-dt*9);
  car.vx=car.speed*Math.sin(car.head);car.yaw=-car.head-(car.driftDir||0)*drift*.24-steer*.045*(1-drift*.7);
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
