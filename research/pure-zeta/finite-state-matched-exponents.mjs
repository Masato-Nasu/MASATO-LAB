// Matched exploratory extension to the fixed holdout experiment.
// Exact rational coefficients, same schedules; no independent confirmation claim.
const D=100000n,N=Number(D),starts=[211,379,547,719,887,1051,1223,1399,1571,1747,1913,2089],steps=32;
function root(x,q){const e=BigInt(q);let lo=0n,hi=1n<<BigInt(Math.ceil(x.toString(2).length/q));while(hi-lo>1n){let m=(hi+lo)>>1n;if(m**e<=x)lo=m;else hi=m}return hi**e<=x?hi:lo}
function run(start,p,q){let states=Array.from({length:N},(_,i)=>i);const scale=(D*D)**BigInt(q);
 for(let j=0;j<steps;j++){const A=root(scale*BigInt(start+j)**BigInt(2*q+p),q);const next=new Set();for(const x of states)next.add(Number(A/(D+BigInt(x))%D));states=Array.from(next)}return states.length}
const rows=[];for(const [p,q] of [[0,1],[1,16],[1,8],[3,16]]){const counts=starts.map(s=>run(s,p,q));rows.push({alpha:2+p/q,counts,mean:counts.reduce((a,b)=>a+b,0)/counts.length})}console.log(JSON.stringify({starts,steps,rows},null,2))
