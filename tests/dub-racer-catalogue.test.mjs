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
 assert.equal(result.tools[1].category,'game');
 assert.equal(ensureDubRacer(result).tools.length,2);
});
test('existing editor fields are preserved',()=>{
 const result=ensureDubRacer({tools:[{title:'DUB RACER',description:'Edited'}]});
 assert.equal(result.tools.length,1);
 assert.equal(result.tools[0].description,'Edited');
 assert.equal(result.tools[0].slug,'dub-racer');
});

test('new release is discoverable as a 90s racing game and previous default is upgraded',()=>{
 const old={tools:[{title:'DUB RACER',slug:'dub-racer',description:'MAZZ MIDSHIPで高低差のあるコースを駆け抜ける3Dアーケードレース。スマートフォンの傾きで操舵し、ゲーム映像の水平を維持。オリジナルのダブ・ジャングルBGM、PC操作にも対応。',tags:['GAME','3D','DUB','JUNGLE'],toolsPlacement:'other'}]};
 const result=ensureDubRacer(old);const item=result.tools[0];
 assert.match(item.description,/90年代/);
 assert.match(item.description,/3コース/);
 assert.ok(item.tags.includes('90s')&&item.tags.includes('RACING'));
 assert.equal(item.toolsPlacement,'other');
 assert.equal(result.tools.length,1);
 assert.deepEqual(ensureDubRacer(result),result);
 assert.ok(!old.tools[0].tags.includes('90s'));
});

test('a stored release category becomes GAME, other editor choices stay',()=>{
 const pick=category=>ensureDubRacer({tools:[{title:'DUB RACER',category}]}).tools[0].category;
 assert.equal(pick('art-concept'),'game');
 assert.equal(pick('music-sound'),'music-sound');
});
