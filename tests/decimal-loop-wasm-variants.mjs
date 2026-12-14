// Compare precomputed public logs, narrow residual arithmetic and SIMD.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {mkdtemp,copyFile,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../apps/pure-zeta/recurrence.mjs'
import {createWasmGenerator} from '../research/pure-zeta/wasm/wasm-generator.mjs'

const exec=promisify(execFile)
const compiler=process.env.DECIMAL_LOOP_CLANG??'clang'
test('WASM public log and SIMD: matched keys, certified outputs, cold and warm timings',{timeout:420000},async t=>{
  const dir=await mkdtemp(join(tmpdir(),'decimal-loop-compare-'))
  try {
    try {await exec(compiler,['--version'])}
    catch(e){if(e.code==='ENOENT'&&!process.env.CI&&!process.env.DECIMAL_LOOP_REQUIRE_WASM){t.skip('clang not installed');return}throw e}
    const root=new URL('../research/pure-zeta/wasm/',import.meta.url)
    for(const name of ['full-engine-cubic.c','full-engine-public-log.c','generate-public-logs.mjs','state-kernel.c','mod-fixed.h']){
      await copyFile(fileURLToPath(new URL(name,root)),join(dir,name))
    }
    const log=await exec(process.execPath,[join(dir,'generate-public-logs.mjs')],{timeout:60000})
    assert.match(log.stdout,/certified public logarithm floors 45863/)
    const variants=[
      {name:'cubic',file:'full-engine-cubic.c',flags:[]},
      {name:'public-log-narrow',file:'full-engine-public-log.c',flags:['-DDECIMAL_NARROW_REMAINDER']},
      {name:'public-log-narrow-simd',file:'full-engine-public-log.c',flags:['-DDECIMAL_NARROW_REMAINDER','-DDECIMAL_SIMD','-msimd128']},
    ]
    const engines=[]
    for(const v of variants){
      const binary=join(dir,v.name+'.wasm')
      await exec(compiler,['--target=wasm32','-O3','-nostdlib','-fno-builtin','-Wl,--no-entry','-Wl,--export-memory','-Wl,--export=key_ptr','-Wl,--export=result_ptr','-Wl,--export=max_bytes','-Wl,--export=generate','-Wl,--export=clear_private',...v.flags,join(dir,v.file),'-o',binary],{timeout:60000})
      const bytes=await readFile(binary)
      assert.ok(WebAssembly.validate(bytes))
      engines.push({...v,moduleBytes:bytes.byteLength,generate:createWasmGenerator(async()=>bytes),samples:[],coldMs:null})
    }
    async function run(e,key,size){
      const start=performance.now(),r=await e.generate(key,size),ms=performance.now()-start
      assert.equal(r.backend,'wasm',e.name+' fell back for public test key')
      return {ms,bytes:r.bytes}
    }
    const coldKey=0x8abcde0123456789abcdef0123456789n
    const coldExpected=generatePureZeta(coldKey,128,65536*8,40)
    for(const e of engines){
      const r=await run(e,coldKey,65536)
      assert.deepEqual(r.bytes,coldExpected)
      e.coldMs=r.ms
    }
    // Rotate and reverse ordering across a fixed set of synthetic keys.
    // Cold initialization is excluded; each engine sees exactly the same keys.
    const keys=[0x0123456789abcdeffedcba9876543210n,0xdeadbeefdeadbeef0123456789abcdefn,0x80000000000000000000000000000000n,0x3d86b872425e5fa8d191891455126dc9n,0xa1170bcf4a3c5120b4d6e8f093ba2071n,0x5c74211a3f99b0e2f13d889ce2fd0a45n]
    for(let i=0;i<keys.length;i++){
      const key=keys[i],size=65536
      const expected=generatePureZeta(key,128,size*8,40)
      const order=[0,1,2].map(j=>(i+j)%3)
      if(i>=3)order.reverse()
      const row={}
      for(const j of order){
        const e=engines[j],r=await run(e,key,size)
        assert.deepEqual(r.bytes,expected,e.name+' trial '+i)
        e.samples.push(r.ms);row[e.name]=r.ms
      }
      console.log('WASM MATCHED',JSON.stringify({trial:i,size,order:order.map(j=>engines[j].name),ms:row}))
    }
    // Edge cases including the longest supported legacy payload.
    for(const [key,size] of [[0n,257],[1n,257],[(1n<<128n)-1n,4099],[coldKey,69634]]){
      const expected=generatePureZeta(key,128,size*8,40)
      for(const e of engines)assert.deepEqual((await run(e,key,size)).bytes,expected)
    }
    const median=a=>{const x=[...a].sort((a,b)=>a-b);return (x[2]+x[3])/2}
    console.log('WASM VARIANTS PASS',JSON.stringify(engines.map(e=>({name:e.name,moduleBytes:e.moduleBytes,coldMs:e.coldMs,warmMs:e.samples,medianWarmMs:median(e.samples),warmMBps:65536/median(e.samples)/1000}))))
    // Same PZ49 packet for 1/2/4-worker decryption, real disk and real SIMD workers.
    // A 4MiB file is intentionally small enough for CI, not a 100GB validation.
    const script=fileURLToPath(new URL('../research/pure-zeta/streaming-benchmark.mjs',import.meta.url))
    const env={...process.env,DECIMAL_LOOP_WASM_PATH:join(dir,'public-log-narrow-simd.wasm'),DECIMAL_LOOP_DECRYPT_LANES:'1,2,4'}
    const {stdout}=await exec(process.execPath,[script,'4194304','2'],{env,timeout:200000,maxBuffer:1024*1024})
    const line=stdout.split('\n').find(s=>s.startsWith('PASS '))
    assert.ok(line,stdout)
    const result=JSON.parse(line.slice(5))
    assert.equal(result.size,4194304)
    assert.deepEqual(result.results.map(r=>[r.label,r.lanes]),[['encrypt',2],['decrypt',1],['decrypt',2],['decrypt',4]])
    for(const r of result.results){assert.equal(r.backends.js+r.backends.wasm,64);assert.ok(r.backends.wasm>0)}
    console.log('WASM SIMD DISK',line)

  }finally{await rm(dir,{recursive:true,force:true})}
})
