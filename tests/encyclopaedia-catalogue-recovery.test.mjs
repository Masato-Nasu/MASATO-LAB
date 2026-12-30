import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const source = readFileSync(new URL('../apps/sana-encyclopaedia/book.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../apps/sana-encyclopaedia/index.html', import.meta.url), 'utf8');
const loader = source.slice(source.indexOf('function validateCatalog('), source.indexOf("$('retryCatalog').onclick=loadCatalog;"));
const go = source.match(/^function go\(k\).*$/m)?.[0];
const available = source.match(/^function available\(d\).*$/m)?.[0];
assert.ok(loader.startsWith('function validateCatalog(') && go && available);
assert.match(html, /id="retryCatalog"[^>]*hidden/);

function setup(fetch) {
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      disabled: false, hidden: false, textContent: '', innerHTML: '',
      options: [{value:'cover'}, {value:'contents'}],
      attrs: new Map(),
      setAttribute(name, value) { this.attrs.set(name, value); },
      removeAttribute(name) { this.attrs.delete(name); },
      append(option) { this.options.push(option); },
      replaceChildren(...options) { this.options = options; },
    });
    return elements.get(id);
  };
  let renders = 0;
  const context = {
    $: get, fetch, document: {createElement: () => ({})},
    catalogReady: false, catalogLoading: false,
    pages: [], toc: ['contents'], keys: ['cover','contents'], current:'cover',
    pageLabel: String, uiSymbol: name => name, setupPrint() {},
    render() { renders++; }, location: {hash:'#2'},
    history: {replaceState() {}},
    navKeys: () => context.keys, activeKey: () => context.current,
  };
  runInNewContext(loader + '\n' + go + '\n' + available, context);
  return { context, get, renders: () => renders };
}
const valid = {pages: [
  {number:1,id:'one',references:[]},
  {number:2,id:'two',references:['one']},
]};
const ids = ['cover','contents','previous','next','jump','mode','print','volume','pdf'];

test('catalogue: offline, blocked navigation, retry and restore original page', async () => {
  let offline = true;
  const ui = setup(async () => {
    if (offline) throw Error('offline');
    return {ok:true,json:async()=>valid};
  });
  const loading = ui.context.loadCatalog();
  assert.equal(ui.get('status').textContent, '…');
  assert.ok(ids.every(id => ui.get(id).disabled));
  await loading;
  assert.equal(ui.get('retryCatalog').hidden, false);
  assert.equal(ui.get('status').innerHTML, 'error');
  ui.context.go('contents');
  assert.equal(ui.context.available(1), false);
  assert.equal(ui.renders(), 0);
  offline = false;
  await ui.context.loadCatalog();
  assert.equal(ui.context.catalogReady, true);
  assert.equal(ui.context.current, 2);
  assert.ok(ids.every(id => !ui.get(id).disabled));
  assert.equal(ui.get('retryCatalog').hidden, true);
  assert.equal(ui.get('total').textContent, '2');
  assert.equal(ui.get('jump').options.length, 4);
  assert.equal(ui.renders(), 1);
});

test('catalogue: invalid response and overlapping requests do not enable navigation', async () => {
  let calls = 0, resolve;
  const ui = setup(() => {
    calls++;
    return new Promise(r => { resolve = r; });
  });
  const first = ui.context.loadCatalog();
  await ui.context.loadCatalog();
  assert.equal(calls, 1);
  resolve({ok:true,json:async()=>({pages:[null]})});
  await first;
  assert.equal(ui.context.catalogReady, false);
  assert.ok(ids.every(id => ui.get(id).disabled));
  assert.equal(ui.get('retryCatalog').hidden, false);
  assert.equal(ui.renders(), 0);
});


test('catalogue: restores volume II hash and switches volumes without changing the catalogue', async () => {
  const full = {pages: Array.from({length:400}, (_,i)=>({number:i+1,id:'SE-'+(i+1),references:[]}))};
  const ui = setup(async()=>({ok:true,json:async()=>full}));
  ui.context.location.hash='#400';
  await ui.context.loadCatalog();
  assert.equal(ui.context.catalogReady,true);
  assert.equal(ui.context.current,400);
  assert.equal(ui.get('volume').value,'2');
  assert.equal(ui.get('jump').options.length,221);
  assert.equal(ui.get('pdf-range').options[0].value,'201-400');
  assert.equal(ui.get('pdf-range').options.length,13);
  ui.context.go(200);
  assert.equal(ui.context.current,200);
  assert.equal(ui.get('volume').value,'1');
  assert.equal(ui.get('pdf-range').options[0].value,'1-200');
  ui.context.go(201);
  assert.equal(ui.context.current,201);
  assert.equal(ui.get('volume').value,'2');
  assert.equal(ui.get('total').textContent,'400');
});
