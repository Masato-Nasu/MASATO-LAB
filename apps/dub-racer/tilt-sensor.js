// Direct, calibrated tilt as in V1/V2: prefer gravity motion events.
const PI=Math.PI,R=PI/180,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const channel=()=>({angle:null,zero:null,seen:-Infinity});
export const newTilt=()=>({orientation:channel(),motion:channel(),source:null});
export function screenRoll(x,y,screenAngle=0){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.12)return null;
 const a=((screenAngle%360)+360)%360*R;
 return Math.atan2(x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a));
}
export function pushTilt(t,type,angle,now){
 if(!Number.isFinite(angle)||!t[type])return;
 const v=t[type];v.angle=angle;v.seen=now;if(v.zero===null)v.zero=angle;
}
export function centerTilt(t){for(const type of ['orientation','motion'])t[type].zero=t[type].angle}
export function readTilt(t,now){
 const fresh=type=>t[type].angle!==null&&now-t[type].seen<1500;
 // Motion was the primary source in the original; independent calibration
 // avoids a sudden reset when falling back. Silence retains the held angle.
 const source=fresh('motion')?'motion':fresh('orientation')?'orientation':t.source??(t.motion.angle!==null?'motion':t.orientation.angle!==null?'orientation':null);
 if(!source)return {active:false,target:0,raw:0,source:null};
 t.source=source;const v=t[source],target=wrap(v.angle-v.zero);
 return {active:true,target,raw:target,source};
}
