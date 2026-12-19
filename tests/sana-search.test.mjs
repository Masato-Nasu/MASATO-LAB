import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../apps/sana-search/index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
const logic=script.slice(script.indexOf('function currentSites('),script.indexOf('function view('));
const seeds=script.slice(script.indexOf('const editorial='),script.indexOf('async function ai('));
function setup({apiKey='test-key',fail=false}={}){
 const nodes=new Map(),renders=[],calls=[],sites={};
 const node=()=>({classList:{remove(){}},append(){},prepend(){},remove(){},textContent:''});
 const context=vm.createContext({sites,apiKey,ticket:1,controller:null,AbortController,$:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},ensureCatalog:async()=>{},ensureValley:async()=>[],allQuery:q=>q==='アプリ一覧',directory:q=>calls.push('directory'),norm:q=>q.toLowerCase(),compact:q=>q.toLowerCase().replace(/\s+/g,''),renderResults:(q,found)=>renders.push([...found]),el:node,view:s=>calls.push('view'),ai:async()=>{calls.push('ai');if(fail)throw Error('test');return {sections:[{heading:'test',body:'test'}]}},clean:(x,q,i)=>({...x,query:q,id:q+'-'+i}),save:()=>true});
 vm.runInContext(seeds+'\n'+logic,context);
 return {run:q=>context.search(q,1),open:s=>context.openSite(s,1),calls,renders,sites,nodes};
}
test('search renders free fictional results without an AI call',async()=>{for(const q of ['ADMIRAL','東都日報','東都大学']){const s=setup();await s.run(q);assert.deepEqual(s.calls,[]);assert.equal(s.renders[0].length,10);assert.equal(Object.values(s.sites).length,10)}});
test('opening one new site invokes AI once; reopening reuses it',async()=>{const s=setup();await s.run('東都大学');const x=s.renders[0][0];await s.open(x);assert.deepEqual(s.calls,['view','ai','view']);await s.open(s.sites[x.id]);assert.deepEqual(s.calls,['view','ai','view','view'])});
test('old three-result searches expand without replacing saved sites',async()=>{const s=setup();await s.run('存在しない駅');const first=s.renders[0][0];for(const id of Object.keys(s.sites).slice(3))delete s.sites[id];await s.run('存在しない駅');assert.equal(Object.values(s.sites).length,10);assert.equal(s.sites[first.id],first);assert.equal(new Set(Object.values(s.sites).map(x=>x.title)).size,10)});
test('directory is free',async()=>{const s=setup();await s.run('アプリ一覧');assert.deepEqual(s.calls,['directory'])});
test('AI errors retain the immediately available page',async()=>{const s=setup({fail:true});await s.run('東都大学');const x=s.renders[0][0];await s.open(x);assert.match(s.nodes.get('status').textContent,/追加生成に失敗/);assert.equal(s.sites[x.id].source,'seed-v2')});
test('handwritten pages are distinct and immediately available',async()=>{const s=setup();await s.run('ADMIRAL');const x=s.renders[0][0];assert.match(x.title,/未使用者/);assert.equal(x.source,'edited-v2');await s.open(x);assert.deepEqual(s.calls,['view'])});
