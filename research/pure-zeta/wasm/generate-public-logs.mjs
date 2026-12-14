// Build-time public data only. Certify floor(2^224 * ln(p)) for every prime
// in the supported range, using directed integer bounds at 288 bits.
import {writeFileSync} from 'node:fs'
const MAX=8*69634+40, P=288n,S=1n<<P,M=S-1n,drop=P-224n
const ceil=(a,b)=>(a+b-1n)/b
function mul(a,b){return [(a[0]*b[0])>>P,(a[1]*b[1]+M)>>P]}
function logRatio(n,d){
 if(n===d)return [0n,0n]
 if(n<d||n>2n*d)throw Error('ratio')
 const z=[(n-d)*S/(n+d),ceil((n-d)*S,n+d)]
 const z2=mul(z,z);let term=z,lo=0n,hi=0n
 for(let odd=1n;;odd+=2n){
  lo+=term[0]/odd;hi+=ceil(term[1],odd);term=mul(term,z2)
  if(term[1]<=2n)return [2n*lo,2n*(hi+ceil(9n*term[1],8n))]
 }
}
const ln2=logRatio(2n,1n),grid=Array.from({length:256},(_,j)=>logRatio(BigInt(256+j),256n))
function logFloor(p){
 const k=31-Math.clz32(p),f=2**k,j=Math.floor(p*256/f)-256
 const t=logRatio(BigInt(p)*256n,BigInt(f)*BigInt(256+j)),g=grid[j]
 const lo=(ln2[0]*BigInt(k)+g[0]+t[0])>>drop
 const hi=(ln2[1]*BigInt(k)+g[1]+t[1])>>drop
 if(lo!==hi)throw Error('uncertified floor '+p)
 return lo
}
const factors=new Uint32Array(MAX+1)
for(let i=2;i*i<=MAX;i++)if(!factors[i])for(let j=i*i;j<=MAX;j+=i)if(!factors[j])factors[j]=i
const lines=['/* Generated from public primes by generate-public-logs.mjs. */','static const U public_logs[] = {']
let count=0
for(let p=2;p<=MAX;p++)if(!factors[p]){
 let v=logFloor(p),words=[]
 for(let i=0;i<8;i++){words.push('0x'+(v&0xffffffffn).toString(16).padStart(8,'0')+'u');v>>=32n}
 if(v)throw Error('overflow')
 lines.push(' {{'+words.join(',')+'}},');count++
}
lines.push('};','')
if(count!==45863)throw Error('unexpected prime count')
writeFileSync(new URL('./public-log-table.h',import.meta.url),lines.join('\n'))
console.log('PASS: certified public logarithm floors',count,'binary table bytes',count*32)
