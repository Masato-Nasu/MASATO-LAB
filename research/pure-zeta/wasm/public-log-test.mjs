// Compare cold start and warmed generation, including all state transitions.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
async function load(name){
 const t=performance.now(),module=await readFile(new URL(name,import.meta.url))
 const {instance:{exports:e}}=await WebAssembly.instantiate(module)
 return {e,loadMs:performance.now()-t,moduleBytes:module.byteLength}
}
const a=await load('./full-engine-cubic.wasm'),b=await load('./full-engine-public-log.wasm')
function run(engine,k,bits,n){
 const e=engine.e,key=new Uint32Array(e.memory.buffer,e.key_ptr(),4)
 for(let j=0;j<4;j++){key[j]=Number(k&0xffffffffn);k>>=32n}
 const t=performance.now()
 try{
  assert.equal(e.generate(n,bits),0)
  const ms=performance.now()-t,bytes=new Uint8Array(e.memory.buffer,e.result_ptr(),n).slice()
  const states=new Uint32Array(e.memory.buffer,e.trace_ptr(),(8*n+40)*5).slice()
  return {ms,bytes,states}
 }finally{e.clear_private(n)}
}
console.log('PUBLIC LOG LOAD',JSON.stringify([a,b].map(({e,...x})=>({...x,memory:e.memory.buffer.byteLength}))))
let checked=0
for(const [hex,bits,n] of [['8abcde0123456789abcdef0123456789',128,65536],['deadbeefdeadbeef0123456789abcdef',128,69634],['80000000000000000000000000000000',128,65536],['8abcde0123456789abcdef0123456789',128,65536],['ffffffffffffffffffffffffffffffff',128,2048],['0',128,2048],['1',128,2048],['1',1,2048]]){
 const k=BigInt('0x'+hex),x=run(a,k,bits,n),y=run(b,k,bits,n)
 assert.deepEqual(x.bytes,y.bytes);assert.deepEqual(x.states,y.states)
 assert.deepEqual(y.bytes,generatePureZeta(k,bits,n*8,40))
 checked+=x.states.length/5
 console.log('PUBLIC LOG BENCH',JSON.stringify({hex,bits,n,referenceMs:x.ms,precomputedMs:y.ms}))
}
console.log('PASS: public precomputed logs exact output and state comparison',checked)
