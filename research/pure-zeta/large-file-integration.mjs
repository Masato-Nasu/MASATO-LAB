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
