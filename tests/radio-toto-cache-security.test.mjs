import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const app of ['sana-radio','toto-nippo']){
 test(app+' worker handles only approved resources, bypassing authorized requests',async()=>{
  const scope='https://example.test/apps/'+app+'/';
  const handlers={},stores=new Map();
  const self={registration:{scope},location:new URL(scope+'sw.js'),addEventListener:(n,f)=>handlers[n]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
  const caches={open:async n=>({addAll:async requests=>{stores.set(n,requests.map(r=>r.url))},match:async()=>new Response('cached')}),keys:async()=>[],delete:async()=>{}};
  const fetch=async()=>{throw Error('offline')};
  vm.runInNewContext(read('apps/'+app+'/sw.js'),{self,caches,fetch,URL,Request,Response,Set});
  let install;handlers.install({waitUntil:p=>install=p});await install;
  const assets=[...stores.values()][0];assert.ok(assets.includes(scope));
  function handle(url,mode='cors',method='GET',headers=new Headers()){
   let result;handlers.fetch({request:{url,mode,method,headers},respondWith:p=>result=p});return result;
  }
  for(const asset of assets){
   assert.equal(await (await handle(asset)).text(),'cached');
   assert.equal(handle(asset,'cors','GET',new Headers({Authorization:'fixture'})),undefined);
  }
  for(const url of [scope+'private',scope+'unlisted.js',scope+'unknown.html','https://other.test/a','https://example.test/api/private']){
   assert.equal(handle(url),undefined);assert.equal(handle(url,'navigate'),undefined);
  }
  assert.equal(handle(scope,'cors','POST'),undefined);
  assert.equal(await (await handle(scope+'?date=2026-12-12','navigate')).text(),'cached');
  assert.equal(await (await handle(scope+'index.html','navigate')).text(),'cached');
 });
}
test('newspaper key changes cancel generation and abort checks precede saving',()=>{
 const js=read('apps/toto-nippo/app.js');
 const els=new Map(),calls=[];
 const $=id=>{if(!els.has(id))els.set(id,{value:'',checked:false,close(){}});return els.get(id)};
 const sandbox={$,key:'sk-old-fixture-0000',controller:{abort(){calls.push('abort')}},keyStorage:{write(){}},text(){},localStorage:{setItem(){}},autoDaily:false,selected:'2026-12-11',localToday:()=> '2026-12-12',selectDay(){},savedFor(){return true},setStatus(){}};
 vm.createContext(sandbox);
 for(const prefix of ["$('keyForm').onsubmit=","$('forgetKey').onclick="])vm.runInContext(js.split('\n').find(s=>s.startsWith(prefix)),sandbox);
 $('forgetKey').onclick();assert.equal(sandbox.key,'');assert.deepEqual(calls,['abort']);
 $('apiKey').value='sk-new-fixture-123456789';return $('keyForm').onsubmit({preventDefault(){}}).then(()=>{
  assert.equal(sandbox.key,'sk-new-fixture-123456789');assert.deepEqual(calls,['abort','abort']);
  assert.match(js,/issues=await allIssues\(db\);check\(\);const generatedElsewhere/);
  assert.match(js,/check\(\);try\{await addIssues\(db,\[issue\]\)/);
  assert.match(js,/setTimeout\(\(\)=>generation.abort\(\),150000\)/);
  assert.match(read('apps/toto-nippo/index.html'),/app\.js\?v=0\.4\.2-security1/);
 });
});
