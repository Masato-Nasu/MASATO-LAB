/* CPU-only local inference. Wllama 2.3.7, official Qwen GGUF. */
import { Wllama } from './vendor/wllama.js';
const MODEL='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_0.gguf';
const send=(id,type,payload={})=>self.postMessage({id,type,...payload});
let engine=null,active=false;
self.addEventListener('message',async ({data:m})=>{
 const id=m.id;
 if(active){send(id,'error',{message:'ENGINE_BUSY'});return}
 active=true;
 try{
  if(m.type==='load'){
   send(id,'progress',{progress:0,text:'CPU LLM · downloading model'});
   const threads=m.singleThread?1:Math.min(4,Math.max(1,Math.floor((navigator.hardwareConcurrency||2)/2)));
   engine=new Wllama({'single-thread/wllama.wasm':new URL('./vendor/wllama.wasm',self.location.href).href,'multi-thread/wllama.wasm':new URL('./vendor/wllama-mt.wasm',self.location.href).href},{suppressNativeLog:true});
   try{await engine.loadModelFromUrl(MODEL,{n_threads:threads,n_ctx:4096,n_batch:256,progressCallback:({loaded,total})=>send(id,'progress',{progress:total?Math.min(1,loaded/total):0,text:'CPU LLM · '+Math.round(loaded/1048576)+' MB downloaded'})});}catch(e){if(threads>1&&self.crossOriginIsolated)throw Error('CPU_MULTI_LOAD_FAILED: '+String(e?.message||e));throw e}
   send(id,'ready',{model:'Qwen2.5-0.5B · CPU ×'+engine.getNumThreads(),threads:engine.getNumThreads()});
  }else if(m.type==='generate'){
   if(!engine)throw Error('MODEL_NOT_LOADED');
   const r=m.request;
   let prior='';
   const text=await engine.createChatCompletion(r.messages,{nPredict:Math.min(r.max_tokens,120),sampling:{temp:r.temperature,top_p:r.top_p,penalty_repeat:r.repetition_penalty},useCache:true,onNewToken:(_token,_piece,currentText)=>{const delta=currentText.slice(prior.length);prior=currentText;if(delta)send(id,'chunk',{text:delta})}});
   if(!text.trim())throw Error('EMPTY_RESPONSE');
   const raw=text.trim(),boundary=Math.max(raw.lastIndexOf('。'),raw.lastIndexOf('！'),raw.lastIndexOf('？'),raw.lastIndexOf('.'),raw.lastIndexOf('!'),raw.lastIndexOf('?'));
   const complete=boundary>=12&&boundary<raw.length-1?raw.slice(0,boundary+1):raw;
   send(id,'done',{text:complete});
  }else throw Error('UNKNOWN_COMMAND');
 }catch(e){send(id,'error',{message:String(e?.message||e).slice(0,400)})}
 finally{active=false}
});
