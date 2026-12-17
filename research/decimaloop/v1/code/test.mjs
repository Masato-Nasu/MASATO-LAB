import {initial,apply,F} from './lab.mjs'
import {round} from './chain4.mjs'
import {initGenerator} from './engine/backend.mjs'
import assert from 'node:assert/strict'
assert.equal(await initGenerator(),'WASM')
console.log('sample,old_ms,new_ms')
for(let i=-1;i<10;i++){
 const x=initial('sample'+i),times=[]
 for(let j of [i&1,1-(i&1)]){
  let y=x,t=performance.now()
  if(j)y=apply(x)
  else for(let k=66;k<132;k++)y=round(y,0n,k)
  times[j]=performance.now()-t
  if(j)assert.equal(apply(y,true),x)
 }
 if(i>=0)console.log(i+','+times.join(','))
}
