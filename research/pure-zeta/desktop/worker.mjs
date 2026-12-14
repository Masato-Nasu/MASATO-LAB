// Portable worker, no external network or native executable.
import {parentPort,workerData} from 'node:worker_threads'
import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs'
import {createWasmGenerator} from '../wasm/wasm-generator.mjs'
const generate=workerData.wasm?createWasmGenerator(async()=>workerData.wasm):async(key,n)=>({bytes:generatePureZeta(key,128,n*8,40),backend:'js'})
parentPort.on('message',async({bytes,key})=>{
  const input=new Uint8Array(bytes)
  let stream
  try{
    const result=await generate(BigInt(key),input.length)
    stream=result.bytes
    for(let i=0;i<input.length;i++)input[i]^=stream[i]
    parentPort.postMessage({bytes:input.buffer,backend:result.backend},[input.buffer])
  }catch(e){if(input.byteLength)input.fill(0);parentPort.postMessage({error:'calculation-failed'})}
  finally{stream?.fill(0)}
})
