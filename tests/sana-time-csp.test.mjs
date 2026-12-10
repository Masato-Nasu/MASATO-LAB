import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('SANA TIME CSP prohibits inline script and CSS and outbound fetch',()=>{
 const block=read('_headers').split('\n/apps/sana-time/*\n')[1].split('\n\n')[0];
 const policy=block.match(/Content-Security-Policy: (.+)/)[1];
 const d=Object.fromEntries(policy.split(';').map(x=>x.trim().split(/\s+/)).map(([key,...values])=>[key,values]));
 for(const key of ['script-src','style-src','img-src'])assert.deepEqual(d[key],["'self'"]);
 for(const key of ['default-src','connect-src','object-src','base-uri','form-action'])assert.deepEqual(d[key],["'none'"]);
 const html=read('apps/sana-time/index.html');
 assert.doesNotMatch(html,/<style\b|\sstyle\s*=|\son(?:click|load|error)\s*=/i);
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
 assert.deepEqual(scripts.map(m=>m[1].trim()),['src="clock.js"','src="station.js"']);
 for(const m of scripts)assert.equal(m[2].trim(),'');
 assert.match(html,/href="style.css"/);
 assert.match(read('apps/sana-time/style.css'),/\.display\{/);
});
test('SANA TIME renders the original negative JST clock and retains speech controls',()=>{
 class Element{
  constructor(){this.attrs={};this.children=[];this.events={};this.classList={add(){},remove(){}}}
  append(...children){this.children.push(...children)}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,fn){this.events[k]=fn}
 }
 const els=Object.fromEntries(['#clock','#sound','#state','#status','#hint'].map(k=>[k,new Element()]));
 const spoken=[];const events={};let tick;
 const document={hidden:false,querySelector:k=>els[k],createElementNS:()=>new Element(),addEventListener:(k,fn)=>events[k]=fn};
 const synth={getVoices:()=>[],cancel(){},speak:u=>{spoken.push(u.text);u.onstart?.()}};
 const window={speechSynthesis:synth,SpeechSynthesisUtterance:class{},addEventListener:(k,fn)=>events[k]=fn};
 let now=Date.parse('2026-12-10T12:34:56+09:00');
 const ctx={document,window,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},Date:{now:()=>now},setInterval:fn=>{tick=fn}};
 runInNewContext(read('apps/sana-time/clock.js'),ctx);
 runInNewContext(read('apps/sana-time/station.js'),ctx);
 assert.equal(els['#clock'].attrs['aria-label'],'−11:25:04');
 assert.equal(els['#sound'].attrs['aria-pressed'],'true');
 assert.equal(spoken.length,1);
 assert.match(spoken[0],/11時間、25分、4秒/);
 els['#sound'].events.click();assert.equal(els['#sound'].attrs['aria-pressed'],'false');
 els['#sound'].events.click();assert.equal(spoken.length,2);
 now+=1000;tick();assert.equal(els['#clock'].attrs['aria-label'],'−11:25:03');
 events.pagehide();assert.equal(els['#sound'].attrs['aria-pressed'],'false');
});
