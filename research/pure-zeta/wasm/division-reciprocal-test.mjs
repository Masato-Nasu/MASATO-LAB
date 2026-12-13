import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
async function load(n){return (await WebAssembly.instantiate(await readFile(new URL(n,import.meta.url)))).instance.exports}
const a=await load('./division-baseline.wasm'),b=await load('./division-reciprocal.wasm')
const D=10n**40n,M=(1n<<32n)-1n
let seed=0x123456789abcdefn
function word(){seed^=seed<<13n;seed^=seed>>7n;seed^=seed<<17n;seed&=(1n<<64n)-1n;return seed&M}
function random(n){let x=0n;for(let i=0;i<n;i++)x=(x<<32n)|word();return x}
function set(v,p,n,x){for(let i=0;i<n;i++){v[p+i]=Number(x&M);x>>=32n}}
function get(v,p,n){let x=0n;for(let i=n-1;i>=0;i--)x=(x<<32n)|BigInt(v[p+i]);return x}
const data=[]
for(let i=0;i<50000;i++){
 const d=i%5===0?D:i%5===1?2n*D-1n:i%5===2?(1n<<133n):D+random(5)%D
 let x
 if(i%3===0)x=random(10)
 else {const q=random(5),r=i%3===1?d-1n:0n;x=q*d+r}
 data.push([x,d])
}
for(const e of [a,b]){
 const v=new Uint32Array(e.memory.buffer,e.vector_ptr(),30)
 for(const [x,d] of data){set(v,0,10,x);set(v,10,5,d);e.vector_div();assert.equal(get(v,15,10),x/d);assert.equal(get(v,25,5),x%d)}
}
console.log('PASS: 50000 independent BigInt quotient/remainder vectors per engine')
const x=await load('./division-full-baseline.wasm'),y=await load('./division-full-reciprocal.wasm')
function run(e,k,n){
 const v=new Uint32Array(e.memory.buffer,e.key_ptr(),4);set(v,0,4,k)
 try{const t=performance.now();assert.equal(e.generate(n,128),0);const ms=performance.now()-t;return {ms,bytes:new Uint8Array(e.memory.buffer,e.result_ptr(),n).slice(),states:new Uint32Array(e.memory.buffer,e.trace_ptr(),(8*n+40)*5).slice()}}finally{e.clear_private(n)}
}
const ratios=[]
let steps=0
for(let i=0;i<10;i++){
 const k=i===0?0n:i===1?1n:random(4),n=65536
 let u,v
 if(i%2){v=run(y,k,n);u=run(x,k,n)}else{u=run(x,k,n);v=run(y,k,n)}
 assert.deepEqual(u.bytes,v.bytes);assert.deepEqual(u.states,v.states)
 steps+=8*n+40
 if(i>=2)ratios.push(u.ms/v.ms)
 console.log('RECIPROCAL BENCH',JSON.stringify({i,baselineMs:u.ms,reciprocalMs:v.ms}))
}
ratios.sort((a,b)=>a-b)
console.log('RECIPROCAL MEDIAN PAIRED SPEEDUP',(ratios[3]+ratios[4])/2)
console.log('PASS: full state equality',steps)
