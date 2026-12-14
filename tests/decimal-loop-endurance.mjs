import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'
test('PZ49 1MiB real disk, two real workers, streamed SHA256', {timeout:240000}, async()=>{
  const script=fileURLToPath(new URL('../research/pure-zeta/streaming-benchmark.mjs',import.meta.url))
  const env={...process.env};delete env.DECIMAL_LOOP_WASM_PATH
  const {stdout}=await promisify(execFile)(process.execPath,[script,'1048576','2'],{env,timeout:220000,maxBuffer:1024*1024})
  const line=stdout.split('\n').find(s=>s.startsWith('PASS '))
  assert.ok(line,stdout)
  const result=JSON.parse(line.slice(5))
  assert.equal(result.size,1048576)
  assert.equal(result.results.length,2)
  for(const r of result.results){assert.equal(r.backends.js,16);assert.equal(r.backends.wasm,0);assert.ok(r.MBps>0)}
  assert.ok(result.maxRead<=65568&&result.maxWrite<=65568)
  console.log(line)
})
