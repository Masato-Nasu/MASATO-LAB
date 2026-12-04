const prefix = 'masato-unnecessary-being-';
const cacheName = prefix + '4';
const root = new URL('./', self.location.href);
const files = [
  "./",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./art/000001.webp",
  "./art/000002.webp",
  "./art/000003.webp",
  "./art/000004.webp",
  "./art/000005.webp",
  "./art/000006.webp",
  "./art/000007.webp",
  "./art/000008.webp",
  "./art/000009.webp",
  "./art/000010.webp",
  "./art/000011.webp",
  "./art/000012.webp",
  "./art/000013.webp",
  "./art/000014.webp",
  "./art/000015.webp",
  "./art/000016.webp",
  "./art/000017.webp",
  "./art/000018.webp",
  "./art/000019.webp",
  "./art/000020.webp",
  "./art/000021.webp",
  "./art/000022.webp",
  "./art/000023.webp",
  "./art/000024.webp",
  "./art/000025.webp",
  "./art/000026.webp",
  "./art/000027.webp",
  "./art/000028.webp",
  "./art/000029.webp",
  "./art/000030.webp",
  "./art/000031.webp",
  "./art/000032.webp",
  "./art/000033.webp",
  "./art/000034.webp",
  "./art/000035.webp",
  "./art/000036.webp",
  "./art/000037.webp",
  "./art/000038.webp",
  "./art/000039.webp",
  "./art/000040.webp",
  "./art/000041.webp",
  "./art/000042.webp",
  "./art/000043.webp",
  "./art/000044.webp",
  "./art/000045.webp",
  "./art/000046.webp",
  "./art/000047.webp",
  "./art/000048.webp",
  "./art/000049.webp",
  "./art/000050.webp",
  "./art/000051.webp",
  "./art/000052.webp",
  "./art/000053.webp",
  "./art/000054.webp",
  "./art/000055.webp",
  "./art/000056.webp",
  "./art/000057.webp"
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  const isPage = event.request.mode === 'navigate' && (url.pathname === root.pathname || url.pathname === root.pathname + 'index.html');
  const key = isPage ? root.href : event.request;
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(key)) || fetch(event.request)));
});
