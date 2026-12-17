import {gen,num} from './engine/core.mjs'
import {chain,round} from './chain4.mjs'
export function initial(s){return chain(s,(v,b,i)=>i<66?round(v,b,i):v)}
export function F(r,i){
 const a=gen((r<<256n)|1n,64,BigInt(2*i+133))
 try{return num(a.subarray(0,32))^num(a.subarray(32))}finally{a.fill(0)}
}
export function permute(x,n,f,reverse=false){
 const b=BigInt(n),mask=(1n<<b)-1n
 let l=x>>b,r=x&mask
 for(let i=0;i<66;i++){
  if(reverse)[l,r]=[r^f(l,65-i),l]
  else [l,r]=[r,l^f(r,i)]
 }
 return (l<<b)|r
}
export function apply(x,reverse=false,n=256,f=F){
 if(x<=0n||x>=1n<<BigInt(2*n))throw Error('range')
 const y=permute(x,n,f,reverse)
 return y||permute(0n,n,f,reverse)
}
