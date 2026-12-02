const cache='sequence-microscope-1.0.0';
const assets=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./worker.mjs','./constants.mjs','./labels.mjs','./icon.svg','./icon192.png','./icon512.png','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sequence-microscope-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).href.startsWith(self.registration.scope))e.respondWith(caches.open(cache).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))});
