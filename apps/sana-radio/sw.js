const CACHE='sana-radio-v2.4.36',VERSION='2.4.36';
const scope=self.registration.scope;
const shell=new URL('./',scope).href;
const versioned=["news.js","program.js","radio.js","pwa.js","radio.css"];
const files=['./',...versioned.map(path=>path+'?v='+VERSION),'narrator.js','sana-numerals.js','speech-numerals.js','memory.json','weather.js','dub.js','voice.js','voice-bank.js','voice-bank-slt.js','music.js','singing.js','subtitles.js','engine.js','glyphs.js','demos.json','manifest.webmanifest','icon-192.png?v=2','icon-512.png?v=2','../toto-nippo/core.mjs?v=0.4.1','../toto-nippo/store.mjs?v=0.4.1'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(files.map(path=>new Request(new URL(path,scope),{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('sana-radio-')&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);const shared=files.filter(p=>p.startsWith('../')).some(p=>new URL(p,scope).href===url.href);if(e.request.method!=='GET'||(!url.href.startsWith(scope)&&!shared))return;if(e.request.mode==='navigate'){e.respondWith((async()=>{try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)return r}catch{}return (await (await caches.open(CACHE)).match(shell))||Response.error()})());return}e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||fetch(e.request)));});
