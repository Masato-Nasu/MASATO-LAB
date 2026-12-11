const CACHE='phi-code-v0.7.4-csp1';
const ASSETS=['./','./style.css?v=07','./app.mjs?v=074','./protocol.mjs?v=07','./vision.mjs?v=07','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon.svg'];
const POLICY="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const urls=ASSETS.map(p=>new URL(p,self.location).href), allowed=new Set(urls);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 for(const url of urls){
  const response=await fetch(new Request(url,{cache:'reload',credentials:'same-origin',redirect:'error'}));
  if(!response.ok||response.redirected)throw Error('App asset unavailable');
  const type=response.headers.get('content-type')||'';
  if(url===urls[0]&&(!type.includes('text/html')||response.headers.get('Content-Security-Policy')!==POLICY||!(await response.clone().text()).includes("<meta http-equiv=\"Content-Security-Policy\" content=\"connect-src 'none'\">")))throw Error('App shell or required security policy unavailable');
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
 if(r.method!=='GET'||r.headers?.has('Authorization')||!allowed.has(r.url))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  return await cache.match(r.url)||fetch(r);
 })());
});
