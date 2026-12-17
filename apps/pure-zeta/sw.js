const prefix = 'masato-pure-zeta-'
const cacheName = prefix + 'x004-r2'
const base = self.registration.scope
const shell = [
  './', './app-x004.mjs?v=2', './language.mjs?v=x004', './file-workflow.mjs?v=x004', './app-x004.mjs', './s72/worker-x004.mjs', './s72/chain-x004.mjs', './file-workflow.mjs', './language.mjs', './style.css?v=73', './mdl68-core-v2.mjs',
  './mdl68-key-v1.mjs', './mdl68-worker-v2.mjs', './mdl68-core-stream.mjs', './mdl68-stream.mjs', './mdl68-worker-stream.mjs', './manifest.webmanifest?v=87',
  './s72/core.mjs', './s72/stream.mjs', './s72/wasm-loader.mjs', './s72/wasm-data.mjs',
  './s72/backend.mjs', './s72/worker.mjs', './s72/mdl68-key-v1.mjs',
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
