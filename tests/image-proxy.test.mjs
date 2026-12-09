import assert from 'node:assert/strict';
import {test} from 'node:test';
import {onRequestGet} from '../functions/api/image.js';
const origin='https://masato-lab.pages.dev';
const call=(src)=>onRequestGet({request:new Request(origin+'/api/image?src='+encodeURIComponent(src),{headers:{cookie:'viewer=test'}})});
test('image proxy rejects non-image paths and cross-origin URLs before fetch',async()=>{
 const saved=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected')};
 try{
 for(const src of ['/api/data','/editor/','/secret-room/','https://other.test/images/a.png','/images/%252e%252e/a.png','/media/%2f../a.png'])assert.equal((await call(src)).status,400,src);
 assert.equal(calls,0);
 }finally{globalThis.fetch=saved;}
});
test('image proxy forwards only same-origin cookies and strips upstream cookie/cache headers',async()=>{
 const saved=globalThis.fetch;
 globalThis.fetch=async(url,opts)=>{
 assert.equal(url,origin+'/media/a.png');assert.equal(opts.redirect,'manual');assert.equal(opts.headers.cookie,'viewer=test');
 return new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png','Cache-Control':'public','Set-Cookie':'unwanted=1'}});
 };
 try{
 const r=await call('/media/a.png');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');
 assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('set-cookie'),null);assert.equal(r.headers.get('x-content-type-options'),'nosniff');
 }finally{globalThis.fetch=saved;}
});
test('image proxy rejects redirects, active content and non-image responses',async()=>{
 const saved=globalThis.fetch;
 try{
 for(const [status,type,expected] of [[302,'text/html',502],[200,'image/svg+xml',415],[200,'text/html',415],[401,'text/html',401]]){
 globalThis.fetch=async()=>new Response('test',{status,headers:{'content-type':type,'location':'https://other.test/'}});
 assert.equal((await call('/images/a.png')).status,expected);
 }
 }finally{globalThis.fetch=saved;}
});
