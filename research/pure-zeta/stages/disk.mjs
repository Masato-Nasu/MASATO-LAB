import {encryptStream,decryptStream,streamPlan} from '../stream-container.mjs'
import {spawn} from 'node:child_process'
import {open,rename,unlink,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2],mib=Number(process.argv[3]),size=mib*1048576
assert(Number.isInteger(mib)&&mib>0&&mib<=256)
const file=s=>join(dir,s),password='PUBLIC PZ49 BENCH 20261213'
async function hash(path){
 const h=createHash('sha256')
 for await(const b of createReadStream(path))h.update(b)
 return h.digest('hex')
}
function worker(pipes){
 const c=spawn(file('bench'),['8',String(pipes)],{stdio:['pipe','pipe','inherit']})
 const done=new Promise(resolve=>c.on('close',resolve))
 let job
 const fail=err=>{job?.reject(err);job=null}
 c.on('error',fail);c.stdin.on('error',fail)
 c.on('close',()=>fail(Error('engine stopped')))
 c.stdout.on('data',b=>{
  if(!job||job.pos+b.length>job.out.length){fail(Error('bad output'));c.kill();return}
  for(let j=0;j<b.length;j++)job.out[job.pos++]^=b[j]
  if(job.pos===job.out.length){job.resolve(job.out);job=null}
 })
 return {
  run(input,k){
   assert(!job)
   const packet=Buffer.alloc(20)
   packet.writeUInt32LE(input.length)
   for(let j=0;j<4;j++){packet.writeUInt32LE(Number(k&0xffffffffn),4+j*4);k>>=32n}
   return new Promise((resolve,reject)=>{job={resolve,reject,pos:0,out:input.slice()};c.stdin.write(packet)})
  },
  close(){c.stdin.end()},done
 }
}
async function transfer(op,src,dst,lanes,pipes){
 const t=performance.now(),sessions=[]
 const inp=await open(file(src),'r'),tmp=file(dst+'.partial'),out=await open(tmp,'wx')
 const source={size:(await inp.stat()).size,slice(start,end){return {async arrayBuffer(){
  const b=new Uint8Array(end-start)
  assert.equal((await inp.read(b,0,b.length,start)).bytesRead,b.length);return b.buffer
 }}}}
 const sink={async write(b){assert.equal((await out.write(b)).bytesWritten,b.length)},
  async close(){await out.sync();await out.close();await rename(tmp,file(dst))},
  async abort(){await out.close();await unlink(tmp)}}
 let point=4
 try{
  await op(source,sink,password,(n)=>{
   if(n>=point*1048576){console.log(dst,point,'MiB',((performance.now()-t)/1000).toFixed(4),'s');point+=4}
  },undefined,lanes,()=>{const s=worker(pipes);sessions.push(s);return s})
 }finally{
  await inp.close()
  for(const s of sessions)assert.equal(await s.done,0)
 }
 const secs=(performance.now()-t)/1000
 console.log('TOTAL',dst,'lanes',lanes,'pipeline',pipes,secs.toFixed(6),'s',(size/1e6/secs).toFixed(6),'MB/s')
}
const f=await open(file('plain'),'wx')
for(let i=0;i<mib;i++)await f.writeFile(Buffer.alloc(1048576,i))
await f.sync();await f.close()
await transfer(encryptStream,'plain','encrypted',process.argv[4]==='both'?3:4,process.argv[4]==='both'?1:0)
assert.equal((await stat(file('encrypted'))).size,streamPlan(size).packetBytes)
await transfer(decryptStream,'encrypted','restored',3,1)
assert.equal(await hash(file('plain')),await hash(file('restored')))
console.log('PASS SHA256 roundtrip',size)
const bad=await open(file('encrypted'),'r+'),b=Buffer.alloc(1)
await bad.read(b,0,1,80);b[0]^=1;await bad.write(b,0,1,80);await bad.close()
await assert.rejects(transfer(decryptStream,'encrypted','bad',1,1),/authentication-failed/)
for(const x of ['bad','bad.partial'])await assert.rejects(stat(file(x)),{code:'ENOENT'})
console.log('PASS tamper rejection and cleanup')
