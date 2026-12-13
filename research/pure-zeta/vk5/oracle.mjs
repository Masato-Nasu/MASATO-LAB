import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const keys=[0xf12a53ae31257acd237614afd213fec1n,0x54762134671542ab8933ce218123651an]
const run=name=>spawnSync('./'+name,[],{maxBuffer:32*1024**2})
const normal=run('oracle')
assert.equal(normal.status,0)
const bad=run('ambiguous')
assert.equal(bad.status,4)
assert.equal(bad.stdout.length,0)
assert.equal(bad.stderr.toString(),'status=75\n')
console.log('Injected ambiguity at n=75 rejected without partial output. Recomputing via JS reference.')
let offset=0
for(const k of keys){
 let seen=0
 const bytes=generatePureZeta(k,128,524288,40,()=>{},({state,n})=>{
  assert.equal(n,++seen)
  for(let w=0;w<5;w++,offset+=4){
   assert.equal(normal.stdout.readUInt32LE(offset),Number(state&0xffffffffn))
   state>>=32n
  }
  assert.equal(state,0n)
 })
 assert.equal(seen,524328)
 assert.equal(Buffer.compare(bytes,normal.stdout.subarray(offset,offset+65536)),0)
 offset+=65536
 console.log('PASS JS trace >=320 bits vs lazy: 524328 states, 65536 bytes')
}
assert.equal(offset,normal.stdout.length)
