// Follow-up to exploratory low occupancy at n=100, precision=5, step=32.
// Fixed primary endpoint: distinct state count after 32 steps, alpha=2.
// New nonoverlapping schedules; no production security inference.
// Controls use xoshiro128** with splitmix-style seeded words and unbiased bounded sampling.
const N=100000,D=BigInt(N),steps=32,starts=[211,379,547,719,887,1051,1223,1399,1571,1747,1913,2089],reps=128;
function makeRng(seed){
 let z=seed>>>0;
 function init(){z=(z+0x9e3779b9)>>>0;let x=z;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return (x^(x>>>15))>>>0}
 let a=init(),b=init(),c=init(),d=init();
 const rot=(v,k)=>((v<<k)|(v>>>(32-k)))>>>0;
 return ()=>{const out=Math.imul(rot(Math.imul(b,5),7),9)>>>0,t=b<<9;c^=a;d^=b;b^=c;a^=d;c^=t;d=rot(d,11);return out}
}
function uniform(next){const limit=Math.floor(4294967296/N)*N;let v;do{v=next()}while(v>=limit);return v%N}
function simulate(start){
 let states=Array.from({length:N},(_,i)=>i);
 for(let j=0;j<steps;j++){const A=D*D*BigInt(start+j)**2n;const next=new Set();for(const x of states)next.add(Number(A/(D+BigInt(x))%D));states=Array.from(next)}
 return states.length
}
function control(seed){
 const rng=makeRng(seed),seen=new Uint32Array(N);let k=N;
 for(let j=1;j<=steps;j++){let count=0;for(let i=0;i<k;i++){const v=uniform(rng);if(seen[v]!==j){seen[v]=j;count++}}k=count}return k
}
const observed=starts.map(start=>({start,count:simulate(start)}));
const controls=Array.from({length:reps},(_,i)=>control((0x93a670d1+Math.imul(i+1,0x9e3779b9))>>>0));
const mean=controls.reduce((a,b)=>a+b,0)/reps,sd=Math.sqrt(controls.reduce((a,b)=>a+(b-mean)**2,0)/(reps-1));
const obsMean=observed.reduce((a,b)=>a+b.count,0)/observed.length;
let low=observed.filter(x=>x.count<mean).length;
console.log(JSON.stringify({N,steps,starts,reps,observed,controls,mean,sd,min:Math.min(...controls),max:Math.max(...controls),obsMean,low,descriptiveZ:(obsMean-mean)/sd},null,2));
