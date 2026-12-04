const prefix = 'elevator:' + self.registration.scope + ':'
const cacheName = prefix + 'photographic-v12'
const assets = [
  './', './app.js', './state.js', './world.js', './style.css', './cabins.js',
  './photo-data.js', './photo.js', './photo.css', './cabin.css', './audio.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  ...Array.from({length:100}, (_, n) => './photos/' + String(n).padStart(2, '0') + '.webp')
]
const shell = self.registration.scope
const allowed = new Set(assets.map(path => new URL(path, self.registration.scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})))
  ).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))
  )).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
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
