import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
for (const [g,f] of [['A',0],['B',4]]) {
 const data=readFileSync(process.argv[2]+'/'+f)
 const k=BigInt('0x'+createHash('sha256').update('DL-digits-v1/'+g+'/0').digest('hex').slice(0,32))
 let count=0
 generatePureZeta(k,128,524288,40,()=>{},({n,state})=>{
  if(n<=40)return
  const digits=state.toString().padStart(40,'0')
  const base=3*(n-41)
  for(const [i,j] of [[0,0],[1,1],[2,39]])assert.equal(data[base+i],Number(digits[j]))
  count++
 })
 assert.equal(count,524288)
 console.log(g,'PASS 524288 positions, decimal digits 1/2/40 vs JS >=320 bits')
}
