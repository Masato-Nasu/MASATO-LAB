import assert from 'node:assert/strict';
import {test} from 'node:test';
import {onRequestPost} from '../functions/api/admiral/launch.js';
const origin='https://masato-lab.pages.dev';
function fixture(){
 const data=new Map(),writes=[];
 const store={get:async k=>data.get(k),put:async(k,v,o)=>{data.set(k,v);writes.push({k,o});}};
 const call=(body='{"id":"elevator"}',headers={})=>onRequestPost({env:{ADMIRAL_METRICS:store},request:new Request(origin+'/api/admiral/launch',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',...headers},body})});
 return {call,data,writes};
}
test('counts a valid click and suppresses same-product repeats',async()=>{
 const {call,data,writes}=fixture();
 assert.equal((await (await call()).json()).counted,true);
 assert.equal((await (await call()).json()).counted,false);
 assert.equal(data.get('admiral:launch:elevator'),'1');
 assert.equal(writes.length,2);
 assert.equal(writes[0].o.expirationTtl,120);
 assert(!writes[0].k.includes('192.0.2.1'));
 assert.equal((await (await call('{"id":"omikuji"}')).json()).counted,true);
});
test('rejects invalid origin, body, media type, and unknown product without writes',async()=>{
 const {call,writes}=fixture();
 assert.equal((await call(undefined,{Origin:'https://other.test'})).status,403);
 assert.equal((await call(undefined,{'Sec-Fetch-Site':'cross-site'})).status,403);
 assert.equal((await call(undefined,{'Content-Type':'text/plain'})).status,415);
 assert.equal((await call('x'.repeat(257))).status,413);
 assert.equal((await call('{"id":"unknown"}')).status,400);
 assert.equal((await call('null')).status,400);
 assert.equal(writes.length,0);
});
test('BROKEN AI launches are counted and the stats API reads the same id',async()=>{
 const {call,data}=fixture();
 assert.equal((await (await call('{"id":"broken-ai"}')).json()).counted,true);
 assert.equal(data.get('admiral:launch:broken-ai'),'1');
 const {readFileSync}=await import('node:fs');
 assert.match(readFileSync(new URL('../functions/api/admiral/stats.js',import.meta.url),'utf8'),/'broken-ai'/);
 assert.match(readFileSync(new URL('../admiral-industries/assets/site.js',import.meta.url),'utf8'),/'broken-ai':50/);
 assert.match(readFileSync(new URL('../admiral-industries/products/broken-ai/index.html',import.meta.url),'utf8'),/class="btn primary app-launch" data-launch="broken-ai"/);
});
