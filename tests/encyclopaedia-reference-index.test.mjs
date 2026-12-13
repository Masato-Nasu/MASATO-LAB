import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
const source=readFileSync(new URL('../apps/sana-encyclopaedia/book.js',import.meta.url),'utf8');
const helper=source.slice(source.indexOf('let indexedPages='),source.indexOf('function render(){'));
assert.ok(helper.startsWith('let indexedPages='));
const catalog=JSON.parse(readFileSync(new URL('../apps/sana-encyclopaedia/catalog.json',import.meta.url),'utf8')).pages;
function expected(pages,spread){
 const ids=new Set();
 for(const n of spread){
  const page=pages.find(x=>x.number===n);
  for(const id of page?.references||[])ids.add(id);
  if(page)for(const other of pages)if(other.references.includes(page.id))ids.add(other.id);
 }
 return [...ids].map(id=>pages.find(x=>x.id===id)).filter(p=>p&&!spread.includes(p.number)).map(p=>p.number);
}
function setup(pages){
 const context={pages};
 runInNewContext(helper,context);
 return context;
}
test('indexed references preserve link order and targets for the published catalogue',()=>{
 const context=setup(catalog);
 for(const spread of [['cover'],['contents'],[null,1],...catalog.flatMap(p=>[[p.number],[p.number,p.number+1]])]){
  assert.deepEqual(Array.from(context.referencesForSpread(spread),p=>p.number),expected(catalog,spread));
 }
});
test('duplicate and unknown references are filtered, and a replaced catalogue is reindexed',()=>{
 const pages=[{number:1,id:'one',references:['two','two','missing','one']},{number:2,id:'two',references:['one']},{number:3,id:'three',references:['one','one']}];
 const context=setup(pages);
 assert.deepEqual(Array.from(context.referencesForSpread([1]),p=>p.number),[2,3]);
 assert.deepEqual(Array.from(context.referencesForSpread([1,2]),p=>p.number),[3]);
 context.pages=[{number:1,id:'one',references:[]}];
 assert.deepEqual(Array.from(context.referencesForSpread([1])),[]);
});
