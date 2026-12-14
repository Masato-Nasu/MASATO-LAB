// Linux research benchmark only. Fixed-size binary pipes, no keys in argv/logs.
import {spawn} from 'node:child_process'
export function nativeSession(binary,onComplete=()=>{},onSpawn=()=>{},onExit=()=>{}){
  const child=spawn(binary,[],{stdio:['pipe','pipe','ignore']})
  let error,closed=false,pending=false,stash=Buffer.alloc(0)
  child.on('error',e=>{error=e})
  child.stdin.on('error',e=>{error=e})
  child.on('spawn',()=>onSpawn(child.pid))
  child.on('exit',()=>onExit(child.pid))
  const reader=child.stdout[Symbol.asyncIterator]()
  function close(){
    if(closed)return
    closed=true;stash.fill(0);stash=Buffer.alloc(0)
    child.stdin.destroy();child.stdout.destroy();child.kill()
  }
  async function read(n){
    const out=Buffer.alloc(n)
    let offset=0
    try{
      while(offset<n){
        if(!stash.length){
          const next=await reader.next()
          if(next.done)throw error??Error('native-short-reply')
          stash=next.value
        }
        const take=Math.min(stash.length,n-offset)
        stash.copy(out,offset,0,take)
        stash.fill(0,0,take);stash=stash.subarray(take);offset+=take
      }
      return out
    }catch(e){out.fill(0);throw e}
  }
  async function run(input,key,progress=()=>{},signal){
    if(closed||pending)throw Error('native-session-unavailable')
    if(!(input instanceof Uint8Array)||input.length<1||input.length>69634||typeof key!=='bigint'||key<0n||key>=1n<<128n)throw Error('native-invalid-input')
    signal?.throwIfAborted()
    pending=true
    const abort=()=>close()
    signal?.addEventListener('abort',abort,{once:true})
    const request=Buffer.alloc(20)
    let stream
    try{
      request.writeUInt32LE(input.length,0)
      for(let i=0;i<4;i++){request.writeUInt32LE(Number(key&0xffffffffn),4+4*i);key>>=32n}
      await new Promise((resolve,reject)=>child.stdin.write(request,e=>e?reject(e):resolve()))
      request.fill(0)
      const header=await read(4),status=header.readInt32LE(0)
      header.fill(0)
      if(status!==0)throw Error('native-unresolved-or-failed:'+status)
      stream=await read(input.length)
      signal?.throwIfAborted()
      const output=Uint8Array.from(input)
      for(let i=0;i<output.length;i++)output[i]^=stream[i]
      progress(8*input.length+40,8*input.length+40)
      onComplete()
      return output
    }catch(e){close();throw e}
    finally{request.fill(0);stream?.fill(0);pending=false;signal?.removeEventListener('abort',abort)}
  }
  return {run,close}
}
