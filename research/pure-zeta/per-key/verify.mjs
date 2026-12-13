import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=readFileSync('tests.csv','utf8').trim().split('\n').slice(1).map(x=>x.split(','))
const chosen=new Map()
for(const g of ['P','F','S']){
 const ordered=rows.filter(r=>r[0]===g).sort((a,b)=>+a[4]-b[4])
 const row=ordered[0]
 chosen.set(g+row[1],row)
}
for(const [id,[g,s]] of chosen){
 const i=Number(s)
 const h=x=>BigInt('0x'+createHash('sha256').update(x).digest('hex').slice(0,32))
 let k
 if(g==='F')k=h('DL-by-key-v1/'+i)
 else if(g==='P')k=h('DL-digits-v1/'+(i<64?'A':'B')+'/'+(i%64))
 else{
  const mask=2n**128n-1n
  const base=i<2?0n:1n<<BigInt(Math.floor((i-2)/2))
  k=i%2?base^mask:base
 }
 const data=readFileSync(process.argv[2]+'/'+g+Math.floor(i/16))
 let seen=0
 const stream=generatePureZeta(k,128,524288,40,()=>{},({n,state})=>{
  if(n<=40)return
  const pos=(i%16)*524288+n-41
  assert.equal(Number(state/10n**39n),data[3*pos])
  seen++
 })
 assert.equal(seen,524288)
 for(let j=0;j<524288;j++)assert.equal(stream[j>>3]>>(7-j%8)&1,data[3*((i%16)*524288+j)]&1)
 console.log(id,'PASS 524288 digits and bits JS >=320')
}
