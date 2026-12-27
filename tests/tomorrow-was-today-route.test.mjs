import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet as catalogue} from '../functions/api/data.js';
import {onRequestGet as detail} from '../functions/tools/[slug].js';

const slug = 'tomorrow-was-today';
const appUrl = '/apps/tomorrow-was-today/';
const base = 'https://masato-lab.com';
const makeContext = (stored, path, origin=base) => ({
  env: {SITE_DATA:{get:async()=>JSON.stringify(stored)}},
  params:{slug}, request:new Request(origin+path)
});
test('new novel is present in both catalogue and tool detail with legacy KV', async()=>{
  const stored={site:{name:'MASATO NASU'},tools:[{title:'Another app',slug:'another-app'}]};
  const list=await (await catalogue(makeContext(stored,'/api/data'))).json();
  const matching=list.tools.filter(tool=>tool.slug===slug);
  assert.equal(matching.length,1);
  assert.equal(matching[0].appUrl,appUrl);
  const response=await detail(makeContext(stored,'/tools/'+slug));
  assert.equal(response.status,200);
  const html=await response.text();
  assert.match(html,/<h2>TOMORROW WAS TODAY<\/h2>/);
  assert.ok(html.includes('href="'+appUrl+'"'));
  assert.ok(!html.includes('Tool not found'));
});
test('editor-saved details are preserved and unknown routes still return 404',async()=>{
  const stored={site:{},tools:[{title:'TOMORROW WAS TODAY',description:'Editor description',appUrl}]};
  const response=await detail(makeContext(stored,'/tools/'+slug));
  assert.equal(response.status,200);
  assert.match(await response.text(),/Editor description/);
  const ctx=makeContext(stored,'/tools/not-a-real-tool');
  ctx.params.slug='not-a-real-tool';
  const missing=await detail(ctx);assert.equal(missing.status,404);
});

test('old public novel links redirect to the new detail, not the app',async()=>{
 const path='/tools/'+slug+'?utm_source=twitter';
 const res=await detail(makeContext({site:{},tools:[]},path,'https://masato-lab.pages.dev'));
 assert.equal(res.status,302);
 assert.equal(res.headers.get('location'),base+path);
});
