import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {requestAI} from '../shared/ai/client.mjs';
import worker from '../lib/grammar-worker.mjs';

const policy = JSON.parse(await readFile(new URL('../shared/ai/policy.json',import.meta.url)));
const profile = 'sana-program';
const options = {headers:{Authorization:'Bearer example'},body:JSON.stringify({messages:[{role:'user',content:'example'}]})};
const replacement = {id:'next',modalities:{input:['text'],output:['text']},structured_output:true,
  cost:{input:.10,cache_read:.05,output:.4},release_date:'2027-01-01'};
function fixture(ids, models = {}, consent = []) {
  const posts=[];
  const config={consent,loadPolicy:async()=>Response.json(policy),metadata:async()=>models,
    fetcher:async(url,opts)=>{
      assert.equal(new URL(url).hostname,'api.openai.com');
      if(url.endsWith('/models'))return Response.json({data:ids.map(id=>({id}))});
      posts.push(JSON.parse(opts.body));
      return Response.json({ok:true});
    }};
  return {posts,config};
}
test('existing model wins and original prompt is preserved', async()=>{
  const current=policy.profiles[profile].approved[0];
  const {config,posts}=fixture([current,'next'],{next:replacement});
  await requestAI(profile,options,config);
  assert.deepEqual(posts,[{...JSON.parse(options.body),model:current,reasoning_effort:'none',max_completion_tokens:4096}]);
});
test('new, previously unreviewed compatible model is used automatically within the unit caps',async()=>{
  const {config,posts}=fixture(['next'],{next:replacement});
  await requestAI(profile,options,config);
  assert.equal(posts[0].model,'next');
});
for(const cost of [{...replacement.cost,output:50}]){
  test('cost consent binds model and quote '+JSON.stringify(cost),async()=>{
    const {config,posts}=fixture(['next'],{next:{...replacement,cost}});
    let token;
    await assert.rejects(requestAI(profile,options,config),e=>{token=e.token;return e.name==='ModelConsent'});
    assert.deepEqual(posts,[]);
    await requestAI(profile,options,{...config,consent:[token]});
    assert.equal(posts.length,1);
  });
}
test('discovery rejection never starts generation',async()=>{
  const {config,posts}=fixture([]);
  config.fetcher=async()=>new Response('',{status:401});
  assert.equal((await requestAI(profile,options,config)).status,401);
  assert.equal(posts.length,0);
});
test('grammar worker loads static policy and makes one paid request',async()=>{
  const old=globalThis.fetch;
  const html=await worker.fetch(new Request('https://test/apps/grammar-studio/lessons.js'),{});
  const source=await html.text();
  const lesson=source.match(/unit\('([^']+)'/)[1];
  const calls=[];
  globalThis.fetch=async(url,options)=>{
    calls.push(url);
    if(url.endsWith('/models'))return Response.json({data:[{id:policy.profiles['grammar-tutor'].approved[0]}]});
    assert.ok(JSON.parse(options.body).instructions.includes('英語の先生'));
    return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Reply'}]}]});
  };
  try{
    const req=new Request('https://test/apps/grammar-studio/api/tutor',{method:'POST',headers:{Authorization:'Bearer sk-123456789012345','Content-Type':'application/json'},body:JSON.stringify({lesson,board:0,question:0,message:'テスト'})});
    const res=await worker.fetch(req,{ASSETS:{fetch:async r=>{
      assert.equal(r.headers.has('Authorization'),false);
      return Response.json(policy);
    }}});
    assert.deepEqual(await res.json(),{reply:'Reply'});assert.equal(calls.length,2);
  }finally{globalThis.fetch=old;}
});
test('within-budget compatible models take priority, with the most recent release first',async()=>{
  const item = (id, date, output) => ({...replacement,id,release_date:date,cost:{...replacement.cost,output}});
  const models = {newest:item('newest','2027-03-01',5),next:item('next','2027-02-01',.4),old:item('old','2027-01-01',.4)};
  const {config,posts}=fixture(Object.keys(models),models);
  await requestAI(profile,options,config);
  assert.equal(posts[0].model,'next');
});

test('grammar tutor rejects oversized streamed JSON before API discovery',async()=>{
 const original=globalThis.fetch;let count=0;
 globalThis.fetch=async()=>{count++;throw Error('unexpected upstream')};
 const url='https://test/apps/grammar-studio/api/tutor';
 const headers={Authorization:'Bearer sk-123456789012345','Content-Type':'application/json'};
 try{
  for(const [extra,body,status] of [
   [{'Content-Length':'20001'},'{}',413],
   [{},JSON.stringify({message:'あ'.repeat(7000)}),413],
   [{'Origin':'https://other.test'},'{}',403],
   [{'Sec-Fetch-Site':'cross-site'},'{}',403],
   [{'Content-Type':'application/jsonx'},'{}',415],
   [{},'[]',400]
  ]){
   const response=await worker.fetch(new Request(url,{method:'POST',headers:{...headers,...extra},body}),{});
   assert.equal(response.status,status);assert.equal(response.headers.get('Cache-Control'),'no-store');
  }
  const body=new ReadableStream({start(c){c.enqueue(new Uint8Array(11000));c.enqueue(new Uint8Array(11000));c.close()}});
  assert.equal((await worker.fetch(new Request(url,{method:'POST',headers,body,duplex:'half'}),{})).status,413);
  assert.equal(count,0);
 }finally{globalThis.fetch=original}
});

test('shared OpenAI requests enforce no redirects, cookies, referrer or cached responses',async()=>{
 const current=policy.profiles[profile].approved[0];
 const calls=[];
 const {config}=fixture([current]);
 config.fetcher=async(url,init)=>{
  calls.push(url);
  assert.equal(init.redirect,'manual');
  assert.equal(init.cache,'no-store');
  assert.equal(init.credentials,'omit');
  assert.equal(init.referrerPolicy,'no-referrer');
  assert.equal(new Headers(init.headers).get('Authorization'),'Bearer example');
  if(url.endsWith('/models'))return Response.json({data:[{id:current}]});
  assert.equal(url,'https://api.openai.com/v1/chat/completions');
  assert.equal(JSON.parse(init.body).model,current);
  return Response.json({ok:true});
 };
 const result=await requestAI(profile,{...options,redirect:'follow',cache:'force-cache',credentials:'include',referrerPolicy:'unsafe-url'},config);
 assert.equal(result.ok,true);
 assert.deepEqual(calls,['https://api.openai.com/v1/models','https://api.openai.com/v1/chat/completions']);
});
test('network failure during generation does not retry a paid operation',async()=>{
 const current=policy.profiles[profile].approved[0];
 const {config}=fixture([current]);let generations=0;
 config.fetcher=async(url)=>{
  if(url.endsWith('/models'))return Response.json({data:[{id:current}]});
  generations++;
  throw Error('fixture network failure');
 };
 await assert.rejects(requestAI(profile,options,config),/fixture network failure/);
 assert.equal(generations,1);
});
test('supplementary model metadata request never transmits credentials or user inputs',async()=>{
 const original=globalThis.fetch;let calls=0;
 const {loadMetadata}=await import('../shared/ai/successor.mjs');
 globalThis.fetch=async(url,init)=>{
  calls++;assert.equal(url,'https://models.dev/api.json?type=all');
  assert.equal(init.credentials,'omit');assert.equal(init.redirect,'manual');
  assert.equal(init.cache,'no-store');assert.equal(init.referrerPolicy,'no-referrer');
  assert.equal(new Headers(init.headers).has('Authorization'),false);
  assert.equal(init.body,undefined);
  return Response.json({openai:{models:{}}});
 };
 try{assert.deepEqual(await loadMetadata(),{});assert.equal(calls,1)}
 finally{globalThis.fetch=original}
});

test('shared server transport refuses provider redirects without forwarding Location or body',async()=>{
 const model=policy.profiles[profile].approved[0];
 for(const stage of ['models','generation']){
  const calls=[];
  const response=await requestAI(profile,options,{loadPolicy:async()=>Response.json(policy),fetcher:async(url,init)=>{
   calls.push(url);assert.equal(init.redirect,'manual');
   if(url.endsWith('/models')&&stage==='generation')return Response.json({data:[{id:model}]});
   return new Response('private upstream body',{status:302,headers:{Location:'https://other.invalid/private'}});
  }});
  assert.equal(response.status,502);assert.equal(response.headers.get('Location'),null);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.deepEqual(await response.json(),{error:'Unexpected upstream redirect.'});
  assert.equal(calls.length,stage==='models'?1:2);
 }
});

test('retired model is excluded even when OpenAI lists it; dream uses Luna with bounded reasoning',async()=>{
 const {config,posts}=fixture(['gpt-5-mini','gpt-6-luna']);
 await requestAI('dream-single',{...options,body:JSON.stringify({input:'fixture',store:false})},config);
 assert.deepEqual(posts,[{input:'fixture',store:false,model:'gpt-6-luna',reasoning:{effort:'none'},max_output_tokens:4096}]);
});

test('unknown, incomplete or ambiguous successor prices cannot start paid generation',async()=>{
 for(const cost of [{},{input:.1,output:.4},{...replacement.cost,audio_output:.01},{...replacement.cost,output:-1},{...replacement.cost,output:'0.4'}]){
  const {config,posts}=fixture(['next'],{next:{...replacement,cost}},[JSON.stringify([profile,'next',null])]);
  await assert.rejects(requestAI(profile,options,config),/対応するモデルが見つかりません/);
  assert.deepEqual(posts,[]);
 }
});
test('mismatched identity and malformed capabilities are not eligible successors',async()=>{
 for(const spec of [{...replacement,id:'other'},{...replacement,status:'preview'},{...replacement,modalities:{input:'text',output:['text']}},{...replacement,structured_output:false}]){
  const {config,posts}=fixture(['next'],{next:spec});
  await assert.rejects(requestAI(profile,options,config),/対応するモデルが見つかりません/);
  assert.deepEqual(posts,[]);
 }
});
test('ineligible model does not prevent valid successor selection',async()=>{
 const {config,posts}=fixture(['bad','next'],{bad:{...replacement,id:'bad',cost:{...replacement.cost,unknown:1}},next:replacement});
 await requestAI(profile,options,config);
 assert.equal(posts[0].model,'next');
});

test('successor models also receive a bounded default output limit',async()=>{
 const {config,posts}=fixture(['next'],{next:replacement});
 await requestAI(profile,options,config);
 assert.equal(posts[0].max_completion_tokens,4096);
 const responseModel={...replacement,id:'response-next',cost:{input:.2,output:1,cache_read:.02}};
 const other=fixture(['response-next'],{'response-next':responseModel});
 await requestAI('dream-single',{...options,body:JSON.stringify({input:'fixture',store:false})},other.config);
 assert.equal(other.posts[0].max_output_tokens,4096);
});
test('explicit modern or legacy output limits are preserved without conflicting defaults',async()=>{
 const model=policy.profiles[profile].approved[0];
 for(const limit of [{max_completion_tokens:1024},{max_tokens:512}]){
  const {config,posts}=fixture([model]);
  await requestAI(profile,{...options,body:JSON.stringify({...JSON.parse(options.body),...limit})},config);
  assert.deepEqual(posts,[{...JSON.parse(options.body),...limit,model,reasoning_effort:'none'}]);
 }
 const model2=policy.profiles['toto-issue'].approved[0];
 const {config,posts}=fixture([model2]);
 await requestAI('toto-issue',{...options,body:JSON.stringify({input:'fixture',max_output_tokens:10000})},config);
 assert.equal(posts[0].max_output_tokens,10000);
});
test('invalid output limits never start paid generation',async()=>{
 const model=policy.profiles[profile].approved[0];
 for(const value of [0,-1,1.5,'4096',Number.MAX_SAFE_INTEGER+1]){
  const {config,posts}=fixture([model]);
  await assert.rejects(requestAI(profile,{...options,body:JSON.stringify({...JSON.parse(options.body),max_completion_tokens:value})},config),/出力トークン上限/);
  assert.deepEqual(posts,[]);
 }
});
