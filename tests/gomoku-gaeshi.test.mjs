import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {ensureGomokuGaeshi} from '../functions/_gomoku-gaeshi.js';
import {onRequestGet as detail} from '../functions/tools/[slug].js';
import {onRequestGet as catalogue} from '../functions/api/data.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ctx = (stored, path) => ({env: {SITE_DATA: {get: async () => JSON.stringify(stored)}}, params: {slug: 'gomoku-gaeshi'}, request: new Request('https://masato-lab.com' + path)});
test('五目返し is listed once, opens its own page and keeps editor changes', async () => {
  const stored = {site: {}, tools: [{title: 'Existing', slug: 'existing'}]};
  const list = await (await catalogue(ctx(stored, '/api/data'))).json(), mine = list.tools.filter(t => t.slug === 'gomoku-gaeshi');
  assert.equal(mine.length, 1); assert.equal(mine[0].appUrl, '/apps/gomoku-gaeshi/'); assert.equal(mine[0].toolsPlacement, 'other'); assert.equal(mine[0].category, 'game');
  const page = await detail(ctx(stored, '/tools/gomoku-gaeshi')); assert.equal(page.status, 200); assert.match(await page.text(), /五目返し/);
  const edited = ensureGomokuGaeshi({tools: [{title: '五目返し', description: 'edited', toolsPlacement: 'main'}]});
  assert.equal(edited.tools.length, 1); assert.equal(edited.tools[0].description, 'edited'); assert.equal(edited.tools[0].toolsPlacement, 'main');
});
const policy = read('_headers').split('\n/apps/gomoku-gaeshi/*\n')[1].split('\n\n')[0].match(/Content-Security-Policy: (.+)/)[1];
test('五目返し loads only its own files, without inline code', () => {
  const html = read('apps/gomoku-gaeshi/index.html');
  assert.match(policy, /img-src 'self';/);
  for (const key of ['script-src', 'style-src', 'connect-src', 'worker-src']) assert.match(policy, new RegExp(key + " 'self'(;|$)"));
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) { assert.match(m[1], /src="\.\/[a-z.]+\.js\?v=\d+"/); assert.equal(m[2].trim(), ''); }
  assert.doesNotMatch(html, /<style|\sstyle=|\son[a-z]+=/i);
  for (const m of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) assert(existsSync(new URL('../apps/gomoku-gaeshi/' + m[1].replace(/\?.*/, ''), import.meta.url)), m[1]);
  assert.doesNotMatch(read('apps/gomoku-gaeshi/game.js'), /https?:\/\/|fetch\(|XMLHttpRequest|WebSocket|innerHTML|eval\(/);
});
test('五目返し offline copy requires the same policy and deletes only its own caches', async () => {
  const shell = 'https://test.local/apps/gomoku-gaeshi/', run = header => {
    const on = {}, kept = new Map(), added = [], gone = [];
    runInNewContext(read('apps/gomoku-gaeshi/sw.js'), {URL, Request, Response, Set, Promise, Error,
      fetch: async url => { if (url !== shell) added.push(url); return new Response('<html></html>', {headers: {'Content-Type': 'text/html', ...(header ? {'Content-Security-Policy': header} : {})}}); },
      caches: {open: async () => ({put: async (k, v) => kept.set(k, v), match: async k => kept.get(k)}), keys: async () => ['elevator:x', 'gomoku-gaeshi:' + shell + ':old'], delete: async k => gone.push(k)},
      self: {registration: {scope: shell}, addEventListener: (t, f) => on[t] = f, skipWaiting: async () => {}, clients: {claim: async () => {}}}});
    const go = async t => { let p; on[t]({waitUntil: x => { p = x; }}); await p; };
    return {go, kept, added, gone};
  };
  const good = run(policy); await good.go('install'); await good.go('activate');
  assert.equal(good.kept.get(shell).headers.get('Content-Security-Policy'), policy);
  const version = read('apps/gomoku-gaeshi/sw.js').match(/version = '(\d+)'/)[1];
  assert.equal(good.added.length, 5);
  for (const url of good.added) assert(existsSync(new URL('../apps/gomoku-gaeshi/' + url.slice(shell.length).replace('?v=' + version, ''), import.meta.url)), url);
  for (const m of read('apps/gomoku-gaeshi/index.html').matchAll(/\?v=(\d+)/g)) assert.equal(m[1], version);
  assert.deepEqual(good.gone, ['gomoku-gaeshi:' + shell + ':old']);
  await assert.rejects(run(null).go('install'), /required security policy/);
});

test('五目返し wraps around every edge, flips, and wins with three lines at once', () => {
  const src = read('apps/gomoku-gaeshi/game.js'), part = src.slice(src.indexOf('const N=9'), src.indexOf('let mv='));
  const {put, lines} = runInNewContext('(()=>{' + part + 'return {put,lines}})()', {document: {}});
  const at = (r, c) => r * 9 + c, board = (...m) => { const b = Array(81).fill(0); for (const [r, c, p] of m) b[at(r, c)] = p; return b; };
  let got = put(board([4, 7, 1], [4, 8, 2], [4, 0, 2], [4, 1, 2]), at(4, 2), 1);
  assert.equal(got.f.size, 3); assert.equal(lines(got.b, 1).n, 1);
  got = put(board([7, 7, 1], [8, 8, 2], [0, 0, 2], [1, 1, 2]), at(2, 2), 1);
  assert.equal(got.f.size, 3); assert.equal(lines(got.b, 1).n, 1);
  got = put(board(...[1, 2, 3, 4, 5, 6, 7, 8].map(c => [0, c, 2])), 0, 1);
  assert.equal(got.f.size, 0);
  const row = r => [0, 1, 2, 3, 4].map(c => [r, c, 1]);
  assert.equal(lines(board(...row(0), ...row(2), ...row(5)), 1).n, 3);
  assert.equal(lines(board(...Array.from({length: 9}, (_, c) => [3, c, 1])), 1).n, 1);
});
