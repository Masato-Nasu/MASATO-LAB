// Continuous, speed-adaptive angle filtering: no stepped nonzero hold thresholds.
// Short median rejects spikes; smooth gain preserves deliberate small changes.
const PI=Math.PI,R=PI/180,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const channel=()=>({angle:null,held:null,zero:null,seen:-Infinity,samples:[],candidate:null,lastUpdate:null});
export const newTilt=()=>({orientation:channel(),motion:channel(),source:null,switchedAt:-Infinity,fallbackSince:null,fallbackType:null});
export function screenRoll(x,y,screenAngle=0){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.07)return null;
 const a=((screenAngle%360)+360)%360*R;
 return Math.atan2(x*Math.cos(a)+y*Math.sin(a),y*Math.cos(a)-x*Math.sin(a));
}
function medianAngle(samples,reference){
 const offsets=samples.map(a=>wrap(a-reference)).sort((a,b)=>a-b);
 return wrap(reference+offsets[Math.floor(offsets.length/2)]);
}
function filter(v,now){
 if(v.candidate===null||v.held===null)return;
 const dt=Math.max(0,Math.min(.12,(now-(v.lastUpdate??now))/1000));
 v.lastUpdate=now;
 const error=wrap(v.candidate-v.held);
 // A smooth gain change, not a threshold or a snap. Small errors are filtered
 // more strongly; larger intentional changes follow within a few samples.
 const n=Math.min(1,Math.abs(error)/(3*R)),gain=n*n*(3-2*n);
 const tau=.095-.071*gain;
 v.held=wrap(v.held+error*(1-Math.exp(-dt/tau)));
}
export function pushTilt(t,type,angle,now){
 if(!Number.isFinite(angle)||!t[type])return;
 const v=t[type],gap=now-v.seen;
 v.angle=angle;v.seen=now;
 if(v.held===null){v.held=v.zero=v.candidate=angle;v.samples=[angle];v.lastUpdate=now;return}
 if(gap>85)v.samples=[];
 v.samples.push(angle);if(v.samples.length>3)v.samples.shift();
 v.candidate=v.samples.length===3?medianAngle(v.samples,v.held):angle;
 filter(v,now);
}
export function centerTilt(t){
 for(const type of ['orientation','motion']){
  const v=t[type];v.zero=v.held=v.candidate=v.angle;v.samples=v.angle===null?[]:[v.angle];v.lastUpdate=v.seen;
 }
 t.fallbackSince=null;t.fallbackType=null;
}
export function readTilt(t,now){
 // Complete a sparse sensor update even when no new samples arrive.
 for(const type of ['orientation','motion']){const v=t[type];if(v.held!==null&&now-v.seen>60){v.candidate=v.angle;filter(v,now)}}
 const fresh=type=>t[type].held!==null&&now-t[type].seen<4000;
 const delta=type=>wrap(t[type].held-t[type].zero);
 const o=fresh('orientation'),m=fresh('motion');
 // Some browsers only emit orientation updates when an angle changes. Silence
 // is not a neutral-steering signal: preserve the last calibrated value.
 if(!o&&!m){
  const type=t.source??(t.orientation.held!==null?'orientation':t.motion.held!==null?'motion':null);
  return type?{active:true,target:delta(type),source:type,raw:wrap(t[type].angle-t[type].zero)}:{active:false,target:0,source:null,raw:0};
 }
 let type=t.source&&fresh(t.source)?t.source:o?'orientation':'motion';
 if(t.source!==type){t.switchedAt=now;t.fallbackSince=null;t.fallbackType=null}
 if(o&&m){
  const other=type==='orientation'?'motion':'orientation';
  // One confirmed fallback if the selected sensor stays around neutral while
  // the alternative reports a deliberate turn. Never bounce between sources.
  const frozen=Math.abs(delta(type))<1.1*R&&Math.abs(delta(other))>4*R;
  if(frozen&&now-t.switchedAt>350){
   if(t.fallbackType!==other){t.fallbackType=other;t.fallbackSince=now}
   else if(now-t.fallbackSince>=180){type=other;t.switchedAt=now;t.fallbackSince=null;t.fallbackType=null}
  }else{t.fallbackSince=null;t.fallbackType=null}
 }
 t.source=type;
 return {active:true,target:delta(type),source:type,raw:wrap(t[type].angle-t[type].zero)};
}
