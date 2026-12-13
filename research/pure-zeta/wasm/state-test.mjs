import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(new URL('./state-kernel.wasm',import.meta.url)))
const cap=e.capacity(),a=new Uint32Array(e.memory.buffer,e.input_ptr(),cap*10),o=new Uint32Array(e.memory.buffer,e.output_ptr(),cap*5),bits=new Uint32Array(e.memory.buffer,e.bits_ptr(),cap),D=10n**40n,B=D/10n,S=10n**75n
function put(i,x){for(let j=0;j<10;j++){a[i*10+j]=Number(x&0xffffffffn);x>>=32n}assert.equal(x,0n)}
function get(i){let x=0n;for(let j=4;j>=0;j--)x=(x<<32n)|BigInt(o[i*5+j]);return x}
let seed=0x45372c71n
function rnd(){seed=BigInt.asUintN(64,seed^(seed<<13n));seed^=seed>>7n;seed=BigInt.asUintN(64,seed^(seed<<17n));return seed}
const data=Array.from({length:65536},(_,i)=>i<10000?S*BigInt(i+1)**2n:((rnd()<<224n)|(rnd()<<160n)|(rnd()<<96n)|(rnd()<<32n)|rnd())&((1n<<293n)-1n))
let state=D/2n,checks=0
e.reset()
for(let off=0;off<data.length;off+=cap){
 const n=Math.min(cap,data.length-off)
 for(let i=0;i<n;i++)put(i,data[off+i])
 assert.equal(e.run_batch(n),0)
 for(let i=0;i<n;i++){
  state=(100000n*data[off+i]/(D+state))%D
  assert.equal(get(i),state)
  assert.equal(bits[i],Number(state/B%2n))
  checks++
 }
}
console.log('PASS',checks,'state and bit comparisons')
let t=performance.now()
e.reset()
for(let off=0;off<data.length;off+=cap){
 for(let i=0;i<cap;i++)put(i,data[off+i])
 assert.equal(e.run_batch(cap),0)
}
console.log('wasm including packing ms',performance.now()-t)
t=performance.now();state=D/2n;let check=0
for(const v of data){state=(100000n*v/(D+state))%D;check+=Number(state/B%2n)}
console.log('JS ms',performance.now()-t,'checksum',check)
assert.equal(get(cap-1),state)
