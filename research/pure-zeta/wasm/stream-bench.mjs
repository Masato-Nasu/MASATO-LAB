// Real disk I/O, real Node workers, same encrypted packet for 1/2/4-lane decryption.
// Public deterministic fixture and password only. No production security claim.
import assert from 'node:assert/strict'
import {Worker as NodeWorker} from 'node:worker_threads'
import {webcrypto,createHash} from 'node:crypto'
import {mkdtemp,open,rename,rm,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {availableParallelism} from 'node:os'
import {performance} from 'node:perf_hooks'
import {createPureZetaSession} from '../../../apps/pure-zeta/worker-client.mjs'
import {encryptStream,decryptStream,streamPlan,blockBytes} from '../stream-container.mjs'
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto})
let backends
globalThis.Worker=class{
 constructor(url){
  this.worker=new NodeWorker(`
   const {parentPort,workerData}=require('node:worker_threads');
   globalThis.self={postMessage:(value,transfer)=>parentPort.postMessage(value,transfer)};
   const oldFetch=globalThis.fetch;
   globalThis.fetch=async(url,options)=>{
    if(url.protocol==='file:'&&url.pathname.endsWith('/full-engine.wasm')){
     const {readFile}=require('node:fs/promises');
     return new Response(await readFile(new URL('./full-engine-cubic.wasm',url)));
    }
    return oldFetch(url,options);
   };
   import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data})));
  `,{eval:true,workerData:url.href})
  this.worker.on('message',data=>{if(data.bytes){assert.ok(['wasm','js'].includes(data.backend));backends[data.backend]++}this.onmessage?.({data})})
  this.worker.on('error',error=>this.onerror?.(error))
 }
 postMessage(data,transfer){this.worker.postMessage(data,transfer)}
 terminate(){void this.worker.terminate()}
}
const factory=()=>createPureZetaSession(new URL('./wasm-worker.mjs',import.meta.url))
const size=64*blockBytes+17,password='public-benchmark-password'
const dir=await mkdtemp(join(tmpdir(),'decimal-loop-wasm-bench-'))
async function source(path){
 const handle=await open(path,'r'),size=(await handle.stat()).size
 return {size,close:()=>handle.close(),slice(start,end){return {async arrayBuffer(){
  const data=new Uint8Array(end-start);let offset=0
  while(offset<data.length){const {bytesRead}=await handle.read(data,offset,data.length-offset,start+offset);if(!bytesRead)throw Error('short-read');offset+=bytesRead}
  return data.buffer
 }}}}
}
async function sink(name){
 const path=join(dir,name),temp=path+'.partial',handle=await open(temp,'wx');let pos=0,closed=false
 return {path,async write(data){let offset=0;while(offset<data.length){const {bytesWritten}=await handle.write(data,offset,data.length-offset,pos);if(!bytesWritten)throw Error('short-write');offset+=bytesWritten;pos+=bytesWritten}},
 async close(){await handle.sync();await handle.close();closed=true;await rename(temp,path)},
 async abort(){try{if(!closed)await handle.close()}finally{await rm(temp,{force:true})}}}
}
async function digest(path){const h=createHash('sha256');for await(const b of createReadStream(path))h.update(b);return h.digest('hex')}
function progress(){let last=0;return(done,total)=>{assert.ok(done>=last&&done<=total);last=done}}
async function timed(label,lanes,operation){
 backends={wasm:0,js:0};const t=performance.now();await operation();
 const seconds=(performance.now()-t)/1000
 assert.equal(backends.wasm+backends.js,streamPlan(size).count)
 assert.ok(backends.wasm>0,'WASM was never used')
 console.log('STREAM BENCH',JSON.stringify({label,lanes,size,seconds,MBps:size/seconds/1e6,backends,peakRssKiB:process.resourceUsage().maxRSS,availableParallelism:availableParallelism()}))
}
try{
 const original=await sink('original.bin')
 for(let off=0;off<size;off+=blockBytes){const data=Uint8Array.from({length:Math.min(blockBytes,size-off)},(_,i)=>((off+i)*73+((off+i)>>>8))&255);await original.write(data)}
 await original.close()
 const expected=await digest(original.path)
 const enc=await sink('encrypted.pz49'),input=await source(original.path)
 try{await timed('encrypt',2,()=>encryptStream(input,enc,password,progress(),undefined,2,factory))}finally{await input.close()}
 assert.equal((await stat(enc.path)).size,streamPlan(size).packetBytes)
 for(const lanes of [1,2,4]){
  const input=await source(enc.path),out=await sink('restored-'+lanes+'.bin')
  try{await timed('decrypt',lanes,()=>decryptStream(input,out,password,progress(),undefined,lanes,factory))}finally{await input.close()}
  assert.equal(await digest(out.path),expected)
  await rm(out.path)
 }
 console.log('PASS: cubic WASM real disk streaming, 1/2/4-worker same-packet decryption')
}finally{await rm(dir,{recursive:true,force:true})}
