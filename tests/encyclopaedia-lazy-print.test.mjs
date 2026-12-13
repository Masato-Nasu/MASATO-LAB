import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const source=readFileSync(new URL('../apps/sana-encyclopaedia/book.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function preparePrint(){'),source.indexOf('function validateCatalog('));
assert.ok(code.startsWith('function preparePrint(){'));
const loader=source.slice(source.indexOf('async function loadCatalog(){'),source.indexOf("$('retryCatalog').onclick=loadCatalog;"));
assert.ok(loader.startsWith('async function loadCatalog(){'));

function setup(ready=true){
 const print={disabled:false};
 let builds=0,prints=0,decodes=0,finish;
 const pending=new Promise(resolve=>{finish=resolve;});
 const image={decode(){decodes++;return pending;}};
 const volume={querySelectorAll(){return builds?[image]:[];}};
 const events=new Map();
 const context={
  $:id=>id==='print'?print:volume,
  catalogReady:ready,printPrepared:false,printBusy:false,
  setupPrint(){builds++;},
  window:{print(){prints++;events.get('beforeprint')();},addEventListener(name,fn){events.set(name,fn);}}
 };
 runInNewContext(code,context);
 return {context,print,events,finish,counts:()=>({builds,prints,decodes})};
}

test('catalogue load does not construct print-only images',()=>{
 assert.doesNotMatch(loader,/\b(?:setupPrint|preparePrint)\s*\(/);
 const ui=setup();
 assert.deepEqual(ui.counts(),{builds:0,prints:0,decodes:0});
});

test('print button builds once, awaits decoding and blocks duplicate clicks',async()=>{
 const ui=setup();
 const first=ui.print.onclick();
 assert.equal(ui.print.disabled,true);
 assert.deepEqual(ui.counts(),{builds:1,prints:0,decodes:1});
 await ui.print.onclick();
 assert.deepEqual(ui.counts(),{builds:1,prints:0,decodes:1});
 ui.finish();await first;
 assert.deepEqual(ui.counts(),{builds:1,prints:1,decodes:1});
 assert.equal(ui.print.disabled,false);
 await ui.print.onclick();
 assert.deepEqual(ui.counts(),{builds:1,prints:2,decodes:2});
});

test('native beforeprint prepares the pages only when the catalogue is ready',async()=>{
 const ui=setup(false);
 ui.events.get('beforeprint')();
 await ui.print.onclick();
 assert.deepEqual(ui.counts(),{builds:0,prints:0,decodes:0});
 ui.context.catalogReady=true;
 ui.events.get('beforeprint')();
 ui.events.get('beforeprint')();
 assert.deepEqual(ui.counts(),{builds:1,prints:0,decodes:0});
});
