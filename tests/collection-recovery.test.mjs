import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import * as memory from '../lib/memory-render.mjs';

for (const [page, key, root, fn] of [
  ['portfolio.html', 'portfolio', 'works', 'main'],
  ['memory.html', 'memory', 'memory-root', 'boot'],
]) {
  function setup(fetch) {
    const html = readFileSync(new URL('../' + page, import.meta.url), 'utf8');
    const script = html.match(/<script(?: type="module")?>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(script);
    const nodes = new Map();
    const get = id => {
      if (!nodes.has(id)) nodes.set(id, {
        innerHTML: '', textContent: '',
        addEventListener(name, callback) { this[name] = callback; },
      });
      return nodes.get(id);
    };
    const source = script.replace(/^\s*import[^\n]+from '\/lib\/memory-render\.mjs';/m, '')
      .replace(new RegExp('\\b' + fn + '\\(\\);\\s*$'), 'globalThis.start = ' + fn + ';');
    const context = { ...memory, document: { getElementById: get }, fetch, console: { error() {} } };
    runInNewContext(source, context, { timeout: 1000 });
    return { get, start: context.start };
  }
  test(page + ': invalid collection falls back to valid empty data', async () => {
    const urls = [];
    const ui = setup(async url => {
      urls.push(url);
      return { ok: true, json: async () => ({ [key]: url === '/api/data' ? [null] : [] }) };
    });
    await ui.start();
    assert.deepEqual(urls, ['/api/data', './data.json']);
    assert.match(ui.get(root).innerHTML, /まだ/);
    assert.match(ui.get(key + '-count').textContent, /^0 /);
  });
  test(page + ': failed load displays retry and recovers', async () => {
    let offline = true;
    const ui = setup(async () => {
      if (offline) throw new Error('offline');
      return { ok: true, json: async () => ({ [key]: [] }) };
    });
    const pending = ui.start();
    assert.match(ui.get(root).innerHTML, /読み込み中/);
    await pending;
    assert.match(ui.get(root).innerHTML, /読み込みに失敗/);
    assert.equal(ui.get(key + '-count').textContent, '');
    offline = false;
    await ui.get('retryCollection').click();
    assert.match(ui.get(root).innerHTML, /まだ/);
  });
}
