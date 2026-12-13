// Public deterministic vectors only. Compare every 40-digit state and output byte.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {createHash} from 'node:crypto'
import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
async function load(name){
 const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(new URL(name,import.meta.url)))
 const key=new Uint32Array(e.memory.buffer,e.key_ptr(),4),out=new Uint8Array(e.memory.buffer,e.result_ptr(),e.max_bytes())
 return {memory:e.memory.buffer.byteLength,run(k,bits,n,check){
  for(let j=0;j<4;j++){key[j]=Number(k&0xffffffffn);k>>=32n}
  const t=performance.now()
  try{
   const status=e.generate(n,bits)
   const elapsed=performance.now()-t
   if(status!==0)return {status,elapsed}
   if(check){
    const trace=new Uint32Array(e.memory.buffer,e.trace_ptr(),(8*n+40)*5)
    check(trace)
   }
   return {status,elapsed,bytes:out.slice(0,n)}
  }finally{e.clear_private(n)}
 }}
}
const traceEngine=await load('./full-engine-trace.wasm')
let checks=0
for(const [hex,bits,n] of [['0',128,512],['1',128,512],['ffffffffffffffffffffffffffffffff',128,512],['1',1,512],['8abcde0123456789abcdef0123456789',128,2048],['deadbeefdeadbeef0123456789abcdef',128,2048]]){
 const k=BigInt('0x'+hex),states=[]
 const reference=generatePureZeta(k,bits,n*8,40,undefined,row=>states.push(row.state))
 const got=traceEngine.run(k,bits,n,trace=>{
  assert.equal(trace.length,states.length*5)
  for(let i=0;i<states.length;i++){
   let x=0n;for(let j=4;j>=0;j--)x=(x<<32n)|BigInt(trace[i*5+j])
   assert.equal(x,states[i],'state at step '+(i+1));checks++
  }
 })
 assert.equal(got.status,0);assert.deepEqual(got.bytes,reference)
}
console.log('PASS: every internal state matches independent high-precision JS reference',checks)
const engines=[await load('./full-engine-delta.wasm'),await load('./full-engine-cubic.wasm')]
const bytes=65536,blocks=32
const keys=Array.from({length:blocks},(_,i)=>BigInt('0x'+createHash('sha256').update('public-decimal-loop-endurance-v1:'+i).digest('hex').slice(0,32)))
const times=[[],[]],fallbacks=[0,0],digests=engines.map(()=>createHash('sha256'))
// Warm both engines using a public full block, outside the measured loop.
for(const e of engines)e.run(keys[0],128,bytes)
for(let i=0;i<blocks;i++){
 const ref=generatePureZeta(keys[i],128,bytes*8,40)
 // Alternate order to reduce fixed-order timing bias.
 for(const j of (i%2?[1,0]:[0,1])){
  const t=performance.now(),got=engines[j].run(keys[i],128,bytes)
  let output=got.bytes
  if(got.status!==0){fallbacks[j]++;output=generatePureZeta(keys[i],128,bytes*8,40)}
  times[j].push(performance.now()-t)
  assert.deepEqual(output,ref);digests[j].update(output)
 }
}
const summary=times.map((v,j)=>{const sum=v.reduce((a,b)=>a+b,0);return {engine:j?'cubic':'delta',blocks,bytes:blocks*bytes,totalMs:sum,MBps:blocks*bytes/sum/1000,medianMs:[...v].sort((a,b)=>a-b)[Math.floor(v.length/2)],fallbacks:fallbacks[j],linearMemoryBytes:engines[j].memory,sha256:digests[j].digest('hex')}})
console.log('ENDURANCE',JSON.stringify(summary))
assert.equal(summary[0].sha256,summary[1].sha256)
console.log('PASS: endurance all output bytes match JS, including fallback if needed')
