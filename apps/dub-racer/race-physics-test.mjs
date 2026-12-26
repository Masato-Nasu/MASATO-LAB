import assert from 'node:assert/strict';
import {newDrift,advanceDrift,gridPosition,advanceRival,finishMotion} from './race-physics.js';
let d=newDrift(),slides=0,previous=d.phase;
for(let i=0;i<600;i++){advanceDrift(d,.016,{speed:55,steer:.9,acc:true,brake:false});if(d.phase==='slide'&&previous!=='slide')slides++;previous=d.phase}
assert.equal(slides,1);assert.equal(d.phase,'recover');assert.equal(d.amount,0);
for(let i=0;i<60;i++)advanceDrift(d,.016,{speed:55,steer:0,acc:true,brake:false});assert.equal(d.phase,'grip');
for(let i=0;i<30;i++)advanceDrift(d,.016,{speed:55,steer:-.9,acc:true,brake:false});assert.equal(d.phase,'slide');assert.equal(d.dir,-1);assert.ok(d.amount>.8);
let r=gridPosition(4);for(let i=0;i<1200;i++)advanceRival(r,.016,0,0,2000);assert.ok(r.speed>75);assert.ok(r.speed<89);
let f={elapsed:0,speed:80,done:false};while(!f.done)f=finishMotion(f.elapsed,.016,f.speed);assert.equal(f.elapsed,3.6);assert.ok(f.speed<10);console.log('PASS drift re-arm, AI pace, finish transition',r.speed,f.speed);
