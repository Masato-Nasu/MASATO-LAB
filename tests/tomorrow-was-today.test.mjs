import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const root = new URL('../apps/tomorrow-was-today/', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path,root),'utf8'));
const str = v => typeof v==='string' && v.trim().length>0;
const translation = v => v && str(v.ja) && str(v.en);
const validDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d).toISOString().slice(0,10)===d;
test('catalog is contiguous; every numbered page and date is unique, bilingual and attributed',()=>{
  const c=json('index.json');
  assert.equal(c.version,1);
  let last=0,lastDate='',firstDate='';
  const dates=new Set();
  for(const y of c.years){
    assert.equal(y.first,last+1);
    const entries=json('years/'+y.year+'.json');
    assert.equal(entries.length,y.last-y.first+1);
    for(const e of entries){
      assert.equal(e.number,++last);
      assert.ok(validDate(e.date)&&e.date.startsWith(y.year+'-')&&e.date>lastDate);
      firstDate ||= e.date;
      lastDate=e.date;assert.ok(!dates.has(e.date));dates.add(e.date);
      const p=json('pages/'+e.date+'.json');
      assert.equal(p.number,e.number);assert.equal(p.date,e.date);assert.deepEqual(p.title,e.title);
      assert.ok(translation(p.title));
      assert.ok(['ja','en'].every(l=>Array.isArray(p.body[l])&&p.body[l].length>0&&p.body[l].every(str)));
      assert.ok(str(p.source.publisher)&&translation(p.source.title)&&translation(p.source.summary));
      assert.ok(validDate(p.source.published)&&p.source.published<=p.date);
      const u=new URL(p.source.url);
      assert.equal(u.protocol,'https:');assert.equal(u.username,'');assert.equal(u.password,'');
    }
    assert.equal(last,y.last);
  }
  assert.equal(last,c.latest);assert.equal(firstDate,c.firstDate);assert.equal(lastDate,c.latestDate);
  assert.deepEqual(readdirSync(new URL('pages/',root)).sort(),[...dates].sort().map(d=>d+'.json'));
  const state=json('continuity.json');assert.equal(state.through,c.latest);assert.equal(state.lastDate,c.latestDate);assert.ok(str(state.summary));
});
test('reader uses a restrictive per-app CSP and no embedded scripts',()=>{
  const html=readFileSync(new URL('index.html',root),'utf8');
  assert.match(html,/<script type="module" src="\.\/reader\.mjs"><\/script>/);
  assert.doesNotMatch(html,/<script(?![^>]*\bsrc=)[^>]*>/);
  const headers=readFileSync(new URL('../_headers',import.meta.url),'utf8');
  assert.match(headers,/\/apps\/tomorrow-was-today\/\*\n\s+Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'/);
});
