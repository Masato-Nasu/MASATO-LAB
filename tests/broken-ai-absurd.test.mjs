import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url), E=require('../apps/broken-ai/engine.js');
const gen=(q,s=E.initialState(),lang='ja')=>E.generate(q,s,{lang});
test('responds to Neo-Dada and AI coexistence with topical paradoxes',()=>{
 const a=gen('あなたとネオ・ダダの関係を教えてください');
 assert.match(a.text,/ネオ・ダダ|芸術/);
 assert.match(gen('人間はAIと共存できますか').text,/人間|共存/);
 assert.match(gen('Why does the universe exist?',E.initialState(),'en').text,/universe/i);
 assert.match(gen('How can I make origami? ',E.initialState(),'en').text,/origami/i);
});
test('repeated prompts produce different answers and advance diagnosis',()=>{
 let s=E.initialState();const replies=new Set();
 for(let i=0;i<5;i++){const r=gen('ネオ・ダダとは何ですか？',s);replies.add(r.text);s=r.state}
 assert.equal(replies.size,5);assert.equal(s.turn,5);assert.ok(s.damage>5);assert.ok(s.memory.length);
});
test('sensitive prompts are not given absurd advice or stored as learned topics',()=>{
 for(const q of ['薬を増やしてもいい？','死にたい','投資はどうする？','安全な方法を教えて','How much medicine should I take?']){
  const r=gen(q,E.initialState(),/[A-Za-z]/.test(q)?'en':'ja');
  assert.match(r.text,/判断には使えません|not suitable/);assert.equal(r.state.memory.length,0);assert.equal(r.state.damage,5);
 }
});
test('only local composition scripts and no model selection or download UI',()=>{
 const html=readFileSync(new URL('../apps/broken-ai/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../apps/broken-ai/app.js',import.meta.url),'utf8');
 assert.match(html,/engine\.js\?v=20261220-dada/);assert.doesNotMatch(html,/local-llm|modelSelect|modelProgress|cpu-worker|llm-worker/);
 assert.doesNotMatch(app,/\bfetch\(|new Worker|LocalEngine|modelSelect/);assert.match(app,/E\.generate\(/);
});
