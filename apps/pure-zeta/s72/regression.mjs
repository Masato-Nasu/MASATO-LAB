import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipBase64} from './wasm-data.mjs';
import {slots,LIMIT} from './stream.mjs';
const sha=a=>createHash('sha256').update(a).digest('hex');
const binary=await new Response(new Blob([Buffer.from(gzipBase64,'base64')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
assert.equal(sha(new Uint8Array(binary)),'91c4038847ce11fac934daaa37fda2dafcb612e398a9a4452a88d7153d2b67d4');assert.equal(slots(LIMIT),38148);assert.throws(()=>slots(LIMIT+1));
// OPFS substitute for unit tests only. Real browser OPFS remains a separate gate.
const stages=new Map();
const root={async getFileHandle(name){if(!stages.has(name))stages.set(name,Buffer.alloc(0));return {async createSyncAccessHandle(){return {truncate(n){stages.set(name,stages.get(name).subarray(0,n))},write(b,{at}){const old=stages.get(name);const next=Buffer.alloc(Math.max(old.length,at+b.length));old.copy(next);Buffer.from(b).copy(next,at);stages.set(name,next);return b.length},flush(){},close(){}}},async getFile(){return new Blob([stages.get(name)])}}},async removeEntry(name){stages.delete(name)}};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{storage:{getDirectory:async()=>root,estimate:async()=>({quota:1e9,usage:0})}}});
let messages=[];globalThis.self={postMessage:r=>messages.push(r)};await import('./worker.mjs');
const run=async args=>{messages=[];await self.onmessage({data:args});return {...messages.at(-1),engine:messages.find(x=>x.engineStatus)?.engine}};
const stage=()=> 'mdl68-stage-'+crypto.randomUUID(),key='0'.repeat(127)+'1',plain=n=>Uint8Array.from({length:n},(_,i)=>(i*31+i%13)&255);
const fixtures={15:'728bd61fd4ea0be09b69eb6bb75b856f834319321d05427bf1d3895cb068aaec',262145:'2ed31c98df2f79dc1833b444e091271752aa270913f5e5c52acb81d7e8355125'};
const original=globalThis.DecompressionStream;globalThis.DecompressionStream=undefined;try{const r=await run({mode:'encrypt',key,raw:true,fileBytes:plain(15).buffer});assert(r.ok&&r.engine==='JavaScript');assert.equal(sha(new Uint8Array(r.file)),fixtures[15]);}finally{globalThis.DecompressionStream=original;}
for(const source of ['こんにちは MDL','Hello','']){const r=await run({mode:'encrypt',source,key:'sample password',raw:false});assert(r.ok&&r.engine==='WASM');const d=await run({mode:'decrypt',source:r.output,key:'sample password',raw:false});assert(d.ok&&d.output===source);assert(!(await run({mode:'decrypt',source:r.output,key:'wrong password',raw:false})).ok);}
for(const n of [15,262145]){const a=plain(n),large=n>32768,name=stage();const r=await run({mode:'encrypt',key,raw:true,...(large?{selected:new Blob([a]),stageName:name}:{fileBytes:a.buffer})});assert(r.ok&&r.engine==='WASM');const c=r.file instanceof Blob?new Uint8Array(await r.file.arrayBuffer()):new Uint8Array(r.file);assert.equal(sha(c),fixtures[n]);if(large)await root.removeEntry(name);const dst=stage();const d=await run({mode:'decrypt',key,raw:true,...(large?{selected:new Blob([c]),stageName:dst}:{fileBytes:c.buffer})});assert(d.ok);const restored=d.file instanceof Blob?new Uint8Array(await d.file.arrayBuffer()):new Uint8Array(d.file);assert.deepEqual(restored,a);if(large)await root.removeEntry(dst);const bad=c.slice();bad[80]^=1;const fail=stage();const z=await run({mode:'decrypt',key,raw:true,...(large?{selected:new Blob([bad]),stageName:fail}:{fileBytes:bad.buffer})});assert(!z.ok&&!stages.has(fail));}
assert.equal(stages.size,0);console.log('S72 WASM/JS fallback, passphrase, native packet hashes, roundtrip, tamper, mocked staging and limit: PASS');
