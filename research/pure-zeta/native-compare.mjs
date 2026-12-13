// Public test vectors only: command-line arguments are visible to other processes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {generatePureZeta} from '../../apps/pure-zeta/recurrence.mjs'
const dir=await mkdtemp(join(tmpdir(),'decimal-loop-native-'))
try{
  const exe=join(dir,'native-gmp'),out=join(dir,'vector.bin')
  execFileSync('g++',['-O3','-DNDEBUG','-std=c++17','research/pure-zeta/native-gmp.cpp','-lgmpxx','-lgmp','-o',exe],{stdio:'inherit'})
  for(const [key,bits,bytes] of [
    ['0',128,2048],['1',128,2048],['ffffffffffffffffffffffffffffffff',128,2048],
    ['1',1,2048],['8abcde0123456789abcdef0123456789',128,65536],
    ['deadbeefdeadbeef0123456789abcdef',128,69634],
    ['80000000000000000000000000000000',128,65536]
  ]){
    const t=performance.now()
    const expected=generatePureZeta(BigInt('0x'+key),bits,bytes*8,40)
    const jsMs=performance.now()-t
    const native=execFileSync(exe,[key,String(bits),String(bytes),out],{encoding:'utf8'}).trim()
    assert.deepEqual(await readFile(out),Buffer.from(expected))
    console.log('BYTE MATCH',key,bits,bytes,'JS ms',jsMs.toFixed(2),'native',native)
  }
  console.log('PASS: GMP exact byte comparison (seven public keys)')
  const cached=join(dir,'native-cache-bench')
  execFileSync('g++',['-O3','-DNDEBUG','-std=c++17','research/pure-zeta/native-cache-bench.cpp','-lgmpxx','-lgmp','-o',cached],{stdio:'inherit'})
  const actual=execFileSync(cached,[],{maxBuffer:1024*1024,stdio:['ignore','pipe','inherit']})
  const keys=['8abcde0123456789abcdef0123456789','deadbeefdeadbeef0123456789abcdef','80000000000000000000000000000000','8abcde0123456789abcdef0123456789']
  const expected=Buffer.concat(keys.map(k=>Buffer.from(generatePureZeta(BigInt('0x'+k),128,65536*8,40))))
  assert.deepEqual(actual,expected)
  console.log('PASS: native persistent cache, four consecutive blocks, byte exact')
  const fixed=join(dir,'native-fixed')
  execFileSync('g++',['-O3','-DNDEBUG','-std=c++17','research/pure-zeta/native-fixed.cpp','-lgmpxx','-lgmp','-o',fixed],{stdio:'inherit'})
  const fixedBytes=execFileSync(fixed,[],{maxBuffer:1024*1024,stdio:['ignore','pipe','inherit']})
  const fixedKeys=['8abcde0123456789abcdef0123456789','deadbeefdeadbeef0123456789abcdef','80000000000000000000000000000000','ffffffffffffffffffffffffffffffff','1','0','8abcde0123456789abcdef0123456789']
  assert.deepEqual(fixedBytes,Buffer.concat(fixedKeys.map(k=>Buffer.from(generatePureZeta(BigInt('0x'+k),128,65536*8,40)))))
  console.log('PASS: fixed native vs JavaScript, seven complete blocks')
  const expFixed=join(dir,'native-fixed-exp')
  execFileSync('g++',['-O3','-DNDEBUG','-std=c++17','research/pure-zeta/native-fixed-exp.cpp','-lgmpxx','-lgmp','-o',expFixed],{stdio:'inherit'})
  const expFixedBytes=execFileSync(expFixed,[],{maxBuffer:1024*1024,stdio:['ignore','pipe','inherit']})
  assert.deepEqual(expFixedBytes,fixedBytes)
  console.log('PASS: fixed exponential native vs fixed and JavaScript, seven complete blocks')
}finally{await rm(dir,{recursive:true,force:true})}
