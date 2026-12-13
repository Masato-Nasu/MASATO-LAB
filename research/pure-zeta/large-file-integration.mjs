// Real Node worker_threads adapter for the browser Worker interface.
import assert from 'node:assert/strict'
import { Worker as NodeWorker } from 'node:worker_threads'
import { webcrypto, createHash } from 'node:crypto'
import { File } from 'node:buffer'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', {value:webcrypto})
if (!globalThis.File) globalThis.File = File
Object.defineProperty(globalThis, 'navigator', {value:{hardwareConcurrency:4,deviceMemory:8},configurable:true})
globalThis.Worker = class {
  constructor(url) {
    this.worker = new NodeWorker(`
      const {parentPort,workerData}=require('node:worker_threads');
      globalThis.self={postMessage:(value,transfer)=>parentPort.postMessage(value,transfer)};
      const origFetch=globalThis.fetch;
      globalThis.fetch=async(url,options)=>{if(url.protocol==='file:'&&url.pathname.endsWith('/full-engine.wasm')){const {readFile}=require('node:fs/promises');return new Response(await readFile(url));}return origFetch(url,options)};
      import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data})));
    `, {eval:true,workerData:url.href})
    this.worker.on('message', data=>this.onmessage?.({data}))
    this.worker.on('error', error=>this.onerror?.(error))
  }
  postMessage(data, transfer) { this.worker.postMessage(data, transfer) }
  terminate() { void this.worker.terminate() }
}

const current = await import('../../apps/pure-zeta/container-core.mjs')
const digest = async blob => createHash('sha256').update(new Uint8Array(await blob.arrayBuffer())).digest('hex')
const password = 'public-integration-test-password'
const asFile = packet => new File([packet.blob], packet.name)
const fixture = size => new File([Uint8Array.from({length:size},(_,i)=>(i*73+(i>>>8))&255)], 'test-資料.bin')
const progress = () => {
  let last=0
  return (done,total)=>{ assert.ok(done>=last&&done<=total); last=done }
}
async function roundtrip(size, encryptor=current, decryptor=current) {
  const file=fixture(size), start=Date.now()
  const encrypted=await encryptor.encryptFile(file,password,progress())
  const packet=asFile(encrypted)
  const decrypted=await decryptor.decryptFile(packet,password,progress())
  assert.equal(decrypted.name,file.name)
  assert.equal(await digest(decrypted.blob),await digest(file))
  console.log('roundtrip',size,'bytes',Date.now()-start,'ms')
  return packet
}

const dir=await mkdtemp(join(tmpdir(),'decimal-loop-legacy-'))
try {
  // The original production revision is pinned, not fetched from the network.
  for(const name of ['container-core.mjs','worker-client.mjs','worker.mjs','recurrence.mjs']) {
    const source=execFileSync('git',['show','399838909be17ecce593fea25f47a1ba7d457342:apps/pure-zeta/'+name])
    await writeFile(join(dir,name),source)
  }
  const legacy=await import(pathToFileURL(join(dir,'container-core.mjs')).href)
  await roundtrip(257,legacy,current)
  await roundtrip(257,current,legacy)
  const packet=await roundtrip(65537,legacy,current)
  await roundtrip(65537,current,legacy)
  await roundtrip(131073)
  await assert.rejects(current.decryptFile(packet,'wrong-password'),/復号できません/)
  const tampered=new Uint8Array(await packet.arrayBuffer())
  tampered[tampered.length-1]^=1
  await assert.rejects(current.decryptFile(new File([tampered],'bad.pzexp'),password),/復号できません/)
  await assert.rejects(current.encryptFile(fixture(current.maxFileBytes+1),password),/input-too-large/)
  const controller=new AbortController()
  controller.abort()
  await assert.rejects(current.encryptFile(fixture(10),password,()=>{},controller.signal))
  if(process.env.DECIMAL_LOOP_FULL_10MIB==='1') await roundtrip(current.maxFileBytes)
  console.log('PASS: real workers, roundtrips, legacy PZ47/PZ48, tamper, wrong password, limit and abort')
} finally { await rm(dir,{recursive:true,force:true}) }

const {streamPlan,encryptStream,decryptStream,maxStreamBytes,blockBytes}=await import('./stream-container.mjs')
for(const size of [0,1,65535,65536,65537,100_000_000_000,maxStreamBytes]){
  const p=streamPlan(size)
  if(p.count){
    const last=p.block(p.count-1)
    assert.equal(last.offset+last.length,size)
    assert.equal(last.packetOffset+last.length+32,p.packetBytes)
    assert.ok(last.length<=blockBytes)
  }
  console.log('stream-plan',size,'bytes',p.count,'blocks',p.packetBytes,'packet bytes')
}
assert.throws(()=>streamPlan(maxStreamBytes+1),/invalid-size/)

function stagedSink(){
  const pieces=[]
  let closed=false,aborted=false,maxWrite=0
  return {
    async write(bytes){assert.ok(!closed&&!aborted);maxWrite=Math.max(maxWrite,bytes.length);pieces.push(bytes.slice())},
    async close(){assert.ok(!aborted);closed=true},
    async abort(){aborted=true;pieces.length=0},
    get blob(){assert.ok(closed&&!aborted);return new Blob(pieces)},
    get stats(){return {closed,aborted,maxWrite,pieces:pieces.length}}
  }
}
let samplePacket,sample
for(const size of [0,1,65537,131073]){
  const file=fixture(size), encrypted=stagedSink(), decrypted=stagedSink()
  const start=Date.now()
  await encryptStream(file,encrypted,password)
  assert.equal(encrypted.blob.size,streamPlan(size).packetBytes)
  await decryptStream(encrypted.blob,decrypted,password)
  assert.equal(await digest(decrypted.blob),await digest(file))
  assert.ok(encrypted.stats.maxWrite<=blockBytes+32)
  assert.ok(decrypted.stats.maxWrite<=blockBytes)
  console.log('stream-roundtrip',size,'bytes',Date.now()-start,'ms')
  samplePacket=encrypted.blob;sample=file
}
for(const [label,offset] of [['header',6],['first-record',78],['last-record',samplePacket.size-1]]){
  const bytes=new Uint8Array(await samplePacket.arrayBuffer());bytes[offset]^=1
  const sink=stagedSink()
  await assert.rejects(decryptStream(new Blob([bytes]),sink,password))
  assert.ok(sink.stats.aborted&&!sink.stats.closed&&sink.stats.pieces===0)
  console.log('stream-rejected',label)
}
for(const bad of [samplePacket.slice(0,-1),new Blob([samplePacket,new Uint8Array(1)])]){
  const sink=stagedSink()
  await assert.rejects(decryptStream(bad,sink,password))
  assert.ok(sink.stats.aborted&&!sink.stats.closed)
}
const badPassword=stagedSink()
await assert.rejects(decryptStream(samplePacket,badPassword,'wrong'),/authentication-failed/)
assert.ok(badPassword.stats.aborted&&!badPassword.stats.closed)
const aborter=new AbortController(),cancelled=stagedSink()
await assert.rejects(encryptStream(sample,cancelled,password,()=>aborter.abort(),aborter.signal))
assert.ok(cancelled.stats.aborted&&!cancelled.stats.closed&&cancelled.stats.pieces===0)
const failing=stagedSink()
failing.write=async()=>{throw Error('disk-write-failure')}
await assert.rejects(encryptStream(sample,failing,password),/disk-write-failure/)
assert.ok(failing.stats.aborted&&!failing.stats.closed)
console.log('PASS: PZ49 stream bounds, real recurrence roundtrips, authentication, truncation, cancellation and write failure')

const {open,rename,readFile,stat}=await import('node:fs/promises')
const diskDir=await mkdtemp(join(tmpdir(),'decimal-loop-stream-'))
async function diskSink(name) {
  const target=join(diskDir,name), temporary=target+'.partial'
  const handle=await open(temporary,'wx')
  let position=0,closed=false
  return {
    async write(bytes){
      let offset=0
      while(offset<bytes.length){
        const {bytesWritten}=await handle.write(bytes,offset,bytes.length-offset,position)
        if(!bytesWritten)throw Error('short-write')
        offset+=bytesWritten;position+=bytesWritten
      }
    },
    async close(){await handle.sync();await handle.close();closed=true;await rename(temporary,target)},
    async abort(){if(!closed)await handle.close();await rm(temporary,{force:true})},
    target,temporary
  }
}
try {
  const file=fixture(65537), enc=await diskSink('encrypted.pz49')
  await encryptStream(file,enc,password)
  assert.equal((await stat(enc.target)).size,streamPlan(file.size).packetBytes)
  const reader=await open(enc.target,'r')
  const diskSource={size:(await reader.stat()).size,slice(start,end){return {async arrayBuffer(){
    const bytes=new Uint8Array(end-start)
    let offset=0
    while(offset<bytes.length){
      const {bytesRead}=await reader.read(bytes,offset,bytes.length-offset,start+offset)
      if(!bytesRead)throw Error('short-read')
      offset+=bytesRead
    }
    return bytes.buffer
  }}}}
  try {
    const dec=await diskSink('restored.bin')
    await decryptStream(diskSource,dec,password)
    assert.equal(createHash('sha256').update(await readFile(dec.target)).digest('hex'),await digest(file))
    const rejected=await diskSink('rejected.bin')
    await assert.rejects(decryptStream(diskSource,rejected,'wrong-password'))
    await assert.rejects(stat(rejected.target),{code:'ENOENT'})
    await assert.rejects(stat(rejected.temporary),{code:'ENOENT'})
    console.log('PASS: PZ49 real disk incremental I/O and staged output cleanup')
  }finally{await reader.close()}
}finally{await rm(diskDir,{recursive:true,force:true})}

const parallelFixture=fixture(4*blockBytes+7)
const serialOut=stagedSink(),parallelOut=stagedSink()
await encryptStream(parallelFixture,serialOut,password,progress(),undefined,1)
await decryptStream(serialOut.blob,parallelOut,password,progress(),undefined,4)
assert.equal(await digest(parallelOut.blob),await digest(parallelFixture))
const parallelEncrypted=stagedSink(),serialRestored=stagedSink()
await encryptStream(parallelFixture,parallelEncrypted,password,progress(),undefined,4)
await decryptStream(parallelEncrypted.blob,serialRestored,password,progress(),undefined,1)
assert.equal(await digest(serialRestored.blob),await digest(parallelFixture))
const lastRecordTamper=new Uint8Array(await parallelEncrypted.blob.arrayBuffer())
lastRecordTamper[lastRecordTamper.length-1]^=1
const discarded=stagedSink()
await assert.rejects(decryptStream(new Blob([lastRecordTamper]),discarded,password,progress(),undefined,4),/authentication-failed/)
assert.ok(discarded.stats.aborted&&!discarded.stats.closed&&discarded.stats.pieces===0)
const invalidLanes=stagedSink()
await assert.rejects(encryptStream(fixture(1),invalidLanes,password,progress(),undefined,5),/invalid-concurrency/)
assert.ok(invalidLanes.stats.aborted&&!invalidLanes.stats.closed)
console.log('PASS: PZ49 serial/parallel cross-compatibility and parallel rollback')

if(process.env.DECIMAL_LOOP_WASM==='1'){
  const {createPureZetaSession}=await import('../../apps/pure-zeta/worker-client.mjs')
  const {createWasmGenerator}=await import('./wasm/wasm-generator.mjs')
  const wasmFactory=()=>createPureZetaSession(new URL('./wasm/wasm-worker.mjs',import.meta.url))
  const built=await readFile(new URL('./wasm/full-engine.wasm',import.meta.url))
  const generate=createWasmGenerator(async()=>built)
  const check=await generate(0x8abcde0123456789abcdef0123456789n,65536)
  assert.equal(check.backend,'wasm')
  const missing=createWasmGenerator(async()=>{throw Error('unavailable')})
  const fallback=await missing(1n,257)
  const {generatePureZeta}=await import('../../apps/pure-zeta/recurrence.mjs')
  assert.equal(fallback.backend,'js')
  assert.deepEqual(fallback.bytes,generatePureZeta(1n,128,257*8,40))
  // Force an unresolved status with a module returning 1, independently
  // of whether any particular public key happens to need higher precision.
  const oldInstantiate=WebAssembly.instantiate
  try{
    WebAssembly.instantiate=async()=>({instance:{exports:{memory:new WebAssembly.Memory({initial:2}),max_bytes:()=>69634,key_ptr:()=>0,result_ptr:()=>16,generate:()=>1,clear_private:()=>{}}}})
    const unresolved=createWasmGenerator(async()=>built)
    const v=await unresolved(1n,257)
    assert.equal(v.backend,'js')
    assert.deepEqual(v.bytes,fallback.bytes)
  }finally{WebAssembly.instantiate=oldInstantiate}
  const {createHash}=await import('node:crypto')
  const data=fixture(4*blockBytes+7),enc=stagedSink(),dec=stagedSink()
  let t=Date.now()
  await encryptStream(data,enc,password,progress(),undefined,2,wasmFactory)
  console.log('WASM stream encrypt ms',Date.now()-t)
  await decryptStream(enc.blob,dec,password,progress(),undefined,1)
  assert.equal(await digest(dec.blob),await digest(data))
  const jsEnc=stagedSink(),wasmDec=stagedSink()
  await encryptStream(data,jsEnc,password,progress(),undefined,1)
  t=Date.now()
  await decryptStream(jsEnc.blob,wasmDec,password,progress(),undefined,2,wasmFactory)
  console.log('WASM stream decrypt ms',Date.now()-t)
  assert.equal(await digest(wasmDec.blob),await digest(data))
  const bad=new Uint8Array(await enc.blob.arrayBuffer());bad[bad.length-1]^=1
  const rejected=stagedSink()
  await assert.rejects(decryptStream(new Blob([bad]),rejected,password,progress(),undefined,2,wasmFactory),/authentication-failed/)
  assert.ok(rejected.stats.aborted&&!rejected.stats.closed&&rejected.stats.pieces===0)
  console.log('PASS: WASM worker PZ49 cross-compatibility, fallback and rollback')
}
