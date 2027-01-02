// 通信できるときは常に最新を使い、できないときだけ保存した分で遊べるようにする。
const prefix = 'fictional-firearms:' + self.registration.scope + ':'
const version = '10'
const cacheName = prefix + 'v' + version
const shell = self.registration.scope
const assets = ['./style.css', './three.min.js', './main.js', './mesh-0114.js', './mesh-hypenyx.js', './mesh-g2026.js', './ground.jpg', './ground-soft.jpg', './rack.wav', './helvetica-like.woff2', './manifest.webmanifest', './icon-192.png', './icon-512.png'].map(path => new URL(path, shell).href)
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
const allowed = new Set([shell, ...assets])

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const response = await fetch(shell, {cache: 'reload'})
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html') || response.headers.get('Content-Security-Policy') !== policy) {
      throw new Error('App shell or required security policy unavailable')
    }
    await cache.put(shell, new Response(await response.text(), {headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': policy, 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff'
    }}))
    await Promise.all(assets.map(async url => {
      const file = await fetch(url + '?v=' + version, {cache: 'reload'})
      if (!file.ok) throw new Error('Missing ' + url)
      await cache.put(url, file)
    }))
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
  const key = url.origin + url.pathname
  if (!allowed.has(key)) return
  event.respondWith((async () => {
    try { return await fetch(event.request) } catch (error) {
      const cached = await (await caches.open(cacheName)).match(key)
      if (cached) return cached
      throw error
    }
  })())
})
