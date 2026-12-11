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
 let fail=true,count=0,claimed=false,policyMissing=false;
 const policy=(await readFile(new URL('../_headers',import.meta.url),'utf8')).split('\n/apps/phi-code/*\n')[1].match(/Content-Security-Policy: (.+)/)[1];
 const self={location:new URL('https://example.test/apps/phi-code/sw.js'),addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>{claimed=true;}}};
 const fetch=async request=>{if(fail&&++count===2)throw Error('network');if(request.url.endsWith('/apps/phi-code/'))return new Response("<meta http-equiv=\"Content-Security-Policy\" content=\"connect-src 'none'\">",{headers:{'content-type':'text/html',...(policyMissing?{}:{'Content-Security-Policy':policy})}});return new Response('asset',{headers:{'content-type':'text/javascript'}})};
 vm.runInNewContext(source,{self,caches,fetch,URL,Request,Response,Set,Error});
 let pending;handlers.install({waitUntil:p=>pending=p});
 await assert.rejects(pending);assert.equal(stores.get('phi-code-v0.7.2').get('old'),'intact');
 fail=false;policyMissing=true;handlers.install({waitUntil:p=>pending=p});await assert.rejects(pending);assert.ok(stores.has('phi-code-v0.7.2'));
 policyMissing=false;handlers.install({waitUntil:p=>pending=p});await pending;
 handlers.activate({waitUntil:p=>pending=p});await pending;assert.ok(claimed);
 for(const p of ['/api/private','/apps/phi-code/unknown','/apps/phi-code/app.mjs?v=other','/other']){
  let intercepted=false;handlers.fetch({request:{url:'https://example.test'+p,method:'GET'},respondWith:()=>intercepted=true});assert.equal(intercepted,false,p);
 }
 let intercepted=false;handlers.fetch({request:{url:'https://example.test/apps/phi-code/',method:'GET',headers:new Headers({Authorization:'fixture'})},respondWith:()=>intercepted=true});assert.equal(intercepted,false);
 let shell;handlers.fetch({request:{url:'https://example.test/apps/phi-code/',method:'GET'},respondWith:p=>shell=p});const cached=await shell;assert.equal(cached.headers.get('Content-Security-Policy'),policy);assert.match(await cached.text(),/connect-src 'none'/);
 let response;handlers.fetch({request:{url:'https://example.test/apps/phi-code/app.mjs?v=074',method:'GET'},respondWith:p=>response=p});assert.equal(await (await response).text(),'asset');
});

test('PHI derives only after complete reception and keeps one authentication in flight across restarts',async()=>{
 const source=await readFile(new URL('../apps/phi-code/app.mjs',import.meta.url),'utf8');
 const elements=new Map(), callbacks=[], decodes=[], tracks=[];
 const ctx={fillRect(){},strokeRect(){},drawImage(){},getImageData(){return {data:new Uint8ClampedArray(4)}}};
 const el=id=>{if(!elements.has(id))elements.set(id,{value:id==='key'?'fixture-pass-2026':'',style:{},getContext:()=>ctx,videoWidth:1,videoHeight:1,play:async()=>{},requestVideoFrameCallback:cb=>callbacks.push(cb)});return elements.get(id);};
 let frame=1n, early=0;
 class FakeReceiver{
  constructor(){this.blocks=new Map([[0,[]]]);this.session=1;}
  reset(){}
  feed(f){return f===1n?{type:'start'}:{type:'complete',ws:[Number(f)]};}
 }
 const document={getElementById:el,createElement:()=>el('sample'),addEventListener(){}};
 const navigator={mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){tracks.push('stop');}}]})}};
 const sandbox={document,navigator,window:{addEventListener(){}},Receiver:FakeReceiver,
  GRID:24,FRAME_BITS:576,MAX_BYTES:20000,parseFrame:()=>true,detectBoard:()=>({q:[],contrast:10,frame}),
  headerInfo:()=>({salt:new Uint8Array(16)}),prepareDecode:()=>{early++;return Promise.resolve(null);},
  decode:(ws,pass)=>new Promise((resolve,reject)=>decodes.push({ws,pass,resolve,reject})),setTimeout,clearTimeout};
 vm.runInNewContext(source.replace(/^import .*;\r?\n/gm,''),sandbox);
 await el('scan').onclick();
 assert.equal(early,0);assert.equal(decodes.length,0);
 frame=2n;const first=callbacks.shift()();
 assert.equal(decodes.length,1);
 el('stopRx').onclick();
 frame=3n;await el('scan').onclick();
 assert.equal(decodes.length,1);
 await callbacks.shift()();assert.equal(decodes.length,1);
 decodes[0].resolve('stale result');await first;
 assert.notEqual(el('result').textContent,'stale result');
 const second=callbacks.shift()();assert.equal(decodes.length,2);
 decodes[1].resolve('current result');await second;
 assert.equal(el('result').textContent,'current result');assert.equal(early,0);
});

 test('PHI document denies script-driven network connections while the worker can fetch local assets',async()=>{
 const headers=await readFile(new URL('../_headers',import.meta.url),'utf8');
 const html=await readFile(new URL('../apps/phi-code/index.html',import.meta.url),'utf8');
 const block=headers.split('\n/apps/phi-code/*\n')[1].split('\n/')[0];
 const policy=block.match(/Content-Security-Policy: (.+)/)[1];
 const directives=Object.fromEntries(policy.split(';').map(x=>x.trim().split(/\s+/)).map(([k,...v])=>[k,v]));
 assert.deepEqual(directives['script-src'],["'self'"]);
 assert.deepEqual(directives['connect-src'],["'self'"]);
 assert.deepEqual(directives['worker-src'],["'self'"]);
 assert.deepEqual(directives['object-src'],["'none'"]);
 assert.match(block,/camera=\(self\), microphone=\(\), geolocation=\(\)/);
 assert.ok(html.indexOf("<meta http-equiv=\"Content-Security-Policy\" content=\"connect-src 'none'\">")>0);
 assert.ok(html.indexOf("<meta http-equiv=\"Content-Security-Policy\" content=\"connect-src 'none'\">")<html.indexOf('<link'));
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){assert.match(m[1],/src="app\.mjs\?v=074"/);assert.equal(m[2].trim(),'');}
 assert.doesNotMatch(html,/\son(?:click|error|load)\s*=/i);
 });
