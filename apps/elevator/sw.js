const prefix = 'elevator:' + self.registration.scope + ':'
const cacheName = prefix + 'photographic-v2'
const assets = [
  './', './index.html', './app.js', './state.js', './world.js', './style.css', './cabins.js',
  './photo-data.js', './photo.js', './photo.css', './cabin.css', './audio.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  ...Array.from({length:24}, (_, n) => './photos/' + String(n).padStart(2, '0') + '.webp')
]
const shell = new URL('index.html', self.registration.scope).href
const allowed = new Set(assets.map(path => new URL(path, self.registration.scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})))
  ))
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
  const key = event.request.mode === 'navigate' ? shell : url.origin + url.pathname
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(key)) || fetch(event.request)))
})
