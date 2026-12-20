/* Dedicated WebGPU inference worker. No external chat API. */
const RUNTIME='https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js';
const RUNTIME_INTEGRITY='sha256-JlWEDH65DNizEKPjOUqR+uMNIAEv2CdOkpHWiOiDJbU=';
let engine=null,active=false,modelId=null;
const send=(id,type,payload={})=>self.postMessage({id,type,...payload});
async function loadRuntime(){
 // Match bytes from the official pinned npm tarball. Never execute a mismatched download.
 const response=await fetch(RUNTIME,{integrity:RUNTIME_INTEGRITY,cache:'force-cache',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('RUNTIME_DOWNLOAD_FAILED');
 const bytes=await response.arrayBuffer();
 const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
 try{return await import(url)}finally{URL.revokeObjectURL(url)}
}
async function run(m){
 const id=m.id;
 if(active){send(id,'error',{message:'ENGINE_BUSY'});return}
 active=true;
 try{
  if(m.type==='load'){
   if(!self.navigator.gpu)throw Error('WEBGPU_UNAVAILABLE');
   const adapter=await self.navigator.gpu.requestAdapter();
   if(!adapter)throw Error('WEBGPU_ADAPTER_UNAVAILABLE');
   if(!['standard','light'].includes(m.size))throw Error('INVALID_MODEL');
   const precision=adapter.features.has('shader-f16')?'q4f16_1':'q4f32_1';
   const size=m.size==='light'?'0.5B':'1.5B';
   modelId='Qwen2.5-'+size+'-Instruct-'+precision+'-MLC';
   send(id,'progress',{progress:0,text:'Loading WebLLM runtime…'});
   const M=await loadRuntime();
   if(!M.prebuiltAppConfig.model_list.some(x=>x.model_id===modelId))throw Error('MODEL_UNAVAILABLE');
   engine=new M.MLCEngine({initProgressCallback:p=>send(id,'progress',{progress:Number.isFinite(p.progress)?p.progress:0,text:String(p.text||'').slice(0,220)})});
   await engine.reload(modelId,{context_window_size:4096});
   send(id,'ready',{model:modelId});
  }else if(m.type==='generate'){
   if(!engine)throw Error('MODEL_NOT_LOADED');
   const chunks=await engine.chat.completions.create(m.request);
   let text='';
   for await(const chunk of chunks){
    const delta=chunk.choices?.[0]?.delta?.content;
    if(typeof delta==='string'){text+=delta;send(id,'chunk',{text:delta})}
   }
   if(!text.trim())throw Error('EMPTY_RESPONSE');
   send(id,'done',{text});
  }else throw Error('UNKNOWN_COMMAND');
 }catch(e){send(id,'error',{message:String(e?.message||e).slice(0,400)})}
 finally{active=false;}
}
self.addEventListener('message',e=>run(e.data));
