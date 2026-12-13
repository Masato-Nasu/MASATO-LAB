// Exact reduced-precision experiment for alpha=2+p/q (rational).
// Compute floor(D^2*n^alpha) by integer roots; no floating-point state updates.
function ipow(x,n){return x**BigInt(n)}
function iroot(x,q){
 if(x===0n)return 0n
 let lo=0n,hi=1n<<BigInt(Math.ceil(x.toString(2).length/q))
 while(hi-lo>1n){const m=(lo+hi)>>1n;if(ipow(m,q)<=x)lo=m;else hi=m}
 return ipow(hi,q)<=x?hi:lo
}
function coefficient(D,n,p,q){return iroot(ipow(D*D,q)*ipow(BigInt(n),2*q+p),q)}
function rng(seed){let x=seed>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0}}
function uniform(next,N){const limit=Math.floor(4294967296/N)*N;let v;do{v=next()}while(v>=limit);return v%N}
function advance(states,f){const out=new Set();for(const x of states)out.add(f(x));return Array.from(out)}
const rows=[]
for(const digits of [3,4,5]){
 const D=10n**BigInt(digits),N=Number(D),initial=Array.from({length:N},(_,i)=>i),steps=128,start=100;
 const controls=[]
 for(let r=0;r<32;r++){
  const next=rng((0x9e3779b9^(digits*0x10001+r*0x400003))>>>0);let states=initial;
  const samples=[]
  for(let k=1;k<=steps;k++){states=advance(states,()=>uniform(next,N));if([1,8,32,128].includes(k))samples.push(states.length)}
  controls.push(samples)
 }
 const summary=[0,1,2,3].map(i=>{const values=controls.map(v=>v[i]).sort((a,b)=>a-b);const mean=values.reduce((s,x)=>s+x,0)/values.length;return {mean,min:values[0],max:values.at(-1),sd:Math.sqrt(values.reduce((s,x)=>s+(x-mean)**2,0)/(values.length-1))}})
 for(const [p,q] of [[0,1],[1,16],[1,8],[3,16]]){
  let states=initial,samples=[];
  for(let k=1;k<=steps;k++){
   const A=coefficient(D,start+k-1,p,q)
   // Exact floor: floor(floor(real numerator)/integer denominator).
   states=advance(states,x=>Number(A/(D+BigInt(x))%D))
   if([1,8,32,128].includes(k))samples.push(states.length)
  }
  rows.push({digits,p,q,samples,control:summary})
 }
}
console.log(JSON.stringify(rows,null,2))
