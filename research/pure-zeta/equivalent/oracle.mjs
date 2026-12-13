import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const keys=[0xf12a53ae31257acd237614afd213fec1n,0x54762134671542ab8933ce218123651an]
const data=readFileSync(process.argv[2])
let offset=0
for(const k of keys){
 let seen=0
 const bytes=generatePureZeta(k,128,524288,40,()=>{},({state,n})=>{
  assert.equal(n,++seen)
  for(let w=0;w<5;w++,offset+=4){
   assert.equal(data.readUInt32LE(offset),Number(state&0xffffffffn))
   state>>=32n
  }
  assert.equal(state,0n)
 })
 assert.equal(seen,524328)
 assert.equal(Buffer.compare(bytes,data.subarray(offset,offset+65536)),0)
 offset+=65536
 console.log('PASS JS trace >=320 bits vs candidates: 524328 states, 65536 bytes')
}
assert.equal(offset,data.length)
