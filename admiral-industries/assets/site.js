(()=>{
 const root=document.documentElement;let initial='ja';try{initial=localStorage.getItem('admiral-lang')||'ja'}catch(e){}root.dataset.language=initial==='en'?'en':'ja';root.lang=root.dataset.language;
 document.querySelector('.lang-btn')?.addEventListener('click',()=>{const next=root.dataset.language==='ja'?'en':'ja';root.dataset.language=next;root.lang=next;try{localStorage.setItem('admiral-lang',next)}catch(e){}});
 const menu=document.querySelector('.menu-btn'),nav=document.querySelector('header nav');menu?.addEventListener('click',()=>nav.classList.toggle('open'));nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
 // Prefer the exact images used in MASATO LAB TOOLS on this same site. Keep authentic repository screenshots as fallback.
 const normalize = value => String(value||'').toLowerCase().normalize('NFKC').replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf]/g,'');
 const aliases={'toto-nippo':['東都日報','東都日報 — もうひとつの今日。','THE TOTO DAILY NEWS'],'sana-search':['SANA SEARCH'],'elevator':['ELEVATOR','ETERNAL ELEVATOR','エターナルエレベーター'],'sana-radio':['SANA RADIO'],'jflatbad':['JFLATBAD'],'jiji-fighter':['JIJI FIGHTER'],'horoscope-100pct':['100% HOROSCOPE','100% 星占い'],'ippuku':['IPPUKU','一服','一服 — Digital Ritual'],'dub-siren':['DUB SIREN'],'omikuji':['OMIKUJI'],'kusudama':['KUSUDAMA','くすだま','くす玉']};
 fetch('/api/data',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(data=>{
   const tools=Array.isArray(data.tools)?data.tools:[];
   for (const [id,names] of Object.entries(aliases)){
     const entry=tools.find(t=>names.some(name=>normalize(t.title)===normalize(name)));
     if (!entry) continue;
     if (entry.image) {
       try { const u=new URL(entry.image,location.origin);if(u.protocol==='https:'){
         document.querySelectorAll('[data-tool-image="'+id+'"]').forEach(img=>{
           const fallback=img.src;img.onerror=()=>{img.onerror=null;img.src=fallback};img.src=u.href;
         });
       }} catch(e){}
     }
     // Published app URLs are verified separately in our product pages.
   }
 }).catch(()=>{});
 document.querySelectorAll('.app-launch').forEach(link=>link.addEventListener('click',()=>{
   const id=link.dataset.launch;if(!id)return;
   try{fetch('/api/admiral/launch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),keepalive:true}).catch(()=>{});}catch(e){}
 }));
 if(document.querySelector('#metric-count')){
  const txt=(ja,en)=>root.dataset.language==='en'?en:ja;const vals={'toto-nippo':100,'sana-search':100,'sana-vision':50,'sana-lens':50,'sana-radio':100,'sana-time':50,'jflatbad':100,'elevator':50,'broken-ai':50,'b-side':50};const names={'toto-nippo':txt('東都日報','THE TOTO DAILY NEWS'),'sana-search':'SANA SEARCH','sana-vision':'SANA VISION','sana-lens':'SANA LENS','sana-radio':'SANA RADIO','sana-time':'SANA TIME SERVICE',jflatbad:'JFLATBAD','elevator':txt('エターナルエレベーター','ETERNAL ELEVATOR'),'broken-ai':'BROKEN AI','b-side':'B-SIDE'};
  fetch('/api/admiral/stats',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(data=>{
    if(!data.configured)throw Error('UNCONFIGURED');const counts=data.counts||{};let total=0,rev=0,leader='',max=-1;
    Object.keys(vals).forEach(id=>{const n=Number(counts[id]||0);total+=n;rev+=n*vals[id];if(n>max){max=n;leader=id}});
    document.querySelector('#metric-count').textContent=total.toLocaleString();document.querySelector('#metric-revenue').textContent='¥'+rev.toLocaleString();document.querySelector('#metric-leader').textContent=total?names[leader]:'—';
    const note=document.querySelector('#metric-note');note.textContent=txt('公開サイトからの起動クリックを集計しています。仮想売上＝製品別起動数×社内換算額（50円または100円）。','Counts track launch clicks from this website. Simulated revenue = launches × internal values (¥50 or ¥100 per title).');
  }).catch(()=>{document.querySelector('#metric-note').textContent=txt('共有集計は現在利用できません。架空の数字は表示しません。','Shared analytics are not configured. No fabricated data is shown.');});
 }
})();