// Compare the optimized engine with the unchanged reference from main 97d0cf1a1a379a1532095c61035b82109408f51a.
import test from 'node:test'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {generatePureZeta as old} from './fixtures/decimal-loop-reference-20261214.mjs'
import {generatePureZeta as current} from '../apps/pure-zeta/recurrence.mjs'
test('optimized DECIMAL LOOP is byte-identical to pinned reference',()=>{
  const cases=[
    [0n,128,257],
    [1n,128,257],
    [(1n<<128n)-1n,128,257],
    [0x8abcde0123456789abcdef0123456789n,128,65536],
    [0x0123456789abcdeffedcba9876543210n,128,4099],
    [1n<<126n,128,257],
  ]
  for(const [key,q,n] of cases){
    const start=performance.now()
    const expected=old(key,q,n*8,40)
    const referenceMs=performance.now()-start
    const begin=performance.now()
    const actual=current(key,q,n*8,40)
    const optimizedMs=performance.now()-begin
    assert.deepEqual(actual,expected)
    console.log('DECIMAL LOOP equivalence',JSON.stringify({bytes:n,referenceMs,optimizedMs}))
  }
})
