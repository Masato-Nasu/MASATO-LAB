// 10 MiB bounded-memory packaged-engine test. Public deterministic data only.
import assert from 'node:assert/strict'
import {mkdtemp,open,readFile,rm,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {performance} from 'node:perf_hooks'
const bundle=resolve(process.argv[2])
const {processFile}=await import(pathToFileURL(join(bundle,'research/pure-zeta/desktop/core.mjs')).href)
const wasm=await readFile(join(bundle,'full-engine.wasm'))
const size=10*1024*1024,block=65536
const root=await mkdtemp(join(tmpdir(),'decimal-loop-portable-endurance-'))
const src=join(root,'synthetic 10 MiB.bin'),packet=join(root,'synthetic.pz49'),out=join(root,'restored.bin')
async function hash(p){
  const h=createHash('sha256')
  for await(const chunk of createReadStream(p))h.update(chunk)
  return h.digest('hex')
}
async function measure(mode,inputPath,outputPath){
  const started=performance.now()
  let last=0,peak=process.memoryUsage().rss
  const timer=setInterval(()=>{peak=Math.max(peak,process.memoryUsage().rss)},100)
  try{
    const r=await processFile({mode,inputPath,outputPath,password:'public portable endurance fixture',lanes:2,wasm,progress(done,total){
      assert.equal(total,size)
      assert.ok(done>last&&done<=total);last=done
      peak=Math.max(peak,process.memoryUsage().rss)
    }})
    const seconds=(performance.now()-started)/1000
    assert.equal(last,size)
    assert.equal(r.backends.wasm+r.backends.js,size/block)
    assert.ok(r.backends.wasm>0)
    return {mode,seconds,MBps:size/seconds/1e6,peakSampledRssBytes:peak,backends:r.backends}
  }finally{clearInterval(timer)}
}
try{
  const fd=await open(src,'wx')
  try{
    for(let offset=0;offset<size;offset+=block){
      const b=Uint8Array.from({length:block},(_,i)=>((offset+i)*73+Math.floor((offset+i)/256))&255)
      let n=0
      while(n<b.length){const r=await fd.write(b,n,b.length-n,offset+n);if(!r.bytesWritten)throw Error('short-write');n+=r.bytesWritten}
    }
    await fd.sync()
  }finally{await fd.close()}
  const expected=await hash(src)
  const enc=await measure('encrypt',src,packet)
  assert.equal((await stat(packet)).size,78+size+32*(size/block))
  const dec=await measure('decrypt',packet,out)
  assert.equal((await stat(out)).size,size)
  assert.equal(await hash(out),expected)
  assert.equal(await hash(src),expected)
  console.log('PORTABLE 10MIB PASS',JSON.stringify({platform:process.platform,arch:process.arch,bytes:size,sha256:expected,results:[enc,dec]}))
}finally{await rm(root,{recursive:true,force:true})}
