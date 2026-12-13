// Public test keys only. Time both phases and compare every byte with the
// verified cubic implementation and the certified JS generator.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
async function load(name){return (await WebAssembly.instantiate(await readFile(new URL(name,import.meta.url)))).instance.exports}
const a=await load('./full-engine-cubic.wasm'),b=await load('./full-engine-split.wasm'),c=await load('./full-engine-split-compact.wasm')
function key(e,k){const v=new Uint32Array(e.memory.buffer,e.key_ptr(),4);for(let i=0;i<4;i++){v[i]=Number(k&0xffffffffn);k>>=32n}}
function out(e,n){return new Uint8Array(e.memory.buffer,e.result_ptr(),n).slice()}
for(const [hex,bits,n] of [['0',128,2048],['1',128,2048],['ffffffffffffffffffffffffffffffff',128,2048],['1',1,2048],['8abcde0123456789abcdef0123456789',128,65536],['deadbeefdeadbeef0123456789abcdef',128,69634],['80000000000000000000000000000000',128,65536],['8abcde0123456789abcdef0123456789',128,65536]]){
 const k=BigInt('0x'+hex);key(a,k);key(b,k);key(c,k);
 try{
  const t=performance.now();assert.equal(a.generate(n,bits),0);const f=performance.now();
  assert.equal(b.prepare(n,bits),0);const p=performance.now();
  assert.equal(b.finish(n),0);const end=performance.now();
  const cp=performance.now();assert.equal(c.prepare(n,bits),0);const cf=performance.now();assert.equal(c.finish(n),0);const ce=performance.now();
  assert.deepEqual(out(a,n),out(c,n));assert.deepEqual(out(a,n),out(b,n));assert.deepEqual(out(b,n),generatePureZeta(k,bits,n*8,40))
  console.log('SPLIT BENCH',JSON.stringify({hex,bits,n,wholeMs:f-t,numeratorMs:p-f,feedbackMs:end-p,splitMs:end-f,referenceMemory:a.memory.buffer.byteLength,splitMemory:b.memory.buffer.byteLength,compactNumeratorMs:cf-cp,compactFeedbackMs:ce-cf,compactMemory:c.memory.buffer.byteLength}))
 }finally{a.clear_private(n);b.clear_private(n);c.clear_private(n)}
}
assert.notEqual(b.finish(65536),0);assert.notEqual(c.finish(65536),0)
console.log('PASS: split numerator / feedback complete byte comparison')
