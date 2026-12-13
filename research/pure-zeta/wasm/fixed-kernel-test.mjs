import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
const {instance}=await WebAssembly.instantiate(await readFile(new URL('./fixed-kernel.wasm',import.meta.url)))
const e=instance.exports, cap=e.capacity()
const input=new Uint32Array(e.memory.buffer,e.input_ptr(),cap*16)
const output=new Uint32Array(e.memory.buffer,e.output_ptr(),cap*8)
const status=new Uint32Array(e.memory.buffer,e.status_ptr(),cap)
const MASK=(1n<<256n)-1n, FRAC=(1n<<224n)-1n
let seed=0x43b0d7e5n
function rnd(){seed=BigInt.asUintN(64,seed^(seed<<13n));seed^=seed>>7n;seed=BigInt.asUintN(64,seed^(seed<<17n));return seed}
function random(bits){return ((rnd()<<192n)|(rnd()<<128n)|(rnd()<<64n)|rnd())&((1n<<BigInt(bits))-1n)}
function put(a,i,x){for(let j=0;j<8;j++){a[i+j]=Number(x&0xffffffffn);x>>=32n}}
function get(a,i){let x=0n;for(let j=7;j>=0;j--)x=(x<<32n)|BigInt(a[i+j]);return x}
function expected(a,b,up){return (a*b+(up?FRAC:0n))>>224n}
const cases=[[0n,0n],[MASK,MASK],[MASK,1n<<224n],[MASK,(1n<<224n)+1n],[MASK,(1n<<224n)-1n],[1n,1n],[1n<<255n,1n<<255n]]
for(let i=0;i<20000;i++)cases.push([random(i%2?256:230),random(i%2?256:230)])
let checks=0,overflows=0
for(let off=0;off<cases.length;off+=cap){const n=Math.min(cap,cases.length-off);for(let i=0;i<n;i++){put(input,16*i,cases[off+i][0]);put(input,16*i+8,cases[off+i][1])}for(const up of [0,1]){assert.equal(e.run_batch(n,up),0);for(let i=0;i<n;i++){const [a,b]=cases[off+i],x=expected(a,b,up);assert.equal(status[i],Number(x>MASK));if(x<=MASK)assert.equal(get(output,8*i),x);else overflows++;checks++}}}
assert.equal(e.run_batch(cap+1,0),-1);assert.equal(e.run_batch(1,2),-1)
console.log('PASS',checks,'exact products including',overflows,'overflow cases')
const data=Array.from({length:cap},()=>[random(230),random(230)])
for(let i=0;i<cap;i++){put(input,16*i,data[i][0]);put(input,16*i+8,data[i][1])}
const repeats=1000
function batch(){let check=0;for(let j=0;j<repeats;j++){e.run_batch(cap,j&1);for(let i=0;i<cap;i++)check=(check+output[8*i])>>>0}return check}
function js(){let check=0;for(let j=0;j<repeats;j++){const add=j&1?FRAC:0n;for(const [a,b] of data)check=(check+Number(((a*b+add)>>224n)&0xffffffffn))>>>0}return check}
function bridge(){let check=0;for(let j=0;j<repeats;j++){for(let i=0;i<cap;i++){put(input,16*i,data[i][0]);put(input,16*i+8,data[i][1])}e.run_batch(cap,j&1);for(let i=0;i<cap;i++){const x=get(output,8*i);check=(check+Number(x&0xffffffffn))>>>0}}return check}
const times={batch:[],js:[],bridge:[]};let check
for(let run=0;run<3;run++){for(const [name,fn] of [['batch',batch],['js',js],['bridge',bridge]]){const t=performance.now(),v=fn();times[name].push(performance.now()-t);if(check===undefined)check=v;else assert.equal(v,check)}}
for(const x of Object.values(times))x.sort((a,b)=>a-b)
console.log(JSON.stringify({operations:repeats*cap,medianMs:Object.fromEntries(Object.entries(times).map(([k,v])=>[k,v[1]])),allMs:times,checksum:check,note:'batch excludes conversion; bridge includes full operand/result packing/unpacking; equal low-word checksums'}))
