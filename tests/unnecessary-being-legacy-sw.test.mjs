import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../apps/unnecessary-being/sw.js',import.meta.url),'utf8');
function harness(origin,offline=false){
  const handlers={};
  const cached=new Response('offline gallery');
  const moved=new Response(null,{status:302,headers:{location:'https://masato-lab.com/apps/unnecessary-being/?work=000094'}});
  let network=0;
  vm.runInNewContext(code,{URL,Response,self:{location:{href:origin+'/apps/unnecessary-being/sw.js'},addEventListener:(name,fn)=>handlers[name]=fn},caches:{open:async()=>({match:async()=>cached})},fetch:async()=>{network++;if(offline)throw new Error('offline');return moved}});
  return {cached,moved,get network(){return network},read(path){
    let result;
    handlers.fetch({request:{method:'GET',mode:'navigate',url:origin+path},respondWith:p=>result=p});
    return result;
  }};
}
test('old cached artwork navigation reaches the network, with offline fallback',async()=>{
  const old='https://masato-lab.pages.dev';
  const active=harness(old);
  assert.equal(await active.read('/apps/unnecessary-being/?work=000094'),active.moved);
  assert.equal(active.network,1);
  assert.equal(await active.read('/apps/unnecessary-being/'),active.cached);
  assert.equal(active.network,1);
  const offline=harness(old,true);
  assert.equal(await offline.read('/apps/unnecessary-being/?work=000094'),offline.cached);
  const canonical=harness('https://masato-lab.com');
  assert.equal(await canonical.read('/apps/unnecessary-being/?work=000094'),canonical.cached);
  assert.equal(canonical.network,0);
});
