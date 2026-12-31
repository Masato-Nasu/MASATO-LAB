import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {ensureRingoo} from '../functions/_ringoo.js';
import {onRequestGet as detail} from '../functions/tools/[slug].js';
import {onRequestGet as catalogue} from '../functions/api/data.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ctx = (stored, path) => ({env: {SITE_DATA: {get: async () => JSON.stringify(stored)}}, params: {slug: 'ringoo'}, request: new Request('https://masato-lab.com' + path)});
test('リングー is listed once, opens its own page and keeps editor changes', async () => {
  const stored = {site: {}, tools: [{title: 'Existing', slug: 'existing'}]};
  const list = await (await catalogue(ctx(stored, '/api/data'))).json(), mine = list.tools.filter(t => t.slug === 'ringoo');
  assert.equal(mine.length, 1); assert.equal(mine[0].appUrl, '/apps/ringoo/'); assert.equal(mine[0].toolsPlacement, 'other'); assert.equal(mine[0].category, 'game');
  const page = await detail(ctx(stored, '/tools/ringoo')); assert.equal(page.status, 200); assert.match(await page.text(), /リングー/);
  const edited = ensureRingoo({tools: [{title: 'リングー', description: 'edited', toolsPlacement: 'main'}]});
  assert.equal(edited.tools.length, 1); assert.equal(edited.tools[0].description, 'edited'); assert.equal(edited.tools[0].toolsPlacement, 'main');
});
const policy = read('_headers').split('\n/apps/ringoo/*\n')[1].split('\n\n')[0].match(/Content-Security-Policy: (.+)/)[1];
test('リングー loads only its own files, without inline code', () => {
  const html = read('apps/ringoo/index.html');
  assert.match(policy, /img-src 'self';/);
  for (const key of ['script-src', 'style-src', 'connect-src', 'worker-src']) assert.match(policy, new RegExp(key + " 'self'(;|$)"));
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) { assert.match(m[1], /src="\.\/[a-z.]+\.js\?v=\d+"/); assert.equal(m[2].trim(), ''); }
  assert.doesNotMatch(html, /<style|\sstyle=|\son[a-z]+=/i);
  for (const m of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) assert(existsSync(new URL('../apps/ringoo/' + m[1].replace(/\?.*/, ''), import.meta.url)), m[1]);
  assert.doesNotMatch(read('apps/ringoo/game.js'), /https?:\/\/|fetch\(|XMLHttpRequest|WebSocket|eval\(/);
});
test('リングー offline copy requires the same policy and deletes only its own caches', async () => {
  const shell = 'https://test.local/apps/ringoo/', run = header => {
    const on = {}, kept = new Map(), added = [], gone = [];
    runInNewContext(read('apps/ringoo/sw.js'), {URL, Request, Response, Set, Promise, Error,
      fetch: async url => { if (url !== shell) added.push(url); return new Response('<html></html>', {headers: {'Content-Type': 'text/html', ...(header ? {'Content-Security-Policy': header} : {})}}); },
      caches: {open: async () => ({put: async (k, v) => kept.set(k, v), match: async k => kept.get(k)}), keys: async () => ['elevator:x', 'ringoo:' + shell + ':old'], delete: async k => gone.push(k)},
      self: {registration: {scope: shell}, addEventListener: (t, f) => on[t] = f, skipWaiting: async () => {}, clients: {claim: async () => {}}}});
    const go = async t => { let p; on[t]({waitUntil: x => { p = x; }}); await p; };
    return {go, kept, added, gone};
  };
  const good = run(policy); await good.go('install'); await good.go('activate');
  assert.equal(good.kept.get(shell).headers.get('Content-Security-Policy'), policy);
  const version = read('apps/ringoo/sw.js').match(/version = '(\d+)'/)[1];
  assert.equal(good.added.length, 5);
  for (const url of good.added) assert(existsSync(new URL('../apps/ringoo/' + url.slice(shell.length).replace('?v=' + version, ''), import.meta.url)), url);
  for (const m of read('apps/ringoo/index.html').matchAll(/\?v=(\d+)/g)) assert.equal(m[1], version);
  assert.deepEqual(good.gone, ['ringoo:' + shell + ':old']);
  await assert.rejects(run(null).go('install'), /required security policy/);
});

test('リングー captures only cards strictly inside the shorter side of the ring', () => {
  const src = read('apps/ringoo/game.js'), part = src.slice(src.indexOf('function arc'), src.indexOf('// ---- 画面'));
  const {caught, pt, think} = runInNewContext('(()=>{' + part + 'return {caught,pt,think}})()', {Math});
  const A = 0, J = 10, Q = 11, K = 12, n = x => x - 1, got = (a, b) => [...caught(a, b)];
  assert.deepEqual(got([K, n(5)], [A, n(7)]), [A]); assert.deepEqual(got([A, n(7)], [K, n(5)]), [n(5)]);
  assert.equal(pt([n(8), A], [J, K]), 24); assert.equal(pt([n(8), A], [n(2), n(7)]), 0);
  assert.deepEqual(got([n(4), n(4)], [n(4), n(5)]), []); assert.deepEqual(got([n(3), n(6)], [n(3), n(6)]), []); assert.deepEqual(got([Q, A], [K, K]), [K, K]);
  const hand = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], m = think(hand, [], 0, 3);
  assert.equal(m.length, 2); assert.ok(m.every(x => hand.includes(x))); assert.notEqual(m[0], m[1]);
});
