import assert from 'node:assert/strict';
import {newTilt,screenRoll,pushTilt,centerTilt,readTilt} from './tilt-sensor.js';
import {shapeSteering,advanceSteering,newSteering} from './race-physics.js';
const rad=d=>d*Math.PI/180;
for(const a of [0,90,180,270]){
 const xy=r=>[Math.sin(r-rad(a)),Math.cos(r-rad(a))];
 const t=newTilt();pushTilt(t,'orientation',screenRoll(...xy(0),a),0);
 pushTilt(t,'orientation',screenRoll(...xy(rad(7)),a),1000);
 let i=readTilt(t,1700);assert.equal(i.active,true);assert.ok(Math.abs(i.target-rad(7))<rad(.15));
 assert.ok(shapeSteering(i.target/rad(20),.55/20)>.30);
 pushTilt(t,'motion',screenRoll(...xy(0),a),1800);
 pushTilt(t,'motion',screenRoll(...xy(rad(7)),a),2000);
 i=readTilt(t,5200);assert.equal(i.source,'motion');assert.ok(Math.abs(i.target-rad(7))<rad(.15));
 centerTilt(t);assert.ok(Math.abs(readTilt(t,5200).target)<1e-8);assert.equal(readTilt(t,6500).active,true);assert.ok(Math.abs(readTilt(t,6500).target)<1e-8);
}
const t=newTilt();pushTilt(t,'orientation',0,10);pushTilt(t,'motion',0,11);readTilt(t,20);pushTilt(t,'motion',rad(8),80);assert.equal(readTilt(t,100).source,'orientation');assert.equal(readTilt(t,400).source,'orientation');assert.equal(readTilt(t,600).source,'motion');assert.equal(readTilt(t,800).source,'motion');

// Test real 60 Hz sample times, not only exact values from a synthetic clamp.
for(const a of [-15,-8,0,8,15]){
 const t=newTilt(),type='motion';let now=0;
 pushTilt(t,type,0,now);centerTilt(t);
 for(let n=0;n<35;n++)pushTilt(t,type,rad(a),now+=16);
 const fixed=readTilt(t,now).target;assert.ok(Math.abs(fixed-rad(a))<rad(.02));
 let peak=0,steerPeak=0;
 const st=newSteering(),target=shapeSteering(fixed/rad(20),.55/20);
 for(let n=0;n<100;n++)advanceSteering(st,.016,target,60);
 for(let n=0;n<600;n++){
  const jitter=n%113===50?5:1.05*Math.sin(n*1.71);
  pushTilt(t,type,rad(a+jitter),now+=16);
  const r=readTilt(t,now);peak=Math.max(peak,Math.abs(r.target-fixed));
  steerPeak=Math.max(steerPeak,Math.abs(advanceSteering(st,.016,shapeSteering(r.target/rad(20),.55/20),60)-target));
 }
 console.log('angle',a,'peak error°',(peak/rad(1)).toFixed(3),'steering deviation',steerPeak.toFixed(3));
 assert.ok(peak<rad(.45));assert.ok(steerPeak<.025);
 for(let i=0;i<35;i++)pushTilt(t,type,rad(a),now+=16);
 // Small sustained increments (1°) are never held back by a hysteresis gate.
 for(let i=0;i<8;i++)pushTilt(t,type,rad(a+1),now+=16);
 const corrected=readTilt(t,now).target;
 assert.ok(corrected>rad(a+.65)&&corrected<rad(a+1.01));
 // Larger corrections are fast but do not produce an overshoot.
 let prev=corrected;
 for(let i=0;i<8;i++){pushTilt(t,type,rad(a-8),now+=16);const x=readTilt(t,now).target;if(i>0)assert.ok(x<=prev+1e-9&&x>=rad(a-8)-1e-9);prev=x}
 assert.ok(prev<rad(a-7));
 for(let i=0;i<60;i++)readTilt(t,now+=16);
 assert.ok(Math.abs(readTilt(t,now+5000).target-rad(a-8))<rad(.02));
}
// A slow continuous sweep has bounded incremental change, with no flat hold steps.
const sweep=newTilt();let now=0;pushTilt(sweep,'motion',0,now);let prev=0;
for(let i=1;i<=100;i++){
 pushTilt(sweep,'motion',rad(i*.12),now+=16);const a=readTilt(sweep,now).target;
 if(i>3)assert.ok(a>prev&&a-prev<rad(.25));
 prev=a;
}
assert.ok(prev>rad(11));
console.log('PASS: fixed-angle noise rejection, 1° correction, quick reversal, silence and continuous slow sweep');
