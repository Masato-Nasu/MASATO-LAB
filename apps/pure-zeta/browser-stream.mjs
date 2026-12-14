// Browser-only local-file adapter for the PZ49 experimental format.
// No network, no complete-file buffers. Original source must never be overwritten.
import {encryptStream,decryptStream,streamPlan,maxStreamBytes} from './stream-container.mjs?v=10'
export {maxStreamBytes}
export function supported(scope=globalThis){
  return typeof scope.showOpenFilePicker==='function' && typeof scope.showSaveFilePicker==='function'
}
export function validateSize(size,mode){
  if(mode==='encrypt')streamPlan(size)
  else if(mode==='decrypt'){
    if(!Number.isSafeInteger(size)||size<78||size>streamPlan(maxStreamBytes).packetBytes)throw Error('invalid-packet-size')
  }else throw Error('invalid-mode')
}
export function suggestedName(name,mode){
  // PZ49 deliberately does not store the original name. Suggest a separate output.
  const safe=String(name).replace(/[\\/\u0000-\u001f\u007f]/g,'_').slice(0,180)||'file'
  return mode==='encrypt'?safe+'.pz49':safe.replace(/\.pz49$/i,'')+'.restored'
}
export async function runLocalStream({inputHandle,outputHandle,input,mode,password,progress=()=>{},signal,concurrency,sessionFactory}){
  signal?.throwIfAborted()
  validateSize(input.size,mode)
  if(typeof inputHandle.isSameEntry!=='function'||await inputHandle.isSameEntry(outputHandle))throw Error('same-file')
  // Require an empty or newly chosen destination; do not overwrite valuable files.
  if((await outputHandle.getFile()).size!==0)throw Error('destination-not-empty')
  signal?.throwIfAborted()
  const sink=await outputHandle.createWritable({keepExistingData:false,mode:'exclusive'})
  // The container owns close/abort once it receives the sink.
  const run=mode==='encrypt'?encryptStream:decryptStream
  return run(input,sink,password,progress,signal,concurrency,sessionFactory)
}
