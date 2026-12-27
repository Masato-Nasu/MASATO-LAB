// Shared legacy-domain navigation guard, injected into staged app workers.
// Intercept only public entry navigation on the retired host, not assets,
// API traffic, local same-origin navigation, or explicit legacy access.
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.protocol !== 'https:' || url.hostname !== 'masato-lab.pages.dev' || url.port || request.method !== 'GET' ||
      request.mode !== 'navigate' || request.headers.has('authorization') ||
      request.headers.get('sec-fetch-site') === 'same-origin' || url.searchParams.has('legacy')) return;
  const scope = new URL(self.registration.scope);
  if (url.pathname !== scope.pathname && url.pathname !== scope.pathname + 'index.html') return;
  const publicParam = /^(?:utm_[a-z0-9_]+|ref|source|fbclid|gclid|twclid|s|t|page|work|station|lang|q|search|view|date|edition|chapter|book|id|v|mode|seed)$/i;
  for (const key of url.searchParams.keys()) if (!publicParam.test(key) || url.searchParams.getAll(key).length !== 1) return;
  if (url.pathname.includes('/unnecessary-being/') && url.searchParams.has('work') && !/^(?!000000)\d{6}$/.test(url.searchParams.get('work'))) return;
  event.stopImmediatePropagation();
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.type === 'opaqueredirect' || response.redirected || !response.ok) return response;
      url.hostname = 'masato-lab.com';
      return Response.redirect(url.href, 302);
    } catch {
      return (await caches.match(request, {ignoreSearch:true})) ||
        (await caches.match(scope.href, {ignoreSearch:true})) ||
        (await caches.match(new URL('index.html',scope).href,{ignoreSearch:true})) || Response.error();
    }
  })());
});
