'use strict';
const $=id=>document.getElementById(id);
let pages=[],toc=['contents'],keys=['cover','contents'],current='cover',single=matchMedia('(max-width:800px), (pointer:coarse) and (orientation:portrait)').matches;
let catalogReady=false,catalogLoading=false,volume=1;
const volumeStart=()=>volume===1?1:201;
const volumeEnd=()=>volume===1?200:400;
const coverKey=()=>volume===1?'cover':'cover-2';
const titleKey=()=>volume===1?'title':'title-2';
const volumeOf=k=>typeof k==='number'?(k>200?2:1):k==='cover-2'||k==='title-2'||(/^contents-\d+$/.test(k)&&Number(k.slice(9))>20)?2:1;
const src=k=>'pages/'+(typeof k==='number'?String(k).padStart(3,'0'):k)+'.svg'+(k==='cover'?'?v=20261206g':k==='contents-06'?'?v=20261217a':k==='contents-05'?'?v=20261214a':k==='contents-04'?'?v=20261212a':k==='contents-03'?'?v=20261207a':k==='title'?'?v=20261206d':typeof k==='number'&&k>=1&&k<=10?'?v=20261206h':typeof k==='number'&&k>=11&&k<=15?'?v=20261211a':typeof k==='number'&&k>=66&&k<=75?'?v=20261217b':typeof k==='number'&&k>=16&&k<=25?'?v=20261206f':'');
const pageLabel=k=>typeof k==='number'?String(k).padStart(3,'0'):k==='cover'||k==='cover-2'?'◆':k==='contents'?'≡ 1':k==='title'||k==='title-2'?'◇':'≡ '+Number(k.slice(9));
function uiSymbol(k,w){return '<svg class="ui-glyph" viewBox="0 0 '+w+' 10" aria-hidden="true"><use href="ui.svg#'+k+'"/></svg>';}
function leaf(k){if(k===null){let d=document.createElement('div');d.className='blank';d.setAttribute('aria-hidden','true');return d;}let img=document.createElement('img');img.className='leaf'+(k===coverKey()?' cover':'');img.src=src(k);img.alt=k===coverKey()?'shiuhyoro':k===titleKey()?'ntejikahyaro':toc.includes(k)?'jikumoro '+pageLabel(k):'jipero '+pageLabel(k);img.draggable=false;img.width=190;img.height=260;return img;}
function pair(){if(current===coverKey())return [coverKey()];if(single||toc.includes(current))return [current];if(current===volumeStart())return [null,current];let n=Number(current);if(n%2)n--;return [n,n+1<=volumeEnd()&&pages.some(p=>p.number===n+1)?n+1:null];}
let indexedPages=null,referenceIndex=null;
function buildReferenceIndex(entries){
 const byNumber=new Map(),byId=new Map(),incoming=new Map();
 for(const page of entries){
  byNumber.set(page.number,page);byId.set(page.id,page);
  for(const id of new Set(page.references)){
   if(!incoming.has(id))incoming.set(id,[]);
   incoming.get(id).push(page.id);
  }
 }
 return {byNumber,byId,incoming};
}
function referencesForSpread(spread){
 if(indexedPages!==pages){referenceIndex=buildReferenceIndex(pages);indexedPages=pages;}
 const {byNumber,byId,incoming}=referenceIndex,ids=new Set();
 for(const number of spread){
  const page=byNumber.get(number);
  if(!page)continue;
  for(const id of page.references)ids.add(id);
  for(const id of incoming.get(page.id)||[])ids.add(id);
 }
 return [...ids].map(id=>byId.get(id)).filter(page=>page&&!spread.includes(page.number));
}
function render(){const pp=pair(),d=document.createElement('div');d.className='spread'+(pp.length===1?' single':'')+(current===coverKey()?' closed':'');pp.forEach(k=>d.append(leaf(k)));$('reader').replaceChildren(d);$('jump').value=String(current);$('mode').innerHTML=uiSymbol(single?'spread':'single',single?155:130);$('mode').setAttribute('aria-label',single?'kurahimise-vami':'chiiiro jipero');$('mode').setAttribute('aria-pressed',String(single));
const a=navKeys(),index=a.indexOf(activeKey());$('previous').disabled=index<=0;$('next').disabled=index>=a.length-1;$('status').textContent=pp.filter(x=>x!==null).map(pageLabel).join(' — ');const ref=$('references');ref.replaceChildren();const rr=referencesForSpread(pp);if(rr.length){const label=document.createElement('span');label.innerHTML=uiSymbol('references',95);label.setAttribute('aria-label','ushosanro');ref.append(label);for(const target of rr){const a=document.createElement('a');a.href='#'+target.number;a.textContent=pageLabel(target.number);a.addEventListener('click',e=>{e.preventDefault();go(target.number);});ref.append(a);}}}
function activeKey(){if(single||current===coverKey()||toc.includes(current)||current===volumeStart())return current;return current-current%2;}
function navKeys(){return single?keys:keys.filter(k=>typeof k!=='number'||k%2===0||k===volumeStart());}
function configureVolume(v){
 volume=v;
 const from=volumeStart(),to=volumeEnd();
 toc=Array.from({length:Math.ceil((to-from+1)/10)},(_,i)=>{let n=(from-1)/10+i+1;return n===1?'contents':'contents-'+String(n).padStart(2,'0');});
 keys=[coverKey(),...toc,...pages.filter(p=>p.number>=from&&p.number<=to).map(p=>p.number)];
 $('volume').value=String(volume);$('volumeGlyph').setAttribute('href','ui.svg#'+(volume===1?'volume':'volume2'));
 $('jump').replaceChildren();
 for(const k of keys){const o=document.createElement('option');o.value=String(k);o.textContent=pageLabel(k);$('jump').append(o);}
 $('pdf-range').replaceChildren();
 for(const [a,b] of [[from,to],[from,from+99],[from+100,to],...Array.from({length:10},(_,i)=>[from+i*20,from+i*20+19])]){const o=document.createElement('option');o.value=a+'-'+b;o.textContent=String(a).padStart(3,'0')+'–'+String(b).padStart(3,'0');$('pdf-range').append(o);}
}
function go(k){if(!catalogReady)return;const v=volumeOf(k);if(v!==volume)configureVolume(v);if(!keys.includes(k))return;current=k;history.replaceState(null,'','#'+k);render();}
function step(d){const a=navKeys(),n=a.indexOf(activeKey())+d;if(n>=0&&n<a.length)go(a[n]);}
$('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('cover').onclick=()=>go(coverKey());$('contents').onclick=()=>go(toc[0]);$('volume').onchange=()=>go(Number($('volume').value)===1?'cover':'cover-2');$('jump').onchange=()=>go(/^\d+$/.test($('jump').value)?Number($('jump').value):$('jump').value);$('mode').onclick=()=>{if(!catalogReady)return;single=!single;render();};
document.addEventListener('keydown',e=>{if(['SELECT','INPUT','BUTTON'].includes(e.target.tagName))return;if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);go(/^\d+$/.test(h)?Number(h):h);});
function setupPrint(){const nodes=[];for(const k of keys){const d=document.createElement('div');d.className='print-leaf';d.append(leaf(k));nodes.push(d);if(k===toc.at(-1)){if(toc.length%2===0){const blank=document.createElement('div');blank.className='print-leaf';nodes.push(blank);}}if(k===coverKey()){const blank=document.createElement('div');blank.className='print-leaf';nodes.push(blank);const title=document.createElement('div');title.className='print-leaf';title.append(leaf(titleKey()));nodes.push(title);}}if((volumeEnd()-volumeStart()+1)%2){const blank=document.createElement('div');blank.className='print-leaf';nodes.push(blank);}$('print-volume').replaceChildren(...nodes);}
$('print').disabled=true;$('print').onclick=async()=>{setupPrint();$('print').disabled=true;try{await Promise.all([...$('print-volume').querySelectorAll('img')].map(i=>i.decode()));window.print();}catch{$('status').textContent='PDF / PRINT ERROR';}finally{$('print').disabled=false;$('print-volume').replaceChildren();}};
function validateCatalog(d){
 if(!d||!Array.isArray(d.pages))throw Error('Invalid catalog');
 const ids=new Set();
 for(let index=0;index<d.pages.length;index++){
  const p=d.pages[index];
  if(!p||p.number!==index+1||typeof p.id!=='string'||!p.id||ids.has(p.id)||!Array.isArray(p.references)||!p.references.every(id=>typeof id==='string'))throw Error('Invalid catalog entry');
  ids.add(p.id);
 }
 return d.pages;
}
function setCatalogControls(disabled){
 for(const id of ['cover','contents','previous','next','jump','mode','print','volume','pdf'])$(id).disabled=disabled;
}
async function loadCatalog(){
 if(catalogLoading)return;
 catalogLoading=true;catalogReady=false;setCatalogControls(true);
 $('retryCatalog').hidden=true;$('status').textContent='…';$('status').removeAttribute('aria-label');$('total').textContent='—';
 try{
  const r=await fetch('catalog.json',{cache:'no-cache',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!r.ok)throw Error('Catalog unavailable');
  pages=validateCatalog(await r.json());
  const h=location.hash.slice(1),k=/^\d+$/.test(h)?Number(h):h;
  configureVolume(volumeOf(k));
  $('total').textContent=String(pages.length);
  current=keys.includes(k)?k:coverKey();
  catalogReady=true;setCatalogControls(false);render();
 }catch{
  catalogReady=false;setCatalogControls(true);
  $('total').textContent='—';$('status').innerHTML=uiSymbol('error',85);$('status').setAttribute('aria-label','Catalogue unavailable');
  $('retryCatalog').hidden=false;
 }finally{catalogLoading=false;}
}
$('retryCatalog').onclick=loadCatalog;
loadCatalog();

// A horizontal drag turns the leaf. Vertical touch scrolling remains native.
const reader=$('reader');let gesture=null,turnTimer=null;
const motion=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches;
function clearTurn(){if(turnTimer){clearTimeout(turnTimer);turnTimer=null;}reader.classList.remove('turning');for(const p of reader.querySelectorAll('.leaf')){p.classList.remove('flip-forward','flip-back');p.style.removeProperty('--turn-angle');p.style.removeProperty('--turn-light');}gesture=null;}
function available(d){if(!catalogReady)return false;const a=navKeys(),i=a.indexOf(activeKey());return i+d>=0&&i+d<a.length;}
function dragDirection(dx){return dx<0?1:-1;}
function showFold(d,progress){if(!motion())return;const leaves=[...reader.querySelectorAll('.leaf')];if(!leaves.length)return;for(const leaf of leaves){leaf.classList.remove('flip-forward','flip-back');}const p=d===1?leaves.at(-1):leaves[0];p.classList.add(d===1?'flip-forward':'flip-back');p.style.setProperty('--turn-angle',(d===1?-1:1)*Math.min(78,progress*90)+'deg');p.style.setProperty('--turn-light',String(1-progress*.18));}
function startGesture(e){if(e.button!==0||turnTimer||gesture||e.isPrimary===false)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,active:false,cancelled:false};if(e.pointerType==='mouse'){try{reader.setPointerCapture?.(e.pointerId);}catch{}}}
function moveGesture(e){const g=gesture;if(!g||g.id!==e.pointerId||g.cancelled)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.active){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.2){g.cancelled=true;return;}if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)*1.2)return;g.active=true;reader.classList.add('turning');}const d=dragDirection(dx);if(available(d))showFold(d,Math.min(1,Math.abs(dx)/Math.max(90,reader.clientWidth*.36)));else showFold(d,0);}
function endGesture(e){const g=gesture;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;let d=0;if(!g.cancelled&&Math.abs(dx)>=Math.min(48,reader.clientWidth*.10)&&Math.abs(dx)>Math.abs(dy)*1.1)d=dragDirection(dx);else if(!g.cancelled&&!g.active&&Math.abs(dx)<8&&Math.abs(dy)<8){const bounds=reader.querySelector('.spread')?.getBoundingClientRect();if(bounds){const ratio=(e.clientX-bounds.left)/bounds.width;if(ratio>.86&&ratio<=1)d=1;else if(ratio>=0&&ratio<.14)d=-1;}}if(typeof e.pointerId==='number'){try{if(reader.hasPointerCapture?.(e.pointerId))reader.releasePointerCapture(e.pointerId);}catch{}}if(!d||!available(d)){clearTurn();return;}reader.classList.remove('turning');if(motion()&&g.active&&e.pointerType!=='touch'){showFold(d,.93);gesture=null;turnTimer=setTimeout(()=>{clearTurn();step(d);},160);}else{clearTurn();step(d);}}

// Touch is handled separately to avoid mobile browser pointer cancellation.
const touchAsPointer=t=>({button:0,pointerId:'touch-'+t.identifier,clientX:t.clientX,clientY:t.clientY,pointerType:'touch',isPrimary:true});
reader.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')startGesture(e);});
window.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')moveGesture(e);});
window.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')endGesture(e);});
window.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')clearTurn();});
reader.addEventListener('touchstart',e=>{if(e.touches.length!==1){clearTurn();return;}startGesture(touchAsPointer(e.changedTouches[0]));},{passive:true});
reader.addEventListener('touchmove',e=>{if(e.touches.length!==1){clearTurn();return;}const t=e.changedTouches[0];moveGesture(touchAsPointer(t));if(gesture?.active&&!gesture.cancelled&&e.cancelable)e.preventDefault();},{passive:false});
reader.addEventListener('touchend',e=>{const t=e.changedTouches[0];if(!t)return;const moving=gesture?.active;if(moving&&e.cancelable)e.preventDefault();endGesture(touchAsPointer(t));},{passive:false});
reader.addEventListener('touchcancel',clearTurn,{passive:true});
window.addEventListener('blur',clearTurn);


$('pdf').onclick=()=>{$('pdf-panel').hidden=!$('pdf-panel').hidden;};
let pdfJob=null;
$('pdf-start').onclick=async()=>{
 if(pdfJob)return;
 const [first,last]=$('pdf-range').value.split('-').map(Number);
 const status=$('pdf-progress');pdfJob=new AbortController();$('pdf-start').disabled=true;$('volume').disabled=true;
 try{await downloadSanaPdf(first,last,pdfJob.signal,(done,total)=>{status.textContent=done+' / '+total;});status.textContent='✓';}
 catch(e){status.textContent=e.name==='AbortError'?'—':'PDF ERROR';}
 finally{pdfJob=null;$('pdf-start').disabled=false;$('volume').disabled=false;}
};
$('pdf-cancel').onclick=()=>{if(pdfJob)pdfJob.abort();else $('pdf-panel').hidden=true;};
