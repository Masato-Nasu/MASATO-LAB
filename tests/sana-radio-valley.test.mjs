import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../apps/sana-radio/'+name,import.meta.url),'utf8');
const data=JSON.parse(read('valley.json'));
const engine=vm.createContext({console,self:{},setTimeout});
vm.runInContext(read('engine.js')+';globalThis.toSana=ja=>chunksToSana(translate(ja));',engine);
const failed=/\b(?:jpx|khx|kpx|lit)-|[\u3040-\u30ff\u3400-\u9fff]/i;

function radio({withData=true}={}){
 const store=new Map();
 const ctx=vm.createContext({
  console,Intl,AbortSignal,
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  fetch:async url=>{if(!withData||!String(url).endsWith('valley.json'))return {ok:false};return {ok:true,json:async()=>data}},
  translate:async lines=>lines.map(ja=>({ja,sana:engine.toSana(ja)})),
  memorySpeech:x=>x,indices:[0,0,0,0,0]
 });
 vm.runInContext(read('valley.js'),ctx);
 return ctx
}

test('valley.json keeps every encyclopaedia sentence with Japanese, English and SANA',()=>{
 assert.equal(data.entries.length,95);
 const numbers=new Set(data.entries.map(e=>e.n));
 for(const e of data.entries){
  assert.ok(e.tj&&e.te&&e.ts,'title '+e.n);
  assert.ok(e.s.length>=1);
  for(const s of e.s){assert.ok(s.j&&s.e&&/^[a-z0-9\- ]+\.$/i.test(s.a),'sentence in '+e.n);assert.ok(!/[\u3040-\u30ff\u3400-\u9fff]/.test(s.a))}
  for(const r of e.r)assert.ok(numbers.has(r),'reference '+r+' in '+e.n);
 }
});

test('framing phrases and every title translate without literal fallbacks',async()=>{
 const ctx=radio();
 const lines=[];
 for(const [ja] of [...vm.runInContext('valleyNewsOpeners',ctx),...vm.runInContext('valleyNightOpeners',ctx),...vm.runInContext('valleyNightClosings',ctx)])lines.push(ja);
 for(const region of Object.values(vm.runInContext('valleyWeatherText',ctx)))for(const choices of Object.values(region))for(const [ja] of choices)lines.push(ja);
 for(const [ja] of Object.values(vm.runInContext('valleyWeatherHints',ctx)))lines.push(ja);
 for(const e of data.entries)lines.push('今日の話題は、「'+e.tj+'」です。','「'+e.tj+'」という話です。','この話は、「'+e.tj+'」の話につながっています。','前回の「'+e.tj+'」の続きです。');
 for(const ja of lines)assert.ok(!failed.test(engine.toSana(ja)),ja);
 for(const e of data.entries)assert.ok(engine.toSana('今日の話題は、「'+e.tj+'」です。').includes(e.ts),e.tj);
});

test('NEWS, WEATHER and MIDNIGHT each play a valley broadcast without any API key',async()=>{
 const ctx=radio();
 for(const station of [0,1,2]){
  const program=await vm.runInContext('valleyProgram',ctx)(station);
  assert.ok(program,'station '+station);
  assert.ok(program.lines.length>=3);
  for(const line of program.lines){assert.ok(line.ja&&line.en&&line.sana,JSON.stringify(line));assert.ok(!failed.test(line.sana))}
  assert.ok(program.url.startsWith('/apps/sana-encyclopaedia/'));
 }
});

test('valley news rotates through every entry before repeating and follows references',async()=>{
 const ctx=radio();
 const seen=[];
 const news=vm.runInContext('valleyNews',ctx),load=vm.runInContext('valleyLoad',ctx);
 const d=await load();
 const pool=d.entries.filter(e=>e.n!==117&&e.n!==118).length;
 for(let i=0;i<pool;i++)seen.push((await news(d)).valley);
 assert.equal(new Set(seen).size,pool);
 assert.ok(!seen.includes(117)&&!seen.includes(118));
});

test('valley night draws only night entries and ends by wishing the listener good night',async()=>{
 const ctx=radio();
 const d=await vm.runInContext('valleyLoad',ctx)();
 const nightNumbers=new Set(d.entries.filter(e=>e.night).map(e=>e.n));
 for(let i=0;i<8;i++){
  const program=await vm.runInContext('valleyNight',ctx)(d);
  assert.ok(nightNumbers.has(program.valley));
  assert.equal(program.lines.at(-1).ja,'窓の向こうの皆さんに、おやすみを。');
 }
});

test('the forecast is the same for everyone in a time slot and mentions only valley weather',()=>{
 const forecast=date=>radio().valleyForecast(new Date(date));
 const a=forecast('2026-12-19T06:30:00+09:00'),b=forecast('2026-12-19T09:10:00+09:00'),c=forecast('2026-12-19T13:00:00+09:00');
 assert.equal(JSON.stringify(a.sentences),JSON.stringify(b.sentences));
 assert.equal(a.sentences.length,4);
 assert.equal(a.season[0],'冬');
 assert.notEqual(a.slot.name,c.slot.name);
 const days=new Set();
 for(let d=1;d<=28;d++)days.add(forecast('2026-12-'+String(d).padStart(2,'0')+'T06:00:00+09:00').sentences.join('|'));
 assert.ok(days.size>12,'forecasts vary from day to day');
});

test('valley broadcast alternates with the older editions and falls back when valley.json is missing',async()=>{
 const ctx=radio();
 const play=vm.runInContext('valleyProgram',ctx);
 const news=[];for(let i=0;i<6;i++)news.push(!!(await play(0)));
 assert.equal(news.join(),'true,true,false,true,true,false');
 const weather=[];for(let i=0;i<4;i++)weather.push(!!(await play(1)));
 assert.equal(weather.join(),'true,false,true,false');
 const offline=radio({withData:false});
 assert.equal(await vm.runInContext('valleyProgram',offline)(0),null);
});

test('AI scripts may not add things the valley does not have',()=>{
 const ctx=radio();
 const bad=vm.runInContext('valleyViolations',ctx);
 for(const text of ['港の鐘が鳴りました。','電気がつきました。','古い時計が鳴りました。'])assert.equal(bad(text),true,text);
 for(const text of ['水の時計を見ました。','夜に見張る人の時計が回りました。','土の鈴が鳴りました。'])assert.equal(bad(text),false,text);
});

test('program() plays the valley before the older editions and keeps the AI bulletin first',async()=>{
 const ctx=radio();
 ctx.indices=[0,0,0,0,0];
 for(const f of ['news.js','weather.js','program.js'])vm.runInContext(read(f),ctx);
 const ai=await ctx.program(0,[{ja:'AI',sana:'ai'}],false);
 assert.equal(ai.lines[0].ja,'AI');
 const local=await ctx.program(0,undefined,false);
 assert.ok(local.valley,'valley broadcast');
});

test('the radio loads and caches the valley files',()=>{
 const html=read('index.html'),sw=read('sw.js');
 assert.ok(html.indexOf('valley.js')>0&&html.indexOf('valley.js')<html.indexOf('program.js'));
 assert.ok(sw.includes('valley.js')&&sw.includes('valley.json'));
});
