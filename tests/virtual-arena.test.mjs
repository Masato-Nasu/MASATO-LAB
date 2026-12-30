import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {ensureVirtualArena} from '../functions/_virtual-arena.js';
import {onRequestGet as detail} from '../functions/tools/[slug].js';
import {onRequestGet as catalogue} from '../functions/api/data.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ctx = (stored, path) => ({env: {SITE_DATA: {get: async () => JSON.stringify(stored)}}, params: {slug: 'virtual-arena'}, request: new Request('https://masato-lab.com' + path)});
test('VIRTUAL ARENA is listed once, opens its own page and keeps editor changes', async () => {
  const stored = {site: {}, tools: [{title: 'Existing', slug: 'existing'}]};
  const list = await (await catalogue(ctx(stored, '/api/data'))).json(), mine = list.tools.filter(t => t.slug === 'virtual-arena');
  assert.equal(mine.length, 1); assert.equal(mine[0].appUrl, '/apps/virtual-arena/'); assert.equal(mine[0].toolsPlacement, 'other'); assert.equal(mine[0].category, 'game');
  const page = await detail(ctx(stored, '/tools/virtual-arena')); assert.equal(page.status, 200); assert.match(await page.text(), /VIRTUAL ARENA/);
  const edited = ensureVirtualArena({tools: [{title: 'VIRTUAL ARENA', description: 'edited', toolsPlacement: 'main'}]});
  assert.equal(edited.tools.length, 1); assert.equal(edited.tools[0].description, 'edited'); assert.equal(edited.tools[0].toolsPlacement, 'main');
});
const policy = read('_headers').split('\n/apps/virtual-arena/*\n')[1].split('\n\n')[0].match(/Content-Security-Policy: (.+)/)[1];
test('VIRTUAL ARENA loads only its own files, without inline code', () => {
  const html = read('apps/virtual-arena/index.html');
  for (const key of ['script-src', 'style-src', 'img-src', 'connect-src', 'worker-src']) assert.match(policy, new RegExp(key + " 'self'(;|$)"));
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) { assert.match(m[1], /src="\.\/[a-z.]+\.js\?v=\d+"/); assert.equal(m[2].trim(), ''); }
  assert.doesNotMatch(html, /<style|\sstyle=|\son[a-z]+=/i);
  for (const m of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) assert(existsSync(new URL('../apps/virtual-arena/' + m[1].replace(/\?.*/, ''), import.meta.url)), m[1]);
  assert.doesNotMatch(read('apps/virtual-arena/game.js') + read('apps/virtual-arena/units.js') + read('apps/virtual-arena/gfx.js'), /https?:\/\/|fetch\(|XMLHttpRequest|WebSocket|innerHTML|eval\(/);
});
test('VIRTUAL ARENA offline copy requires the same policy and deletes only its own caches', async () => {
  const shell = 'https://test.local/apps/virtual-arena/', run = header => {
    const on = {}, kept = new Map(), added = [], gone = [];
    runInNewContext(read('apps/virtual-arena/sw.js'), {URL, Request, Response, Set, Promise, Error,
      fetch: async url => { if (url !== shell) added.push(url); return new Response('<html></html>', {headers: {'Content-Type': 'text/html', ...(header ? {'Content-Security-Policy': header} : {})}}); },
      caches: {open: async () => ({put: async (k, v) => kept.set(k, v), match: async k => kept.get(k)}), keys: async () => ['elevator:x', 'virtual-arena:' + shell + ':old'], delete: async k => gone.push(k)},
      self: {registration: {scope: shell}, addEventListener: (t, f) => on[t] = f, skipWaiting: async () => {}, clients: {claim: async () => {}}}});
    const go = async t => { let p; on[t]({waitUntil: x => { p = x; }}); await p; };
    return {go, kept, added, gone};
  };
  const good = run(policy); await good.go('install'); await good.go('activate');
  assert.equal(good.kept.get(shell).headers.get('Content-Security-Policy'), policy);
  const version = read('apps/virtual-arena/sw.js').match(/version = '(\d+)'/)[1];
  assert.equal(good.added.length, 8);
  for (const url of good.added) assert(existsSync(new URL('../apps/virtual-arena/' + url.slice(shell.length).replace('?v=' + version, ''), import.meta.url)), url);
  for (const m of read('apps/virtual-arena/index.html').matchAll(/\?v=(\d+)/g)) assert.equal(m[1], version);
  assert.deepEqual(good.gone, ['virtual-arena:' + shell + ':old']);
  await assert.rejects(run(null).go('install'), /required security policy/);
});
