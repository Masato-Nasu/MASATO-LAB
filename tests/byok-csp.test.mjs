import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const policy=path=>{const m=read('_headers').split('\n'+path+'\n').slice(1).map(b=>b.split(/\n(?=\S)|\n\n/)[0].match(/Content-Security-Policy: (.+)/)).find(Boolean);assert.ok(m,path);return Object.fromEntries(m[1].split(';').map(x=>x.trim().split(/\s+/)).map(([k,...v])=>[k,v]))};
const openai='https://api.openai.com';
for(const [file,paths,connect] of [
 ['apps/toto-nippo/index.html',['/apps/toto-nippo/*'],["'self'",openai,'https://models.dev']],
 ['apps/sana-search/index.html',['/apps/sana-search/*'],["'self'",openai]],
 ['apps/sana-language/lens/index.html',['/apps/sana-language/lens','/apps/sana-language/lens/*'],["'self'",openai]]
])test(file+' sends only to known places and runs only its own scripts',()=>{
 const hashes=[...read(file).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>m[2]&&!m[1].includes('text/plain')).map(m=>"'sha256-"+createHash('sha256').update(m[2]).digest('base64')+"'");
 assert.ok(hashes.length);
 for(const path of paths){const d=policy(path);
  assert.deepEqual(d['connect-src'],connect);
  assert.deepEqual(d['script-src'],["'self'",...hashes],'_headers の sha256 をこの値に直してください');
  assert.deepEqual(d['default-src'],["'none'"]);assert.deepEqual(d['object-src'],["'none'"]);assert.deepEqual(d['base-uri'],["'none'"])}
});
