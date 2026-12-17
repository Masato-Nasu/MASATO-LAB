import {encrypt,decrypt,hex,unhex,MAX} from './core.mjs'
import {initGenerator} from './backend.mjs'
import {transformFile,LIMIT} from './stream.mjs'
import {chain,round} from './chain-x004.mjs'
self.onmessage=async({data:{mode,source,selected,fileBytes,key,raw,stageName}})=>{
 let root,handle,stageCreated=false;
 try{
  const engine=await initGenerator();
  self.postMessage({engineStatus:true,engine});
  let k
  if(raw){
   if(!/^[0-9a-fA-F]{128}$/.test(key))throw Error('raw-key')
   k=BigInt('0x'+key)
  }else k=chain(key,round);
  if(selected instanceof Blob){
   const n=selected.size,expected=mode==='encrypt'?n+146:n-146;
   if(!['encrypt','decrypt'].includes(mode)||expected<0||n>LIMIT+(mode==='decrypt'?146:0))throw Error('size');
   if(!/^mdl68-stage-[0-9a-f-]{36}$/.test(stageName))throw Error('stage');
   if(!navigator.storage?.getDirectory)throw Error('storage-unavailable');
   const estimate=await navigator.storage.estimate();if(estimate.quota!==undefined&&estimate.usage!==undefined&&estimate.quota-estimate.usage<expected)throw Error('storage-quota');
   root=await navigator.storage.getDirectory();const entry=await root.getFileHandle(stageName,{create:true});stageCreated=true;handle=await entry.createSyncAccessHandle();handle.truncate(0);let offset=0,last=0;
   const sink={write:async b=>{const count=handle.write(b,{at:offset});if(count!==b.length)throw Error('storage-write');offset+=count;}};
   const info=await transformFile(selected,k,mode,sink,(phase,done,total)=>{const now=performance.now();if(done===total||now-last>300){last=now;self.postMessage({progress:true,phase,done,total})}});
   if(offset!==expected)throw Error('output-length');handle.flush();handle.close();handle=null;
   const file=await entry.getFile();if(file.size!==expected)throw Error('output-length');self.postMessage({ok:true,file,size:info.size,payload:info.preview,seed:hex(info.seed),stageName});
  }else if(mode==='encrypt'){
   const isFile=fileBytes instanceof ArrayBuffer,a=isFile?new Uint8Array(fileBytes):new TextEncoder().encode(source);if(a.length>MAX)throw Error('input-too-large');const c=encrypt(a,k);const info={ok:true,payload:hex(c.slice(80,Math.min(c.length-66,336))),seed:hex(c.slice(16,80)),size:a.length};if(isFile)self.postMessage({...info,file:c.buffer},[c.buffer]);else self.postMessage({...info,output:hex(c)});
  }else if(mode==='decrypt'){
   const isFile=fileBytes instanceof ArrayBuffer,c=isFile?new Uint8Array(fileBytes):unhex(source);if(c.length>MAX+146)throw Error('input-too-large');const a=decrypt(c,k);if(isFile)self.postMessage({ok:true,file:a.buffer,size:a.length},[a.buffer]);else self.postMessage({ok:true,output:new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(a),size:a.length});
  }else throw Error('mode');
 }catch(e){try{handle?.close()}catch{}if(stageCreated)try{await root.removeEntry(stageName)}catch{}self.postMessage({ok:false,error:e.message})}
}
