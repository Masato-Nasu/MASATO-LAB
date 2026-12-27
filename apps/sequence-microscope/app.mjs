import {dict} from './labels.mjs';
import {kinds,modes,mask} from './engine.mjs';
const $=id=>document.getElementById(id),el=t=>document.createElement(t),both=['a','b'];
let lang=navigator.language.startsWith('ja')?0:1;
const t=k=>dict[k]?.[lang]??k;
const defaults={v:1,a:'prime',b:'control',mode:'ulam',n:4096,angle:90,lag:1,mod:64,start:27,eps:0,seed:271828,list:'1, 1, 2, 3, 5, 8',formula:'sin(n^2)',zoom:1,dx:0,dy:0,yaw:0.55,pitch:0.35,progress:1000};
const ranges={n:[1,32768],mod:[2,1024],start:[1,100000000],lag:[1,1024],eps:[0,1e8],angle:[0.01,360],seed:[0,4294967295],zoom:[0.05,100],dx:[-1000,1000],dy:[-1000,1000],yaw:[-1e9,1e9],pitch:[-1e9,1e9],progress:[0,1000]};
function validated(o){
 if(!o||o.v!==1||!kinds.includes(o.a)||!['control','shuffle',...kinds].includes(o.b)||!modes.includes(o.mode))throw Error(t('bad'));
 let a={...defaults};for(let k of ['a','b','mode','list','formula','bytesa','bytesb'])if(k in o){if(typeof o[k]!=='string'||o[k].length>1500000)throw Error(t('bad'));a[k]=o[k]}
 for(let [k,[min,max]] of Object.entries(ranges)){let v=o[k]??a[k];if(!Number.isFinite(v)||v<min||v>max)throw Error(t('bad'));a[k]=v}
 for(let k of ['n','seed','mod','start','lag'])if(!Number.isInteger(a[k]))throw Error(t('bad'));return a}
let s={...defaults},initialError=false;
try{if(location.hash.startsWith('#v1='))s=validated(JSON.parse(decodeURIComponent(location.hash.slice(4))))}catch{initialError=true}
let pan3=false;
let result=null,worker,playing=false,frame=0,bounds=[],space,view=[],toastTimer;
function toast(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3500)}
function title(k){return t(k==='control'?(mask(s.a)?'matched':'uniform'):k)}
function options(id,keys){$(id).replaceChildren(...keys.map(k=>new Option(title(k),k)));$(id).value=s[id]}
for(let key of ['mod','angle','lag','eps','start','seed']){
 let label=el('label'),input=el('input');label.htmlFor=input.id=key;label.dataset.t=key==='mod'?'modulus':key;input.type='number';[input.min,input.max]=ranges[key];input.step=['angle','eps'].includes(key)?'any':'1';$('paramFields').append(label,input)}
for(let letter of ['A','B']){
 let div=el('div');div.className='pane';div.innerHTML='<div class="panehead"><code>'+letter+'</code><span></span></div><canvas></canvas><div class="panefoot"><span></span><span></span></div>';$('fields').append(div);view.push(div)}
function sync(){$('dragMode').hidden=s.mode!=='walk3';$('dragMode').textContent=pan3?(lang?'Pan':'移動'):(lang?'Rotate':'回転');document.documentElement.lang=lang?'en':'ja';$('language').textContent=lang?'日本語':'EN';
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=t(x.dataset.t));options('a',kinds);options('b',['control','shuffle',...kinds]);options('mode',modes);
 for(let k of ['n','mod','angle','lag','eps','start','seed','formula','list'])$(k).value=s[k];
 $('nout').value=s.n.toLocaleString();$('timeline').value=s.progress;$('animate').textContent=t(playing?'pause':'play');
 $('zoom').value=s.zoom.toFixed(1)+'×';view.forEach((p,i)=>{p.querySelector('.panehead span').textContent=title(s[both[i]]);p.querySelector('canvas').setAttribute('aria-label',title(s[both[i]])+' · '+t(s.mode))})}
function stop(){playing=false;cancelAnimationFrame(frame);$('animate').textContent=t('play')}
function sampleBytes(side){
 if(s[side]!=='crypto'){delete s['bytes'+side];return}
 let key='bytes'+side,old=s[key]||'';if(!/^[0-9a-f]*$/i.test(old)||old.length%2)throw Error(t('bad'));
 if(old.length<s.n*2){let a=crypto.getRandomValues(new Uint8Array(s.n-old.length/2));s[key]=old+Array.from(a,v=>v.toString(16).padStart(2,'0')).join('')}}
function calc(){stop();sync();worker?.terminate();result=null;$('stats').replaceChildren();draw();$('status').textContent=t('busy');
 try{both.forEach(sampleBytes);worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
 worker.onmessage=({data})=>{if(data.error){fail(data.error);return}result=data.result;prepare();draw();stats();$('status').textContent=t('ready')};
 worker.onerror=e=>fail(e.message);worker.postMessage(s)}catch(e){fail(e.message)}}
function fail(msg){result=null;$('status').textContent=t('error');toast(msg);draw()}
function extents(sets){let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(let pts of sets)for(let [x,y] of pts){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}return minX===Infinity?[0,1,0,1]:[minX,maxX,minY,maxY]}
function square(box){let [l,r,b,u]=box,d=Math.max(r-l,u-b)||1;return [(l+r-d)/2,(u+b-d)/2,d]}
function project(p){if(s.mode!=='walk3')return p;let [x,y,z]=p,cy=Math.cos(s.yaw),sy=Math.sin(s.yaw),cp=Math.cos(s.pitch),sp=Math.sin(s.pitch);return [x*cy+z*sy,y*cp+(x*sy-z*cy)*sp]}
function prepare(){space=square(extents(result.map(d=>d.pt)));prepareCamera()}
function prepareCamera(){bounds=extents(result.map(d=>s.mode==='walk3'?d.pt.map(project):d.pt))}
function points(d,w,h){
 let [l,r,b,u]=bounds,fit=.84*s.zoom,isChart=['distance','acf','fft','mod','delay'].includes(s.mode);
 let sx=w*fit/(r-l||1),sy=h*fit/(u-b||1);if(!isChart)sx=sy= Math.min(w,h)*fit/(Math.max(r-l,u-b)||1);
 const cx=(l+r)/2,cy=(u+b)/2,len=Math.round(d.pt.length*s.progress/1000);
 return d.pt.slice(0,len).map(p=>{let [x,y]=project(p);return [(x-cx)*sx+w*(.5+s.dx),h*(.5+s.dy)-(y-cy)*sy,p[3]??1]})}
const connected=()=>['walk','walk3','turn','distance','fft','acf'].includes(s.mode);
function geometry(d,w,h){
 let p=points(d,w,h),size=Math.max(1.15,Math.min(3.6,Math.min(w,h)*.48/Math.sqrt(Math.max(1,d.a.length))))*Math.sqrt(s.zoom);
 return {p,size}}
function render(ctx,d,w,h){
 ctx.fillStyle='#090c0a';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#1c231e';ctx.lineWidth=.65;ctx.beginPath();for(let i=1;i<8;i++){ctx.moveTo(w*i/8,0);ctx.lineTo(w*i/8,h);ctx.moveTo(0,h*i/8);ctx.lineTo(w,h*i/8)}ctx.stroke();
 ctx.strokeStyle='#69776b';ctx.lineWidth=1;for(let x of [9,w-9])for(let y of [9,h-9]){ctx.beginPath();ctx.moveTo(x+(x<10?6:-6),y);ctx.lineTo(x,y);ctx.lineTo(x,y+(y<10?6:-6));ctx.stroke()}
 if(!d)return;let {p,size}=geometry(d,w,h);
 if(connected()){ctx.strokeStyle='#b0b9b1';ctx.lineWidth=.8;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
 ctx.fillStyle='#e6ede6';for(let [x,y,a] of p){ctx.globalAlpha=a;ctx.fillRect(x-size/2,y-size/2,size,size)}ctx.globalAlpha=1}
function draw(){view.forEach((pane,i)=>{let c=pane.querySelector('canvas'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;let dpr=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}let ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);render(ctx,result?.[i],w,h);
 let foot=pane.querySelector('.panefoot');foot.firstChild.textContent='N '+(result?.[i].a.length.toLocaleString()??'—');foot.lastChild.textContent=(result?Math.round(result[i].pt.length*s.progress/1000).toLocaleString():'—')+' '+t('point')});$('zoom').value=s.zoom.toFixed(1)+'×';$('timeline').value=s.progress}
function spatial(d){let [l,b,len]=space,logs=[],variance=null;for(let k of [4,8,16,32]){let counts=new Uint32Array(k*k),bin=(v,min)=>Math.max(0,Math.min(k-1,Math.floor((v-min)/len*k)));for(let [x,y] of d.pt)counts[bin(y,b)*k+bin(x,l)]++;let occ=counts.reduce((v,x)=>v+(x>0),0);logs.push(Math.log2(occ));if(k===8&&d.pt.length){let mean=d.pt.length/64;variance=counts.reduce((v,x)=>v+(x-mean)**2,0)/64/mean}}
 let angleSum=d.direction.reduce((v,x)=>v+x,0);
 return [angleSum?Math.max(...d.direction)/angleSum:null,variance,d.pt.length>=2?logs.reduce((v,y,i)=>v+(i-1.5)*y,0)/5:null]}
function stats(){if(!result)return;let metrics=el('div');metrics.className='metrics';let values=result.map(d=>[d.entropy,d.acf,d.peak,...spatial(d)]);
 ['entropy','correlation','peak','bias','cluster','dimension'].forEach((k,j)=>{let box=el('div');box.className='metric';box.textContent=t(k);let nums=el('div');nums.className='readout';both.forEach((key,i)=>{let span=el('span'),sup=el('sup');sup.textContent=key.toUpperCase();span.append(sup,Number.isFinite(values[i][j])?values[i][j].toFixed(j===2?4:3):'—');nums.append(span)});box.append(nums);metrics.append(box)});$('stats').replaceChildren(metrics)}
function zoom(f){s.zoom=Math.max(.05,Math.min(100,s.zoom*f));draw()}
view.forEach(pane=>{let c=pane.querySelector('canvas'),last;c.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002))};c.onpointerdown=e=>{last=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=()=>last=null;c.onpointermove=e=>{if(!last||!result)return;let dx=e.clientX-last[0],dy=e.clientY-last[1];last=[e.clientX,e.clientY];if(s.mode==='walk3'&&!pan3&&!e.shiftKey){s.yaw+=dx*.01;s.pitch+=dy*.01;prepareCamera()}else{s.dx+=dx/c.clientWidth;s.dy+=dy/c.clientHeight}draw()};new ResizeObserver(draw).observe(c)});
$('dragMode').onclick=()=>{pan3=!pan3;sync()};
$('plus').onclick=()=>zoom(1.25);$('minus').onclick=()=>zoom(.8);
function reset(){Object.assign(s,Object.fromEntries(['zoom','dx','dy','yaw','pitch','progress'].map(k=>[k,defaults[k]])))}
$('reset').onclick=()=>{stop();reset();if(result)prepareCamera();draw()};
$('timeline').oninput=e=>{stop();s.progress=+e.target.value;draw()};
$('animate').onclick=()=>{if(playing){stop();return}if(!result)return;if(s.progress>=1000)s.progress=0;playing=true;$('animate').textContent=t('pause');let start=performance.now()-s.progress*6;function tick(now){s.progress=Math.min(1000,(now-start)/6);draw();if(s.progress<1000)frame=requestAnimationFrame(tick);else stop()}frame=requestAnimationFrame(tick)};
let timer;for(let key of ['a','b','mode','n','angle','mod','lag','eps','start','seed','list','formula']){
 let input=$(key);input.addEventListener(key==='n'?'input':'change',()=>{let v=input.value;if(key in ranges){if(!input.reportValidity()||v==='')return;v=Number(v)}s[key]=v;reset();if(key==='n')$('nout').value=v.toLocaleString();if([s.a,s.b].some(x=>['list','formula','collatz','residue'].includes(x)))$('advanced').open=true;clearTimeout(timer);timer=setTimeout(calc,key==='n'?70:0)})}
$('random').onclick=()=>{let rand=m=>crypto.getRandomValues(new Uint32Array(1))[0]%m;Object.assign(s,{a:kinds[rand(17)],b:rand(2)?'control':'shuffle',mode:modes[rand(modes.length)],angle:1+rand(359),seed:rand(2**32),n:2**(8+rand(6)),mod:3+rand(125),lag:1+rand(11),start:2+rand(199)});delete s.bytesa;delete s.bytesb;reset();calc()};
function modal(k){$('dialogTitle').textContent=t(k);$('dialogBody').replaceChildren();$('dialog').showModal();return $('dialogBody')}
function button(parent,label,action){let b=el('button');b.textContent=label;b.onclick=action;parent.append(b)}
$('close').onclick=()=>$('dialog').close();$('guide').onclick=()=>modal('guide').textContent=t('guideText');$('method').onclick=()=>modal('methods').textContent=t('methodsText');
$('language').onclick=()=>{lang=1-lang;sync();draw();stats();$('status').textContent=t(result?'ready':'busy')};
const storage='sequence-microscope-v1';
$('save').onclick=()=>{if(!result)return;try{let a=JSON.parse(localStorage.getItem(storage)||'[]');a.unshift({date:new Date().toISOString(),settings:s});localStorage.setItem(storage,JSON.stringify(a));toast(t('saved'))}catch(e){toast(e.message)}};
function restore(o){s=validated(o);$('dialog').close();calc()}
$('load').onclick=()=>{let body=modal('load');try{let a=JSON.parse(localStorage.getItem(storage)||'[]');if(!a.length)body.append(t('empty'));a.forEach(v=>{let row=el('div');button(row,new Date(v.date).toLocaleString()+' · '+title(v.settings.a)+' / '+t(v.settings.mode),()=>restore(v.settings));body.append(row)})}catch(e){body.append(e.message)}if(location.hostname==='masato-lab.com'){let old=el('a');old.href='https://masato-lab.pages.dev/apps/sequence-microscope/?legacy=1';old.target='_blank';old.rel='noopener noreferrer';old.textContent=lang?'Data saved at the previous address ↗':'前の住所で保存したデータ ↗';old.style.cssText='display:block;color:inherit;margin:12px 0';body.append(old)}let file=el('input');file.type='file';file.accept='.json';let label=el('label');label.textContent=t('file');body.append(label,file);file.onchange=async()=>{try{let o=JSON.parse(await file.files[0].text());restore(o.settings||o)}catch(e){toast(e.message)}}};
$('share').onclick=async()=>{if(!result)return;let url=location.href.split('#')[0]+'#v1='+encodeURIComponent(JSON.stringify(s));try{await navigator.clipboard.writeText(url);toast(t('copied'))}catch{let box=el('textarea');box.value=url;modal('share').append(box);box.select()}};
function download(ext,data,type){let blob=data instanceof Blob?data:new Blob([data],{type}),url=URL.createObjectURL(blob),link=el('a');link.download='sequence-microscope.'+ext;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
function escapeXml(x){return x.replaceAll('&','&amp;').replaceAll('<','&lt;')}
function exportFile(ext){
 if(ext==='json')download(ext,JSON.stringify({settings:s,observations:result.map(d=>({terms:d.a,coordinates:d.pt,spectrum:d.power,directions:d.direction}))}),'application/json');
 if(ext==='csv'){let lines=['specimen,record,index,value,x,y,z,opacity'];result.forEach((d,i)=>{let id='AB'[i];d.a.forEach((v,j)=>lines.push([id,'term',j,v,'','','',''].join(',')));d.pt.forEach(([x,y,z=0,a=1],j)=>lines.push([id,'point',j,'',x,y,z,a].join(',')))});download(ext,lines.join('\n'),'text/csv')}
 if(ext==='png'){let c=el('canvas');c.width=1440;c.height=760;let ctx=c.getContext('2d');ctx.fillStyle='#151915';ctx.fillRect(0,0,1440,760);result.forEach((d,i)=>{ctx.save();ctx.translate(i*720,40);ctx.fillStyle='#e4ebe4';ctx.font='18px Helvetica, sans-serif';ctx.fillText('AB'[i]+' / '+title(s[both[i]])+' · '+t(s.mode),12,-12);ctx.beginPath();ctx.rect(0,0,720,720);ctx.clip();render(ctx,d,720,720);ctx.restore()});c.toBlob(b=>{if(b)download(ext,b,'image/png')})}
 if(ext==='svg'){let parts=['<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="760" viewBox="0 0 1440 760"><rect width="100%" height="100%" fill="#090c0a"/>'];result.forEach((d,i)=>{parts.push('<svg x="'+i*720+'" width="720" height="760"><text x="12" y="26" fill="white" font-family="sans-serif">'+escapeXml('AB'[i]+' / '+title(s[both[i]])+' · '+t(s.mode))+'</text><svg y="40" width="720" height="720">');let {p,size}=geometry(d,720,720);if(connected())parts.push('<polyline fill="none" stroke="#b0b9b1" points="'+p.map(q=>q.slice(0,2).join(',')).join(' ')+'"/>');for(let [x,y,a] of p)parts.push('<rect x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'" fill="#e6ede6" opacity="'+a+'"/>');parts.push('</svg></svg>')});parts.push('</svg>');download(ext,parts.join(''),'image/svg+xml')}
 $('dialog').close()}
$('export').onclick=()=>{if(result){let body=modal('export');for(let e of ['png','svg','csv','json'])button(body,e.toUpperCase(),()=>exportFile(e))}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
calc();if(initialError)toast(t('bad'));

