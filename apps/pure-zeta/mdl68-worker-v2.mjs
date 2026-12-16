import {encrypt,decrypt,hex,unhex,MAX} from './mdl68-core-v2.mjs'
import {masterKey} from './mdl68-key-v1.mjs'
self.onmessage=async({data:{mode,source,fileBytes,key,raw}})=>{
  try{
    const k=await masterKey(key,raw)
    const isFile=fileBytes instanceof ArrayBuffer
    if(mode==='encrypt'){
      const a=isFile?new Uint8Array(fileBytes):new TextEncoder().encode(source)
      if(a.length>MAX)throw Error('input-too-large')
      const c=encrypt(a,k)
      const info={ok:true,payload:hex(c.slice(80,Math.min(c.length-66,80+256))),seed:hex(c.slice(16,80)),size:a.length}
      if(isFile)self.postMessage({...info,file:c.buffer},[c.buffer])
      else self.postMessage({...info,output:hex(c)})
    }else if(mode==='decrypt'){
      const c=isFile?new Uint8Array(fileBytes):unhex(source)
      if(c.length>MAX+146)throw Error('input-too-large')
      const a=decrypt(c,k)
      if(isFile)self.postMessage({ok:true,file:a.buffer,size:a.length},[a.buffer])
      else self.postMessage({ok:true,output:new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(a),size:a.length})
    }else throw Error('invalid-mode')
  }catch(e){self.postMessage({ok:false,error:e.message})}
}
