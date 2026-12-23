// アプリ本体だけを扱う。認識モデルはworker.jsが別の保存領域で管理し、アプリ更新時に再取得させない。
const PREFIX = 'sana-vision-shell-', CACHE = PREFIX + '0.3.1';
const MODEL = 'sana-vision-model-', KEEP = MODEL + 'tinyclip-45m-int8-1';
const root = new URL('./', self.registration.scope).href;
const files = ['', 'about.html', 'style.css', 'app.js', 'worker.js', 'core.js', 'image.js', 'glyphs.js', 'voice.js', 'manifest.webmanifest',
  'model/manifest.json', 'model/words.json', 'model/words.bin', 'ort/ort.wasm.min.mjs', 'ort/ort-wasm-simd-threaded.mjs',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'].map(path => root + path);
const known = new Set(files);
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(async url => {
    const response = await fetch(url, {cache: 'reload'});
    if (!response.ok) throw Error('Unavailable: ' + url);
    // Pagesは about.html を about へ転送する。転送済みの応答は画面遷移に使えないため作り直す。
    await cache.put(url, response.redirected ? new Response(await response.blob(), {headers: response.headers}) : response);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys())
    if ((key.startsWith(PREFIX) && key !== CACHE) || (key.startsWith(MODEL) && key !== KEEP)) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;
  let key = url.origin + url.pathname;
  if (key === root + 'index.html') key = root;
  if (key === root + 'about') key = root + 'about.html';
  if (!known.has(key)) return;
  event.respondWith((async () => (await (await caches.open(CACHE)).match(key)) || fetch(event.request))());
});
