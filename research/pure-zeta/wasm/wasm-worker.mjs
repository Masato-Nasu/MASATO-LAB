import {createWasmGenerator} from './wasm-generator.mjs'
const generate=createWasmGenerator(async()=>{
  const url=new URL('./full-engine.wasm',import.meta.url)
  const response=await fetch(url,{credentials:'omit',redirect:'error',cache:'no-store'})
  if(!response.ok)throw Error('wasm-unavailable')
  return response.arrayBuffer()
})
let busy=false
self.onmessage=async({data})=>{
  const bytes=new Uint8Array(data.bytes)
  if(busy){bytes.fill(0);self.postMessage({error:'worker-busy'});return}
  busy=true
  let stream
  try{
    const generated=await generate(BigInt(data.key),bytes.length,(done,total)=>self.postMessage({done,total}))
    stream=generated.bytes
    for(let i=0;i<bytes.length;i++)bytes[i]^=stream[i]
    self.postMessage({bytes:bytes.buffer,backend:generated.backend},[bytes.buffer])
  }catch(error){
    if(bytes.byteLength)bytes.fill(0)
    self.postMessage({error:error.message})
  }finally{stream?.fill(0);busy=false}
}
