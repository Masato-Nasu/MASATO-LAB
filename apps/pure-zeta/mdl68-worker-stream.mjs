import {hex} from './mdl68-core-stream.mjs'
import {transformFile,LIMIT} from './mdl68-stream.mjs'
import {masterKey} from './mdl68-key-v1.mjs'
self.onmessage=async({data:{mode,selected,key,raw,stageName}})=>{
 let root,handle,stageCreated=false;
 try{
   if(!(selected instanceof Blob))throw Error('file');
   const n=selected.size,expected=mode==='encrypt'?n+146:n-146;
   if(!['encrypt','decrypt'].includes(mode)||expected<0||n>LIMIT+(mode==='decrypt'?146:0))throw Error('size');
   if(!/^mdl68-stage-[0-9a-f-]{36}$/.test(stageName))throw Error('stage');
   if(!navigator.storage?.getDirectory)throw Error('storage-unavailable');
   const estimate=await navigator.storage.estimate();if(estimate.quota!==undefined&&estimate.usage!==undefined&&estimate.quota-estimate.usage<expected)throw Error('storage-quota');
   const k=await masterKey(key,raw);
   root=await navigator.storage.getDirectory();const entry=await root.getFileHandle(stageName,{create:true});stageCreated=true;handle=await entry.createSyncAccessHandle();handle.truncate(0);let offset=0,last=0;
   const sink={write:async b=>{const count=handle.write(b,{at:offset});if(count!==b.length)throw Error('storage-write');offset+=count;}};
   const info=await transformFile(selected,k,mode,sink,(phase,done,total)=>{const now=performance.now();if(done===total||now-last>300||phase==='keys'){last=now;self.postMessage({progress:true,phase,done,total})}});
   if(offset!==expected)throw Error('output-length');handle.flush();handle.close();handle=null;
   const file=await entry.getFile();if(file.size!==expected)throw Error('output-length');self.postMessage({ok:true,file,size:info.size,payload:info.preview,seed:hex(info.seed),stageName});
 }catch(e){try{handle?.close()}catch{}if(stageCreated)try{await root.removeEntry(stageName)}catch{}self.postMessage({ok:false,error:e.message})}
}
