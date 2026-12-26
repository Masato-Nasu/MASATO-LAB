// Separate baselines for orientation and motion prevent a source switch from
// silently re-centering the wheel. Angles are radians in the screen plane.
const PI=Math.PI,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
export const newTilt=()=>({orientation:{angle:null,zero:null,seen:-Infinity},motion:{angle:null,zero:null,seen:-Infinity},source:null});
export function screenRoll(x,y,screenAngle=0){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.07)return null;
 const a=((screenAngle%360)+360)%360*PI/180;
 return Math.atan2(x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a));
}
export function pushTilt(t,type,angle,now){
 if(!Number.isFinite(angle)||!t[type])return;
 const v=t[type];v.angle=angle;v.seen=now;if(v.zero===null)v.zero=angle;
}
export function centerTilt(t){
 for(const type of ['orientation','motion']){const v=t[type];v.zero=v.angle;}
}
export function readTilt(t,now){
 const fresh=type=>t[type].angle!==null&&now-t[type].seen<4000;
 const delta=type=>wrap(t[type].angle-t[type].zero);
 const o=fresh('orientation'),m=fresh('motion');
 if(!o&&!m)return {active:false,target:0,source:null};
 // Prefer the fused orientation sensor, fall back to motion; if the chosen
 // input is effectively frozen and the other is moving, use the responsive one.
 let type=o?'orientation':'motion';
 if(o&&m){
  if(t.source&&fresh(t.source))type=t.source;
  const other=type==='orientation'?'motion':'orientation';
  if(Math.abs(delta(type))<PI/180*1.1&&Math.abs(delta(other))>PI/180*3.5)type=other;
 }
 t.source=type;
 return {active:true,target:delta(type),source:type};
}
