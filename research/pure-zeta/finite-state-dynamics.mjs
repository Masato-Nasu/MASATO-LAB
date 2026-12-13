// Exact finite-state experiment for integer exponent alpha=2.
// Reduced precision is a toy model, not a security assessment of 40 decimal digits.
const rows=[]
function experiment(digits,start,steps){
 const D=10**digits, d=BigInt(D),dd=d*d
 let states=Array.from({length:D},(_,i)=>i)
 for(let n=start;n<start+steps;n++){
  const a=dd*BigInt(n)**2n
  const next=new Set()
  for(const x of states)next.add(Number(a/(d+BigInt(x))%d))
  const k=states.length
  const randomExpected=-D*Math.expm1(k*Math.log1p(-1/D))
  states=Array.from(next)
  if(n-start<5||[9,19,39,79,159,255].includes(n-start))
   rows.push({digits,start,n,inputDistinct:k,outputDistinct:states.length,randomExpected:Number(randomExpected.toFixed(2))})
 }
}
for(const digits of [3,4,5])for(const start of [1,3,100])experiment(digits,start,256)
console.log(JSON.stringify(rows,null,2))
// Exact 40-digit states, alpha=2, adjacent initial states.
const D=10n**40n
let a=D/2n,b=a+1n,near=[]
for(let n=1;n<=40;n++){
 const c=D*D*BigInt(n)**2n
 a=c/(D+a)%D;b=c/(D+b)%D
 const delta=a>b?a-b:b-a
 near.push({n,delta:delta.toString()})
}
console.log('adjacent 40-digit initial states',JSON.stringify(near))
