// Linux native arithmetic research: exact JS comparison and real disk benchmark.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {mkdtemp,copyFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../apps/pure-zeta/recurrence.mjs'
import {nativeSession} from '../research/pure-zeta/wasm/native-stream-client.mjs'
const exec=promisify(execFile)
test('native 64-bit arithmetic: reference equivalence and PZ49 real disk',{timeout:300000},async t=>{
  if(process.platform!=='linux'){t.skip('Linux research prototype');return}
  const compiler=process.env.DECIMAL_LOOP_CC??'cc'
  const dir=await mkdtemp(join(tmpdir(),'decimal-loop-native-'))
  try{
    try{await exec(compiler,['--version'])}
    catch(e){if(e.code==='ENOENT'&&!process.env.CI){t.skip('C compiler unavailable');return}throw e}
    const root=new URL('../research/pure-zeta/wasm/',import.meta.url)
    for(const name of ['full-engine-public-log.c','generate-public-logs.mjs','state-kernel.c','mod-fixed.h','native-stream.c']){
      await copyFile(fileURLToPath(new URL(name,root)),join(dir,name))
    }
    const log=await exec(process.execPath,[join(dir,'generate-public-logs.mjs')],{timeout:60000})
    assert.match(log.stdout,/certified public logarithm floors 45863/)
    // Enable the existing GMP division implementation only if 64-bit GMP
    // headers and library are available; otherwise report the actual variant.
    await writeFile(join(dir,'gmp-probe.c'),'#include <gmp.h>\n_Static_assert(GMP_NUMB_BITS==64 && GMP_NAIL_BITS==0,"requires 64-bit limbs");\nint main(void){mpz_t a;mpz_init(a);mpz_clear(a);return 0;}\n')
    let gmp=true
    try{await exec(compiler,[join(dir,'gmp-probe.c'),'-lgmp','-o',join(dir,'gmp-probe')],{timeout:15000})}catch{gmp=false}
    const binary=join(dir,'native-stream')
    const flags=['-std=c11','-O3','-DDECIMAL_NATIVE_MUL64','-DDECIMAL_NATIVE_MOD64','-DDECIMAL_NARROW_REMAINDER']
    if(gmp)flags.push('-DDECIMAL_NATIVE_DIV64')
    await exec(compiler,[...flags,join(dir,'native-stream.c'),...(gmp?['-lgmp']:[]),'-o',binary],{timeout:60000})
    const session=nativeSession(binary)
    try{
      for(const [key,size] of [[0n,257],[1n,257],[(1n<<128n)-1n,4099],[((1n<<127n)|123456789n),65536],[((1n<<125n)|987654321n),65536]]){
        const start=performance.now(),actual=await session.run(new Uint8Array(size),key)
        const nativeMs=performance.now()-start,begin=performance.now()
        const expected=generatePureZeta(key,128,size*8,40)
        const jsMs=performance.now()-begin
        assert.deepEqual(actual,expected)
        console.log('NATIVE MATCH',JSON.stringify({size,nativeMs,jsMs,gmp}))
      }
    }finally{session.close()}
    const script=fileURLToPath(new URL('../research/pure-zeta/streaming-benchmark.mjs',import.meta.url))
    const env={...process.env,DECIMAL_LOOP_NATIVE_PATH:binary,DECIMAL_LOOP_DECRYPT_LANES:'1,2,4'}
    delete env.DECIMAL_LOOP_WASM_PATH
    const {stdout}=await exec(process.execPath,[script,'4194304','2'],{env,timeout:180000,maxBuffer:1024*1024})
    const line=stdout.split('\n').find(s=>s.startsWith('PASS '))
    assert.ok(line,stdout)
    const r=JSON.parse(line.slice(5))
    assert.equal(r.sha256,'449288272aa1b730301a69076fc1436cc3a4fd4ccc3de3502bb7b9ee73b25651')
    assert.deepEqual(r.results.map(x=>[x.label,x.lanes]),[['encrypt',2],['decrypt',1],['decrypt',2],['decrypt',4]])
    for(const x of r.results){assert.equal(x.backends.native,64);assert.equal(x.backends.js+x.backends.wasm,0)}
    console.log('NATIVE DISK',JSON.stringify({gmp,...r}))
  }finally{await rm(dir,{recursive:true,force:true})}
})
