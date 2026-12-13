import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {withAIRequestGuard,fetchWithModelConsent} from '../shared/ai/confirm.mjs';
import {requestAI} from '../shared/ai/client.mjs';

const policy=JSON.parse(await readFile(new URL('../shared/ai/policy.json',import.meta.url)));
const request={method:'POST',headers:{Authorization:'Bearer fixture-a'},body:'{"input":"fixture"}'};
function deferred(){
 let resolve,reject;
 const promise=new Promise((a,b)=>{resolve=a;reject=b});
 return {promise,resolve,reject};
}
async function browser(fn){
 const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
 const oldCrypto=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 Object.defineProperty(globalThis,'window',{configurable:true,value:{location:new URL('https://example.test/'),confirm:()=>true}});
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:webcrypto});
 try{return await fn()}
 finally{
  if(oldWindow)Object.defineProperty(globalThis,'window',oldWindow);else delete globalThis.window;
  if(oldCrypto)Object.defineProperty(globalThis,'crypto',oldCrypto);else delete globalThis.crypto;
 }
}
test('same browser request cannot run concurrently, but other accounts and inputs can',()=>browser(async()=>{
 const started=deferred(),finish=deferred();
 const first=withAIRequestGuard('test',request,async()=>{started.resolve();return finish.promise});
 await started.promise;
 try{
  await assert.rejects(withAIRequestGuard('test',request,()=>assert.fail('duplicate executed')),/同じAI処理/);
  assert.equal(await withAIRequestGuard('test',{...request,headers:{Authorization:'Bearer fixture-b'}},()=>2),2);
  assert.equal(await withAIRequestGuard('test',{...request,body:'{"input":"different"}'},()=>3),3);
  assert.equal(await withAIRequestGuard('another',request,()=>4),4);
 }finally{finish.resolve(1);await first}
 assert.equal(await withAIRequestGuard('test',request,()=>5),5);
}));
test('guard releases on failure and does not execute an already aborted request',()=>browser(async()=>{
 await assert.rejects(withAIRequestGuard('test',request,()=>{throw Error('fixture failure')}),/fixture failure/);
 assert.equal(await withAIRequestGuard('test',request,()=>true),true);
 const controller=new AbortController();controller.abort();
 await assert.rejects(withAIRequestGuard('test',{...request,signal:controller.signal},()=>assert.fail('aborted request executed')), {name:'AbortError'});
}));
test('shared OpenAI request prevents duplicate paid POST while original is in flight',()=>browser(async()=>{
 const started=deferred(),finish=deferred();
 let posts=0;
 const model=policy.profiles['dream-single'].approved[0];
 const config={loadPolicy:async()=>Response.json(policy),fetcher:async(url)=>{
  if(url.endsWith('/models'))return Response.json({data:[{id:model}]});
  posts++;started.resolve();await finish.promise;return Response.json({ok:true});
 }};
 const first=requestAI('dream-single',request,config);
 await started.promise;
 try{await assert.rejects(requestAI('dream-single',request,config),/同じAI処理/);assert.equal(posts,1)}
 finally{finish.resolve();await first}
}));
test('same-origin consent flow is guarded across its first call and consent replay',()=>browser(async()=>{
 const oldFetch=globalThis.fetch,started=deferred(),finish=deferred();
 let calls=0;
 globalThis.fetch=async()=>{
  calls++;
  if(calls===1)return Response.json({error:'Confirm price',modelConsent:[JSON.stringify(['grammar-tutor','next',{textInput:1}])]}, {status:409});
  started.resolve();await finish.promise;return Response.json({ok:true});
 };
 try{
  const first=fetchWithModelConsent('/api/tutor',request);
  await started.promise;
  try{await assert.rejects(fetchWithModelConsent('/api/tutor',request),/同じAI処理/);assert.equal(calls,2)}
  finally{finish.resolve();await first}
 }finally{globalThis.fetch=oldFetch}
}));
test('server requests are not deduplicated across users or worker invocations',async()=>{
 assert.equal(typeof window,'undefined');
 const started=deferred(),finish=deferred();
 const first=withAIRequestGuard('test',request,async()=>{started.resolve();return finish.promise});
 await started.promise;
 try{assert.equal(await withAIRequestGuard('test',request,()=>2),2)}
 finally{finish.resolve(1);await first}
});
