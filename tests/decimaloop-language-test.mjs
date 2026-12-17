import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chooseLanguage,initLanguage,STORAGE_KEY} from '../decimaloop-challenge/language.mjs';

function element({text='',dataset={},attrs={},href=''}={}){
 const listeners=new Map();
 const properties={...attrs};
 return {textContent:text,dataset,href,disabled:false,validityMessage:'',
  setAttribute:(k,v)=>{properties[k]=v},
  getAttribute:k=>properties[k]??null,
  addEventListener:(k,fn)=>listeners.set(k,fn),
  async emit(k,event={preventDefault(){}}){return listeners.get(k)?.(event)},
  setCustomValidity(message){this.validityMessage=message},
  reportValidity(){return true},reset(){}
 };
}
function harness(){
 const title=element({text:'解読成功の報告',dataset:{en:'Report a solution'}}),
       field=element({attrs:{placeholder:'16進数64桁','data-en-placeholder':'64 hexadecimal characters'}}),
       ja=element({dataset:{language:'ja'}}),en=element({dataset:{language:'en'}}),
       app=element({href:'https://masato-lab.pages.dev/apps/pure-zeta/'}),
       report=element({href:'https://masato-lab.pages.dev/research/decimaloop/'});
 const bySelector={'[data-en]':[title],'[data-en-placeholder]':[field],'[data-language]':[ja,en],'[data-language-link]':[app],'[data-research-link]':[report]};
 const nodes=new Map();
 const doc={documentElement:{},querySelectorAll:q=>bySelector[q]||[],getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};
 const storage=new Map();
 const win={location:{href:'https://masato-lab.pages.dev/decimaloop-challenge/?lang=en',search:'?lang=en'},navigator:{language:'ja-JP'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},history:{replaceState(_a,_b,u){win.location.href=String(u);win.location.search=u.search}}};
 return {doc,win,storage,title,field,ja,en,app,report,nodes};
}

test('explicit URL language, saved preference, and browser locale have correct precedence',()=>{
 assert.equal(chooseLanguage('en','ja','ja-JP'),'en');
 assert.equal(chooseLanguage('ja','en','en-US'),'ja');
 assert.equal(chooseLanguage(null,'ja','en-US'),'ja');
 assert.equal(chooseLanguage('invalid',null,'ja-JP'),'ja');
 assert.equal(chooseLanguage(null,null,'en-US'),'en');
 assert.equal(chooseLanguage(null,null,'fr-FR'),'en');
});
test('language buttons translate content and attributes, links, URL and stored preference',async()=>{
 const h=harness();const ctl=initLanguage(h.doc,h.win);
 assert.equal(h.doc.documentElement.lang,'en');
 assert.equal(h.title.textContent,'Report a solution');
 assert.equal(h.field.getAttribute('placeholder'),'64 hexadecimal characters');
 assert.equal(h.en.getAttribute('aria-pressed'),'true');
 assert.match(h.app.href,/lang=en/);assert.match(h.report.href,/#en$/);
 let changed;ctl.onChange(lang=>changed=lang);
 await h.ja.emit('click');
 assert.equal(h.doc.documentElement.lang,'ja');
 assert.equal(h.title.textContent,'解読成功の報告');
 assert.equal(h.field.getAttribute('placeholder'),'16進数64桁');
 assert.equal(h.ja.getAttribute('aria-pressed'),'true');
 assert.equal(h.storage.get(STORAGE_KEY),'ja');
 assert.equal(changed,'ja');
 assert.match(h.win.location.href,/lang=ja/);
 assert.doesNotMatch(h.report.href,/#en/);
 await h.en.emit('click');
 assert.equal(h.doc.documentElement.lang,'en');assert.match(h.app.href,/lang=en/);
});
test('both language selections retain original form input contract and download links',async()=>{
 const html=await readFile(new URL('../decimaloop-challenge/index.html',import.meta.url),'utf8');
 assert.match(html,/data-language="ja"/);assert.match(html,/data-language="en"/);
 for(const name of ['proof','name','contact','method','publishName'])assert(html.includes('name="'+name+'"'));
 assert.match(html,/pattern="\[a-fA-F0-9\]\{64\}"/);
 for(const name of ['MENTHOL-PIPE-CHALLENGE-001.dcml','manifest.json','reference-source.zip','control.dcml','control.txt'])assert(html.includes('href="./'+name+'"'));
 assert.match(html,/data-en="Report a solution"/);assert.match(html,/data-en="Rules"/);
});
test('report counter and error message switch language without resubmitting proof',async()=>{
 const h=harness(),globals=['document','location','navigator','localStorage','history','fetch','FormData'];
 const previous=new Map(globals.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 let posts=0;
 try{
  for(const k of ['location','navigator','localStorage','history'])Object.defineProperty(globalThis,k,{configurable:true,value:h.win[k]});
  Object.defineProperty(globalThis,'document',{configurable:true,value:h.doc});
  Object.defineProperty(globalThis,'FormData',{configurable:true,value:class{get(){return 'test'}}});
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:async(url,options)=>{
   assert.equal(url,'/api/decimaloop-challenge');
   if(options.method==='POST'){posts++;assert.equal(options.referrerPolicy,'same-origin');return {ok:false,status:401,json:async()=>({ok:false})}}
   return {ok:true,json:async()=>({ok:true,count:0,more:false})};
  }});
  await import('../decimaloop-challenge/challenge.mjs');
  await new Promise(r=>setImmediate(r));
  const get=id=>h.doc.getElementById(id);
  assert.equal(get('service-state').textContent,'Reporting open');
  assert.equal(get('report-count').textContent,'0');assert.equal(get('submit').disabled,false);
  await get('report-form').emit('submit');
  assert.equal(get('submit-status').textContent,'Incorrect proof code.');
  assert.equal(posts,1);
  await h.ja.emit('click');
  assert.equal(get('service-state').textContent,'報告受付中');
  assert.equal(get('submit-status').textContent,'証明コードが一致しません。');
  assert.equal(posts,1);
  await h.en.emit('click');
  assert.equal(get('submit-status').textContent,'Incorrect proof code.');
  assert.equal(posts,1);
 }finally{
  for(const [k,d] of previous){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}
 }
});
