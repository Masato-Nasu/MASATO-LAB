import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const apps=['apps/sana-search/index.html','apps/toto-nippo/app.js','apps/sana-radio/radio.js'];
function storage(initial={}){const values=new Map(Object.entries(initial));return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};}
for(const path of apps){
 const source=readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const helper=source.match(/\/\* BYOK_SESSION_START \*\/([\s\S]+?)\/\* BYOK_SESSION_END \*\//)?.[1];
 test(path+' migrates previous save to tab storage and deletes persistent copy',()=>{
  assert.ok(helper);
  const localStorage=storage({key:'old-key',unrelated:'keep'}),sessionStorage=storage();
  const k=vm.runInNewContext(helper+'\nbyokSession("key")',{localStorage,sessionStorage});
  assert.equal(k.read(),'old-key');assert.equal(localStorage.getItem('key'),null);assert.equal(sessionStorage.getItem('key'),'old-key');
  assert.equal(localStorage.getItem('unrelated'),'keep');
  k.write('new-key',true);assert.equal(k.read(),'new-key');assert.equal(localStorage.getItem('key'),null);
  k.write('memory-only',false);assert.equal(k.has(),false);assert.equal(k.read(),'');
  k.write('new-key',true);k.write('',false);assert.equal(k.read(),'');
 });
 test(path+' works in memory if session storage unavailable',()=>{
  const localStorage=storage({key:'old-key'}),sessionStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
  const k=vm.runInNewContext(helper+'\nbyokSession("key")',{localStorage,sessionStorage});
  assert.equal(k.read(),'old-key');assert.equal(localStorage.getItem('key'),null);assert.equal(k.has(),false);
 });
 if(path.includes('sana-search'))test('search script parses and key requests disallow redirects',()=>{
  const script=source.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(script);
  assert.equal((script.match(/redirect:"error",credentials:"omit",cache:"no-store"/g)||[]).length,2);
 });
 if(path.endsWith('radio.js'))test('radio script parses',()=>{new vm.Script(source)});
}
test('PWA releases invalidate old app caches',()=>{
 for(const [folder,v] of [['toto-nippo','0.4.2'],['sana-radio','2.4.38']]){
  const html=readFileSync(new URL('../apps/'+folder+'/index.html',import.meta.url),'utf8');
  const sw=readFileSync(new URL('../apps/'+folder+'/sw.js',import.meta.url),'utf8');
  assert.ok(html.includes('?v='+v));assert.ok(sw.includes(v));
 }
});

test('forget still clears tab key if local storage is blocked',()=>{
 const source=readFileSync(new URL('../apps/sana-search/index.html',import.meta.url),'utf8');
 const helper=source.match(/\/\* BYOK_SESSION_START \*\/([\s\S]+?)\/\* BYOK_SESSION_END \*\//)[1];
 const localStorage={removeItem(){throw Error('blocked')}},sessionStorage=storage({key:'old'});
 const k=vm.runInNewContext(helper+'\nbyokSession("key")',{localStorage,sessionStorage});
 assert.throws(()=>k.write('',false));assert.equal(sessionStorage.getItem('key'),null);
});
