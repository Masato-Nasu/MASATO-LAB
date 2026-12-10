const prefix = 'elevator:' + self.registration.scope + ':'
const cacheName = prefix + 'photographic-v16-csp'
const assets = [
  './app.js', './state.js', './world.js', './style.css', './cabins.js',
  './photo-data.js', './photo.js', './photo.css', './cabin.css', './audio.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  ...Array.from({length:124}, (_, n) => './photos/' + String(n).padStart(2, '0') + '.webp')
]
const shell = self.registration.scope
const policy = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; media-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
const allowed = new Set([shell, ...assets.map(path => new URL(path, self.registration.scope).href)])

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const response = await fetch(shell, {cache: 'reload'})
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html') ||
        new URL(response.url || shell).origin !== new URL(shell).origin ||
        response.headers.get('Content-Security-Policy') !== policy) {
      throw new Error('App shell or required security policy unavailable')
    }
    await cache.put(shell, new Response(await response.text(), {headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': policy,
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
    }}))
    await cache.addAll(assets.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))
  )).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.headers.has('Authorization')) return
  const url = new URL(event.request.url)
  if (!url.href.startsWith(self.registration.scope)) return
  if (!allowed.has(url.origin + url.pathname)) return
  const navigation = event.request.mode === 'navigate'
  event.respondWith((async () => {
    try {
      const cache = await caches.open(cacheName)
      const cached = await cache.match(navigation ? shell : url.origin + url.pathname)
      if (cached && !cached.redirected) return cached
    } catch { /* The online route remains available if local storage is unavailable. */ }
    return fetch(event.request)
  })())
})
