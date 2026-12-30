// 傾き: OSがジャイロと合成した向きを優先し、手ぶれを除いてから使う。届かない端末だけ加速度を使う。
const PI=Math.PI,R=PI/180,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const channel=()=>({angle:null,zero:null,seen:-Infinity,rate:0});
export const newTilt=()=>({orientation:channel(),motion:channel(),source:null});
export function screenRoll(x,y,screenAngle=0){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.12)return null;
 const a=((screenAngle%360)+360)%360*R;
 return Math.atan2(x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a));
}
export function pushTilt(t,type,angle,now){
 if(!Number.isFinite(angle)||!t[type])return;
 const v=t[type],dt=(now-v.seen)/1000;
 if(v.angle===null||!(dt<.5)){v.angle=angle;v.rate=0}
 else if(dt>0){ // ゆっくりした動きほど強くならし、大きく切ったときは遅れずに追う
  const mix=hz=>1-Math.exp(-dt*2*PI*hz),d=wrap(angle-v.angle);v.rate+=(d*6-v.rate)*mix(2);
  v.angle=wrap(v.angle+d*mix((type==='motion'?.7:1.3)+Math.max(0,Math.abs(v.rate)-(type==='motion'?.25:.08))*5));
 }
 v.seen=now;if(v.zero===null)v.zero=v.angle;
}
export function centerTilt(t){for(const type of ['orientation','motion'])t[type].zero=t[type].angle}
export function readTilt(t,now){
 const fresh=type=>t[type].angle!==null&&now-t[type].seen<1500;
 // Independent calibration avoids a sudden reset when falling back. Silence retains the held angle.
 const source=fresh('orientation')?'orientation':fresh('motion')?'motion':t.source??(t.motion.angle!==null?'motion':t.orientation.angle!==null?'orientation':null);
 if(!source)return {active:false,target:0,raw:0,source:null};
 t.source=source;const v=t[source],target=wrap(v.angle-v.zero);
 return {active:true,target,raw:target,source};
}
