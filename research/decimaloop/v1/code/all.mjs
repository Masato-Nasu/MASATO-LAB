import {apply,permute,F} from './lab.mjs'
import {initGenerator} from './engine/backend.mjs'
import assert from 'node:assert/strict'
assert.equal(await initGenerator(),'WASM')
const table=Array.from({length:66},(_,i)=>Array.from({length:32},(_,r)=>F(BigInt(r),i)))
for(let n of [4,5]){
 const f=(r,i)=>table[i][Number(r)]&((1n<<BigInt(n))-1n)
 const s=new Set(),t=new Set()
 for(let x=0n;x<1n<<BigInt(2*n);x++){
  let y=permute(x,n,f);s.add(y);assert.equal(permute(y,n,f,true),x)
  if(x){y=apply(x,false,n,f);assert(y);t.add(y);assert.equal(apply(y,true,n,f),x)}
 }
 console.log(2*n,s.size,t.size,'inverse OK')
}
