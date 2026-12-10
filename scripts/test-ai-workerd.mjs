// Local Cloudflare runtime regression. No live providers, credentials or production bindings.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {Miniflare,convertV4MiniflareOptions}=createRequire(process.env.WRANGLER_RUNTIME_PACKAGE)('miniflare');
const policy=JSON.parse(readFileSync('shared/ai/policy.json','utf8'));
const harness="import worker from './lib/grammar-worker.mjs';\nconst policy=__POLICY__;\nlet mode='ok', calls=0;\nglobalThis.fetch=async(url,init)=>{\n const request=new Request(url,init);\n if(request.redirect!=='manual'||request.headers.get('Authorization')!=='Bearer sk-fixture-fixture-fixture')throw Error('unexpected request');\n calls++;\n if(request.url==='https://api.openai.com/v1/models'){\n  if(mode==='models-redirect')return new Response('private',{status:302,headers:{Location:'https://example.invalid'}});\n  return Response.json({data:[{id:policy.profiles['grammar-tutor'].approved[0]}]});\n }\n if(request.url==='https://api.openai.com/v1/responses'){\n  if(mode==='generation-redirect')return new Response('private',{status:302,headers:{Location:'https://example.invalid'}});\n  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Fixture reply'}]}]});\n }\n throw Error('TEST_NETWORK_BLOCKED');\n};\nexport default {async fetch(r,e){\n const path=new URL(r.url).pathname;\n if(path==='/__test_count')return Response.json({calls});\n if(path==='/__test_legacy'){\n  try{new Request('https://example.invalid',{redirect:'error'});return new Response('supported')}\n  catch{return new Response('unsupported')}\n }\n mode=r.headers.get('X-Test-Mode')||'ok';calls=0;\n return worker.fetch(r,{...e,ASSETS:{fetch:async()=>Response.json(policy)}});\n}};".replace('__POLICY__',JSON.stringify(policy));
const files=['lib/grammar-worker.mjs','shared/ai/client.mjs','shared/ai/confirm.mjs','shared/ai/successor.mjs'];
const mf=new Miniflare(convertV4MiniflareOptions({modules:[{type:'ESModule',path:'grammar-test-harness.mjs',contents:harness},...files.map(path=>({type:'ESModule',path,contents:readFileSync(path,'utf8')}))],modulesRoot:process.cwd(),compatibilityDate:'2026-08-15'}));
try{
 const call=(path,options)=>mf.dispatchFetch('https://test.local'+path,options);
 assert.equal(await (await call('/__test_legacy')).text(),'unsupported');
 const lessons=await (await call('/apps/grammar-studio/lessons.js')).text();
 const lesson=lessons.match(/unit\('([^']+)'/)[1];
 for(const [mode,status,count] of [['ok',200,2],['models-redirect',502,1],['generation-redirect',502,2]]){
  const response=await call('/apps/grammar-studio/api/tutor',{method:'POST',headers:{Authorization:'Bearer sk-fixture-fixture-fixture','Content-Type':'application/json','X-Test-Mode':mode},body:JSON.stringify({lesson,board:0,question:0,message:'test'})});
  assert.equal(response.status,status);assert.equal(response.headers.get('Location'),null);
  if(status===200)assert.deepEqual(await response.json(),{reply:'Fixture reply'});
  else assert.doesNotMatch(await response.text(),/private|example.invalid/);
  assert.deepEqual(await (await call('/__test_count')).json(),{calls:count});
 }
 console.log('CLOUDFLARE_GRAMMAR_REDIRECT_REGRESSION_PASSED');
}finally{await mf.dispose()}
