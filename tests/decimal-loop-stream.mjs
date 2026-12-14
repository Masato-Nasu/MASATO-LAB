// PZ49 100GB capacity arithmetic + real recurrence / disk I/O regression.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,open,readFile,rename,rm,stat,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash,webcrypto} from 'node:crypto'
import {generatePureZeta} from '../apps/pure-zeta/recurrence.mjs'
import {streamPlan,maxStreamBytes,blockBytes} from '../apps/pure-zeta/stream-container.mjs?v=10'
import {runLocalStream,validateSize,suggestedName} from '../apps/pure-zeta/browser-stream.mjs?v=10'

test('100GB plan, exact last-record bounds and no allocation proportional to file size',()=>{
  const p=streamPlan(100_000_000_000)
  assert.equal(p.count,Math.ceil(100_000_000_000/65536))
  for(const size of [0,1,65535,65536,65537,100_000_000_000,maxStreamBytes]){
    validateSize(size,'encrypt')
    const plan=streamPlan(size)
    validateSize(plan.packetBytes,'decrypt')
    assert.equal(plan.packetBytes,78+size+32*plan.count)
    if(plan.count){
      const b=plan.block(plan.count-1)
      assert.equal(b.offset+b.length,size)
      assert.equal(b.packetOffset+b.length+32,plan.packetBytes)
      assert.ok(b.length<=blockBytes)
    }
  }
  assert.throws(()=>validateSize(maxStreamBytes+1,'encrypt'))
  assert.throws(()=>validateSize(streamPlan(maxStreamBytes).packetBytes+1,'decrypt'))
  assert.equal(suggestedName('photo.png.pz49','decrypt'),'photo.png.restored')
  console.log('100GB plan',JSON.stringify({blocks:p.count,packetBytes:p.packetBytes,last:p.block(p.count-1)}))
})

test('PZ49 real disk roundtrip, authenticated rollback, same-file and overwrite guards',async()=>{
  if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto})
  const root=await mkdtemp(join(tmpdir(),'decimal-loop-large-'))
  const password='public-stream-regression-password'
  const hash=b=>createHash('sha256').update(b).digest('hex')
  const fixture=Uint8Array.from({length:65537},(_,i)=>(i*73+(i>>>8))&255)
  let maxRead=0,maxWrite=0
  // Direct invocation of the real integer generator, not a mock cipher.
  const sessionFactory=()=>({async run(input,key,progress,signal){
    signal?.throwIfAborted()
    const stream=generatePureZeta(key,128,input.length*8,40,progress)
    for(let i=0;i<input.length;i++)input[i]^=stream[i]
    stream.fill(0)
    return input
  },close(){}})
  async function source(name){
    const path=join(root,name),size=(await stat(path)).size
    return {path,async isSameEntry(other){return path===other.path},file:{size,slice(start,end){
      maxRead=Math.max(maxRead,end-start)
      assert.ok(end-start<=blockBytes+32)
      return {async arrayBuffer(){
        const fd=await open(path,'r'),out=new Uint8Array(end-start)
        try{let n=0;while(n<out.length){const r=await fd.read(out,n,out.length-n,start+n);if(!r.bytesRead)throw Error('short-read');n+=r.bytesRead}return out.buffer}
        finally{await fd.close()}
      }}
    }}}
  }
  function target(name){
    const path=join(root,name),temp=path+'.partial'
    let committed=false,aborted=false,opened=false
    return {path,temp,get state(){return {committed,aborted,opened}},async getFile(){try{return {size:(await stat(path)).size}}catch(e){if(e.code==='ENOENT')return {size:0};throw e}},
      async createWritable(){
        opened=true
        const fd=await open(temp,'wx')
        let pos=0,closed=false
        return {async write(bytes){maxWrite=Math.max(maxWrite,bytes.length);assert.ok(bytes.length<=blockBytes+32);let n=0;while(n<bytes.length){const r=await fd.write(bytes,n,bytes.length-n,pos);if(!r.bytesWritten)throw Error('short-write');n+=r.bytesWritten;pos+=r.bytesWritten}},
          async close(){await fd.sync();await fd.close();closed=true;await rename(temp,path);committed=true},
          async abort(){try{if(!closed)await fd.close()}finally{await rm(temp,{force:true});aborted=true}}}
      }}
  }
  const go=(s,t,mode,pass=password,signal,progress)=>runLocalStream({inputHandle:s,outputHandle:t,input:s.file,mode,password:pass,signal,progress,concurrency:1,sessionFactory})
  try{
    await writeFile(join(root,'source.bin'),fixture)
    const s=await source('source.bin'),enc=target('encrypted.pz49')
    await go(s,enc,'encrypt')
    assert.equal((await stat(enc.path)).size,streamPlan(fixture.length).packetBytes)
    const e=await source('encrypted.pz49'),dec=target('restored.bin')
    await go(e,dec,'decrypt')
    assert.equal(hash(await readFile(dec.path)),hash(fixture))
    assert.ok(enc.state.committed&&dec.state.committed)
    const same=target('source.bin')
    await assert.rejects(go(s,same,'encrypt'),/same-file/)
    assert.equal(same.state.opened,false)
    const existing=target('restored.bin')
    await assert.rejects(go(s,existing,'encrypt'),/destination-not-empty/)
    assert.equal(existing.state.opened,false)
    const wrong=target('wrong.bin')
    await assert.rejects(go(e,wrong,'decrypt','wrong'),/authentication-failed/)
    assert.ok(wrong.state.aborted&&!wrong.state.committed)
    const bad=await readFile(enc.path);bad[bad.length-1]^=1
    await writeFile(join(root,'bad.pz49'),bad)
    const corrupt=await source('bad.pz49'),rejected=target('rejected.bin')
    await assert.rejects(go(corrupt,rejected,'decrypt'),/authentication-failed/)
    assert.ok(rejected.state.aborted&&!rejected.state.committed)
    await assert.rejects(stat(rejected.temp),{code:'ENOENT'})
    await assert.rejects(stat(rejected.path),{code:'ENOENT'})
    const cancelled=target('cancelled.pz49'),controller=new AbortController()
    await assert.rejects(go(s,cancelled,'encrypt',password,controller.signal,()=>controller.abort()))
    assert.ok(cancelled.state.aborted&&!cancelled.state.committed)
    assert.equal(hash(await readFile(s.path)),hash(fixture))
    console.log('PZ49 disk roundtrip',JSON.stringify({size:fixture.length,sha256:hash(fixture),maxRead,maxWrite}))
  }finally{await rm(root,{recursive:true,force:true})}
})
