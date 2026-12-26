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
 centerTilt(t);assert.ok(Math.abs(readTilt(t,5200).target)<1e-8);assert.equal(readTilt(t,6500).active,false);
}
const t=newTilt();pushTilt(t,'orientation',0,10);pushTilt(t,'motion',0,11);readTilt(t,20);pushTilt(t,'motion',rad(8),80);assert.equal(readTilt(t,100).source,'motion');
let st=newSteering();for(let k=0;k<10;k++)advanceSteering(st,.014,shapeSteering(5/25,1.25/25),65);assert.ok(st.value>.12);
console.log('PASS: 0/90/180/270 degree orientation, 700ms sample delay, motion fallback, source freeze, recalibration, small tilt response');
