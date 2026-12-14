const prefix = 'masato-pure-zeta-'
const cacheName = prefix + 'v10'
const base = self.registration.scope
const shell = [
  './', './app.mjs?v=10', './language.mjs', './browser-stream.mjs?v=10', './stream-container.mjs?v=10', './style.css?v=9', './container-core.mjs?v=8',
  './worker-client.mjs?v=8', './worker.mjs?v=8', './recurrence.mjs?v=8', './manifest.webmanifest?v=5',
  './icon-192.png?v=5', './icon-512.png?v=5',
].map(path => new URL(path, base).href)
const routes = new Set(shell)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shell.map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)),
  )).then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (event.request.mode === 'navigate' &&
      (url.origin + url.pathname === base || url.origin + url.pathname === base + 'index.html')) {
    event.respondWith(fetch(event.request).catch(() =>
      caches.open(cacheName).then(cache => cache.match(base))))
  } else if (routes.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(url.href)).then(
      cached => cached || fetch(event.request)))
  }
})
