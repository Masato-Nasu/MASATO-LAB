import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet as catalogue} from '../functions/api/data.js';
import {onRequestGet as detail} from '../functions/tools/[slug].js';
const ctx=(stored,path)=>({env:{SITE_DATA:{get:async()=>JSON.stringify(stored)}},params:{slug:'b-side'},request:new Request('https://masato-lab.com'+path)});
test('B-SIDE is listed once and shows only the cipher text and its key',async()=>{
 const stored={site:{},tools:[{title:'Another app',slug:'another-app'}]};
 const list=await (await catalogue(ctx(stored,'/api/data'))).json(),m=list.tools.filter(t=>t.slug==='b-side');
 assert.equal(m.length,1);assert.equal(m[0].appUrl,'/apps/b-side/');
 assert.ok(m[0].description.startsWith('栓抜きは透明なので'));assert.ok(m[0].description.endsWith('\n\nねむのきで復号できる'));
 const r=await detail(ctx(stored,'/tools/b-side'));assert.equal(r.status,200);assert.match(await r.text(),/ねむのきで復号できる/)});
test('editor-saved B-SIDE is kept',async()=>{
 const list=await (await catalogue(ctx({site:{},tools:[{title:'B-SIDE',description:'edited'}]},'/api/data'))).json(),m=list.tools.filter(t=>t.slug==='b-side');
 assert.equal(m.length,1);assert.equal(m[0].description,'edited')});
