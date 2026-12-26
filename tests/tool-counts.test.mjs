import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicToolCounts,isPublicTool} from '../tools-selection.js';
test('public catalogue total equals the sum of both sections, excluding non-tool articles and archived research',()=>{
 const rows=[{title:'DUB RACER',toolsPlacement:'other'},{title:'Main',toolsPlacement:'main',toolsPlacementEdited:true},
 {title:'ZETA ITERATION CIPHER',slug:'zeta-iteration-cipher',toolsPlacement:'other'},
 {title:'DUMMISM — 駄無主義'},{title:'Archive alias',appUrl:'https://masato-lab.com/apps/zeta-iteration-cipher/'},
 {title:'Memory link',appUrl:'https://masato-lab.pages.dev/memory/dummism'}];
 assert.deepEqual(publicToolCounts(rows),{total:2,main:1,other:1});
 assert.equal(rows.filter(isPublicTool).length,2);
 assert.equal(rows.length,6);
});
