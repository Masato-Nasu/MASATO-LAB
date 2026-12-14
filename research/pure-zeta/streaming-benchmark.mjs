// Real disk + real worker benchmark; only generated public test data.
import assert from 'node:assert/strict'
import {Worker as NodeWorker} from 'node:worker_threads'
import {webcrypto,createHash} from 'node:crypto'
import {mkdtemp,open,rename,rm,stat,statfs,readFile} from 'node:fs/promises'
import {createReadStream,readFileSync} from 'node:fs'
import {tmpdir,availableParallelism} from 'node:os'
import {join,resolve} from 'node:path'
import {performance} from 'node:perf_hooks'
import {encryptStream,decryptStream,streamPlan,blockBytes,maxStreamBytes} from '../../apps/pure-zeta/stream-container.mjs?v=10'
import {nativeSession} from './wasm/native-stream-client.mjs'
import {createPureZetaSession} from '../../apps/pure-zeta/worker-client.mjs?v=8'

if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto})
const size=Number(process.argv[2]??1048576),lanes=Number(process.argv[3]??2)
const wasmPath=process.env.DECIMAL_LOOP_WASM_PATH?resolve(process.env.DECIMAL_LOOP_WASM_PATH):null
let nativePath=process.env.DECIMAL_LOOP_NATIVE_PATH?resolve(process.env.DECIMAL_LOOP_NATIVE_PATH):null
assert.ok(!(wasmPath&&nativePath),'select one backend')
const plan=streamPlan(size)
assert.ok(size>0&&size<=maxStreamBytes)
assert.ok(Number.isInteger(lanes)&&lanes>=1&&lanes<=4)
const decryptLanes=process.env.DECIMAL_LOOP_DECRYPT_LANES?.split(',').map(Number)??[lanes]
assert.ok(decryptLanes.length>=1&&decryptLanes.length<=4&&decryptLanes.every(n=>Number.isInteger(n)&&n>=1&&n<=4))
const comparisons=process.env.DECIMAL_LOOP_NATIVE_COMPARE?JSON.parse(process.env.DECIMAL_LOOP_NATIVE_COMPARE):null
if(comparisons){
  assert.ok(nativePath&&!wasmPath&&Array.isArray(comparisons)&&comparisons.length>0&&comparisons.length<=12)
  for(const c of comparisons){assert.ok(typeof c.name==='string'&&/^[a-z0-9-]+$/.test(c.name)&&typeof c.path==='string'&&Number.isInteger(c.lanes)&&c.lanes>=1&&c.lanes<=4);c.path=resolve(c.path);await stat(c.path)}
}
let counts={js:0,wasm:0,native:0}
globalThis.Worker=class{
  constructor(url){
    this.worker=new NodeWorker(`
      const {parentPort,workerData}=require('node:worker_threads');
      globalThis.self={postMessage:(value,transfer)=>parentPort.postMessage(value,transfer)};
      if(workerData.wasmPath){
        const oldFetch=globalThis.fetch;
        globalThis.fetch=async(url,opts)=>{
          if(url.protocol==='file:'&&url.pathname.endsWith('/full-engine.wasm')){
            const {readFile}=require('node:fs/promises');
            return new Response(await readFile(workerData.wasmPath));
          }
          return oldFetch(url,opts)
        }
      }
      import(workerData.url).then(()=>parentPort.on('message',data=>self.onmessage({data}))).catch(e=>{throw e})
    `,{eval:true,workerData:{url:url.href,wasmPath}})
    this.worker.on('message',data=>{if(data.bytes)counts[data.backend==='wasm'?'wasm':'js']++;this.onmessage?.({data})})
    this.worker.on('error',e=>this.onerror?.(e))
    this.worker.on('messageerror',e=>this.onmessageerror?.(e))
  }
  postMessage(data,transfer){this.worker.postMessage(data,transfer)}
  terminate(){void this.worker.terminate()}
}
const nativePids=new Set()
function sampledTotalRss(){
  let sum=process.memoryUsage().rss
  for(const pid of nativePids){
    try{const m=readFileSync('/proc/'+pid+'/status','utf8').match(/^VmRSS:\s+(\d+) kB/m);if(m)sum+=Number(m[1])*1024}catch{}
  }
  return sum
}
const factory=()=>nativePath?nativeSession(nativePath,()=>counts.native++,pid=>nativePids.add(pid),pid=>nativePids.delete(pid)):wasmPath?createPureZetaSession(new URL('./wasm/wasm-worker.mjs',import.meta.url)):createPureZetaSession()
const password='public-decimal-loop-benchmark-password'
const root=resolve(process.env.DECIMAL_LOOP_BENCH_DIR??tmpdir())
const free=await statfs(root,{bigint:true})
const available=free.bavail*free.bsize
const required=BigInt(2*size+plan.packetBytes)+64n*1024n*1024n
if(available<required)throw Error('insufficient-free-disk: need '+required+' bytes; have '+available)
if(nativePath)await stat(nativePath)
if(wasmPath)await readFile(wasmPath) // fail early if the optional binary is missing
const dir=await mkdtemp(join(root,'decimal-loop-benchmark-'))
let maxRead=0,maxWrite=0
async function source(name){
  const path=join(dir,name),fd=await open(path,'r')
  const size=(await fd.stat()).size
  return {size,close:()=>fd.close(),slice(start,end){return {async arrayBuffer(){
    maxRead=Math.max(maxRead,end-start)
    assert.ok(end-start<=blockBytes+32)
    const data=new Uint8Array(end-start);let n=0
    while(n<data.length){const r=await fd.read(data,n,data.length-n,start+n);if(!r.bytesRead)throw Error('short-read');n+=r.bytesRead}
    return data.buffer
  }}}}
}
async function sink(name){
  const path=join(dir,name),temp=path+'.partial',fd=await open(temp,'wx')
  let pos=0,closed=false
  return {path,async write(bytes){
    maxWrite=Math.max(maxWrite,bytes.length)
    assert.ok(bytes.length<=blockBytes+32)
    let n=0;while(n<bytes.length){const r=await fd.write(bytes,n,bytes.length-n,pos+n);if(!r.bytesWritten)throw Error('short-write');n+=r.bytesWritten}pos+=n
  },async close(){await fd.sync();await fd.close();closed=true;await rename(temp,path)},
  async abort(){try{if(!closed)await fd.close()}finally{await rm(temp,{force:true})}}}
}
async function sha(path){const h=createHash('sha256');for await(const b of createReadStream(path))h.update(b);return h.digest('hex')}
const controller=new AbortController()
const cancel=()=>controller.abort(Error('cancelled'))
process.on('SIGINT',cancel);process.on('SIGTERM',cancel)
const results=[]
async function measure(label,fn,runLanes=lanes,variant=null){
  counts={js:0,wasm:0,native:0};let last=0,reported=performance.now(),start=reported,peakRss=process.memoryUsage().rss,peakTotalRss=sampledTotalRss()
  const timer=setInterval(()=>{peakRss=Math.max(peakRss,process.memoryUsage().rss);peakTotalRss=Math.max(peakTotalRss,sampledTotalRss())},250)
  try{
    await fn((done,total)=>{
      assert.ok(done>=last&&done<=total);last=done
      const now=performance.now();peakRss=Math.max(peakRss,process.memoryUsage().rss)
      if(now-reported>=30000){console.log('PROGRESS',JSON.stringify({label,done,total,seconds:(now-start)/1000,rss:peakRss}));reported=now}
    })
    const seconds=(performance.now()-start)/1000
    assert.equal(counts.js+counts.wasm+counts.native,plan.count)
    if(nativePath)assert.equal(counts.native,plan.count)
    if(wasmPath)assert.ok(counts.wasm>0,'WASM never executed')
    const r={label,variant,size,lanes:runLanes,seconds,MBps:size/seconds/1e6,backends:{...counts},peakSampledRssBytes:peakRss,peakSampledParentPlusNativeRssBytes:peakTotalRss,processMaxRssKiB:process.resourceUsage().maxRSS,availableParallelism:availableParallelism()}
    results.push(r);console.log('MEASURE',JSON.stringify(r))
  }finally{clearInterval(timer)}
}
try{
  const original=await sink('fixture.bin')
  try{
    for(let off=0;off<size;off+=blockBytes){
      controller.signal.throwIfAborted()
      const data=Uint8Array.from({length:Math.min(blockBytes,size-off)},(_,i)=>{const j=off+i;return (j*73+Math.floor(j/256))&255})
      await original.write(data)
    }
    await original.close()
  }catch(e){await original.abort();throw e}
  const expected=await sha(original.path)
  const input=await source('fixture.bin'),encrypted=await sink('packet.pz49')
  try{await measure('encrypt',progress=>encryptStream(input,encrypted,password,progress,controller.signal,lanes,factory))}finally{await input.close()}
  assert.equal((await stat(encrypted.path)).size,plan.packetBytes)
  // Decrypt the exact same authenticated packet with every requested worker count.
  // Remove each restored file after hashing to keep disk use bounded.
  for(const entry of comparisons??decryptLanes.map(n=>({lanes:n,name:null,path:nativePath}))){
    const n=entry.lanes
    if(comparisons)nativePath=entry.path
    const packet=await source('packet.pz49'),restored=await sink('restored.bin')
    try{await measure('decrypt',progress=>decryptStream(packet,restored,password,progress,controller.signal,n,factory),n,entry.name)}finally{await packet.close()}
    assert.equal(await sha(restored.path),expected)
    await rm(restored.path)
  }
  console.log('PASS',JSON.stringify({size,sha256:expected,packetBytes:plan.packetBytes,maxRead,maxWrite,results}))
}finally{process.off('SIGINT',cancel);process.off('SIGTERM',cancel);await rm(dir,{recursive:true,force:true})}
