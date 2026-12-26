import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyFixedClassifications} from '../functions/_catalogue.js';
import {projectData} from '../functions/_secret-room.js';
import {toolDate,newestFirst} from '../tool-chronology.js';
test('editor includes the same newly released and previously browser-only apps',()=>{
 const seed={site:{},portfolio:[],memory:[],tools:[]};
 const a=applyFixedClassifications(structuredClone(seed));
 const b=projectData(structuredClone(seed),'editor');
 for(const title of ['DUB RACER','TOMORROW WAS TODAY','BROKEN AI','SANA ENCYCLOPAEDIA','SANA LENS','DECIMALOOP CHALLENGE 001','DECIMALOOP RESEARCH REPORT','SANA VISION','OMIKUJI']) {
  assert.equal(a.tools.filter(t=>t.title===title).length,1,title);
  assert.equal(b.tools.filter(t=>t.title===title).length,1,title);
 }
 assert.equal(seed.tools.length,0);
 const c=projectData(b,'editor');
 assert.equal(c.tools.length,b.tools.length);
});
test('saved card data wins and chronological sort does not change stored order',()=>{
 const seed={site:{},portfolio:[],memory:[],tools:[{title:'BROKEN AI',description:'Edited',toolsPlacement:'main',date:'2026-12-21'},{title:'Unknown'}]};
 const data=projectData(seed,'editor');
 const item=data.tools.find(t=>t.title==='BROKEN AI');
 assert.equal(item.description,'Edited');assert.equal(item.toolsPlacement,'main');
 const items=[{title:'Unknown'},{title:'BROKEN AI'},{title:'New',date:'2026-12-27'}];
 assert.equal(toolDate(items[1]).date,'2026-12-20');
 assert.deepEqual(newestFirst(items).map(x=>x.title),['New','BROKEN AI','Unknown']);
 assert.equal(items[0].title,'Unknown');
});
