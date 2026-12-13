'use strict';
const $=id=>document.getElementById(id);
let pages=[],toc=['contents'],keys=['cover','contents'],current='cover',single=matchMedia('(max-width:800px), (pointer:coarse) and (orientation:portrait)').matches;
let catalogReady=false,catalogLoading=false;
const src=k=>'pages/'+(typeof k==='number'?String(k).padStart(3,'0'):k)+'.svg'+(k==='cover'?'?v=20261206g':k==='contents-04'?'?v=20261212a':k==='contents-03'?'?v=20261207a':k==='title'?'?v=20261206d':typeof k==='number'&&k>=1&&k<=10?'?v=20261206h':typeof k==='number'&&k>=11&&k<=15?'?v=20261211a':typeof k==='number'&&k>=16&&k<=25?'?v=20261206f':'');
const pageLabel=k=>typeof k==='number'?String(k).padStart(3,'0'):k==='cover'?'◆':k==='contents'?'≡ 1':k==='title'?'◇':'≡ '+Number(k.slice(9));
function uiSymbol(k,w){return '<svg class="ui-glyph" viewBox="0 0 '+w+' 10" aria-hidden="true"><use href="ui.svg#'+k+'"/></svg>';}
function leaf(k,observe){if(k===null){let d=document.createElement('div');d.className='blank';d.setAttribute('aria-hidden','true');return d;}let img=document.createElement('img');img.className='leaf'+(k==='cover'?' cover':'');if(observe)observe(img);img.src=src(k);img.alt=k==='cover'?'shiuhyoro':k==='title'?'ntejikahyaro':toc.includes(k)?'jikumoro '+pageLabel(k):'jipero '+pageLabel(k);img.draggable=false;img.width=190;img.height=260;return img;}
function pair(){if(current==='cover')return ['cover'];if(single)return [current];if(toc.length>1&&toc.includes(current))return [current];if(toc.length>1&&current===1)return [null,1];if(current==='contents'||current===1)return ['contents',pages.length?1:null];let n=Number(current);if(n%2)n--;return [n,pages.some(p=>p.number===n+1)?n+1:null];}
let pageImageGeneration=0,failedPageImages=new Map(),pageRetrySequence=0;
function updatePageImageStatus(){
 $('retryPage').hidden=failedPageImages.size===0;
 $('imageStatus').textContent=failedPageImages.size?'Page image unavailable':'';
}
function appendReaderPages(container,spread){
 const generation=++pageImageGeneration;
 failedPageImages=new Map();updatePageImageStatus();
 for(const k of spread){
  container.append(leaf(k,img=>{
   img.addEventListener('error',()=>{
    if(generation!==pageImageGeneration)return;
    failedPageImages.set(k,img);updatePageImageStatus();
   });
   img.addEventListener('load',()=>{
    if(generation!==pageImageGeneration)return;
    failedPageImages.delete(k);updatePageImageStatus();
   });
  }));
 }
}
function retryPageImages(){
 if(!catalogReady||!failedPageImages.size)return;
 const pending=[...failedPageImages];
 failedPageImages.clear();updatePageImageStatus();
 $('reader').focus({preventScroll:true});
 for(const [k,img] of pending){
  const url=src(k),token=Date.now()+'-'+(++pageRetrySequence);
  img.src=url+(url.includes('?')?'&':'?')+'retry='+token;
 }
}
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
function render(){const pp=pair(),d=document.createElement('div');d.className='spread'+(pp.length===1?' single':'')+(current==='cover'?' closed':'');appendReaderPages(d,pp);$('reader').replaceChildren(d);$('jump').value=String(current);$('mode').innerHTML=uiSymbol(single?'spread':'single',single?155:130);$('mode').setAttribute('aria-label',single?'kurahimise-vami':'chiiiro jipero');$('mode').setAttribute('aria-pressed',String(single));
const a=navKeys(),index=a.indexOf(activeKey());$('previous').disabled=index<=0;$('next').disabled=index>=a.length-1;$('status').textContent=pp.filter(x=>x!==null).map(pageLabel).join(' — ');const ref=$('references');ref.replaceChildren();const rr=referencesForSpread(pp);if(rr.length){const label=document.createElement('span');label.innerHTML=uiSymbol('references',95);label.setAttribute('aria-label','ushosanro');ref.append(label);for(const target of rr){const a=document.createElement('a');a.href='#'+target.number;a.textContent=pageLabel(target.number);a.addEventListener('click',e=>{e.preventDefault();go(target.number);});ref.append(a);}}}
function activeKey(){if(single||current==='cover'||(toc.length>1&&(toc.includes(current)||current===1)))return current;if(current==='contents'||current===1)return 'contents';return current-current%2;}
function navKeys(){return single?keys:keys.filter(k=>typeof k!=='number'||k%2===0||(toc.length>1&&k===1));}
function go(k){if(!catalogReady||!keys.includes(k))return;current=k;history.replaceState(null,'','#'+k);render();}
function step(d){const a=navKeys(),n=a.indexOf(activeKey())+d;if(n>=0&&n<a.length)go(a[n]);}
$('retryPage').onclick=retryPageImages;
$('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('cover').onclick=()=>go('cover');$('contents').onclick=()=>go('contents');$('jump').onchange=()=>go(/^\d+$/.test($('jump').value)?Number($('jump').value):$('jump').value);$('mode').onclick=()=>{if(!catalogReady)return;single=!single;render();};
document.addEventListener('keydown',e=>{if(['SELECT','INPUT','BUTTON'].includes(e.target.tagName))return;if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);go(/^\d+$/.test(h)?Number(h):h);});
function setupPrint(){const nodes=[];for(const k of keys){const d=document.createElement('div');d.className='print-leaf';d.append(leaf(k));nodes.push(d);if(k===toc.at(-1)){if(toc.length%2===0){const blank=document.createElement('div');blank.className='print-leaf';nodes.push(blank);}}if(k==='cover'){const blank=document.createElement('div');blank.className='print-leaf';nodes.push(blank);const title=document.createElement('div');title.className='print-leaf';title.append(leaf('title'));nodes.push(title);}}if(pages.length%2){const blank=document.createElement('div');blank.className='print-leaf';nodes.push(blank);}$('print-volume').replaceChildren(...nodes);}
$('print').disabled=true;$('print').onclick=async()=>{await Promise.all([...$('print-volume').querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));window.print();};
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
 for(const id of ['cover','contents','previous','next','jump','mode','print'])$(id).disabled=disabled;
}
async function loadCatalog(){
 if(catalogLoading)return;
 catalogLoading=true;catalogReady=false;setCatalogControls(true);
 $('retryCatalog').hidden=true;$('status').textContent='…';$('status').removeAttribute('aria-label');$('total').textContent='—';
 try{
  const r=await fetch('catalog.json',{cache:'no-cache',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!r.ok)throw Error('Catalog unavailable');
  pages=validateCatalog(await r.json());
  toc=Array.from({length:Math.max(1,Math.ceil(pages.length/10))},(_,i)=>i===0?'contents':'contents-'+String(i+1).padStart(2,'0'));
  keys=['cover',...toc,...pages.map(p=>p.number)];
  $('jump').options.length=2;
  for(const k of toc.slice(1)){const o=document.createElement('option');o.value=k;o.textContent=pageLabel(k);$('jump').append(o);}
  for(const p of pages){const o=document.createElement('option');o.value=p.number;o.textContent=pageLabel(p.number);$('jump').append(o);}
  setupPrint();
  $('total').textContent=String(pages.length);
  const h=location.hash.slice(1),k=/^\d+$/.test(h)?Number(h):h;
  current=keys.includes(k)?k:'cover';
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
