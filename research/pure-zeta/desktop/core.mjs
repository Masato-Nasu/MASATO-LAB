// DECIMAL LOOP desktop research CLI core. Node.js 22+, Windows/macOS/Linux.
import {open,lstat,mkdtemp,link,rm,statfs} from 'node:fs/promises'
import {dirname,resolve,join} from 'node:path'
import {Worker} from 'node:worker_threads'
import {encryptStream,decryptStream,streamPlan,blockBytes,maxStreamBytes} from '../../../apps/pure-zeta/stream-container.mjs?v=10'
export {maxStreamBytes}
export function makeSession(wasm,onBackend=()=>{}){
  const worker=new Worker(new URL('./worker.mjs',import.meta.url),{workerData:{wasm},execArgv:[]})
  let pending,closed=false
  function finish(error,result){
    const p=pending;if(!p)return
    pending=undefined;p.signal?.removeEventListener('abort',p.abort)
    if(error)p.reject(error);else p.resolve(result)
  }
  function close(error=Error('worker-closed')){
    if(closed)return;closed=true
    finish(error);void worker.terminate()
  }
  worker.on('message',data=>{
    if(!pending)return
    if(data.error)return close(Error(data.error))
    try{
      if(!(data.bytes instanceof ArrayBuffer)||data.bytes.byteLength!==pending.size||!['js','wasm'].includes(data.backend))throw Error('invalid-worker-reply')
      onBackend(data.backend);finish(null,new Uint8Array(data.bytes))
    }catch(e){close(e)}
  })
  worker.on('error',()=>close(Error('worker-error')))
  worker.on('exit',()=>close(Error('worker-exited')))
  worker.on('messageerror',()=>close(Error('worker-message-error')))
  return {close,run(input,key,progress,signal){
    return new Promise((resolve,reject)=>{
      signal?.throwIfAborted()
      if(closed||pending)throw Error('worker-unavailable')
      const abort=()=>close(signal.reason)
      pending={resolve,reject,signal,abort,size:input.length}
      signal?.addEventListener('abort',abort,{once:true})
      try{worker.postMessage({bytes:input.buffer,key:key.toString()},[input.buffer])}
      catch(e){close(e)}
    })
  }}
}
async function missing(path){
  try{await lstat(path);return false}catch(e){if(e.code==='ENOENT')return true;throw e}
}
export async function processFile({mode,inputPath,outputPath,password,lanes=1,wasm,signal,progress=()=>{}}){
  if(!['encrypt','decrypt'].includes(mode)||!Number.isInteger(lanes)||lanes<1||lanes>4||typeof password!=='string'||!password.length)throw Error('invalid-options')
  if(wasm!==undefined&&(!(wasm instanceof Uint8Array)||!WebAssembly.validate(wasm)))throw Error('invalid-wasm')
  signal?.throwIfAborted()
  const src=resolve(inputPath),dst=resolve(outputPath)
  // Reject all existing destinations, including symlinks and hardlinks.
  if(!await missing(dst))throw Error('destination-exists')
  const input=await open(src,'r')
  let tempDir,out,committed=false,closed=false
  const counts={js:0,wasm:0}
  try{
    const initial=await input.stat()
    if(!initial.isFile())throw Error('source-not-regular-file')
    let required
    if(mode==='encrypt')required=streamPlan(initial.size).packetBytes
    else{
      if(initial.size<78||initial.size>streamPlan(maxStreamBytes).packetBytes)throw Error('invalid-packet-size')
      // Conservative estimate: ciphertext is larger than restored plaintext.
      required=initial.size
    }
    const space=await statfs(dirname(dst),{bigint:true})
    const available=space.bavail*space.bsize
    if(available<BigInt(required))throw Error('insufficient-disk-space')
    signal?.throwIfAborted()
    const source={size:initial.size,slice(start,end){return {async arrayBuffer(){
      signal?.throwIfAborted()
      if(end-start>blockBytes+32)throw Error('oversized-read')
      const b=new Uint8Array(end-start);let n=0
      while(n<b.length){const r=await input.read(b,n,b.length-n,start+n);if(!r.bytesRead)throw Error('short-read');n+=r.bytesRead}
      return b.buffer
    }}}}
    tempDir=await mkdtemp(join(dirname(dst),'.decimal-loop-'))
    const partial=join(tempDir,'partial')
    out=await open(partial,'wx',0o600)
    let pos=0
    const sink={async write(bytes){
      if(bytes.length>blockBytes+32)throw Error('oversized-write')
      let n=0
      while(n<bytes.length){const r=await out.write(bytes,n,bytes.length-n,pos+n);if(!r.bytesWritten)throw Error('short-write');n+=r.bytesWritten}
      pos+=n
    },async close(){
      const after=await input.stat()
      if(after.size!==initial.size||after.mtimeMs!==initial.mtimeMs||after.ctimeMs!==initial.ctimeMs)throw Error('source-changed')
      await out.sync();await out.close();closed=true
      signal?.throwIfAborted()
      // Publish without clobbering even if destination appeared during processing.
      // No unsafe rename fallback: target filesystem must support hardlinks.
      await link(partial,dst);committed=true
    },async abort(){if(!closed){await out.close();closed=true}}}
    const run=mode==='encrypt'?encryptStream:decryptStream
    const result=await run(source,sink,password,progress,signal,lanes,()=>makeSession(wasm,backend=>counts[backend]++))
    return {...result,backends:counts,lanes}
  }finally{
    if(out&&!closed)await out.close().catch(()=>{})
    await input.close()
    if(tempDir)await rm(tempDir,{recursive:true,force:true})
  }
}
