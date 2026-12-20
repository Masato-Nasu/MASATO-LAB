const assert=require('node:assert/strict'),E=require('./engine.js');
let s=E.initialState();
const long='人工知能の発展によって人間の仕事が奪われるという議論がありますが、私はむしろ人間の創造性が重要になると思っています。技術の進化と教育のあり方について、今後どのような社会を作るべきでしょうか。'.repeat(12);
let first=E.generate(long,s,{lang:'ja',seed:1});assert(first.text.length>300);assert(first.meta.topics.length>2);assert(first.text.includes(first.meta.topics[0]));assert.equal(first.state.turn,1);assert(first.state.damage>s.damage);assert(Object.keys(first.state.edges).length>0);
let correct=E.generate('いや、間違っています。人工知能の意見は違います。',first.state,{lang:'ja',seed:2});assert.equal(correct.meta.intent,'correction');assert(correct.meta.roles.includes('repair'));
let mem=E.generate('さっき話した事を覚えていますか？',correct.state,{lang:'ja',seed:3});assert.equal(mem.meta.intent,'memory');assert(mem.meta.roles.includes('memory'));
let en=E.generate('What do you think about the development of technology and the future of human creativity?',mem.state,{lang:'en',seed:4});assert(en.text.includes('“'+en.meta.topics[0]+'”'));assert(en.text.length>250);
let unique=new Set();for(let i=0;i<100;i++){const r=E.generate(i%2===0?long:'Why does time exist?',s,{lang:i%2===0?'ja':'en',seed:i});assert(r.text.length>50&&!/\{\w+\}|undefined/.test(r.text));unique.add(r.text);s=r.state;}assert.equal(unique.size,100);assert.equal(s.damage,99);assert(s.memory.length<=80);assert.equal(s.turn,100);
console.log('PASS: long-form, intent, correction, recall, English, Markov transitions, damage cap, 100 unique responses.');
