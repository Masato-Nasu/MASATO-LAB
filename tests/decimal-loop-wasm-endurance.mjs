// Build and exercise the pinned research WASM engine; no change to production.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../apps/pure-zeta/recurrence.mjs'
import {createWasmGenerator} from '../research/pure-zeta/wasm/wasm-generator.mjs'

const exec=promisify(execFile)
test('PZ49 compiled WASM equivalence and 1MiB real disk benchmark', {timeout:300000},async t=>{
  const compiler=process.env.DECIMAL_LOOP_CLANG??'clang'
  const source=fileURLToPath(new URL('../research/pure-zeta/wasm/full-engine-cubic.c',import.meta.url))
  const script=fileURLToPath(new URL('../research/pure-zeta/streaming-benchmark.mjs',import.meta.url))
  const dir=await mkdtemp(join(tmpdir(),'decimal-loop-wasm-'))
  try{
    const binary=join(dir,'full-engine.wasm')
    try{
      await exec(compiler,['--target=wasm32','-O3','-nostdlib','-fno-builtin','-Wl,--no-entry','-Wl,--export-memory','-Wl,--export=key_ptr','-Wl,--export=result_ptr','-Wl,--export=max_bytes','-Wl,--export=generate','-Wl,--export=clear_private',source,'-o',binary],{timeout:60000})
    }catch(e){
      if(e.code==='ENOENT'&&!process.env.CI&&!process.env.DECIMAL_LOOP_REQUIRE_WASM){t.skip('clang not installed locally');return}
      throw e
    }
    const moduleBytes=await readFile(binary)
    const generator=createWasmGenerator(async()=>moduleBytes)
    const cases=[
      [0n,257],
      [1n,257],
      [(1n<<128n)-1n,257],
      [0x8abcde0123456789abcdef0123456789n,65536],
      [0x0123456789abcdeffedcba9876543210n,4099],
      [1n<<126n,257],
    ]
    for(const [key,bytes] of cases){
      const start=performance.now()
      const actual=await generator(key,bytes)
      const wasmMs=performance.now()-start
      const begin=performance.now()
      const expected=generatePureZeta(key,128,8*bytes,40)
      const jsMs=performance.now()-begin
      assert.equal(actual.backend,'wasm','expected compiled WASM backend')
      assert.deepEqual(actual.bytes,expected)
      console.log('WASM EQUIVALENCE',JSON.stringify({bytes,backend:actual.backend,wasmMs,jsMs}))
    }
    // Ensure a missing/unusable WASM module cannot return unverified output.
    const missing=createWasmGenerator(async()=>{throw Error('test unavailable')})
    const fallback=await missing(1n,257)
    assert.equal(fallback.backend,'js')
    assert.deepEqual(fallback.bytes,generatePureZeta(1n,128,257*8,40))
    const env={...process.env,DECIMAL_LOOP_WASM_PATH:binary}
    const {stdout}=await exec(process.execPath,[script,'1048576','2'],{env,timeout:210000,maxBuffer:1024*1024})
    const line=stdout.split('\n').find(s=>s.startsWith('PASS '))
    assert.ok(line,stdout)
    const result=JSON.parse(line.slice(5))
    assert.equal(result.size,1048576)
    assert.equal(result.sha256,'229c892dce9b8d77f20eaaacc6f0c46feca495ff9ae4a526e3de7ac39806238e')
    for(const r of result.results){assert.equal(r.backends.js+r.backends.wasm,16);assert.ok(r.backends.wasm>0);assert.ok(r.MBps>0)}
    assert.ok(result.maxRead<=65568&&result.maxWrite<=65568)
    console.log('WASM DISK',line)
  }finally{await rm(dir,{recursive:true,force:true})}
})
