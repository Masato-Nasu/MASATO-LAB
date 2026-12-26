import assert from 'node:assert/strict';
import {newTilt,screenRoll,pushTilt,centerTilt,readTilt} from './tilt-sensor.js';
import {shapeSteering} from './race-physics.js';
const rad=d=>d*Math.PI/180;
for(const a of [0,90,180,270]){
 const xy=r=>[Math.sin(r-rad(a)),Math.cos(r-rad(a))],t=newTilt();
 pushTilt(t,'orientation',screenRoll(...xy(0),a),0);centerTilt(t);
 for(const deg of [1,2,8,-8,0]){pushTilt(t,'orientation',screenRoll(...xy(rad(deg)),a),100);assert.ok(Math.abs(readTilt(t,100).target-rad(deg))<1e-8)}
 pushTilt(t,'motion',screenRoll(...xy(0),a),120);centerTilt(t);
 pushTilt(t,'motion',screenRoll(...xy(rad(7)),a),140);assert.equal(readTilt(t,140).source,'motion');assert.ok(Math.abs(shapeSteering(readTilt(t,140).target/rad(25))-.28)<1e-8);
 assert.ok(Math.abs(readTilt(t,6000).target-rad(7))<1e-8);
 centerTilt(t);assert.ok(Math.abs(readTilt(t,6000).target)<1e-8);
}
console.log('PASS: original direct tilt mapping in all screen orientations, motion preference, silence and recalibration');
