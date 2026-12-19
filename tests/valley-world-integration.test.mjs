import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
import {valleyReport} from '../apps/toto-nippo/core.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const entries=JSON.parse(text('apps/sana-radio/valley.json')).entries;
const engine=vm.createContext({console,self:{},setTimeout});
vm.runInContext(text('apps/sana-radio/engine.js')+';globalThis.toSana=ja=>chunksToSana(translate(ja));',engine);
const failed=/\b(?:jpx|khx|kpx|lit)-|[\u3040-\u30ff\u3400-\u9fff]/i;

test('Toto Nippo gives the same valley report to everyone on a date and a new one each day',()=>{
 const a=valleyReport('2026-12-19',entries),b=valleyReport('2026-12-19',entries);
 assert.equal(JSON.stringify(a),JSON.stringify(b));
 assert.ok(a.valley&&a.title&&a.deck&&a.sentences.length>=2&&a.url.startsWith('/apps/sana-encyclopaedia/#'));
 for(const s of a.sentences)assert.ok(s.j&&s.e);
 const titles=new Set();
 for(let d=1;d<=28;d++)titles.add(valleyReport('2026-12-'+String(d).padStart(2,'0'),entries).title);
 assert.ok(titles.size>=15);
 assert.equal(valleyReport('2026-02-31',entries),null);
 assert.equal(valleyReport('2026-12-19',[]),null);
 for(let d=1;d<=31;d++){const n=valleyReport('2026-12-'+String(d).padStart(2,'0'),entries).n;assert.ok(n!==117&&n!==118)}
});

test('every valley report line the radio would speak translates to SANA without fallbacks',()=>{
 const lines=new Set(['谷の村からの便り']);
 for(const e of entries){
  const r=valleyReport('2026-12-19',[e,...entries.filter(x=>e.r.includes(x.n))]);
  if(!r)continue;
  lines.add(r.title);r.sentences.forEach(s=>lines.add(s.j));
 }
 for(const e of entries)lines.add('あわせて、「'+e.tj+'」の話も伝わっている。');
 for(const ja of lines)assert.ok(!failed.test(engine.toSana(ja)),ja);
});

test('the newspaper keeps the 12-05 elevator report and falls back to the valley otherwise',()=>{
 const app=text('apps/toto-nippo/app.js'),core=text('apps/toto-nippo/core.mjs');
 assert.ok(app.includes('valleyReport(date,await valleyEntries())'));
 assert.ok(app.includes("report.valley?'谷の便り｜共通報道'"));
 assert.ok(core.includes("if(date!=='2026-12-05')return null;"));
});

test('SANA SEARCH finds valley entries by title and by body text, exact titles first',()=>{
 const html=text('apps/sana-search/index.html');
 const start=html.indexOf('function valleyHits('),end=html.indexOf('function appendValley(');
 assert.ok(start>0&&end>start);
 const ctx=vm.createContext({norm:s=>s.normalize('NFKC').trim().toLowerCase()});
 vm.runInContext(html.slice(start,end),ctx);
 const list=entries.map(e=>({n:e.n,title:e.tj,text:e.s.map(x=>x.j).join(''),head:''}));
 const hits=vm.runInContext('valleyHits',ctx);
 assert.equal(hits('水の時計',list)[0].title,'水の時計');
 assert.ok(hits('橋',list).length>=3);
 assert.ok(hits('橋',list).length<=6);
 assert.ok(hits('パン',list).some(v=>v.title==='橋のパン'));
 assert.equal(hits('存在しない語はここにない',list).length,0);
 assert.equal(hits('',list).length,0);
 assert.ok(html.includes("fetch(\"/apps/sana-radio/valley.json\")"));
});

test('ADMIRAL reports the change as a release with a unique id and an existing page',async()=>{
 const source=text('admiral-industries/assets/news.js');
 const list=source.slice(source.indexOf('const news=[')+'const news='.length,source.indexOf('\n];')+3);
 const news=vm.runInNewContext(list.replace(/;\s*$/,''));
 const entry=news.find(item=>item[7]==='sana-encyclopaedia-common-source');
 assert.ok(entry);
 assert.equal(entry[0],'2026-12-19');assert.equal(entry[1],'RELEASE');
 assert.equal(entry.length,8);
 assert.ok(entry[4].includes('確認を予定しておりません')&&entry[5].includes('no plans to verify'));
 assert.ok(existsSync(new URL('../admiral-industries/'+entry[6]+'index.html',import.meta.url)));
 assert.equal(new Set(news.map(item=>item[0]+item[7])).size,news.length);
});
