import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {encode,decode,Receiver} from '../apps/phi-code/protocol.mjs';
test('PHI optical encrypted round trip and wrong password rejection',async()=>{
 const frames=await encode('光の手紙','fixture-pass-2026');
 const r=new Receiver();let result;
 for(const f of frames){const event=r.feed(f);if(event?.type==='complete')result=event;}
 assert.ok(result);
 assert.equal(await decode(result.ws,'fixture-pass-2026'),'光の手紙');
 await assert.rejects(decode(result.ws,'different-password'));
});
test('PHI cache only serves exact application assets, never API or unrelated navigation',async()=>{
 const source=await readFile(new URL('../apps/phi-code/sw.js',import.meta.url),'utf8');
 const handlers={},data=new Map(),stores=new Map([['phi-code-v0.7.2',new Map([['old','intact']])]]);
 const caches={open:async name=>{if(!stores.has(name))stores.set(name,data);const s=stores.get(name);return {put:async(k,v)=>s.set(k,v),match:async k=>s.get(k)?.clone()}},keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k)};
 let fail=true,count=0,claimed=false;
 const self={location:new URL('https://example.test/apps/phi-code/sw.js'),addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>{claimed=true;}}};
 const fetch=async request=>{if(fail&&++count===2)throw Error('network');return new Response('asset',{headers:{'content-type':'text/javascript'}})};
 vm.runInNewContext(source,{self,caches,fetch,URL,Request,Response,Set,Error});
 let pending;handlers.install({waitUntil:p=>pending=p});
 await assert.rejects(pending);assert.equal(stores.get('phi-code-v0.7.2').get('old'),'intact');
 fail=false;handlers.install({waitUntil:p=>pending=p});await pending;
 handlers.activate({waitUntil:p=>pending=p});await pending;assert.ok(claimed);
 for(const p of ['/api/private','/apps/phi-code/unknown','/apps/phi-code/app.mjs?v=other','/other']){
  let intercepted=false;handlers.fetch({request:{url:'https://example.test'+p,method:'GET'},respondWith:()=>intercepted=true});assert.equal(intercepted,false,p);
 }
 let response;handlers.fetch({request:{url:'https://example.test/apps/phi-code/app.mjs?v=07',method:'GET'},respondWith:p=>response=p});assert.equal(await (await response).text(),'asset');
});
