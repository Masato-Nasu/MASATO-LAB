import {encrypt,decrypt,hex,unhex,MAX} from './mdl68-core.mjs?v=1'
self.onmessage = ({data:{mode,source,key}}) => {
  try {
    const k=BigInt(key)
    if(mode==='encrypt'){
      const a=new TextEncoder().encode(source)
      if(a.length>MAX) throw Error('input-too-large')
      const c=encrypt(a,k)
      self.postMessage({ok:true,output:hex(c),payload:hex(c.slice(80,-66)),seed:hex(c.slice(16,80)),size:a.length})
    }else if(mode==='decrypt'){
      const c=unhex(source),a=decrypt(c,k)
      self.postMessage({ok:true,output:new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(a),size:a.length})
    }else throw Error('invalid-mode')
  }catch(e){self.postMessage({ok:false,error:e.message})}
}
