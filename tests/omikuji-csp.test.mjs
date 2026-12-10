import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('OMIKUJI policy allows same-origin scripts only, never inline scripts or eval',()=>{
 const headers=read('_headers');
 const block=headers.split('\n/apps/omikuji/*\n')[1].split('\n\n')[0];
 const policy=block.match(/Content-Security-Policy: (.+)/)[1];
 const d=Object.fromEntries(policy.split(';').map(x=>x.trim().split(/\s+/)).map(([key,...values])=>[key,values]));
 assert.deepEqual(d['script-src'],["'self'"]);
 assert.deepEqual(d['object-src'],["'none'"]);
 assert.deepEqual(d['base-uri'],["'none'"]);
 assert.deepEqual(d['img-src'],["'self'","data:","blob:"]);
 assert.deepEqual(d['worker-src'],["'self'"]);
 assert.match(read('apps/omikuji/sw.js'),/20261210-csp-1/);
 assert.ok(read('apps/omikuji/sw.js').includes(JSON.stringify(policy)));
 const html=read('apps/omikuji/index.html');
 for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  assert.match(match[1],/\bsrc="\.\/[a-z-]+\.js"/);
  assert.equal(match[2].trim(),'');
 }
 assert.doesNotMatch(html,/\son(?:click|error|load)\s*=/i);
});
