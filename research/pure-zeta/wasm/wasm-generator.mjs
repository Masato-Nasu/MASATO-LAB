// Research-only WASM adapter. All nonzero statuses discard partial output.
// The fallback is the established certified JavaScript generator.
import {generatePureZeta} from '../../../apps/pure-zeta/recurrence.mjs?v=8'
export function createWasmGenerator(load,reference=generatePureZeta){
  let enginePromise
  async function getEngine(){
    if(!enginePromise)enginePromise=(async()=>{
      try{
        const bytes=await load()
        const {instance}=await WebAssembly.instantiate(bytes)
        const e=instance.exports
        if(!e.memory||typeof e.generate!=='function'||typeof e.clear_private!=='function')return null
        return e
      }catch{return null}
    })()
    return enginePromise
  }
  return async function generate(key,bytes,progress=()=>{}){
    if(typeof key!=='bigint'||key<0n||key>=(1n<<128n)||!Number.isSafeInteger(bytes)||bytes<0||bytes>69634)throw Error('invalid-input')
    const e=await getEngine()
    if(e&&bytes>0){
      let out,keyView,stream,failed=false
      try{
        if(bytes>e.max_bytes())throw Error('unsupported-size')
        keyView=new Uint32Array(e.memory.buffer,e.key_ptr(),4)
        out=new Uint8Array(e.memory.buffer,e.result_ptr(),bytes)
        let k=key
        for(let i=0;i<4;i++){keyView[i]=Number(k&0xffffffffn);k>>=32n}
        const status=e.generate(bytes,128)
        if(status===0)stream=out.slice()
        else if(status<0)failed=true
      }catch{failed=true}
      finally{
        keyView?.fill(0);out?.fill(0)
        try{e.clear_private(bytes)}catch{failed=true}
        if(failed){stream?.fill(0);stream=undefined;enginePromise=Promise.resolve(null)}
      }
      if(stream){progress(8*bytes+40,8*bytes+40);return {bytes:stream,backend:'wasm'}}
    }
    return {bytes:reference(key,128,8*bytes,40,progress),backend:'js'}
  }
}
