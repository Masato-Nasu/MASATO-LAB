import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const block=read('_headers').split('\n/apps/elevator/*\n')[1].split('\n\n')[0];
const policy=block.match(/Content-Security-Policy: (.+)/)[1];
const shell='https://test.local/apps/elevator/';
const source=read('apps/elevator/sw.js');
test('ELEVATOR scripts and assets are same-origin; no inline JS; saved position is unchanged',()=>{
 const directives=Object.fromEntries(policy.split(';').map(x=>x.trim().split(/\s+/)).map(([key,...values])=>[key,values]));
 for(const key of ['script-src','img-src','worker-src','connect-src'])assert.deepEqual(directives[key],["'self'"]);
 for(const key of ['default-src','object-src','base-uri','form-action'])assert.deepEqual(directives[key],["'none'"]);
 assert.deepEqual(directives['style-src'],["'self'","'unsafe-inline'"]);
 assert.match(read('apps/elevator/app.js'),/masato-elevator-world-1/);
 const html=read('apps/elevator/index.html');
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){assert.match(m[1],/\bsrc="\.\/app\.js"/);assert.equal(m[2].trim(),'')}
 assert.doesNotMatch(html,/\son(?:click|error|load)\s*=/i);
});
function fixture(header){
 const listeners={},entries=new Map(),precached=[];
 let installed=false;
 const cache={put:async(k,v)=>entries.set(k,v),addAll:async requests=>precached.push(...requests.map(r=>r.url)),match:async k=>entries.get(k)};
 runInNewContext(source,{URL,Request,Response,fetch:async()=>new Response('<html>ELEVATOR</html>',{headers:{'Content-Type':'text/html',...(header?{'Content-Security-Policy':header}:{})}}),
 caches:{open:async()=>cache,keys:async()=>[]},self:{registration:{scope:shell},addEventListener:(type,fn)=>listeners[type]=fn,skipWaiting:async()=>{installed=true},clients:{claim:async()=>{}}}});
 return {listeners,entries,precached,installed:()=>installed};
}
test('offline cache keeps enforced CSP and skips Authorization requests',async()=>{
 const f=fixture(policy);
 let promise;f.listeners.install({waitUntil:p=>{promise=p}});await promise;
 assert(f.installed());assert.equal(f.entries.get(shell).headers.get('Content-Security-Policy'),policy);
 assert.equal(f.precached.filter(x=>x.endsWith('.webp')).length,124);
 let result;f.listeners.fetch({request:{url:shell,method:'GET',mode:'navigate',headers:new Headers()},respondWith:p=>{result=p}});
 assert.equal((await result).headers.get('Content-Security-Policy'),policy);
 f.listeners.fetch({request:new Request(shell,{headers:{Authorization:'fixture'}}),respondWith:()=>assert.fail('authorization cached')});
});
test('install refuses an unprotected shell',async()=>{
 const f=fixture(null);let promise;f.listeners.install({waitUntil:p=>{promise=p}});
 await assert.rejects(promise,/required security policy/);assert.equal(f.installed(),false);
});
