const BASE=new URL('./',self.location.href);
const PREFIX='toto-nippo:'+BASE.pathname+':';
const VERSION='0.4.2';
const CACHE=PREFIX+'v'+VERSION+'-security1';
const ASSETS=['./',...['style.css','core.mjs','store.mjs','jpeg.mjs','pwa.js'].map(p=>p+'?v='+VERSION),'app.js?v=0.4.2-security1','sample.json','manifest.webmanifest','icon-192.png','icon-512.png'].map(p=>new URL(p,BASE).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting()})()));
// Activate the new cache promptly, without reloading an open or generating newspaper.
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||request.headers.has('Authorization')||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
 if(request.mode==='navigate'){
  if(url.pathname!==BASE.pathname&&url.pathname!==new URL('index.html',BASE).pathname)return;
  event.respondWith((async()=>{try{const response=await fetch(request,{cache:'no-cache'});if(response.ok)return response;}catch{}const cached=await (await caches.open(CACHE)).match(BASE.href);return cached||Response.error()})());return;
 }
 if(!ASSETS.includes(url.href))return;
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(request))||fetch(request)));
});
