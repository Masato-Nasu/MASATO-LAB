const scope = self.registration.scope;
const prefix = 'omikuji-' + new URL(scope).pathname + '-';
const cacheName = prefix + '20261210-csp-1';
const assets = ["./art/coin.webp","./art/offering.webp","./art/rack.webp","./barrel-art/cabinet-focus.webp","./barrel-art/slip.webp","./barrel-art/tube.webp","./barrel.css","./barrel.js","./data-art/glyphs.js","./data.js","./drawer-art/cabinet.webp","./drawer-art/recess.webp","./drawer-art/shelves.webp","./drawers.css","./drawers.js","./icon-192.png","./icon-512.png","./icon.svg","./install.js","./main.js","./manifest.webmanifest","./offer.js","./paper-art/OFL.txt","./paper-art/desk.webp","./paper-art/small-type.js","./paper-art/washi.js","./paper.css","./paper.js","./style.css","./tie.css","./tie.js"];
const shell = new URL('./', scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const response = await fetch(shell, {cache: 'reload'});
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('The app page is unavailable');
    }
    // A manual-redirect navigation cannot use a cached redirected response.
    // Construct a standalone offline document from the final response body.
    await cache.put(shell, new Response(await response.text(), {
      headers: {'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': response.headers.get('Content-Security-Policy') || "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
        'Referrer-Policy': 'no-referrer',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'}
    }));
    await cache.addAll(assets.map(path => new Request(new URL(path, scope), {cache: 'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization') || !request.url.startsWith(scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const live = await fetch(request);
        if (live.status < 500) return live;
        return await caches.match(shell, {cacheName}) || live;
      } catch (error) {
        const offline = await caches.match(shell, {cacheName});
        if (offline) return offline;
        throw error;
      }
    })());
  } else {
    event.respondWith(caches.match(request, {cacheName}).catch(() => undefined).then(hit => hit || fetch(request)));
  }
});
