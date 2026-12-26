const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(6,'0');
const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
const isTranslation = v => v && ['ja','en'].every(k=>typeof v[k]==='string' && v[k].trim());
const dir = './';
const storeKey = 'tomorrow-was-today:language';
const strings = {
 ja:{archive:'目次',tagline:'現実のAIニュースから、毎日一頁ずつ生まれる小説。',year:'年',page:'頁',open:'開く',source:'着想元のニュース',prev:'前頁',next:'次頁',first:'最初の頁',last:'最新頁',loading:'頁を開いています…',failed:'頁を読み込めませんでした。通信を確認して、もう一度お試しください。',retry:'再読み込み',end:'ここまでが、現在公開されている物語です。次の頁はまだ書かれていません。',disclaimer:'実在のニュースを着想元にAIが執筆するフィクションです。登場人物・組織・出来事は架空です。',unavailable:'この頁はまだ公開されていません。',tweet:'Xでツイート',archiveError:'目次を読み込めませんでした。',loadingArchive:'目次を読み込んでいます…'},
 en:{archive:'Contents',tagline:'A novel written from real AI news, one page at a time.',year:'Year',page:'Page',open:'Open',source:'News inspiration',prev:'Prev',next:'Next',first:'First page',last:'Latest page',loading:'Opening the page…',failed:'This page could not be loaded. Check your connection and try again.',retry:'Try again',end:'This is the latest published page. The next one has not been written yet.',disclaimer:'AI-written fiction inspired by real news. The characters, organisations and events in the story are fictional.',unavailable:'This page has not been published.',tweet:'Share on X',archiveError:'Could not load the contents.',loadingArchive:'Loading contents…'}
};
let lang='ja';try{lang=localStorage.getItem(storeKey)==='en'?'en':'ja'}catch{}
let catalog=null,current=null,requested=null,loadToken=0,archiveToken=0,archiveOpen=false,yearCache=new Map(),status='loading';
function safeSourceURL(value){try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null}catch{return null}}
async function getJson(path){const res=await fetch(new URL(path,location.href),{cache:'no-store',credentials:'same-origin'});if(!res.ok||!res.headers.get('content-type')?.includes('json'))throw Error('Invalid response');return res.json()}
function validateCatalog(c){
 if(c?.version!==1||!Number.isSafeInteger(c.latest)||c.latest<1||!validDate(c.firstDate)||!validDate(c.latestDate)||c.firstDate>c.latestDate||!Array.isArray(c.years)||!c.years.length)throw Error('Invalid catalogue');
 let expected=1,prior=0;
 for(const y of c.years){if(!Number.isInteger(y.year)||y.year<1000||y.year>9999||y.year<=prior||y.first!==expected||!Number.isSafeInteger(y.last)||y.last<y.first)throw Error('Invalid year');prior=y.year;expected=y.last+1}
 if(expected!==c.latest+1||c.years[0].year!==Number(c.firstDate.slice(0,4))||prior!==Number(c.latestDate.slice(0,4)))throw Error('Invalid latest page');
 return c;
}
async function readYear(year){
 if(yearCache.has(year))return yearCache.get(year);
 const meta=catalog.years.find(x=>x.year===year);if(!meta)throw Error('Unknown year');
 const items=await getJson(`${dir}years/${year}.json`);
 if(!Array.isArray(items)||items.length!==meta.last-meta.first+1)throw Error('Invalid year index');
 let previous='';
 items.forEach((p,i)=>{if(p.number!==meta.first+i||!validDate(p.date)||!p.date.startsWith(year+'-')||p.date<=previous||!isTranslation(p.title))throw Error('Invalid page entry');previous=p.date});
 yearCache.set(year,items);return items;
}
function validatePage(p,entry){
 if(p?.number!==entry.number||p.date!==entry.date||!isTranslation(p.title)||p.title.ja!==entry.title.ja||p.title.en!==entry.title.en||!p.body||!['ja','en'].every(k=>Array.isArray(p.body[k])&&p.body[k].length&&p.body[k].every(s=>typeof s==='string'&&s.trim()))||typeof p.source?.publisher!=='string'||!validDate(p.source.published)||p.source.published>p.date||!safeSourceURL(p.source.url)||!isTranslation(p.source.title)||!isTranslation(p.source.summary))throw Error('Invalid page');
 return p;
}
function readParam(){const v=new URL(location.href).searchParams.get('page');return v===null?null:/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))?Number(v):NaN}
function writeUrl(n,mode='push'){const url=new URL(location.href);url.searchParams.set('page',pad(n));if(url.href!==location.href)history[mode==='replace'?'replaceState':'pushState']({},'',url)}
function syncNav(){
 const n=current?.number;
 $('first').disabled=!catalog||!n||n<=1||status==='loading';$('previous').disabled=$('first').disabled;
 $('next').disabled=!catalog||!n||n>=catalog.latest||status==='loading';$('latest').disabled=$('next').disabled;
 if(status==='unavailable'&&catalog){$('first').disabled=false;$('latest').disabled=false}
 $('counter').textContent=n?pad(n)+' / ∞':'— / ∞';
 $('end-note').textContent=status==='ready'&&n===catalog.latest?strings[lang].end:'';
}
function setState(next){status=next;$('paper').setAttribute('aria-busy',String(next==='loading'));$('loading').hidden=next!=='loading';$('error').hidden=!['error','unavailable'].includes(next);$('story').hidden=next!=='ready';$('source').hidden=next!=='ready';$('share-row').hidden=next!=='ready';$('error-copy').textContent=next==='unavailable'?strings[lang].unavailable:strings[lang].failed;$('retry').hidden=next==='unavailable';syncNav()}
function showPage(){
 if(!current)return;
 const p=current,s=strings[lang];
 $('folio-number').textContent='PAGE '+pad(p.number);$('date').textContent=p.date.replaceAll('-','.');$('date').dateTime=p.date;
 $('chapter-title').textContent=p.title[lang];$('paragraphs').replaceChildren(...p.body[lang].map(text=>{const el=document.createElement('p');el.textContent=text;return el}));
 $('source-link').textContent=p.source.publisher+' · '+p.source.published+' — '+p.source.title[lang];$('source-link').href=safeSourceURL(p.source.url);
 $('source-detail').textContent=p.source.summary[lang];
 const shareUrl=new URL('https://masato-lab.pages.dev/apps/tomorrow-was-today/');shareUrl.searchParams.set('page',pad(p.number));
 const intent=new URL('https://twitter.com/intent/tweet');intent.searchParams.set('text',`TOMORROW WAS TODAY — PAGE ${pad(p.number)}\n${p.date} · ${p.title[lang]}\n#AI #SF`);intent.searchParams.set('url',shareUrl.href);$('tweet').href=intent.href;$('tweet').textContent=s.tweet;
 document.title=p.title[lang]+' | TOMORROW WAS TODAY';setState('ready');
}
async function openPage(number,{mode='push',focus=false}={}){
 const token=++loadToken;requested=number;
 if(!catalog)return;
 if(!Number.isSafeInteger(number)||number<1||number>catalog.latest){current=null;$('folio-number').textContent='PAGE —';$('date').textContent='';$('date').removeAttribute('datetime');setState('unavailable');return;}
 current=null;$('folio-number').textContent='PAGE '+pad(number);$('date').textContent='';$('date').removeAttribute('datetime');setState('loading');
 try{
  const meta=catalog.years.find(x=>number>=x.first&&number<=x.last);
  const entries=await readYear(meta.year),entry=entries[number-meta.first];
  const p=validatePage(await getJson(`${dir}pages/${entry.date}.json`),entry);
  if(token!==loadToken)return;
  current=p;showPage();
  if(mode!=='none')writeUrl(number,mode);
  if(archiveOpen){$('year').value=String(meta.year);await populateArchive(meta.year,number);if(token!==loadToken)return}
  if(focus){$('chapter-title').focus({preventScroll:true});$('paper').scrollIntoView({block:'start'})}
 }catch(err){if(token===loadToken){console.error(err);current=null;setState('error')}}
}
async function start(){
 const token=++loadToken;current=null;catalog=null;yearCache.clear();setState('loading');
 try{const c=validateCatalog(await getJson(dir+'index.json'));if(token!==loadToken)return;catalog=c;
  const number=readParam()??catalog.latest;
  $('year').disabled=false;if(archiveOpen)populateYearOptions();
  await openPage(number,{mode:'replace'});
 }catch(err){if(token===loadToken){console.error(err);setState('error')}}
}
function option(value,label){const el=document.createElement('option');el.value=value;el.textContent=label;return el}
function populateYearOptions(){
 if(!catalog)return;
 const year=current?Number(current.date.slice(0,4)):catalog.years.at(-1).year;
 $('year').replaceChildren(...catalog.years.slice().reverse().map(y=>option(y.year,y.year)));$('year').value=String(year);
 populateArchive(year,current?.number);
}
async function populateArchive(year,selected){
 const token=++archiveToken;$('chapter').disabled=true;$('archive-open').disabled=true;$('archive-status').textContent=strings[lang].loadingArchive;
 try{
  const entries=await readYear(year);if(token!==archiveToken)return;
  const options=entries.slice().reverse().map(p=>option(p.number,`${pad(p.number)} · ${p.date} · ${p.title[lang]}`));
  $('chapter').replaceChildren(...options);if(entries.some(p=>p.number===selected))$('chapter').value=String(selected);
  $('chapter').disabled=false;$('archive-open').disabled=false;$('archive-status').textContent='';
 }catch(err){if(token===archiveToken)$('archive-status').textContent=strings[lang].archiveError}
}
function applyLanguage(l){
 lang=l;document.documentElement.lang=lang;try{localStorage.setItem(storeKey,l)}catch{}
 const s=strings[l];
 for(const [id,key] of Object.entries({'archive-toggle':'archive','archive-title':'archive','tagline':'tagline','year-label':'year','page-label':'page','archive-open':'open','source-label':'source','prev-label':'prev','next-label':'next','loading':'loading','retry':'retry','disclaimer':'disclaimer'}))$(id).textContent=s[key];
 for(const [id,key] of Object.entries({'first':'first','latest':'last','previous':'prev','next':'next'})){$(id).setAttribute('aria-label',s[key]);$(id).title=s[key]}
 $('ja').setAttribute('aria-pressed',String(l==='ja'));$('en').setAttribute('aria-pressed',String(l==='en'));
 if(current&&status==='ready')showPage();else setState(status);
 if(archiveOpen&&catalog)populateArchive(Number($('year').value),Number($('chapter').value));
}
$('ja').addEventListener('click',()=>applyLanguage('ja'));$('en').addEventListener('click',()=>applyLanguage('en'));
$('first').addEventListener('click',()=>openPage(1,{focus:true}));$('latest').addEventListener('click',()=>openPage(catalog.latest,{focus:true}));
$('previous').addEventListener('click',()=>openPage(current.number-1,{focus:true}));$('next').addEventListener('click',()=>openPage(current.number+1,{focus:true}));
$('retry').addEventListener('click',()=>catalog?openPage(requested,{mode:'replace'}):start());
$('archive-toggle').addEventListener('click',()=>{archiveOpen=!archiveOpen;$('archive').hidden=!archiveOpen;$('archive-toggle').setAttribute('aria-expanded',String(archiveOpen));if(archiveOpen)populateYearOptions()});
$('year').addEventListener('change',()=>populateArchive(Number($('year').value)));
$('archive-open').addEventListener('click',()=>openPage(Number($('chapter').value),{focus:true}));
window.addEventListener('popstate',()=>catalog?openPage(readParam()??catalog.latest,{mode:'none'}):start());
window.addEventListener('keydown',event=>{if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.target.closest('button,a,select,input,textarea'))return;if(event.key==='ArrowLeft'&&!$('previous').disabled){event.preventDefault();$('previous').click()}if(event.key==='ArrowRight'&&!$('next').disabled){event.preventDefault();$('next').click()}});
$('archive-open').disabled=true;$('year').disabled=true;$('chapter').disabled=true;
applyLanguage(lang);
start().then(()=>{$('year').disabled=!catalog});
