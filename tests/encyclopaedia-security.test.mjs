import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const book=read('apps/sana-encyclopaedia/book.js');
const html=read('apps/sana-encyclopaedia/index.html');
const validationSource=book.match(/^function validateCatalog\(d\)\{[\s\S]*?^\}/m)?.[0];
assert.ok(validationSource,'Expected catalogue validator');
const validate=vm.runInNewContext('('+validationSource+')');
test('encyclopaedia catalog validates all published pages and rejects unsafe page selectors',()=>{
 const data=JSON.parse(read('apps/sana-encyclopaedia/catalog.json'));
 assert.equal(validate(data).length,data.pages.length);
 const entry={number:1,id:'SE-000001',references:[]};
 for(const bad of [null,{}, {pages:[{...entry,number:'../private'}]}, {pages:[{...entry,number:0}]}, {pages:[{...entry,references:'x'}]}, {pages:[{...entry,references:[{}]}]}, {pages:[entry,{...entry,number:2}]}]){
  assert.throws(()=>validate(bad),/Invalid catalog/);
 }
 assert.equal(validate({pages:[entry]}).length,1);
 assert.match(book,/pages=validateCatalog\(await r\.json\(\)\)/);
});
test('reader limits resources to the same origin and denies unnecessary permissions',()=>{
 const block=read('_headers').split('\n/apps/sana-encyclopaedia/*\n')[1].split('\n/')[0];
 const directives=Object.fromEntries(block.match(/Content-Security-Policy: (.+)/)[1].split(';').map(x=>x.trim().split(/\s+/)).map(([k,...v])=>[k,v]));
 for(const k of ['script-src','img-src','connect-src'])assert.deepEqual(directives[k],["'self'"]);
 for(const k of ['default-src','object-src','base-uri','form-action'])assert.deepEqual(directives[k],["'none'"]);
 assert.match(block,/camera=\(\), microphone=\(\), geolocation=\(\)/);
 assert.match(book,/fetch\('catalog\.json',\{cache:'no-cache',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'\}\)/);
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
 assert.equal(scripts.length,1);assert.match(scripts[0][1],/src="book\.js\?v=[a-z0-9-]+"/i);assert.equal(scripts[0][2].trim(),'');
 assert.doesNotMatch(html,/\son(?:click|error|load)\s*=/i);
});
