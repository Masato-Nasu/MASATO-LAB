import {pi,e,zeros} from './constants.mjs';
export const kinds='prime composite fib rec collatz thue eck q rudin residue mobius liouville pi e zeros pseudo crypto list formula'.split(' ');
export const modes='ulam arch polar walk walk3 turn grid mod distance delay fft acf recurrence'.split(' ');
export const mask=k=>['prime','composite','residue'].includes(k);
export function random(seed){let x=seed>>>0;return ()=>{x=(x+0x6D2B79F5)>>>0;let t=Math.imul(x^(x>>>15),1|x);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
export function shuffled(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Restricted arithmetic grammar, parsed once. n starts at 1.
function expression(s){
 const tokens=s.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/gi)||[];let i=0;
 const fn={sin:Math.sin,cos:Math.cos,abs:Math.abs,sqrt:Math.sqrt,log:Math.log,floor:Math.floor};
 function parse(p=0){let t=tokens[i++],f;
 if(t==='-'){let a=parse(3);f=n=>-a(n)}
 else if(t==='('){f=parse();if(tokens[i++]!==')')throw Error('()')}
 else if(t==='n')f=n=>n;
 else if(t==='pi')f=()=>Math.PI;
 else if(Object.hasOwn(fn,t)){if(tokens[i++]!=='(')throw Error('()');let a=parse();if(tokens[i++]!==')')throw Error('()');f=n=>fn[t](a(n))}
 else if(t&&Number.isFinite(Number(t)))f=()=>Number(t);else throw Error('式 / Expression');
 const ops={'+':1,'-':1,'*':2,'/':2,'%':2,'^':3};
 while((ops[tokens[i]]||0)>p){let o=tokens[i++],a=f,b=parse(ops[o]-(o==='^'?1:0));f=n=>({'+':(x,y)=>x+y,'-':(x,y)=>x-y,'*':(x,y)=>x*y,'/':(x,y)=>x/y,'%':(x,y)=>x%y,'^':(x,y)=>x**y}[o])(a(n),b(n))}
 return f}
 if(tokens.length>160)throw Error('≤160 tokens');let f=parse();if(i!==tokens.length)throw Error('式 / Expression');return f}
export function series(k,n,s,side='a'){
 n=Math.max(1,Math.min(32768,Math.floor(n)));let r=random((s.seed^(side==='b'?51791:0))>>>0);
 if(k==='list'){let v=s.list.trim().split(/[\s,、]+/);if(!s.list.trim()||v.some(x=>!Number.isFinite(+x)))throw Error('数値リスト / Numeric list');return v.slice(0,n).map(Number)}
 if(k==='formula'){let f=expression(s.formula);return Array.from({length:n},(_,i)=>f(i+1))}
 if(k==='pi'||k==='e')return Array.from((k==='pi'?pi:e).slice(0,n),Number);
 if(k==='zeros')return zeros.slice(0,n);
 if(k==='crypto'){let a=s['bytes'+side];if(typeof a!=='string'||a.length<n*2||!/^[0-9a-f]+$/i.test(a))throw Error('乱数標本 / Random sample');return Array.from({length:n},(_,i)=>parseInt(a.slice(i*2,i*2+2),16))}
 let a=[],seen=new Set([0]),last=new Map(),spf=new Uint32Array(n+1),res=new Set();
 if(['prime','composite','mobius','liouville'].includes(k))for(let i=2;i<=n;i++)if(!spf[i])for(let j=i;j<=n;j+=i)if(!spf[j])spf[j]=i;
 if(k==='residue')for(let i=0;i<s.mod;i++)res.add(i*i%s.mod);
 for(let i=0;i<n;i++){let j=i+1,v=0,p=a[i-1]??0;
 switch(k){
 case 'prime':v=+(j>=2&&spf[j]===j);break;case 'composite':v=+(j>=2&&spf[j]!==j);break;
 case 'fib':if(i>=79)return a;v=i<2?i:p+a[i-2];break;
 case 'rec':v=p-i>=0&&!seen.has(p-i)?p-i:p+i;seen.add(v);break;
 case 'collatz':if(i&&p===1)return a;v=i?(p%2?3*p+1:p/2):s.start;if(!Number.isSafeInteger(v))return a;break;
 case 'thue':v=i?(a[i>>1]^(i&1)):0;break;
 case 'eck':v=i&&last.has(p)?i-1-last.get(p):0;if(i)last.set(p,i-1);break;
 case 'q':v=i<2?1:a[i-p]+a[i-a[i-2]];break;
 case 'rudin':v=i?a[i>>1]*((i&3)===3?-1:1):1;break;
 case 'residue':v=+res.has(j%s.mod);break;
 case 'mobius':case 'liouville':{let f=spf[j],q=j/f;v=j===1?1:k==='mobius'&&q%f===0?0:-a[q-1];break}
 case 'pseudo':v=Math.floor(r()*256);break;default:throw Error('Unknown sequence')}
 a.push(v)}return a}
export function spiral(i){let k=Math.ceil((Math.sqrt(i+1)-1)/2),d=(2*k+1)**2-1-i;
 if(!k)return [0,0];if(d<2*k)return [k-d,-k];if(d<4*k)return [-k,d-3*k];if(d<6*k)return [d-5*k,k];return [k,7*k-d]}
function corr(a,k){let m=a.reduce((x,y)=>x+y,0)/a.length,d=0,v=0;for(let i=0;i<a.length;i++){let x=a[i]-m;d+=x*x;if(i>=k)v+=x*(a[i-k]-m)}return d>0&&k<a.length?v/d:null}
function spectrum(a){let n=2**Math.floor(Math.log2(a.length)),x=a.slice(0,n),y=Array(n).fill(0),m=x.reduce((p,q)=>p+q,0)/n;x=x.map(v=>v-m);
 for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j)[x[i],x[j]]=[x[j],x[i]]}
 for(let l=2;l<=n;l*=2)for(let i=0;i<n;i+=l)for(let j=0;j<l/2;j++){let h=i+j,k=h+l/2,t=-2*Math.PI*j/l,c=Math.cos(t),s=Math.sin(t),u=c*x[k]-s*y[k],v=c*y[k]+s*x[k];x[k]=x[h]-u;y[k]=y[h]-v;x[h]+=u;y[h]+=v}
 return x.slice(0,1+n/2).map((v,i)=>[i/n,(v*v+y[i]*y[i])/n])}
const tau=2*Math.PI;
export function observe(a,isMask,s){
 if(a.some(v=>!Number.isFinite(v)||Math.abs(v)>1e100))throw Error('有限値 |a| ≤ 10¹⁰⁰ / Finite values only');
 let lo=Math.min(...a),hi=Math.max(...a),bins=Array(16).fill(0),pt=[],x=0,y=0,z=0,h=0,n=a.length;
 let power=spectrum(a),peak=power.slice(1).reduce((p,v)=>v[1]>p[1]?v:p,[0,0]);
 for(let v of a)bins[hi===lo?0:Math.min(15,Math.floor((v-lo)/(hi-lo)*16))]++;
 let entropy=-bins.reduce((p,b)=>b?p+b/n*Math.log2(b/n):p,0),mode=s.mode,m=s.mod,ang=s.angle*Math.PI/180;
 if(mode==='fft')pt=power;else if(mode==='acf'){for(let i=0;i<Math.min(129,n);i++){let v=corr(a,i);if(v!==null)pt.push([i,v])}}
 else if(mode==='recurrence'){let len=Math.min(256,n);for(let i=0;i<len;i++)for(let j=0;j<len;j++)if(Math.abs(a[i]-a[j])<=s.eps)pt.push([i,j])}
 else for(let i=0;i<n;i++){let v=a[i],u=hi===lo?1:(v-lo)/(hi-lo),q,t=i*ang,sp=['ulam','arch','grid'].includes(mode);
 if(sp&&isMask&&!v)continue;
 switch(mode){
 case 'ulam':q=spiral(i);break;case 'arch':t=Math.sqrt(i)*ang;q=[t*Math.cos(t),t*Math.sin(t)];break;
 case 'polar':q=[v*Math.cos(t),v*Math.sin(t)];break;case 'grid':q=[i%m,-Math.floor(i/m)];break;
 case 'mod':q=[i%m,((v%m)+m)%m];break;case 'delay':if(i+s.lag>=n)continue;q=[v,a[i+s.lag]];break;
 case 'distance':if(!i)continue;q=[i,Math.abs(v-a[i-1])];break;
 case 'walk':case 'walk3':case 'turn':{let d=((Math.trunc(v)%(mode==='walk3'?6:4))+6*4)%(mode==='walk3'?6:4);
 if(mode==='turn'){h+=v*ang;x+=Math.cos(h);y+=Math.sin(h)}else if(d<4){x+=[1,0,-1,0][d];y+=[0,1,0,-1][d]}else z+=d===4?1:-1;q=[x,y,z];break}
 default:throw Error('Unknown projection')}
 pt.push([q[0],q[1],q[2]||0,sp&&!isMask?0.10+0.9*u:1])}
 let direction=Array(8).fill(0);for(let i=1;i<pt.length;i++){let dx=pt[i][0]-pt[i-1][0],dy=pt[i][1]-pt[i-1][1];if(dx||dy)direction[Math.floor((Math.atan2(dy,dx)/tau+1.0625)*8)%8]++}
 return {a,pt,power,entropy,acf:corr(a,s.lag),peak:peak[1]>0?peak[0]:null,direction,lo,hi}}
export function run(s){let a=series(s.a,s.n,s),b,mb=mask(s.b),r=random(s.seed^0x53514d);
 if(s.b==='shuffle'||s.b==='control'&&mask(s.a)){b=shuffled(a,r);mb=mask(s.a)}
 else if(s.b==='control'){let lo=Math.min(...a),hi=Math.max(...a);b=a.map(()=>lo+(hi-lo)*r())}
 else b=series(s.b,s.n,s,'b');
 return [observe(a,mask(s.a),s),observe(b,mb,s)]}

