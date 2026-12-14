// Reuse the Dec 13 exact lower-bound and three-stage engines, not a new recurrence.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
import {mkdtemp,mkdir,copyFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../apps/pure-zeta/recurrence.mjs'
import {nativeSession} from '../research/pure-zeta/wasm/native-stream-client.mjs'
const exec=promisify(execFile)
test('Dec 13 exact lower-bound and pipeline: same PZ49 file, equal nominal thread budget',{timeout:420000},async t=>{
  if(process.platform!=='linux'||process.arch!=='x64'){t.skip('Linux x64 native research');return}
  const compiler=process.env.DECIMAL_LOOP_CC??'cc'
  const root=new URL('../research/pure-zeta/',import.meta.url)
  const dir=await mkdtemp(join(tmpdir(),'decimal-loop-dec13-'))
  try{
    try{await exec(compiler,['--version'])}
    catch(e){if(e.code==='ENOENT'&&!process.env.CI){t.skip('C compiler unavailable');return}throw e}
    for(const p of ['wasm/full-engine-public-log.c','wasm/generate-public-logs.mjs','wasm/state-kernel.c','wasm/mod-fixed.h','wasm/native-stream.c','equivalent/candidate.h','equivalent/grid.h','pipeline/flow.h']){
      await mkdir(dirname(join(dir,p)),{recursive:true})
      await copyFile(fileURLToPath(new URL(p,root)),join(dir,p))
    }
    const log=await exec(process.execPath,[join(dir,'wasm/generate-public-logs.mjs')],{timeout:60000})
    assert.match(log.stdout,/certified public logarithm floors 45863/)
    await writeFile(join(dir,'probe.c'),'#include <gmp.h>\n_Static_assert(GMP_NUMB_BITS==64 && GMP_NAIL_BITS==0,"64-bit GMP");\nint main(void){mpz_t x;mpz_init(x);mpz_clear(x);return 0;}\n')
    let gmp=true
    try{await exec(compiler,[join(dir,'probe.c'),'-lgmp','-o',join(dir,'probe')],{timeout:15000})}catch{gmp=false}
    // Same compiler options for all three, except candidate selection and pthreads.
    const flags=['-std=c11','-O3','-march=native','-DDECIMAL_NATIVE_MUL64','-DDECIMAL_NATIVE_MOD64','-DDECIMAL_NARROW_REMAINDER','-DDECIMAL_LAZY_UPPER']
    if(gmp)flags.push('-DDECIMAL_NATIVE_DIV64')
    const variants=[
      {name:'baseline',lanes:3,flags:[]},
      {name:'lower',lanes:3,flags:['-DDECIMAL_STREAM_LOWER']},
      {name:'pipeline',lanes:1,flags:['-DDECIMAL_STREAM_PIPELINE','-DPARK','-DTILE=4096','-pthread']},
    ]
    // Keep executable names separate from the copied source directories.
    const binDir=join(dir,'bin')
    await mkdir(binDir)
    for(const v of variants){
      v.path=join(binDir,v.name)
      await exec(compiler,[...flags,...v.flags,join(dir,'wasm/native-stream.c'),...(gmp?['-lgmp']:[]),'-o',v.path],{timeout:60000})
    }
    const sessions=variants.map(v=>nativeSession(v.path))
    try{
      const cases=[[0n,257],[1n,257],[(1n<<128n)-1n,4099],[(1n<<127n)|123456789n,65536],[(1n<<125n)|987654321n,65536],[(1n<<126n)|314159265n,69634]]
      for(const [i,[key,size]] of cases.entries()){
        const expected=generatePureZeta(key,128,size*8,40)
        const row={}
        for(const j of [0,1,2].map(x=>(i+x)%3)){
          const start=performance.now()
          const actual=await sessions[j].run(new Uint8Array(size),key)
          row[variants[j].name]=performance.now()-start
          assert.deepEqual(actual,expected,variants[j].name+' case '+i)
        }
        console.log('DEC13 MATCH',JSON.stringify({i,size,ms:row,gmp}))
      }
    }finally{for(const s of sessions)s.close()}
    // One real ciphertext; exactly identical derived keys and record bytes in
    // every measured decryption. Reverse order to reduce scheduling bias.
    const order=[0,1,2,2,1,0].map(i=>variants[i]).map(({name,lanes,path})=>({name,lanes,path}))
    const script=fileURLToPath(new URL('../research/pure-zeta/streaming-benchmark.mjs',import.meta.url))
    const env={...process.env,DECIMAL_LOOP_NATIVE_PATH:variants[0].path,DECIMAL_LOOP_NATIVE_COMPARE:JSON.stringify(order)}
    delete env.DECIMAL_LOOP_WASM_PATH
    const {stdout}=await exec(process.execPath,[script,'4194304','3'],{env,timeout:240000,maxBuffer:1024*1024})
    const line=stdout.split('\n').find(s=>s.startsWith('PASS '))
    assert.ok(line,stdout)
    const r=JSON.parse(line.slice(5))
    assert.equal(r.sha256,'449288272aa1b730301a69076fc1436cc3a4fd4ccc3de3502bb7b9ee73b25651')
    assert.deepEqual(r.results.slice(1).map(x=>[x.variant,x.lanes]),order.map(x=>[x.name,x.lanes]))
    for(const x of r.results){assert.equal(x.backends.native,64);assert.equal(x.backends.js+x.backends.wasm,0)}
    console.log('DEC13 SAME FILE PASS',JSON.stringify({gmp,...r}))
  }finally{await rm(dir,{recursive:true,force:true})}
})
