// Exact enumeration, alpha=2, decimal precision 5.
// Floating point is used only for descriptive statistics, not state updates.
const D=100000n,N=Number(D), starts=[1,3,10,100,1000,10000]
function stats(counts){
 let distinct=0,max=0,ss=0,entropy=0,total=0
 const bins=Array(10).fill(0)
 for(let j=0;j<N;j++){
  const c=counts[j];if(!c)continue
  total+=c;distinct++;max=Math.max(max,c);ss+=c*c
  const p=c/N;entropy-=p*Math.log2(p);bins[Math.floor(j*10/N)]+=c
 }
 if(total!==N)throw Error('mass not conserved')
 return {distinct,max,collisionDistinct:(ss-N)/(N*(N-1)),entropy,digitTV:bins.reduce((s,c)=>s+Math.abs(c/N-.1),0)/2,bins}
}
function advance(counts,n){
 const A=D*D*BigInt(n)**2n,next=new Uint32Array(N)
 for(let x=0;x<N;x++)if(counts[x])next[Number(A/(D+BigInt(x))%D)]+=counts[x]
 return next
}
const oneStep=starts.map(n=>({n,...stats(advance(new Uint32Array(N).fill(1),n))}))
const trajectories=[]
for(const start of [1,3,100,1000]){
 let counts=new Uint32Array(N).fill(1),previous=N
 for(let k=0;k<128;k++){
  counts=advance(counts,start+k)
  if([0,1,3,7,15,31,63,127].includes(k)){
   const s=stats(counts)
   if(s.distinct>previous)throw Error('support must not increase')
   previous=s.distinct
   trajectories.push({start,steps:k+1,...s})
  }
 }
}
// Fresh independent random mapping comparator: expected occupancy for one step.
// Iterated mean-field occupancy approximation, not the exact expected trajectory.
const expectedUniformMap=-N*Math.expm1(N*Math.log1p(-1/N))
let mf=N;const meanField=[]
for(let k=0;k<128;k++){mf=-N*Math.expm1(mf*Math.log1p(-1/N));if([0,1,3,7,15,31,63,127].includes(k))meanField.push({steps:k+1,approxDistinct:mf})}
console.log(JSON.stringify({precision:5,alpha:2,N,expectedUniformMap,uniformMapPairCollision:1/N,oneStep,trajectories,meanField},null,2))
