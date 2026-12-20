import {newspaperJpeg} from './jpeg.mjs?v=0.4.7';
import {fields,validDate,cleanIssue,duplicateReason,chooseTopics,generateContent,bundle,parseBundle,sharedReport,valleyReport,worldAds,servicePages} from './core.mjs?v=0.4.7';
import {openStore,allIssues,addIssues} from './store.mjs?v=0.4.7';
const $=id=>document.getElementById(id),text=(id,s)=>$(id).textContent=s;
const localToday=()=>new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateUTC=s=>new Date(s+'T12:00:00Z');
function yearShift(s,n){const d=dateUTC(s),m=d.getUTCMonth();d.setUTCFullYear(d.getUTCFullYear()+n);if(d.getUTCMonth()!==m)d.setUTCDate(0);return d.toISOString().slice(0,10)}
let today=localToday(),min,max,selected=today,current=null,db=null,issues=[],busy=false,key='',autoDaily=true,controller=null,sample=null;
function range(){min=yearShift(today,-50);max=yearShift(today,50);$('date').min=min;$('date').max=max;text('range',`${min.replaceAll('-','.')} — ${max.replaceAll('-','.')}`)}range();
/* BYOK_SESSION_START */
function byokSession(name){
  return {
    read(){
      let current='',legacy='';
      try{current=sessionStorage.getItem(name)||'';}catch{}
      try{legacy=localStorage.getItem(name)||'';localStorage.removeItem(name);}catch{}
      // Prior explicit persistent-save preference becomes tab-only on migration.
      if(!current&&legacy){
        current=legacy;
        try{sessionStorage.setItem(name,current);}catch{}
      }
      return current;
    },
    has(){try{return !!sessionStorage.getItem(name);}catch{return false;}},
    write(value,remember){
      // Always remove the previous persistent copy, even if tab storage fails.
      let failure;
      try{localStorage.removeItem(name);}catch(e){failure=e;}
      try{
        if(value&&remember)sessionStorage.setItem(name,value);
        else sessionStorage.removeItem(name);
      }catch(e){failure??=e;}
      if(failure)throw failure;
    }
  };
}
/* BYOK_SESSION_END */
const keyStorage=byokSession('toto-api-key');key=keyStorage.read();
try{autoDaily=localStorage.getItem('toto-auto-daily')!=='false'}catch{}
function setStatus(s){text('status',s)}
function savedFor(s){return [...issues].filter(i=>i.date===s).sort((a,b)=>a.createdAt.localeCompare(b.createdAt))[0]}
function heading(s){const d=dateUTC(s);return `${d.getUTCFullYear()}年${d.getUTCMonth()+1}月${d.getUTCDate()}日（${'日月火水木金土'[d.getUTCDay()]}曜日）`}
let valleyDataPromise;
function valleyEntries(){return valleyDataPromise||(valleyDataPromise=fetch('/apps/sana-radio/valley.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>Array.isArray(d?.entries)?d.entries:[]).catch(()=>{valleyDataPromise=null;return []}))}
async function renderSharedReport(date){
 document.getElementById('sharedReport')?.remove();
 let report=sharedReport(date);
 if(!report){report=valleyReport(date,await valleyEntries());if(!report||selected!==date)return;document.getElementById('sharedReport')?.remove()}
 const section=document.createElement('section');section.id='sharedReport';section.style.cssText='border-top:1px solid var(--line);margin-top:24px;padding-top:14px';
 const add=(tag,value,cls)=>{const node=document.createElement(tag);if(cls)node.className=cls;node.textContent=value;section.append(node);return node};
 add('div',report.valley?'谷の便り｜共通報道':'社会・交通｜共通報道','section-label');add('h3',report.title);add('p',report.deck).style.fontWeight='bold';
 for(const paragraph of report.paragraphs)add('p',paragraph);
 const link=add('a',report.valley?'百科事典で読む ↗':'記事資料・製品情報 ↗');link.href=report.url;link.style.cssText='color:inherit;font-size:12px;text-underline-offset:3px';if(!report.valley){const patent=add('a','無用発明庁 JFLATBAD｜特開無2026-008012 ↗');patent.href='https://jflatbad.pages.dev/publication/adm-012';patent.style.cssText='display:block;color:inherit;font-size:12px;text-underline-offset:3px'}$('leadBody').after(section);
}
function renderWorldAds(date){document.getElementById('worldAds')?.remove();const ads=worldAds(date);if(!ads.length)return;const strip=document.createElement('section');strip.id='worldAds';strip.className='world-ads';strip.setAttribute('aria-label','広告');for(const ad of ads){const article=document.createElement('article');for(const [tag,value] of [['div','広告'],['h3',ad.title],['p',ad.body]]){const node=document.createElement(tag);node.textContent=value;if(tag==='div')node.className='ad-label';article.append(node)}const link=document.createElement('a');link.href=new URL(ad.url,location.origin).href;link.textContent=ad.company+' ↗';article.append(link);strip.append(article)}$('paper').querySelector('.classified').before(strip);}
function renderServicePages(issue){
 $('servicePages')?.remove();const data=servicePages(issue),section=document.createElement('section');section.id='servicePages';section.className='service-pages';
 const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n};
 const group=(name,cls='')=>{const a=el('article',null,'service-box '+cls);a.append(el('h3',name));section.append(a);return a};
 const table=(a,headers,rows)=>{const t=el('table');if(headers){const head=el('thead'),r=el('tr');headers.forEach(v=>r.append(el('th',v)));head.append(r);t.append(head)}const body=el('tbody');rows.forEach(row=>{const r=el('tr');row.forEach(v=>r.append(el('td',v)));body.append(r)});t.append(body);a.append(t)};
 const link=(a,label,href)=>{const n=el('a',label);n.href=href;a.append(n)};
 const tv=group('テレビ番組表｜SANA TV');table(tv,null,data.tv);
 const radio=group('ラジオ番組表｜SANA RADIO');table(radio,null,data.radio);
 for(const [i,row] of [...radio.querySelectorAll('tbody tr')].entries()){
 const cell=row.lastElementChild,a=el('a',data.radio[i][1]);a.style.cssText='font-size:inherit;display:inline;margin:0';
 a.href='/apps/sana-radio/?'+new URLSearchParams({date:issue.date,slot:data.radio[i][0],issue:issue.id});cell.replaceChildren(a);
 }
 link(radio,'現在の放送を聴く ↗','/apps/sana-radio/?live=1');
 const letter=group('はがき通信','letter-box');letter.append(el('p',data.letter));
 const stock=group('東都株式市況');table(stock,['銘柄','終値','前日比'],data.markets);
 const sport=group('大相撲 星取表｜十五日間成績','sports-box');table(sport,['力士',...Array.from({length:15},(_,i)=>String(i+1)),'成績'],data.wrestlers);
 const fishing=group('釣り速報');table(fishing,['釣場','魚種','尾数','状況'],data.waters);fishing.append(el('p',data.fishing));
 const ads=group('求人・不動産・尋ね物','small-ads');ads.append(el('p',data.ads));
 $('paper').querySelector('.paper-bottom').before(section);
}
function view(issue,isSample=false){current=issue;selected=issue.date;$('date').value=selected;$('paper').hidden=false;$('empty').hidden=true;for(const k of fields){if(k==='leadBody'){$('leadBody').replaceChildren(...issue.content[k].map(t=>{const p=document.createElement('p');p.textContent=t;return p}))}else if(k==='category')text('leadCategory',issue.content[k]);else text(k,issue.content[k])}renderSharedReport(selected);renderWorldAds(selected);renderServicePages(issue);text('issueDate',heading(selected));text('issueNumber',isSample?'見本号（AI通信なし）':issues.some(i=>i.id===issue.id)?'この端末に保存済み':'未保存 — ファイルを書き出してください');text('caption','東都市の街並み（共通イメージイラスト）');text('weatherIcon',issue.content.weatherName.includes('雨')?'☂':issue.content.weatherName.includes('曇')?'☁':'☀');document.title=`東都日報｜${selected} 朝刊`;$('prev').disabled=selected<=min;$('next').disabled=selected>=max;exportButtons(false)}
// There is deliberately no date-to-content lookup table or automatic sample substitution.
function exportButtons(disabled){['exportJson','share','print','jpegSave','jpegShare'].forEach(id=>$(id).disabled=disabled)}
function selectDay(s){if(busy)return;if(!validDate(s)||s<min||s>max){setStatus('前後50年の範囲内で日付を指定してください。');return}selected=s;$('date').value=s;setStatus('');const found=savedFor(s);if(found){view(found);return}current=null;$('paper').hidden=true;$('empty').hidden=false;text('emptyTitle',heading(s)+' の朝刊');text('emptyMessage',key?'この日の朝刊は、まだ発行されていません。あなたの編集部で新しい一面を作りましょう。':'APIキーを設定すると、この日の朝刊を発行できます。新聞ファイルを読み込むだけなら、キーは不要です。');text('generate',key?'この日の朝刊を発行する':'APIキーを設定して発行');$('generate').disabled=!db;exportButtons(true);$('prev').disabled=s<=min;$('next').disabled=s>=max;document.title='東都日報 — '+s}
function renderSaved(){$('savedSection').hidden=!issues.length;text('savedCount',`全${issues.length}号`);$('saved').replaceChildren(...[...issues].sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt)).map(i=>{const b=document.createElement('button');b.textContent=`${i.date}　${i.content.headline}`;b.onclick=()=>{if(!busy){view(i);setStatus('')}};return b}))}
function setBusy(value){busy=value;$('updateApp').disabled=value;$('cancelGenerate').hidden=!value;for(const id of ['prev','next','date','random','today','generate','importBtn','demoBtn','settings'])$(id).disabled=value;document.querySelector('#dateform button[type=submit]').disabled=value;$('paper').setAttribute('aria-busy',String(value));if(!value){$('prev').disabled=selected<=min;$('next').disabled=selected>=max;$('generate').disabled=!db}}
function openSettings(){$('apiKey').value=key;$('rememberKey').checked=keyStorage.has();$('autoDaily').checked=autoDaily;text('keyStatus','');$('keyDialog').showModal()}
async function issueDay(s){if(busy||!db)return;if(!key){openSettings();return}setBusy(true);controller=new AbortController();const generation=controller,signal=generation.signal;const check=()=>{if(signal.aborted)throw new DOMException('Aborted','AbortError')};const work=async()=>{check();issues=await allIssues(db);check();const existing=savedFor(s);if(existing){view(existing);renderSaved();setStatus('保存済みの朝刊を開きました。追加の生成料金はありません。');return}if(!navigator.onLine){setStatus('オフラインです。保存した朝刊は読めます。新しい新聞の発行にはインターネット接続が必要です。');return}const selection=chooseTopics(issues),requestKey=key;let repair='';for(let attempt=0;attempt<2;attempt++){if(signal.aborted)throw new DOMException('Aborted','AbortError');setStatus(attempt?'似た記事が見つかったため、別の題材で書き直しています（2回目・最終）。':'ただいま取材・印刷中……\n'+s+' の朝刊を発行しています。');const timeout=setTimeout(()=>generation.abort(),150000);let content;try{content=await generateContent({key:requestKey,date:s,issues,selection,repair,signal})}finally{clearTimeout(timeout)}if(signal.aborted)throw new DOMException('Aborted','AbortError');issues=await allIssues(db);check();const generatedElsewhere=savedFor(s);if(generatedElsewhere){view(generatedElsewhere);renderSaved();setStatus('別のタブで発行された号を開きました。');return}repair=duplicateReason(content,issues);if(content.category!==selection[0])repair='指定した一面分野と異なる';if(selection[0]!=='宇宙・天文'&&/(第二の月|双月|月面|月見|衛星)/.test(content.headline+content.leadBody.join('')))repair='月の題材を避ける';if(repair)continue;const issue={format:'toto-nippo',version:2,id:crypto.randomUUID(),date:s,createdAt:new Date().toISOString(),content};check();try{await addIssues(db,[issue]);issues.push(issue);renderSaved();view(issue);setStatus('朝刊が届きました。この端末に保存しました。')}catch(e){view(issue);setStatus(e.message)}return}throw Error('保存済みの記事に似た内容が残ったため、発行を止めました。自動ではこれ以上課金しません。再試行すると追加料金がかかります。')};try{if(navigator.locks)await navigator.locks.request('toto-generate',{signal},work);else await work()}catch(e){setStatus(e.name==='AbortError'?'生成を中止しました、または時間切れです。送信済みの処理にはAPI料金が発生する場合があります。':e instanceof TypeError?'通信できませんでした。接続状態をご確認ください。':e.message)}finally{controller=null;setBusy(false)}}
$('dateform').onsubmit=e=>{e.preventDefault();selectDay($('date').value)};
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{const d=dateUTC(selected);d.setUTCDate(d.getUTCDate()+n);selectDay(d.toISOString().slice(0,10))};
$('today').onclick=()=>selectDay(localToday());$('random').onclick=()=>{const d=dateUTC(min);d.setUTCDate(d.getUTCDate()+Math.floor(Math.random()*(Math.round((dateUTC(max)-dateUTC(min))/86400000)+1)));selectDay(d.toISOString().slice(0,10))};$('generate').onclick=()=>issueDay(selected);$('cancelGenerate').onclick=()=>controller?.abort();$('settings').onclick=openSettings;$('closeKey').onclick=()=>$('keyDialog').close();$('about').onclick=()=>$('info').showModal();$('closeInfo').onclick=()=>$('info').close();
$('keyForm').onsubmit=async e=>{e.preventDefault();const value=$('apiKey').value.trim();if(!/^sk-[\w-]{12,}$/.test(value)){text('keyStatus','OpenAIのAPIキー（sk-で始まる文字列）を入力してください。');return}if(key!==value)controller?.abort();key=value;autoDaily=$('autoDaily').checked;let warning='';try{localStorage.setItem('toto-auto-daily',String(autoDaily));keyStorage.write(key,$('rememberKey').checked)}catch{warning='APIキーの保存はできませんでした。このページを開いている間だけ使えます。'}$('apiKey').value='';$('keyDialog').close();selectDay(selected);if(warning)setStatus(warning);if(selected===localToday()&&autoDaily&&!savedFor(selected))await issueDay(selected)};
$('forgetKey').onclick=()=>{controller?.abort();key='';$('apiKey').value='';$('rememberKey').checked=false;try{keyStorage.write('',false);text('keyStatus','APIキーを削除しました。保存済みの新聞は残っています。')}catch{text('keyStatus','メモリー上のキーは削除しました。保存データの削除にはブラウザーのサイト設定をご利用ください。')}};
$('keyDialog').addEventListener('close',()=>{$('apiKey').value=''});
function download(data,type,name){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
$('exportJson').onclick=()=>{if(current)download(JSON.stringify(cleanIssue(current),null,2),'application/json',`TOTO-${current.date}-${current.id.slice(0,8)}.json`)};
$('backup').onclick=()=>{if(issues.length)download(JSON.stringify(bundle(issues),null,2),'application/json',`TOTO-ALL-${localToday()}.json`)};
$('print').onclick=()=>window.print();
$('share').onclick=async()=>{if(!current)return;try{const cssResponse=await fetch('style.css?v=0.4.7');if(!cssResponse.ok)throw Error('紙面の書き出しに必要なデザインを読み込めませんでした。');const css=await cssResponse.text();const paper=$('paper').cloneNode(true);paper.removeAttribute('hidden');const dateLabel=paper.querySelector('#issueNumber');if(dateLabel)dateLabel.textContent='保存版・平行世界新聞';const content=JSON.stringify(cleanIssue(current)).replaceAll('<','\\u003c');const html=`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><title>東都日報 ${current.date}</title><style>${css}</style></head><body><header><div class="mast"><div class="overline">世界はおかしい。新聞は真面目。</div><h1>東都日報</h1></div></header><main>${paper.outerHTML}<footer>東都日報<p>本紙はフィクションです。このファイルだけで同じ紙面を読めます。東都日報アプリの「新聞を読み込む」から取り込めます。</p></footer></main><script type="application/json" id="toto-data">${content}</script></body></html>`;download(html,'text/html',`TOTO-${current.date}-${current.id.slice(0,8)}.html`);setStatus('新聞ファイルを書き出しました。相手にこのHTMLを送ると、同じ紙面を読めます。')}catch(e){setStatus(e.message)}};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async()=>{const file=$('importFile').files[0];$('importFile').value='';if(!file||busy)return;try{if(file.size>20*1024*1024)throw Error('ファイルが大きすぎます（20MBまで）。');let raw=await file.text();if(raw.trimStart().startsWith('<')){const doc=new DOMParser().parseFromString(raw,'text/html'),payload=doc.querySelector('script#toto-data[type="application/json"]');if(!payload)throw Error('東都日報から書き出したHTMLではありません。');raw=payload.textContent}const incoming=parseBundle(raw);if(!db)throw Error('端末の保存領域が利用できません。');issues=await allIssues(db);const known=new Set(issues.map(i=>i.date+JSON.stringify(i.content))),ids=new Set(issues.map(i=>i.id)),added=[];for(const i of incoming){const signature=i.date+JSON.stringify(i.content);if(known.has(signature))continue;if(ids.has(i.id))i.id=crypto.randomUUID();ids.add(i.id);known.add(signature);added.push(i)}if(added.length)await addIssues(db,added);issues.push(...added);renderSaved();view(added[0]||issues.find(i=>i.date===incoming[0].date&&JSON.stringify(i.content)===JSON.stringify(incoming[0].content))||incoming[0]);setStatus(added.length?`${added.length}号を読み込みました。既存の号は上書きしていません。`:'この新聞はすでに保存されています。')}catch(e){setStatus(e instanceof SyntaxError?'新聞ファイルを読み取れません。JSONまたは東都日報のHTMLを選んでください。':e.message)}};
$('demoBtn').onclick=async()=>{try{if(!sample){const r=await fetch('sample.json');if(!r.ok)throw Error('見本を読み込めませんでした。');sample=cleanIssue(await r.json())}view(sample,true);setStatus('見本号です。日付を選ぶと、ご自身の新しい新聞を発行できます。')}catch(e){setStatus(e.message)}};
async function daily(){today=localToday();range();selected=today;selectDay(today);if(autoDaily&&key&&!savedFor(today)&&db)await issueDay(today)}
async function init(){try{db=await openStore();issues=await allIssues(db);renderSaved();await daily()}catch(e){selectDay(today);setStatus(e.message)}}
// Opening or returning on a new local calendar day delivers today's issue once.
let openedDay=today;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy&&localToday()!==openedDay){openedDay=localToday();daily().catch(e=>setStatus(e.message))}});
window.addEventListener('pageshow',e=>{if(e.persisted&&!busy){openedDay=localToday();daily().catch(e=>setStatus(e.message))}});
init();

let makingJpeg=false,jpegAsset=null,jpegUrl='';
function jpegMessage(s){text('jpegMessage',s)}
async function exportJpeg(share){
 if(!current||makingJpeg)return;makingJpeg=true;const target=current;$('jpegSave').disabled=true;$('jpegShare').disabled=true;setStatus('共有用の紙面画像を作っています……');
 try{
  const blob=await newspaperJpeg(target),name=`TOTO-${target.date}.jpg`;
  const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('画像を読み込めませんでした。'));reader.readAsDataURL(blob)});
  if(jpegUrl)URL.revokeObjectURL(jpegUrl);jpegUrl=URL.createObjectURL(blob);
  jpegAsset={file:new File([blob],name,{type:'image/jpeg'}),date:target.date};
  $('jpegPreview').src=dataUrl;$('jpegDownload').href=jpegUrl;$('jpegDownload').download=name;
  let nativeAvailable=false;try{nativeAvailable=!!navigator.canShare?.({files:[jpegAsset.file]})}catch{}
  $('jpegNativeShare').hidden=!nativeAvailable;
  jpegMessage(share&&nativeAvailable?'「共有メニューを開く」を押し、Xなどの送信先を選んでください。':'「JPEGをダウンロード」を押すか、下の画像を長押しして保存してください。');
  $('jpegDialog').showModal();$('jpegDialog').scrollTop=0;setStatus('JPEGを作成しました。画像の保存画面で操作してください。');
 }catch(e){setStatus(e.message)}finally{makingJpeg=false;exportButtons(!current)}
}
$('jpegDownload').onclick=()=>jpegMessage('ダウンロードを要求しました。保存先をご確認ください。何も起きない場合は、下の画像を長押しして保存してください。');
$('jpegNativeShare').onclick=()=>{
 if(!jpegAsset)return;
 // Invoke in this fresh user gesture, without awaiting image generation first.
 try{const result=navigator.share({files:[jpegAsset.file],title:'東都日報 '+jpegAsset.date,text:'平行世界の朝刊「東都日報」 '+jpegAsset.date+'\n世界はおかしい。新聞は真面目。\n#東都日報 #架空新聞 #平行世界'});
 Promise.resolve(result).then(()=>jpegMessage('共有操作が終了しました。送信先で結果をご確認ください。')).catch(e=>jpegMessage(e.name==='AbortError'?'共有をキャンセルしました。画像はこの画面から保存できます。':'この画面では共有できませんでした。JPEGをダウンロードするか、画像を長押しして保存してください。'));
 }catch{jpegMessage('共有に対応していません。画像を長押しするか、JPEGをダウンロードしてください。')}
};
$('closeJpeg').onclick=()=>$('jpegDialog').close();
$('jpegSave').onclick=()=>exportJpeg(false);$('jpegShare').onclick=()=>exportJpeg(true);
