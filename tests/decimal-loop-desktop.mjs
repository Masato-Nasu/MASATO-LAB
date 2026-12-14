import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,readdir,stat,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {processFile,maxStreamBytes} from '../research/pure-zeta/desktop/core.mjs'
const hash=x=>createHash('sha256').update(x).digest('hex')
const pass='public desktop regression fixture'
const fixture=Uint8Array.from({length:65537},(_,i)=>(i*73+(i>>>8))&255)
test('portable desktop PZ49: bounded real-file roundtrip, no overwrite, wrong password and cancel',{timeout:180000},async()=>{
  const root=await mkdtemp(join(tmpdir(),'decimal-loop-portable-'))
  const src=join(root,'input.bin'),packet=join(root,'encrypted.pz49'),out=join(root,'restored.bin')
  const wasm=process.env.DECIMAL_LOOP_CROSS_WASM?await readFile(process.env.DECIMAL_LOOP_CROSS_WASM):undefined
  const go=(mode,inputPath,outputPath,password=pass,signal,progress,engine=wasm)=>processFile({mode,inputPath,outputPath,password,signal,progress,lanes:2,wasm:engine})
  try{
    assert.ok(maxStreamBytes>=100_000_000_000)
    await writeFile(src,fixture)
    const e=await go('encrypt',src,packet)
    const d=await go('decrypt',packet,out)
    assert.equal(hash(await readFile(out)),hash(fixture))
    assert.equal(e.backends.js+e.backends.wasm,2);assert.equal(d.backends.js+d.backends.wasm,2)
    if(wasm){assert.equal(e.backends.wasm,2);assert.equal(d.backends.wasm,2)}
    await assert.rejects(go('encrypt',src,out),/destination-exists/)
    await assert.rejects(go('encrypt',src,src),/destination-exists/)
    const wrong=join(root,'wrong.bin')
    await assert.rejects(go('decrypt',packet,wrong,'wrong'),/authentication-failed/)
    await assert.rejects(stat(wrong),{code:'ENOENT'})
    const bad=await readFile(packet);bad[bad.length-1]^=1
    const badPath=join(root,'bad.pz49');await writeFile(badPath,bad)
    const rejected=join(root,'rejected.bin')
    await assert.rejects(go('decrypt',badPath,rejected),/authentication-failed/)
    await assert.rejects(stat(rejected),{code:'ENOENT'})
    const ctrl=new AbortController(),cancelled=join(root,'cancelled.pz49')
    await assert.rejects(go('encrypt',src,cancelled,pass,ctrl.signal,()=>ctrl.abort()))
    await assert.rejects(stat(cancelled),{code:'ENOENT'})
    // Simulate another application creating the destination while processing.
    const race=join(root,'race.pz49'),marker=Buffer.from('do not overwrite')
    let made=false
    await assert.rejects(processFile({mode:'encrypt',inputPath:src,outputPath:race,password:pass,lanes:1,wasm,progress(){
      if(!made){writeFileSync(race,marker,{flag:'wx'});made=true}
    }}),{code:'EEXIST'})
    assert.deepEqual(await readFile(race),marker)
    assert.equal(hash(await readFile(src)),hash(fixture))
    if(process.env.DECIMAL_LOOP_CROSS_PACKET){
      const cross=join(root,'cross.bin')
      const r=await go('decrypt',process.env.DECIMAL_LOOP_CROSS_PACKET,cross)
      assert.equal(hash(await readFile(cross)),hash(fixture))
      assert.equal(r.backends.wasm,2)
      const js=join(root,'cross-js.bin')
      const j=await processFile({mode:'decrypt',inputPath:process.env.DECIMAL_LOOP_CROSS_PACKET,outputPath:js,password:pass,lanes:1})
      assert.equal(j.backends.js,2);assert.equal(hash(await readFile(js)),hash(fixture))
    }
    assert.ok(!(await readdir(root)).some(x=>x.startsWith('.decimal-loop-')))
    console.log('PORTABLE PASS',JSON.stringify({platform:process.platform,arch:process.arch,bytes:fixture.length,digest:hash(fixture),encrypt:e.backends,decrypt:d.backends,crossPlatformFixture:Boolean(process.env.DECIMAL_LOOP_CROSS_PACKET)}))
  }finally{await rm(root,{recursive:true,force:true})}
})
