const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('fs'),E=require('./engine.js'),L=require('./local-llm.js');
class Element {
 constructor(){this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.textContent='';this.value='';this.classes=new Set();this.classList={add:x=>this.classes.add(x),contains:x=>this.classes.has(x),toggle:(x,force)=>{const on=force===undefined?!this.classes.has(x):force;if(on)this.classes.add(x);else this.classes.delete(x);return on;}};}
 querySelector(k){return this.nodes?.[k]??new Element()}
 replaceChildren(){this.children=[]}append(el){this.children.push(el)}setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this.events[k]=f}focus(){}get scrollHeight(){return this.children.length*100}
}
const ids=['damage','stage','meterFill','meter','turn','memory','confidence','keywords','language','prompt','messages','samples','send','activity','restart','reset','composer','count','message-template','modelSelect','loadModel','cancelModel','modelStatus','modelProgress','localStatus','maxCount','diagnosticToggle','diagnostics'];
const html=fs.readFileSync(__dirname+'/index.html','utf8');ids.forEach(id=>assert(html.includes('id="'+id+'"')));
const els=Object.fromEntries(ids.map(id=>[id,new Element()]));
els['message-template'].content={cloneNode(){const n=new Element();n.nodes=Object.fromEntries(['article','.message-icon','.speaker','.message-info','.message-content','.copy'].map(k=>[k,new Element()]));return n}};
const examples=[0,1,2].map(()=>new Element()),i18n=[...html.matchAll(/data-i="([^"]+)"/g)].map(m=>{const e=new Element();e.dataset.i=m[1];return e});
const doc={documentElement:{},querySelectorAll:q=>q==='[data-i]'?i18n:examples,getElementById:k=>els[k],createElement:()=>new Element()};
let storage={};const localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v};
const navigator={language:'ja-JP',clipboard:{writeText:async()=>{}}};
const ctx={document:doc,window:{CNI:E,CNILocal:L,confirm:()=>true},location:{protocol:'http:'},localStorage,navigator,setTimeout:fn=>{fn();return 1},console};
const load=()=>vm.runInNewContext(fs.readFileSync(__dirname+'/app.js','utf8'),ctx);
load();
els.modelSelect.value='classic';els.modelSelect.events.change();
const event={preventDefault(){}};
assert.equal(els.damage.textContent,'05');assert.equal(els.messages.children.length,1);
els.prompt.value='人工知能と人間の創造性について'.repeat(30);els.composer.events.submit(event);assert.equal(els.turn.textContent,'01');assert.equal(els.messages.children.length,3);assert(Number(els.damage.textContent)>5);
load();assert.equal(els.turn.textContent,'01');assert.equal(els.messages.children.length,3);
els.restart.events.click();assert.equal(els.messages.children.length,1);assert.equal(els.turn.textContent,'01');
els.language.events.click();assert.equal(doc.documentElement.lang,'en');examples[1].events.click();assert.equal(els.turn.textContent,'02');assert.equal(els.messages.children.length,3);
els.reset.events.click();assert.equal(els.turn.textContent,'00');assert.equal(els.damage.textContent,'05');assert.equal(els.messages.children.length,1);
console.log('PASS mocked DOM events: submit, rendering, reload state, new conversation, language, example, factory reset.');
