// DECIMAL LOOP public file-mode regression; public synthetic inputs only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Worker as NodeWorker} from 'node:worker_threads'
import {createHash,webcrypto} from 'node:crypto'
import {File} from 'node:buffer'

test('file picker, PZ47 and original text mode', async()=>{
  if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto})
  if(!globalThis.File)globalThis.File=File
  const appURL=new URL('../apps/pure-zeta/',import.meta.url)
  const read=name=>readFile(new URL(name,appURL),'utf8')
  const html=await read('index.html'),sw=await read('sw.js')
  for(const id of ['input-kind','text-input','file-input','file-source','file-result','download'])assert.match(html,new RegExp('id="'+id+'"'))
  assert.match(html,/type="file"/)
  assert.match(html,/connect-src 'none'/)
  for(const path of ['./app.mjs?v=10','./style.css?v=9','./container-core.mjs?v=8'])assert.ok(sw.includes(path))
  const elements=new Map()
  class Element{
    constructor(id){this.id=id;this.value='';this.hidden=false;this.disabled=false;this.files=[];this.attrs=new Map();this.listeners={};this.textContent='';this.dataset={}}
    addEventListener(name,cb){(this.listeners[name]??=[]).push(cb)}
    async trigger(name){for(const cb of this.listeners[name]??[])await cb({preventDefault(){},persisted:false})}
    setAttribute(name,v){this.attrs.set(name,v)}
    removeAttribute(name){this.attrs.delete(name);delete this[name]}
    focus(){}
    select(){}
  }
  for(const match of html.matchAll(/id="([^"]+)"/g))elements.set(match[1],new Element(match[1]))
  const get=id=>{assert.ok(elements.has(id),'missing DOM element '+id);return elements.get(id)}
  get('input-kind').value='text'
  get('file-input').hidden=true
  get('file-result').hidden=true
  get('result').hidden=true
  const listeners={}
  globalThis.document={getElementById:get,querySelectorAll:()=>[],documentElement:{},addEventListener(n,cb){(listeners[n]??=[]).push(cb)}}
  globalThis.window={addEventListener(){}}
  globalThis.location=new URL('https://example.test/apps/pure-zeta/?lang=ja')
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{language:'ja'}})
  globalThis.Worker=class{
    constructor(url){
      this.worker=new NodeWorker(`
        const {parentPort,workerData}=require('node:worker_threads')
        globalThis.self={postMessage:(value,transfer)=>parentPort.postMessage(value,transfer)}
        import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data}))).catch(e=>{throw e})
      `,{eval:true,workerData:url.href})
      this.worker.on('message',data=>this.onmessage?.({data}))
      this.worker.on('error',e=>this.onerror?.(e))
    }
    postMessage(data,transfer){this.worker.postMessage(data,transfer)}
    terminate(){void this.worker.terminate()}
  }
  const saved=new Map()
  const originalCreate=URL.createObjectURL,originalRevoke=URL.revokeObjectURL
  let seq=0
  URL.createObjectURL=blob=>{const u='blob:test/'+seq++;saved.set(u,blob);return u}
  URL.revokeObjectURL=u=>saved.delete(u)
  try{
    await import(new URL('app.mjs?v=10',appURL))
    const core=await import(new URL('container-core.mjs?v=8',appURL))
    const password='public-regression-password'
    const sha=async blob=>createHash('sha256').update(new Uint8Array(await blob.arrayBuffer())).digest('hex')
    get('password').value=password
    get('source').value='DECIMAL LOOP 日本語'
    await get('experiment').trigger('submit')
    assert.match(get('output').value,/^PZ47\./)
    await get('decrypt-tab').trigger('click')
    await get('experiment').trigger('submit')
    assert.equal(get('output').value,'DECIMAL LOOP 日本語')
    await get('encrypt-tab').trigger('click')
    get('input-kind').value='file'
    await get('input-kind').trigger('change')
    assert.equal(get('text-input').hidden,true)
    assert.equal(get('file-input').hidden,false)
    // A binary file containing bytes that are invalid UTF-8.
    const original=new File([Uint8Array.from({length:257},(_,i)=>(i*73)&255)],'資料.bin')
    get('file-source').files=[original]
    await get('file-source').trigger('change')
    await get('experiment').trigger('submit')
    assert.equal(get('file-result').hidden,false)
    assert.equal(get('result').hidden,true)
    const encryptedURL=get('download').href
    const packet=new File([saved.get(encryptedURL)],get('download').download)
    assert.equal(core.packetVersion(new Uint8Array(await packet.slice(0,6).arrayBuffer())),'PZ47')
    await get('decrypt-tab').trigger('click')
    assert.equal(saved.has(encryptedURL),false)
    get('file-source').files=[packet]
    await get('file-source').trigger('change')
    await get('experiment').trigger('submit')
    assert.equal(get('download').download,original.name)
    assert.equal(await sha(saved.get(get('download').href)),await sha(original))
    const restoredURL=get('download').href
    get('password').value='wrong'
    await get('experiment').trigger('submit')
    assert.equal(get('file-result').hidden,true)
    assert.equal(saved.has(restoredURL),false)
    assert.match(get('status').textContent,/復号できません/)
    get('password').value=password
    const bad=new Uint8Array(await packet.arrayBuffer())
    bad[bad.length-1]^=1
    get('file-source').files=[new File([bad],'tampered.pzexp')]
    await get('experiment').trigger('submit')
    assert.equal(get('file-result').hidden,true)
    assert.match(get('status').textContent,/復号できません/)
    await get('encrypt-tab').trigger('click')
    get('file-source').files=[new File([new Uint8Array(core.maxFileBytes+1)],'too-big.bin')]
    await get('experiment').trigger('submit')
    assert.equal(get('file-result').hidden,true)
    assert.match(get('status').textContent,/10 MiB/)
    // Cross the PZ47/PZ48 boundary with actual recurrence workers.
    assert.equal(core.maxFileBytes,10*1024*1024)
    assert.equal(core.maxTextBytes,1024*1024)
    const large=new File([Uint8Array.from({length:65537},(_,i)=>(i*73+(i>>>8))&255)],'boundary.bin')
    const largePacket=await core.encryptFile(large,password)
    assert.equal(core.packetVersion(new Uint8Array(await largePacket.blob.slice(0,6).arrayBuffer())),'PZ48')
    const largeRestored=await core.decryptFile(new File([largePacket.blob],largePacket.name),password)
    assert.equal(largeRestored.name,large.name)
    assert.equal(await sha(largeRestored.blob),await sha(large))
    // Full capacity stress test is opt-in, since it performs more than 160 blocks each way.
    if(process.env.DECIMAL_LOOP_FULL_10MIB==='1'){
      const full=new File([new Uint8Array(core.maxFileBytes).map((_,i)=>(i*73+(i>>>8))&255)],'10MiB.bin')
      const start=performance.now()
      const encrypted=await core.encryptFile(full,password)
      const encryptedMs=performance.now()-start
      const begin=performance.now()
      const restored=await core.decryptFile(new File([encrypted.blob],encrypted.name),password)
      assert.equal(await sha(full),await sha(restored.blob))
      console.log('10 MiB actual roundtrip',JSON.stringify({encryptedMs,decryptedMs:performance.now()-begin,peakRssKiB:process.resourceUsage().maxRSS}))
    }
    // Empty binary files are legitimate; they still carry a file name.
    const empty=new File([],'empty.bin')
    const emptyPacket=await core.encryptFile(empty,password)
    const emptyRestored=await core.decryptFile(new File([emptyPacket.blob],emptyPacket.name),password)
    assert.equal(emptyRestored.name,empty.name)
    assert.equal(emptyRestored.blob.size,0)
  }finally{
    URL.createObjectURL=originalCreate
    URL.revokeObjectURL=originalRevoke
  }
})
