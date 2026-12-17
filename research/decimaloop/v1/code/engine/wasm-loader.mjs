// Load once in the worker, then use the same synchronous generator API.
export async function loadGenerator(binary){
 const {instance}=await WebAssembly.instantiate(binary);const e=instance.exports;
 function write(v,off,len){const a=new Uint8Array(e.memory.buffer,off,len);for(let i=len-1;i>=0;i--){a[i]=Number(v&255n);v>>=8n}}
 return function gen(k,len,H=0n){
  if(typeof k!=='bigint'||k<=0n||k>=1n<<512n||typeof H!=='bigint'||H<0n||H>=1n<<521n||!Number.isInteger(len)||len<0||len>2441472)throw Error('generator input');
  write(k,e.key_ptr(),64);write(H,e.state_ptr(),66);
  try{const rc=e.mdl_generate(len);if(rc)throw Error('WASM precision or input rejection '+rc);return new Uint8Array(e.memory.buffer,e.out_ptr(),len).slice()}
  finally{new Uint8Array(e.memory.buffer,e.key_ptr(),64).fill(0);new Uint8Array(e.memory.buffer,e.state_ptr(),66).fill(0);new Uint8Array(e.memory.buffer,e.out_ptr(),len).fill(0)}
 }
}
