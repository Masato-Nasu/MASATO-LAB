import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {worldAds} from '../apps/toto-nippo/core.mjs?v=0.3.8';
import {newspaperJpeg} from '../apps/toto-nippo/jpeg.mjs?v=0.3.8';
test('December 6 includes three distinct in-world ads with destinations',()=>{const ads=worldAds('2026-12-06');assert.deepEqual(ads.map(a=>a.company),['100% HOROSCOPE','UNNECESSARY BEING','MESSAGE BOTTLE / 関連資料']);assert.equal(new Set(ads.map(a=>a.url)).size,3);});
test('JPEG rendering actually draws the advertisements and their URLs',async()=>{const issue=JSON.parse(await readFile(new URL('../apps/toto-nippo/sample.json',import.meta.url),'utf8'));issue.date='2026-12-06';const printed=[];const ctx={measureText:s=>({width:s.length*10}),fillText:s=>printed.push(s),scale(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};const prior=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>ctx,toBlob:cb=>cb(new Blob(['test'],{type:'image/jpeg'}))})};try{await newspaperJpeg(issue);assert.ok(printed.includes('100% HOROSCOPE'));assert.ok(printed.includes('UNNECESSARY BEING'));assert.ok(printed.some(s=>s.includes('masato-lab.pages.dev')));}finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior;}});
