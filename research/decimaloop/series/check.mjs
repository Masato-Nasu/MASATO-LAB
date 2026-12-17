import {initGenerator} from '../v1/code/engine/backend.mjs'
import {gen,encrypt,decrypt,resetGenerator} from '../v1/code/engine/core.mjs'
import assert from 'node:assert/strict'
const k=(1n<<511n)+12345n
console.log('bytes,trial,js_ms,wasm_ms')
for(const n of [64,1024,4096]){
 const run=()=>{const t=performance.now(),a=gen(k,n);return [a,performance.now()-t]}
 for(let j=-1;j<5;j++){
  const pair=[]
  for(const i of [j&1,1-(j&1)]){
   if(i)assert.equal(await initGenerator(),'WASM');else resetGenerator()
   if(i)gen(k,64)
   pair[i]=run()
  }
  assert.deepEqual(pair[0][0],pair[1][0])
  if(j>=0)console.log([n,j,pair[0][1],pair[1][1]].join(','))
 }
}
assert.equal(await initGenerator(),'WASM')
for(const n of [0,1,63,64,65,1024,4096,32768]){
 const a=Uint8Array.from({length:n},(_,i)=>i*17+1),x=encrypt(a,k)
 assert.equal(x.length,n+146);assert.deepEqual(x,encrypt(a,k));assert.deepEqual(decrypt(x,k),a)
 for(const i of [16,x.length-1]){
  const y=x.slice();y[i]^=1;assert.throws(()=>decrypt(y,k))
 }
}
console.error('8 round trips, 8 exact repeats, 16 rejected mutations')
