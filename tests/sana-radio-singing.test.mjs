import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const ctx=vm.createContext({importScripts(){}});
vm.runInContext(readFileSync(new URL('../apps/sana-radio/singing.js',import.meta.url),'utf8'),ctx);
test('low-pitched sustained vowel has no silent grain gaps',()=>{
 const result=vm.runInContext(`(()=>{const clip=Float32Array.from({length:4000},(_,i)=>.5*Math.cos(2*Math.PI*i/48));const marks=Array.from({length:55},(_,i)=>({peak:480+i*48,period:48}));return singNote(clip,marks,22050,65,22050)})()`,ctx);
 assert.ok(result.every(Number.isFinite));
 for(let i=5000;i<20000;i+=220){let peak=0;for(let j=i;j<i+220;j++)peak=Math.max(peak,Math.abs(result[j]));assert.ok(peak>.01);}
});
