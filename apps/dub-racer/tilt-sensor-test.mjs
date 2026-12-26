import assert from 'node:assert/strict';
import {newTilt,screenRoll,pushTilt,centerTilt,readTilt} from './tilt-sensor.js';
import {shapeSteering,advanceSteering,newSteering} from './race-physics.js';
const rad=d=>d*Math.PI/180;
for(const a of [0,90,180,270]){
 const xy=r=>[Math.sin(r-rad(a)),Math.cos(r-rad(a))];
 const t=newTilt();pushTilt(t,'orientation',screenRoll(...xy(0),a),0);
 pushTilt(t,'orientation',screenRoll(...xy(rad(7)),a),1000);
 let i=readTilt(t,1700);assert.equal(i.active,true);assert.ok(Math.abs(i.target-rad(7))<1e-8);
 assert.ok(shapeSteering(i.target/rad(25),1.25/25)>.20);
 pushTilt(t,'motion',screenRoll(...xy(0),a),1800);
 pushTilt(t,'motion',screenRoll(...xy(rad(7)),a),2000);
 i=readTilt(t,5200);assert.equal(i.source,'motion');assert.ok(Math.abs(i.target-rad(7))<1e-8);
 centerTilt(t);assert.ok(Math.abs(readTilt(t,5200).target)<1e-8);assert.equal(readTilt(t,6500).active,true);assert.equal(readTilt(t,6500).target,0);
}
const t=newTilt();pushTilt(t,'orientation',0,10);pushTilt(t,'motion',0,11);readTilt(t,20);pushTilt(t,'motion',rad(8),80);assert.equal(readTilt(t,100).source,'orientation');assert.equal(readTilt(t,400).source,'orientation');assert.equal(readTilt(t,600).source,'motion');assert.equal(readTilt(t,800).source,'motion');
let st=newSteering();for(let k=0;k<10;k++)advanceSteering(st,.014,shapeSteering(5/25,1.25/25),65);assert.ok(st.value>.12);
console.log('PASS: 0/90/180/270 degree orientation, 700ms sample delay, motion fallback, source freeze, recalibration, small tilt response');

// A fixed non-zero wheel angle must stay fixed despite natural sensor variation.
for(const a of [-15,-8,0,8,15]){
 const t=newTilt(),type='motion';let now=0;
 pushTilt(t,type,0,now);centerTilt(t);
 for(let n=0;n<5;n++)pushTilt(t,type,rad(a),now+=16);
 const fixed=readTilt(t,now).target;assert.ok(Math.abs(fixed-rad(a))<1e-9);
 const st=newSteering(),target=shapeSteering(fixed/rad(20),1.25/20);
 for(let n=0;n<100;n++)advanceSteering(st,.016,target,60);
 for(let n=0;n<600;n++){
  const jitter=n%113===50?5:1.05*Math.sin(n*1.71);
  pushTilt(t,type,rad(a+jitter),now+=16);
  const r=readTilt(t,now);assert.equal(r.target,fixed, 'fixed angle changed at '+a+' '+n);
  assert.ok(Math.abs(advanceSteering(st,.016,shapeSteering(r.target/rad(20),1.25/20),60)-target)<1e-8);
 }
 assert.equal(readTilt(t,now+10000).target,fixed,'silent sensor must keep angle');
 // Small sustained corrections, and immediate deliberate larger changes.
 for(let n=0;n<3;n++)pushTilt(t,type,rad(a+2),now+=16);
 assert.ok(Math.abs(readTilt(t,now).target-rad(a+2))<1e-8);
 for(let n=0;n<2;n++)pushTilt(t,type,rad(a-8),now+=16);
 assert.ok(Math.abs(readTilt(t,now).target-rad(a-8))<1e-8);
}
console.log('PASS: fixed 0/±8/±15° for 9.6s each, ±1.05° jitter, isolated 5° spikes, 2° adjustments and fast reversals');
