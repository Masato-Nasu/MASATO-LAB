import {gen,num,bytes,join,equal,magic,roles,P,xor} from './mdl68-core-stream.mjs'
export const LIMIT=10_000_000_000, BLOCK=262144, HEAD=80, TAG=66
export class Fold {
  constructor(r){this.r=r;this.h=1n;this.tail=new Uint8Array(0);this.n=0}
  update(a){this.n+=a.length;const data=this.tail.length?join(this.tail,a):a;let h=this.h;const end=data.length-data.length%64;for(let i=0;i<end;i+=64)h=(h*this.r+num(data.subarray(i,i+64)))%P;this.h=h;this.tail=data.slice(end)}
  digest(){let h=this.h;if(this.tail.length){const b=new Uint8Array(64);b.set(this.tail);h=(h*this.r+num(b))%P}return (h*this.r+BigInt(this.n))%P}
  tag(u){return bytes((this.digest()*this.r+u)%P,TAG)}
}
export function slots(n){if(!Number.isSafeInteger(n)||n<0||n>LIMIT)throw Error('size');return Math.ceil(n/BLOCK)+1}
export function derive(k,rs,n,s){const m=slots(n),raw=gen(rs[2],m*64,num(s)<<9n),seen=new Set([0n,k,...rs]),ks=[];for(let i=0;i<m;i++){const v=num(raw.subarray(i*64,(i+1)*64));if(seen.has(v))throw Error('child');seen.add(v);ks.push(v)}const t=gen(ks[0],130),r=num(t.slice(0,64)),u=num(t.slice(64))&P;if(!r||u===P)throw Error('auth material');return {r,u,ks:ks.slice(1)}}
async function read(file,off,n){const a=new Uint8Array(await file.slice(off,off+n).arrayBuffer());if(a.length!==n)throw Error('read');return a}
async function scan(file,start,n,fold,progress,stage){for(let off=0;off<n;off+=BLOCK){fold.update(await read(file,start+off,Math.min(BLOCK,n-off)));progress(stage,Math.min(off+BLOCK,n),n)}}
export async function transformFile(file,k,mode,sink,progress=()=>{}){
 const rs=roles(k);let n,s,h,r,u,ks,mac,plain,preview='';
 if(mode==='encrypt'){
  n=file.size;slots(n);plain=new Fold(rs[0]);await scan(file,0,n,plain,progress,'seed');s=gen(rs[1],64,plain.digest());h=join(magic,bytes(BigInt(n),8),s);
 }else if(mode==='decrypt'){
  if(file.size<HEAD+TAG||file.size>LIMIT+HEAD+TAG)throw Error('size');h=await read(file,0,HEAD);if(!equal(h.slice(0,8),magic))throw Error('header');const v=num(h.slice(8,16));if(v>BigInt(LIMIT))throw Error('size');n=Number(v);if(file.size!==n+HEAD+TAG)throw Error('length');s=h.slice(16);
 }else throw Error('mode');
 progress('keys',0,1);({r,u,ks}=derive(k,rs,n,s));progress('keys',1,1);
 mac=new Fold(r);mac.update(h);
 if(mode==='decrypt'){
  await scan(file,HEAD,n,mac,progress,'auth');const tag=await read(file,HEAD+n,TAG);if(!equal(tag,mac.tag(u)))throw Error('authentication');mac=new Fold(r);mac.update(h);
 }else await sink.write(h);
 plain=new Fold(rs[0]);
 for(let i=0,off=0;off<n;i++,off+=BLOCK){const a=await read(file,(mode==='decrypt'?HEAD:0)+off,Math.min(BLOCK,n-off)),b=xor(a,ks[i]);if(mode==='encrypt'){plain.update(a);mac.update(b)}else{mac.update(a);plain.update(b)}if(i===0)preview=Array.from((mode==='encrypt'?b:a).slice(0,256),x=>x.toString(16).padStart(2,'0')).join('');await sink.write(b);progress('transform',Math.min(off+BLOCK,n),n)}
 if(!equal(gen(rs[1],64,plain.digest()),s))throw Error('seed mismatch');
 if(mode==='encrypt')await sink.write(mac.tag(u));else{if(!equal(await read(file,0,HEAD),h)||!equal(await read(file,HEAD+n,TAG),mac.tag(u)))throw Error('authentication recheck')}
 return {size:n,seed:s,preview}
}
