import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {ensureSanalonia} from '../functions/_sanalonia.js';
import {onRequestGet as detail} from '../functions/tools/[slug].js';
import {onRequestGet as catalogue} from '../functions/api/data.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ctx = (stored, path) => ({env: {SITE_DATA: {get: async () => JSON.stringify(stored)}}, params: {slug: 'sanalonia'}, request: new Request('https://masato-lab.com' + path)});
test('サナロニア is listed once, opens its own page and keeps editor changes', async () => {
  const stored = {site: {}, tools: [{title: 'Existing', slug: 'existing'}]};
  const list = await (await catalogue(ctx(stored, '/api/data'))).json(), mine = list.tools.filter(t => t.slug === 'sanalonia');
  assert.equal(mine.length, 1); assert.equal(mine[0].appUrl, '/apps/sanalonia/'); assert.equal(mine[0].toolsPlacement, 'other'); assert.equal(mine[0].category, 'art-concept');
  const page = await detail(ctx(stored, '/tools/sanalonia')); assert.equal(page.status, 200); assert.match(await page.text(), /サナロニア/);
  const edited = ensureSanalonia({tools: [{title: 'サナロニア', description: 'edited', toolsPlacement: 'main'}]});
  assert.equal(edited.tools.length, 1); assert.equal(edited.tools[0].description, 'edited'); assert.equal(edited.tools[0].toolsPlacement, 'main');
});
const policy = read('_headers').split('\n/apps/sanalonia/*\n')[1].split('\n\n')[0].match(/Content-Security-Policy: (.+)/)[1];
test('サナロニア loads only its own files, without inline code', () => {
  const html = read('apps/sanalonia/index.html');
  assert.match(policy, /img-src 'self' blob:;/);
  for (const key of ['script-src', 'style-src', 'connect-src']) assert.match(policy, new RegExp(key + " 'self'(;|$)"));
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) { assert.match(m[1], /src="\.\/[a-z.]+\.js\?v=\d+"/); assert.equal(m[2].trim(), ''); }
  assert.doesNotMatch(html, /<style|\sstyle=|\son[a-z]+=/i);
  for (const m of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) assert(existsSync(new URL('../apps/sanalonia/' + m[1].replace(/\?.*/, ''), import.meta.url)), m[1]);
  for (const f of ['city', 'mat', 'people', 'post', 'homes', 'sana', 'sci', 'sci2', 'cards', 'objs']) {
    const js = read(`apps/sanalonia/${f}.js`);
    assert.doesNotMatch(js, /XMLHttpRequest|WebSocket|sendBeacon|localStorage|innerHTML|eval\(|new Worker/, f);
    for (const m of js.matchAll(/from '([^']+)'/g)) assert(existsSync(new URL('../apps/sanalonia/' + m[1], import.meta.url)), f + ' ' + m[1]);
  }
  for (let i = 0; i < 66; i++) for (const k of ['o', 'm']) assert(existsSync(new URL(`../apps/sanalonia/ob/${k}${i}.json`, import.meta.url)));
});
