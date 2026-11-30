import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const root=new URL('../apps/sana-radio/',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const ctx=vm.createContext({});
for(const file of ['sana-numerals.js','speech-numerals.js'])vm.runInContext(read(file),ctx);
const plan=s=>ctx.sanaSpeechPlan(s);
test('SANA speech expands numbers while retaining original glyphs',()=>{
 const result=plan('sana 1000 09:05 -0.050');
 assert.equal(result.text,'sana nseni kyue ji goi nbua fui roze ntea roze goi roze');
 assert.equal(result.parts[2].word,'09:05');
 assert.equal(result.parts[2].index,result.text.indexOf('kyue'));
 assert.equal(plan('12 lit-2e 05').text,'ju ni ntea roze goi');
 assert.equal(plan('0123').text,'roze chiii ni nsa');
 assert.equal(plan('nse2').text,'nse ni');
});
test('numeral helpers are included in offline shell and all speech paths',()=>{
 for(const name of ['sana-numerals.js','speech-numerals.js']){
  assert.ok(read('sw.js').includes(name));assert.ok(read('index.html').includes(name));assert.ok(read('voice.js').includes(name));
 }
 assert.ok(read('narrator.js').includes('input:sanaSpeechPlan(line.sana).text'));
 assert.ok(read('radio.js').includes('const plan=sanaSpeechPlan(line.sana)'));
});
