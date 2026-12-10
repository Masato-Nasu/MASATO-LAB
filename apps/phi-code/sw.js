const CACHE='phi-code-v0.7.4';
const ASSETS=['./','./index.html','./style.css?v=07','./app.mjs?v=074','./protocol.mjs?v=07','./vision.mjs?v=07','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon.svg'];
const urls=ASSETS.map(p=>new URL(p,self.location).href), allowed=new Set(urls);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 for(const url of urls){
  const response=await fetch(new Request(url,{cache:'reload',credentials:'same-origin',redirect:'error'}));
  if(!response.ok||response.redirected)throw Error('App asset unavailable');
  const type=response.headers.get('content-type')||'';
  if(new URL(url).pathname.endsWith('.mjs')&&type.includes('text/html'))throw Error('Invalid module response');
  await cache.put(url,response);
 }
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('phi-code-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!allowed.has(r.url))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  return await cache.match(r.url)||fetch(r);
 })());
});
