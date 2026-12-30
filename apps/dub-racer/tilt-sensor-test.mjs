import assert from 'node:assert/strict';
import {newTilt,screenRoll,pushTilt,centerTilt,readTilt} from './tilt-sensor.js';
import {shapeSteering} from './race-physics.js';
const rad=d=>d*Math.PI/180;
for(const a of [0,90,180,270]){
 const xy=r=>[Math.sin(r-rad(a)),Math.cos(r-rad(a))],t=newTilt();let now=0;
 // 60回/秒で同じ角度を送り続ける
 const hold=(type,deg,sec=1.5)=>{for(const end=now+sec*1000;now<end;now+=16.7)pushTilt(t,type,screenRoll(...xy(rad(deg)),a),now)};
 const near=(deg,tol=.05)=>assert.ok(Math.abs(readTilt(t,now).target-rad(deg))<rad(tol),`${a}: ${readTilt(t,now).target/rad(1)} != ${deg}`);
 hold('orientation',0);centerTilt(t);
 for(const deg of [1,2,8,-8,0]){hold('orientation',deg);near(deg)}
 // 大きく切ったときは0.2秒で9割以上追いつく
 hold('orientation',25,.2);assert.ok(readTilt(t,now).target>rad(22.5));hold('orientation',0);
 // 手ぶれ(6Hz、±0.7度)は4分の1未満に抑える
 let peak=0;for(let i=0;i<180;i++,now+=16.7){pushTilt(t,'orientation',screenRoll(...xy(rad(.7*Math.sin(i*.0167*2*Math.PI*6))),a),now);if(i>30)peak=Math.max(peak,Math.abs(readTilt(t,now).target))}
 assert.ok(peak<rad(.7/4)*1.2,'tremor '+peak/rad(1));
 // 合成した向きが届く間はそれを使い、途絶えたら加速度に替える
 hold('orientation',0);pushTilt(t,'motion',screenRoll(...xy(0),a),now);assert.equal(readTilt(t,now).source,'orientation');
 now+=2000;hold('motion',0);centerTilt(t);hold('motion',7,3);assert.equal(readTilt(t,now).source,'motion');near(7,.1);
 assert.ok(Math.abs(shapeSteering(readTilt(t,now).target/rad(25))-.28)<.005);
 const held=readTilt(t,now).target;assert.equal(readTilt(t,now+9000).target,held);
 centerTilt(t);assert.ok(Math.abs(readTilt(t,now+9000).target)<1e-8);
}
// ±180度をまたいでも逆回りしない
{const t=newTilt();for(let i=0;i<60;i++)pushTilt(t,'orientation',rad(179),i*16.7);centerTilt(t);for(let i=60;i<200;i++)pushTilt(t,'orientation',rad(-179),i*16.7);assert.ok(Math.abs(readTilt(t,3340).target-rad(2))<rad(.05))}
console.log('PASS: tilt mapping in all screen orientations, tremor filter, fallback, silence and recalibration');
