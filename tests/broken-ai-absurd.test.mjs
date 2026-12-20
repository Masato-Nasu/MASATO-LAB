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
test('everyday questions get answers about their own subject, not an unrelated canned topic',()=>{
 const cases=[['なぜ傘は雨の日に忘れられるの？',/傘/],['鏡の中の自分は本物ですか？',/鏡|本物/],['人工知能と人間の創造性についてどう思いますか？',/創造|作品/],['朝ごはんは食べた方がいいですか？',/食|朝/],['仕事のやる気が出ません。',/やる気/],['月について教えてください',/月/],['愛とは何ですか？',/愛|好き/]];
 for(const [q,re] of cases){const t=gen(q).text;assert.match(t,re,q);assert.ok(t.length<=140,q+' too long: '+t.length);assert.doesNotMatch(t,/今回の質問/)}
 assert.match(gen('Is the mirror real?',E.initialState(),'en').text,/mirror/i);
});
test('answers keep varying for the same prompt across turns',()=>{
 for(const q of ['鏡の中の自分は本物ですか？','月について教えてください','なぜ傘は雨の日に忘れられるの？']){
  let s=E.initialState();const seen=new Set();for(let i=0;i<3;i++){const r=gen(q,s);seen.add(r.text);s=r.state}
  assert.equal(seen.size,3,q);
 }
});
test('distress words are routed to the safe notice, never to jokes',()=>{
 for(const q of ['つらいです','もう消えたい','眠れない夜が続く','孤独を感じる','I feel hopeless']){
  const r=gen(q,E.initialState(),/[A-Za-z]/.test(q)?'en':'ja');
  assert.match(r.text,/判断には使えません|not suitable/,q);assert.equal(r.state.memory.length,0);
 }
});
test('composition is instant',()=>{
 const t0=performance.now();let s=E.initialState();
 for(let i=0;i<2000;i++){s=gen('宇宙はなぜ存在するのですか？',s).state}
 assert.ok(performance.now()-t0<1000);
});
