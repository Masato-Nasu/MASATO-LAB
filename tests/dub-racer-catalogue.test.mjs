import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ensureDubRacer} from '../functions/_dub-racer.js';
test('DUB RACER is appended without mutating the stored catalogue',()=>{
 const data={tools:[{title:'Existing',slug:'existing'}]};
 const result=ensureDubRacer(data);
 assert.equal(data.tools.length,1);
 assert.equal(result.tools[1].slug,'dub-racer');
 assert.equal(result.tools[1].appUrl,'/apps/dub-racer/');
 assert.equal(result.tools[1].toolsPlacement,'other');
 assert.equal(ensureDubRacer(result).tools.length,2);
});
test('existing editor fields are preserved',()=>{
 const result=ensureDubRacer({tools:[{title:'DUB RACER',description:'Edited'}]});
 assert.equal(result.tools.length,1);
 assert.equal(result.tools[0].description,'Edited');
 assert.equal(result.tools[0].slug,'dub-racer');
});
