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

test('SANA VISION is a listed product, tracks launches and reports the same id',async()=>{
 const {call,data}=fixture();
 assert.equal((await (await call('{"id":"sana-vision"}')).json()).counted,true);
 assert.equal((await (await call('{"id":"sana-vision"}')).json()).counted,false);
 const {onRequestGet}=await import('../functions/api/admiral/stats.js');
 const result=await (await onRequestGet({env:{ADMIRAL_METRICS:{get:async key=>data.get(key)}}})).json();
 assert.equal(result.counts['sana-vision'],1);
 const {readFileSync,existsSync}=await import('node:fs');
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const home=read('admiral-industries/index.html');
 const detail=read('admiral-industries/products/sana-vision/index.html');
 assert.match(home,/href="products\/sana-vision\/" data-product="sana-vision"/);
 assert.match(detail,/REALITY TRANSLATION SYSTEM/);
 assert.match(detail,/data-launch="sana-vision" href="\/apps\/sana-vision\/"/);
 assert.match(detail,/href="\.\.\/\.\.\/#products"/);
 assert.match(detail,/class="ja">世界は、まだ翻訳されていない。<\/span><span class="en">The world has yet to be translated.<\/span>/);
 assert.match(detail,/https:\/\/masato-lab\.com\/admiral-industries\/products\/sana-vision\//);
 assert.ok(existsSync(new URL('../apps/sana-vision/card.svg',import.meta.url)));
 assert.match(read('admiral-industries/assets/site.js'),/'sana-vision':50/);
});

test('B-SIDE is a listed product, tracks launches and reports the same id',async()=>{
 const {call,data}=fixture();
 assert.equal((await (await call('{"id":"b-side"}')).json()).counted,true);
 const {onRequestGet}=await import('../functions/api/admiral/stats.js');
 const result=await (await onRequestGet({env:{ADMIRAL_METRICS:{get:async key=>data.get(key)}}})).json();
 assert.equal(result.counts['b-side'],1);
 const {readFileSync}=await import('node:fs');
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 assert.match(read('admiral-industries/index.html'),/href="products\/b-side\/" data-product="b-side"/);
 assert.match(read('admiral-industries/products/b-side/index.html'),/data-launch="b-side" href="\/apps\/b-side\/"/);
 assert.match(read('admiral-industries/assets/news.js'),/products\/b-side\//);
 assert.match(read('admiral-industries/assets/site.js'),/'b-side':50/);
});

test('SANA LENS is a listed product, tracks launches and reports the same id',async()=>{
 const {call,data}=fixture();
 assert.equal((await (await call('{"id":"sana-lens"}')).json()).counted,true);
 const {onRequestGet}=await import('../functions/api/admiral/stats.js');
 const result=await (await onRequestGet({env:{ADMIRAL_METRICS:{get:async key=>data.get(key)}}})).json();
 assert.equal(result.counts['sana-lens'],1);
 const {readFileSync}=await import('node:fs');
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 assert.match(read('admiral-industries/index.html'),/href="products\/sana-lens\/" data-product="sana-lens"/);
 assert.match(read('admiral-industries/products/sana-lens/index.html'),/data-launch="sana-lens" href="\/apps\/sana-language\/lens\/"/);
 assert.match(read('admiral-industries/assets/news.js'),/products\/sana-lens\//);
 assert.match(read('admiral-industries/assets/site.js'),/'sana-lens':50/);
});

test('the management page states the same product count as the product list',async()=>{
 const {readFileSync}=await import('node:fs');
 const read=path=>readFileSync(new URL('../admiral-industries/'+path,import.meta.url),'utf8');
 const count=(read('index.html').match(/class="product-card"[^>]*data-product="/g)||[]).length;
 const page=read('leadership/index.html');
 assert.equal(Number(page.match(/<strong>(\d+)<\/strong><span><span class="ja">公開製品/)[1]),count);
 const stated=[...page.matchAll(/(\d+)製品/g)].map(m=>Number(m[1]));
 assert.ok(stated.length>=3);assert.ok(stated.every(n=>n===count));
});
