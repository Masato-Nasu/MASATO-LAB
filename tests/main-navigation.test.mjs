import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {onRequestGet as toolDetail} from '../functions/tools/[slug].js';
import {onRequestGet as portfolioDetail} from '../functions/portfolio/[slug].js';
import {onRequestGet as memoryDetail} from '../functions/memory/[slug].js';
const origin='https://masato-lab.com';
const data={site:{name:'MASATO NASU'},portfolio:[{title:'Example Work',slug:'example-work'}],memory:[],tools:[]};
const context=(route,slug)=>({env:{SITE_DATA:{get:async()=>JSON.stringify(data)}},request:new Request(origin+route+slug),params:{slug}});
function checkNav(html){
 const nav=html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi);
 assert.ok(nav?.length,'main navigation exists');
 for(const n of nav) assert.doesNotMatch(n,/dummism/i);
}
test('all shared site navigation omits the standalone DUMMISM link',async()=>{
 for(const p of ['index.html','about.html','portfolio.html','memory.html','tools.html','tools-other.html','dub-riddim.html']){
  checkNav(await readFile(new URL('../'+p,import.meta.url),'utf8'));
 }
 for(const [handler,route,slug] of [[toolDetail,'/tools/','dub-racer'],[toolDetail,'/tools/','tomorrow-was-today'],[portfolioDetail,'/portfolio/','example-work']]){
  const response=await handler(context(route,slug));assert.equal(response.status,200);checkNav(await response.text());
 }
});
test('DUMMISM remains available as a Peripheral Memory article',async()=>{
 const response=await memoryDetail(context('/memory/','dummism'));
 assert.equal(response.status,200);
 assert.match(await response.text(),/DUMMISM/);
});
