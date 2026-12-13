import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{performance}from'node:perf_hooks';
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(new URL('./mod-test.wasm',import.meta.url)));e.reset();
const x=new Uint32Array(e.memory.buffer,e.values_ptr(),10240),r=new Uint32Array(e.memory.buffer,e.results_ptr(),5120),D=10n**40n,M=(1n<<192n)-1n;
let seed=123456789n;function rnd(){seed=BigInt.asUintN(192,seed*6364136223846793005n+1442695040888963407n);return seed}
const data=[0n,1n,D-1n,D,D+1n,M,M+1n,(1n<<319n)-1n];for(let i=0;i<50000;i++){let v=rnd();data.push(i%3===0?v:i%3===1?v%(1n<<176n):v/D*D+BigInt(i%3-1));}
function put(i,v){for(let j=0;j<10;j++){x[10*i+j]=Number(v&0xffffffffn);v>>=32n}}
function get(i){let v=0n;for(let j=4;j>=0;j--)v=(v<<32n)|BigInt(r[i*5+j]);return v}
for(let o=0;o<data.length;o+=1024){let n=Math.min(1024,data.length-o);for(let i=0;i<n;i++)put(i,data[o+i]);for(let mode of [0,1]){assert.equal(e.mod_batch(n,mode),0);for(let i=0;i<n;i++)assert.equal(get(i),data[o+i]%D)}}
console.log('PASS',data.length,'exact remainder cases');
for(let i=0;i<1024;i++)put(i,rnd()%(1n<<176n));for(let mode of [0,1,0,1,0,1]){let t=performance.now();for(let j=0;j<1000;j++)e.mod_batch(1024,mode);console.log('MOD BENCH',mode,'ms',performance.now()-t)}
