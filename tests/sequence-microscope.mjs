import test from 'node:test';
import assert from 'node:assert/strict';
import {series,spiral,run,modes,kinds} from '../apps/sequence-microscope/engine.mjs';
const s={n:64,seed:7,mod:7,start:6,lag:1,angle:90,eps:0,formula:'n^2+1',list:'1,2,3',bytesa:'0aff'.repeat(32),bytesb:'ffaa'.repeat(32)};
const prefixes={prime:[0,1,1,0,1,0,1,0,0,0,1],composite:[0,0,0,1,0,1,0,1,1,1,0],fib:[0,1,1,2,3,5,8,13],rec:[0,1,3,6,2,7,13,20,12,21],collatz:[6,3,10,5,16,8,4,2,1],thue:[0,1,1,0,1,0,0,1],eck:[0,0,1,0,2,0,2,2,1,6],q:[1,1,2,3,3,4,5,5,6,6],rudin:[1,1,1,-1,1,1,-1,1],residue:[1,1,0,1,0,0,1],mobius:[1,-1,-1,0,-1,1,-1,0,0,1],liouville:[1,-1,-1,1,-1,1,-1,-1,1,1],pi:[3,1,4,1,5,9],e:[2,7,1,8,2,8],zeros:[14.134725141734695,21.022039638771556],crypto:[10,255,10],pseudo:[2,15,250],formula:[2,5,10],list:[1,2,3]};
for(let [k,expected] of Object.entries(prefixes))test(k,()=>assert.deepEqual(series(k,expected.length,s),expected));
test('spiral starts at origin; no repeated cells',()=>{assert.deepEqual(spiral(1),[1,0]);assert.equal(new Set(Array.from({length:4096},(_,i)=>spiral(i).join())).size,4096)});
test('all mappings on all sources have finite coordinates',()=>{for(let a of kinds)for(let mode of modes){let [x,y]=run({...s,a,b:'control',mode});for(let d of [x,y])for(let p of d.pt)assert.ok(p.every(Number.isFinite),a+' / '+mode)}});
test('exact density and deterministic shuffle',()=>{let spec={...s,a:'prime',b:'control',mode:'ulam'};let [a,b]=run(spec);assert.equal(a.pt.length,18);assert.equal(b.pt.length,18);assert.deepEqual(b,run(spec)[1])});
test('FFT peak and lag convention',()=>{let [d]=run({...s,a:'formula',formula:'(-1)^n',b:'shuffle',mode:'fft'});assert.equal(d.peak,.5);assert.equal(d.acf,-63/64)});
test('precision bounds and caps',()=>{assert.equal(series('fib',500,s).at(-1),8944394323791464);assert.equal(series('pi',5000,s).length,4096);assert.equal(series('zeros',500,s).length,128)});

