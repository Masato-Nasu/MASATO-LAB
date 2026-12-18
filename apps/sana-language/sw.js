const CACHE_NAME = "sana-language-v1.4.0-alpha.10-lens-r30-lab38-1";
const scope = new URL(self.registration.scope);
const root = new URL("./", scope).href;
const lens = new URL("lens/", scope).href;
const publicFiles = [
  "lens/lens.webmanifest", "sana-numerals.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png", "icons/favicon-32.png"
].map(path => new URL(path, scope).href);
const allowed = new Set(publicFiles);
const shells = new Map([
  [scope.pathname, root],
  [new URL("index.html", scope).pathname, root],
  [new URL("lens", scope).pathname, lens],
  [new URL("lens/", scope).pathname, lens],
  [new URL("lens/index.html", scope).pathname, lens]
]);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const url of [root, lens, ...publicFiles]) {
      const response = await fetch(new Request(url, {
        cache: "reload", redirect: "error", credentials: "omit",
        referrerPolicy: "no-referrer"
      }));
      if (!response.ok || response.redirected || (response.url && response.url !== url))
        throw Error("Public app resource unavailable");
      const html = (response.headers.get("content-type") || "").includes("text/html");
      if (html !== (url === root || url === lens))
        throw Error("Unexpected app resource type");
      await cache.put(url, response);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys())
      if (key.startsWith("sana-language-") && key !== CACHE_NAME)
        await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("Authorization")) return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  if (request.mode === "navigate") {
    const shell = shells.get(url.pathname);
    if (!shell) return;
    event.respondWith((async () => {
      try {
        return await fetch(request, { cache: "no-store" });
      } catch {
        if (url.pathname === new URL("lens", scope).pathname)
          return Response.redirect(lens + url.search, 302);
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(shell)) || Response.error();
      }
    })());
    return;
  }
  if (!allowed.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(url.href)) || fetch(request);
  })());
});
