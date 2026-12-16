export async function masterKey(value,raw=false){
  if(raw){if(!/^[0-9a-fA-F]{128}$/.test(value))throw Error('raw-key');const k=BigInt('0x'+value);if(!k)throw Error('raw-key');return k}
  const data=new TextEncoder().encode(value);if(!data.length||data.length>4096)throw Error('passphrase');
  try{const key=await crypto.subtle.importKey('raw',data,'PBKDF2',false,['deriveBits']);const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-512',salt:new TextEncoder().encode('MASATO LAB / MDL68 / passphrase-v1'),iterations:210000},key,512));try{let k=0n;for(const b of bits)k=(k<<8n)+BigInt(b);if(!k)throw Error('zero-key');return k}finally{bits.fill(0)}}finally{data.fill(0)}
}
