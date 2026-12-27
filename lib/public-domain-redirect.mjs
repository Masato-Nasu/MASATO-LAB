// Only public catalogue navigation is moved. Stateful apps, APIs, and
// authenticated sessions must keep their original origin.
const oldOrigin = 'https://masato-lab.pages.dev';
const publicPages = new Set([
  '/', '/index.html', '/tools', '/tools.html', '/tools-other', '/tools-other.html',
  '/portfolio', '/portfolio.html', '/memory', '/memory.html', '/about', '/about.html'
]);
const tracking = /^(?:utm_[a-z0-9_]+|ref|source|fbclid|gclid|twclid)$/i;
const detail = /^\/(tools|memory|portfolio)\/[\p{L}\p{N}_-]+\/?$/u;
export function publicDomainRedirect(request, section = 'catalogue') {
  const url = new URL(request.url);
  if (url.origin !== oldOrigin || !['GET','HEAD'].includes(request.method)) return null;
  const dest = request.headers.get('sec-fetch-dest');
  if (dest && dest !== 'document' && dest !== 'empty') return null;
  if (/(?:^|;\s*)(?:__Host-masato-room|CF_Authorization)=/i.test(request.headers.get('cookie') || '') ||
      request.headers.has('cf-access-jwt-assertion') || request.headers.has('authorization')) return null;
  const publicArtwork = section === 'catalogue' && /^\/apps\/unnecessary-being(?:\/|\/index\.html)?$/.test(url.pathname) &&
    url.searchParams.getAll('work').length === 1 && /^(?!000000)\d{6}$/.test(url.searchParams.get('work'));
  for (const key of url.searchParams.keys()) if (!tracking.test(key) && !(publicArtwork && key === 'work')) return null;
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return null; }
  const normalized = path.replace(/\/$/, '') || '/';
  if (section === 'catalogue') {
    if ((!publicArtwork && !publicPages.has(normalized)) || url.pathname.includes('%')) return null;
  } else {
    if (!detail.test(path) || !path.startsWith('/' + section + '/')) return null;
    // These historical URLs may also serve actual applications.
    if (section === 'tools' && ['/tools/hole','/tools/dub-riddim','/tools/pure-zeta'].includes(normalized)) return null;
  }
  url.hostname = 'masato-lab.com';
  return new Response(null, {status:302, headers:{
    location:url.href, 'cache-control':'no-store', 'referrer-policy':'no-referrer'
  }});
}
