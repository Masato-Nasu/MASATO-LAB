import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../apps/sana-search/index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
const search=script.slice(script.indexOf('async function search('),script.indexOf('function view('));
function setup({apiKey='test-key',sites={},fail=false}={}){
  const nodes=new Map(),renders=[],calls=[];
  const node=()=>({classList:{remove(){}},append(){},textContent:''});
  const context=vm.createContext({sites,apiKey,ticket:1,controller:null,AbortController,$:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},ensureCatalog:async()=>{},allQuery:q=>q==='アプリ一覧',directory:q=>calls.push('directory'),norm:q=>q.toLowerCase(),renderResults:(q,found)=>renders.push([...found]),el:node,ai:async q=>{calls.push('ai');if(fail)throw Error('test');return [{title:q+' 関連研究所'}]},fallback:q=>{calls.push('template');return [{title:q+' 資料室'}]},clean:(x,q,i)=>({...x,query:q,id:q+'-'+i}),save:()=>true});
  vm.runInContext(search,context);
  return {run:q=>context.search(q,1),calls,renders,sites,nodes};
}
test('registered and related terms still generate an independent website',async()=>{for(const q of ['ADMIRAL','東都日報','東都大学']){const s=setup();await s.run(q);assert.deepEqual(s.calls,['ai']);assert.equal(s.renders.at(-1)[0].source,'ai');assert.equal(Object.values(s.sites).length,1)}});
test('directory does not generate or charge',async()=>{const s=setup();await s.run('アプリ一覧');assert.deepEqual(s.calls,['directory'])});
test('cached AI pages are reused and templates can upgrade to AI',async()=>{const s=setup({sites:{old:{query:'ADMIRAL',id:'old',source:'template'}}});await s.run('ADMIRAL');await s.run('ADMIRAL');assert.deepEqual(s.calls,['ai']);assert.equal(Object.values(s.sites)[0].source,'ai')});
test('AI errors are explicit, not silently replaced by templates',async()=>{const s=setup({fail:true});await s.run('東都大学');assert.deepEqual(s.calls,['ai']);assert.match(s.nodes.get('status').textContent,/AI生成に失敗/);assert.equal(Object.keys(s.sites).length,0)});
test('no key still creates a clearly marked template website',async()=>{const s=setup({apiKey:''});await s.run('東都大学');assert.deepEqual(s.calls,['template']);assert.equal(Object.values(s.sites)[0].source,'template')});
