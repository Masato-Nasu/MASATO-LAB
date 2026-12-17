// The language preference is shared with the existing DECIMALOOP app.
export const STORAGE_KEY='pure-zeta-language';
const valid=value=>value==='ja'||value==='en';
export function chooseLanguage(query,stored,browserLocale){
 if(valid(query))return query;
 if(valid(stored))return stored;
 return String(browserLocale||'en').toLowerCase().startsWith('ja')?'ja':'en';
}
export function initLanguage(doc=globalThis.document,win=globalThis){
 const labels=[...doc.querySelectorAll('[data-en]')].map(el=>[el,el.textContent,el.dataset.en]);
 const attributes=[];
 for(const name of ['placeholder','alt','aria-label','content']){
  for(const el of doc.querySelectorAll('[data-en-'+name+']')){
   attributes.push([el,name,el.getAttribute(name),el.getAttribute('data-en-'+name)]);
  }
 }
 const controls=[...doc.querySelectorAll('[data-language]')];
 const languageLinks=[...doc.querySelectorAll('[data-language-link]')];
 const researchLinks=[...doc.querySelectorAll('[data-research-link]')];
 let stored;
 try{stored=win.localStorage.getItem(STORAGE_KEY)}catch{}
 let current=chooseLanguage(new URLSearchParams(win.location.search).get('lang'),stored,win.navigator.language);
 const callbacks=new Set();
 const t=(ja,en)=>current==='ja'?ja:en;
 function apply(){
  doc.documentElement.lang=current;
  for(const [el,ja,en] of labels)el.textContent=t(ja,en);
  for(const [el,name,ja,en] of attributes)el.setAttribute(name,t(ja,en));
  for(const el of controls)el.setAttribute('aria-pressed',String(el.dataset.language===current));
  for(const el of languageLinks){
   const u=new URL(el.href,win.location.href);u.searchParams.set('lang',current);el.href=u.href;
  }
  for(const el of researchLinks){
   const u=new URL(el.href,win.location.href);u.hash=current==='en'?'en':'';el.href=u.href;
  }
  for(const cb of callbacks)cb(current);
 }
 function setLanguage(language){
  if(!valid(language))return;
  current=language;
  try{win.localStorage.setItem(STORAGE_KEY,language)}catch{}
  try{const u=new URL(win.location.href);u.searchParams.set('lang',language);win.history.replaceState(null,'',u)}catch{}
  apply();
 }
 for(const el of controls)el.addEventListener('click',()=>setLanguage(el.dataset.language));
 apply();
 return {t,setLanguage,get language(){return current},onChange:cb=>callbacks.add(cb)};
}
