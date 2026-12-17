import {gen,num} from './engine/core.mjs'
const utf8=new TextEncoder()
const start=num(utf8.encode('DCMLX004'))<<448n
export function chain(text,step){
 if(typeof text!=='string'||!text.isWellFormed()||!text.length||text.length>4096)throw Error('input')
 const p=utf8.encode(text),buf=new Uint8Array(66*63)
 try{
  if(p.length>4096)throw Error('input')
  buf.set(p);buf[p.length]=128
  let v=start
  for(let i=0;i<66;i++)v=step(v,num(buf.subarray(63*i,63*i+63)),i)
  for(let i=66;i<132;i++)v=step(v,0n,i)
  return v
 }finally{p.fill(0);buf.fill(0)}
}
export function round(v,b,i){
 const h=(b<<9n)|BigInt(2*i+1)
 const out=gen(v,64,h)
 try{
  const next=num(out)
  if(!next)throw Error('zero')
  return next
 }finally{out.fill(0)}
}
