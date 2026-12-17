
'use strict';
const Q=1n<<1280n,D=10n**160n,SCALE=10n**315n,P=(1n<<521n)-1n, DEN=1n<<514n, MAX=32768;
const ceil=(a,b)=>(a+b-1n)/b;
const logs=new Map();
function logPart(a,b){const l=a*Q/b,h=ceil(a*Q,b);const ll=l*l/Q,hh=ceil(h*h,Q);let x=l,y=h,s=0n,t=0n;for(let j=1n;j<2000n;j+=2n){s+=x/j;t+=ceil(y,j);if(y<=2n)return [2n*s,2n*t+2n];x=x*ll/Q;y=ceil(y*hh,Q);}throw Error('log interval');}
const log2=logPart(1n,3n);
function logN(n){if(logs.has(n))return logs.get(n);let b=1n,k=0n;while(b*2n<=BigInt(n)){b*=2n;k++;}const [l,h]=logPart(BigInt(n)-b,BigInt(n)+b);const v=[l+k*log2[0],h+k*log2[1]];logs.set(n,v);return v;}
function expBounds(l,h){if(h>4n*Q)throw Error('exp range');let x=Q,y=Q,s=Q,t=Q;for(let j=1n;j<1000n;j++){x=x*l/(Q*j);y=ceil(y*h,Q*j);s+=x;t+=y;if(j>=8n&&y<=2n)return [s,t+2n];}throw Error('exp interval');}
function referenceGen(k,len,H=0n){if(k<=0n||k>=1n<<512n)throw Error('key');let state=D/2n+D*H/(1n<<522n),out=new Uint8Array(len),pos=0;for(let n=1;n<=80+Math.ceil(len/20);n++){let a,b;if(n===1){a=b=SCALE;}else{const [l,h]=logN(n),[e,f]=expBounds(k*l/DEN,ceil(k*h,DEN)),z=SCALE*BigInt(n*n);a=e*z/Q;b=f*z/Q;}const div=D+state,q=100000n*a/div;if(q!==100000n*b/div)throw Error('精度境界：計算を中止しました');state=q%D;if(n>80){const s=state.toString().padStart(160,'0');for(let i=0;i<160&&pos<len;i+=8){let v=0;for(let j=0;j<8;j++)v=v*2+(Number(s[i+j])&1);out[pos++]=v;}}}return out;}
const num=a=>{let v=0n,i=0;const d=new DataView(a.buffer,a.byteOffset,a.byteLength);for(;i+8<=a.length;i+=8)v=(v<<64n)+d.getBigUint64(i);for(;i<a.length;i++)v=(v<<8n)+BigInt(a[i]);return v;};
const bytes=(v,n)=>{const a=new Uint8Array(n);for(let i=n-1;i>=0;i--){a[i]=Number(v&255n);v>>=8n;}return a;};
const join=(...a)=>{const r=new Uint8Array(a.reduce((s,v)=>s+v.length,0));let i=0;for(const v of a){r.set(v,i);i+=v.length;}return r;};
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('');
function unhex(s){s=s.replace(/\s/g,'');if(s.length%2||!/^([0-9a-fA-F]{2})*$/.test(s)||s.length>2*(MAX+146))throw Error('暗号文の形式');return Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));}
const magic=Uint8Array.of(77,68,76,54,56,0,0,1);
function fold(a,r){let h=1n;for(let i=0;i<a.length;i+=64){const b=new Uint8Array(64);b.set(a.subarray(i,i+64));h=(h*r+num(b))%P;}return (h*r+BigInt(a.length))%P;}
function roles(k){if(k<=0n||k>=1n<<512n)throw Error('key');const a=gen(k,192),r=[num(a.slice(0,64)),num(a.slice(64,128)),num(a.slice(128))];if(new Set([k,0n,...r]).size!==5)throw Error('roles');return r;}
function seed(a,r){return gen(r[1],64,fold(a,r[0]));}
function derive(k,r,n,s){const a=gen(r[2],n?128:64,num(s)<<9n),c=[num(a.slice(0,64))];if(n)c.push(num(a.slice(64)));if(new Set([0n,k,...r,...c]).size!==5+c.length)throw Error('child');const t=gen(c[0],130),v=num(t.slice(0,64)),u=num(t.slice(64))&P;if(!v||u===P)throw Error('auth');return [v,u,c[1]];}
const mac=(a,r,u)=>bytes((fold(a,r)*r+u)%P,66);
const xor=(a,k)=>{if(!a.length)return a;const b=gen(k,a.length);return a.map((v,i)=>v^b[i]);};
function encrypt(a,k){if(a.length>MAX)throw Error('最大32768バイト');const r=roles(k),s=seed(a,r),[v,u,c]=derive(k,r,a.length,s),body=join(magic,bytes(BigInt(a.length),8),s,xor(a,c));return join(body,mac(body,v,u));}
function decrypt(a,k){if(a.length<146||!equal(a.slice(0,8),magic))throw Error('ヘッダー異常');const n=num(a.slice(8,16));if(n>BigInt(MAX)||a.length!==Number(n)+146)throw Error('長さ異常');const s=a.slice(16,80),r=roles(k),[v,u,c]=derive(k,r,Number(n),s),body=a.slice(0,-66);if(!equal(a.slice(-66),mac(body,v,u)))throw Error('改ざん・鍵不一致：認証失敗');const p=xor(a.slice(80,-66),c);if(!equal(s,seed(p,r)))throw Error('初期値不一致');return p;}

export {encrypt,decrypt,hex,unhex,gen,MAX,num,bytes,join,equal,magic,roles,P,xor};

let gen=referenceGen;
export function setGenerator(fn){if(typeof fn!=="function")throw Error("generator");gen=fn;}

export function resetGenerator(){gen=referenceGen;}
