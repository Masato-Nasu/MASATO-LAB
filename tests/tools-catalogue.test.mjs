import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

import * as chronology from '../tool-chronology.js';

const selection = await import('data:text/javascript;base64,' +
  Buffer.from(readFileSync(new URL('../tools-selection.js', import.meta.url))).toString('base64'));

function element(dataset = {}, pressed = false) {
  const events = new Map();
  const attributes = new Map([['aria-pressed', String(pressed)]]);
  const classes = new Set(pressed ? ['active'] : []);
  return {
    dataset, value: '', hidden: false, textContent: '', innerHTML: '',
    classList: { toggle(name, on) { if (on) classes.add(name); else classes.delete(name); },
      contains(name) { return classes.has(name); } },
    setAttribute(name, value) { attributes.set(name, value); },
    getAttribute(name) { return attributes.get(name); },
    addEventListener(name, listener, options) { events.set(name, { listener, options }); },
    fire(name) {
      const event = events.get(name);
      assert.ok(event, 'Missing event: ' + name);
      if (event.options?.once) events.delete(name);
      return event.listener();
    },
    focus() {},
  };
}

function setup(page, fetch) {
  const html = readFileSync(new URL('../' + page, import.meta.url), 'utf8');
  const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, 'Expected catalogue module');
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const buttons = type => Array.from(html.matchAll(
    new RegExp('data-' + type + '="([^"]+)" aria-pressed="(true|false)"', 'g')),
    match => element({ [type]: match[1] }, match[2] === 'true'));
  const genre = buttons('genre'), platform = buttons('platform');
  assert.equal(genre.length, 10);
  assert.equal(platform.length, 7);
  const document = {
    body: { dataset: { toolsPage: page === 'tools-other.html' ? 'other' : '' } },
    querySelector: get, getElementById: get,
    querySelectorAll: selector => selector === '[data-genre]' ? genre : platform,
  };
  const source = script.replace(/^\s*import[^\n]+from '\/tools-selection\.js';/m, '')
    .replace(/^\s*import[^\n]+from "\/tool-chronology\.js";/m, '')
    .replace(/\bmain\(\);\s*$/, 'globalThis.catalogue = { main, state };');
  const context = { document, fetch, URL, console: { error() {} }, ...selection, ...chronology };
  runInNewContext(source, context, { timeout: 1000 });
  assert.ok(context.catalogue);
  return { ...context.catalogue, get, genre, platform };
}
const sample = { site: {}, tools: [
  { title: 'Example Test Tool', toolsPlacement: 'other', toolsPlacementEdited: true,
    category: 'life-utility', platform: 'web', platforms: ['web'] },
] };
const response = data => ({ ok: true, json: async () => data });
for (const page of ['tools.html', 'tools-other.html']) {
  test(page + ': loading and failed requests preserve error, retry recovers', async () => {
    let fail = true;
    const ui = setup(page, async () => {
      if (fail) throw new Error('offline');
      return response(sample);
    });
    const loading = ui.main();
    assert.match(ui.get('toolsGrid').innerHTML, /読み込み中/);
    ui.get('searchInput').value = 'Example';
    ui.get('searchInput').fire('input');
    assert.match(ui.get('toolsGrid').innerHTML, /読み込み中/);
    await loading;
    assert.equal(ui.state.phase, 'error');
    const error = ui.get('toolsGrid').innerHTML;
    assert.match(error, /読み込みに失敗/);
    ui.get('clearSearch').fire('click');
    assert.equal(ui.get('toolsGrid').innerHTML, error);
    fail = false;
    await ui.get('retryTools').fire('click');
    assert.equal(ui.state.phase, 'ready');
    assert.doesNotMatch(ui.get('toolsGrid').innerHTML, /読み込みに失敗/);
    assert.match(ui.get('resultCount').textContent, /\d+ \/ \d+ tools/);
  });

  test(page + ': invalid response falls back; filters keep pressed state in sync', async () => {
    const urls = [];
    const ui = setup(page, async url => {
      urls.push(url);
      return response(url === '/api/data' ? { unexpected: true } : sample);
    });
    await ui.main();
    assert.deepEqual(urls, ['/api/data', './data.json']);
    assert.equal(ui.state.phase, 'ready');
    ui.genre[1].fire('click');
    ui.platform[1].fire('click');
    ui.platform[2].fire('click');
    assert.equal(ui.platform[0].getAttribute('aria-pressed'), 'false');
    assert.equal(ui.platform[1].getAttribute('aria-pressed'), 'true');
    assert.equal(ui.platform[2].getAttribute('aria-pressed'), 'true');
    assert.equal(ui.genre[1].getAttribute('aria-pressed'), 'true');
    ui.get('resetBtn').fire('click');
    for (const group of [ui.genre, ui.platform]) {
      group.forEach((button, index) => {
        assert.equal(button.getAttribute('aria-pressed'), String(index === 0));
        assert.equal(button.classList.contains('active'), index === 0);
      });
    }
    assert.equal(ui.get('resetBtn').hidden, true);
  });
}
