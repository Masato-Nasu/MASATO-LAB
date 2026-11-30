const prefix='omikuji-'+new URL(self.registration.scope).pathname+'-',name=prefix+'090739ff9e200b';
const files=["./art/coin.webp", "./art/offering.webp", "./art/rack.webp", "./barrel-art/cabinet-focus.webp", "./barrel-art/slip.webp", "./barrel-art/tube.webp", "./barrel.css", "./barrel.js", "./data-art/glyphs.js", "./data.js", "./drawer-art/cabinet.webp", "./drawer-art/recess.webp", "./drawer-art/shelves.webp", "./drawers.css", "./drawers.js", "./icon-192.png", "./icon-512.png", "./icon.svg", "./index.html", "./main.js", "./manifest.webmanifest", "./offer.js", "./paper-art/OFL.txt", "./paper-art/desk.webp", "./paper-art/small-type.js", "./paper-art/washi.js", "./paper.css", "./paper.js", "./style.css", "./tie.css", "./tie.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(name).then(async c=>{
 const key=e.request.mode==='navigate'?new URL('./index.html',self.registration.scope).href:e.request;
 return (await c.match(key))||fetch(e.request);
 }));
});
