// Same-run comparison of the baseline and compact engines with full output checks.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
async function load(name){
 const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(new URL(name,import.meta.url)))
 const key=new Uint32Array(e.memory.buffer,e.key_ptr(),4),output=new Uint8Array(e.memory.buffer,e.result_ptr(),e.max_bytes())
 return {memory:e.memory.buffer.byteLength,run(k,bits,n){
  for(let i=0;i<4;i++){key[i]=Number(k&0xffffffffn);k>>=32n}
  const t=performance.now()
  try{
   const status=e.generate(n,bits)
   const ms=performance.now()-t
   assert.equal(status,0)
   return {bytes:output.slice(0,n),ms}
  }finally{e.clear_private(n)}
 }}
}
const base=await load('./full-engine.wasm'),compact=await load('./full-engine-compact.wasm'),delta=await load('./full-engine-delta.wasm'),cross=await load('./full-engine-cross.wasm'),mod=await load('./full-engine-mod.wasm'),cubic=await load('./full-engine-cubic.wasm'),grid13=await load('./full-engine-grid13.wasm'),additive=await load('./full-engine-additive.wasm'),loggrid=await load('./full-engine-loggrid.wasm'),simd=await load('./full-engine-simd.wasm'),prime=await load('./full-engine-prime-only.wasm')
const cases=[
 ['0',128,2048],['1',128,2048],['ffffffffffffffffffffffffffffffff',128,2048],['1',1,2048],
 ['8abcde0123456789abcdef0123456789',128,65536],['deadbeefdeadbeef0123456789abcdef',128,69634],
 ['80000000000000000000000000000000',128,65536],['8abcde0123456789abcdef0123456789',128,65536],
 ['ffffffffffffffffffffffffffffffff',128,65536],['0',128,1],['1',128,17]
]
for(const [hex,bits,n] of cases){
 const k=BigInt('0x'+hex),a=base.run(k,bits,n),b=compact.run(k,bits,n),c=delta.run(k,bits,n),d=cross.run(k,bits,n),e=mod.run(k,bits,n),g=cubic.run(k,bits,n),h=grid13.run(k,bits,n),j=additive.run(k,bits,n),l=loggrid.run(k,bits,n),m=simd.run(k,bits,n),p=prime.run(k,bits,n)
 assert.deepEqual(a.bytes,b.bytes)
 assert.deepEqual(b.bytes,c.bytes)
 assert.deepEqual(c.bytes,d.bytes)
 assert.deepEqual(d.bytes,e.bytes)
 assert.deepEqual(e.bytes,g.bytes)
 assert.deepEqual(g.bytes,h.bytes)
 assert.deepEqual(g.bytes,j.bytes)
 assert.deepEqual(j.bytes,l.bytes)
 assert.deepEqual(g.bytes,m.bytes)
 assert.deepEqual(g.bytes,p.bytes)
 assert.deepEqual(b.bytes,generatePureZeta(k,bits,n*8,40))
 console.log('COMPACT WASM',hex,bits,n,'baseline_ms',a.ms.toFixed(2),'compact_ms',b.ms.toFixed(2),'delta_ms',c.ms.toFixed(2),'cross_ms',d.ms.toFixed(2),'mod_ms',e.ms.toFixed(2),'cubic_ms',g.ms.toFixed(2),'grid13_ms',h.ms.toFixed(2),'additive_ms',j.ms.toFixed(2),'loggrid_ms',l.ms.toFixed(2),'simd_ms',m.ms.toFixed(2),'prime_ms',p.ms.toFixed(2))
}
console.log('PASS: compact WASM exact byte comparison',cases.length,'conditions; memory baseline',base.memory,'compact',compact.memory,'delta',delta.memory,'cross',cross.memory,'mod',mod.memory,'cubic',cubic.memory,'grid13',grid13.memory,'additive',additive.memory,'loggrid',loggrid.memory,'simd',simd.memory,'prime',prime.memory)
