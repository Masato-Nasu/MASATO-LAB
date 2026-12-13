// Research harness: compare complete output bytes to the established JS engine.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(new URL('./full-engine.wasm',import.meta.url)))
const key=new Uint32Array(e.memory.buffer,e.key_ptr(),4)
const out=new Uint8Array(e.memory.buffer,e.result_ptr(),e.max_bytes())
function runWasm(k,bits,n){
  if(typeof k!=='bigint'||!Number.isInteger(bits)||bits<1||bits>128||k<0n||k>=(1n<<BigInt(bits))||!Number.isInteger(n)||n<1||n>e.max_bytes())throw Error('invalid input')
  let temp=k
  for(let i=0;i<4;i++){key[i]=Number(temp&0xffffffffn);temp>>=32n}
  let status
  try{
    status=e.generate(n,bits)
    if(status===0)return {status,bytes:out.slice(0,n)}
    // Never consume an uncertified partial output.
    return {status,bytes:null}
  }finally{key.fill(0);out.fill(0)}
}
const cases=[
 ['0',128,2048],['1',128,2048],['ffffffffffffffffffffffffffffffff',128,2048],['1',1,2048],
 ['8abcde0123456789abcdef0123456789',128,65536],['deadbeefdeadbeef0123456789abcdef',128,69634],
 ['80000000000000000000000000000000',128,65536],['8abcde0123456789abcdef0123456789',128,65536]
]
let exact=0,fallback=0
for(const [hex,bits,n] of cases){
 const k=BigInt('0x'+hex)
 let t=performance.now(),w=runWasm(k,bits,n),wasmMs=performance.now()-t
 t=performance.now()
 const js=generatePureZeta(k,bits,n*8,40),jsMs=performance.now()-t
 const bytes=w.bytes??js
 if(w.status===0){assert.deepEqual(bytes,js);exact++}else fallback++
 console.log('FULL WASM',hex,bits,n,'status',w.status,'wasm_ms',wasmMs.toFixed(2),'js_ms',jsMs.toFixed(2))
}
assert.equal(exact,cases.length)
assert.equal(fallback,0)
assert.throws(()=>runWasm(2n,1,1),/invalid input/)
assert.throws(()=>runWasm(1n,128,e.max_bytes()+1),/invalid input/)
assert.equal(e.generate(0,128),-1)
assert.equal(e.generate(1,129),-1)
console.log('PASS: full WASM exact byte comparison',exact,'conditions; fallback',fallback,'memory bytes',e.memory.buffer.byteLength)
