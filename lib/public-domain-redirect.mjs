// Canonicalize public entry-page navigation only; never redirect API, private
// pages, assets or requests carrying unknown/share credentials. Legacy
// app data remains available at the old origin with ?legacy=1.
const oldOrigin = 'https://masato-lab.pages.dev';
const publicPages = new Set([
  '/', '/index.html', '/tools', '/tools.html', '/tools-other', '/tools-other.html',
  '/portfolio', '/portfolio.html', '/memory', '/memory.html', '/about', '/about.html'
]);
export const publicAppEntries = new Set([
  "/admiral-industries",
  "/admiral-industries/leadership",
  "/admiral-industries/news",
  "/admiral-industries/office",
  "/admiral-industries/plan",
  "/admiral-industries/products/b-side",
  "/admiral-industries/products/broken-ai",
  "/admiral-industries/products/dub-siren",
  "/admiral-industries/products/eternal-elevator",
  "/admiral-industries/products/horoscope-100pct",
  "/admiral-industries/products/hyper-haiku",
  "/admiral-industries/products/ippuku",
  "/admiral-industries/products/jflatbad",
  "/admiral-industries/products/jiji-fighter",
  "/admiral-industries/products/kusudama",
  "/admiral-industries/products/message-bottle",
  "/admiral-industries/products/omikuji",
  "/admiral-industries/products/sana-encyclopaedia",
  "/admiral-industries/products/sana-radio",
  "/admiral-industries/products/sana-search",
  "/admiral-industries/products/sana-time",
  "/admiral-industries/products/sana-vision",
  "/admiral-industries/products/toto-nippo",
  "/admiral-industries/products/unnecessary-being",
  "/admiral-industries/research/adm-012",
  "/apps/b-side",
  "/apps/broken-ai",
  "/apps/double-qr",
  "/apps/dub-racer",
  "/apps/dub-riddim",
  "/apps/elevator",
  "/apps/elevator/enter",
  "/apps/fictional-firearms",
  "/apps/fighter-jet",
  "/apps/gomoku-gaeshi",
  "/apps/grammar-studio",
  "/apps/insect-wing",
  "/apps/sanalonia",
  "/apps/lab01",
  "/apps/lab01/android",
  "/apps/mizukiri",
  "/apps/omikuji",
  "/apps/on-the-desk",
  "/apps/phi-code",
  "/apps/pure-zeta",
  "/apps/ringoo",
  "/apps/sana-encyclopaedia",
  "/apps/sana-language",
  "/apps/sana-language/lens",
  "/apps/sana-radio",
  "/apps/sana-search",
  "/apps/sana-time",
  "/apps/sana-vision",
  "/apps/sana-vision/about",
  "/apps/sequence-microscope",
  "/apps/superdeterminism",
  "/apps/tomorrow-was-today",
  "/apps/toto-nippo",
  "/apps/toto-nippo/2026-12-05-elevator",
  "/apps/toto-nippo/2026-12-05-sana-time",
  "/apps/unnecessary-being",
  "/apps/virtual-arena",
  "/apps/zeta-iteration-cipher",
  "/decimaloop-challenge",
  "/dub-riddim",
  "/dummism",
  "/pure-zeta",
  "/research/decimaloop",
  "/tools/dub-riddim",
  "/tools/hole"
]);
const tracking = /^(?:utm_[a-z0-9_]+|ref|source|fbclid|gclid|twclid|s|t)$/i;
const publicAppParam = /^(?:page|work|station|lang|q|search|view|date|edition|chapter|book|id|v|mode|seed)$/;
const detail = /^\/(tools|memory|portfolio)\/[\p{L}\p{N}_-]+\/?$/u;
export function publicDomainRedirect(request, section = 'catalogue') {
  const url = new URL(request.url);
  if (url.origin !== oldOrigin || !['GET','HEAD'].includes(request.method)) return null;
  if (url.searchParams.has('legacy')) return null;
  const dest = request.headers.get('sec-fetch-dest');
  if (dest && dest !== 'document' && dest !== 'empty') return null;
  if (request.headers.has('authorization')) return null;
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return null; }
  const normalized = path.replace(/\/$/, '') || '/';
  const entry = normalized.replace(/\/index\.html$/, '').replace(/\.html$/, '');
  const publicApp = section === 'catalogue' && !url.pathname.includes('%') && publicAppEntries.has(entry);
  // A service-worker install/fetch must be able to cache the legacy origin.
  // Keep authenticated catalogue sessions intact, but public app navigation
  // does not depend on Access or secret-room credentials.
  if (publicApp) {
    if (dest === 'empty' || request.headers.get('sec-fetch-site') === 'same-origin') return null;
  } else if (/(?:^|;\s*)(?:__Host-masato-room|CF_Authorization)=/i.test(request.headers.get('cookie') || '') ||
      request.headers.has('cf-access-jwt-assertion')) return null;
  for (const key of url.searchParams.keys()) {
    if (!tracking.test(key) && !(publicApp && publicAppParam.test(key))) return null;
    if (publicApp && url.searchParams.getAll(key).length !== 1) return null;
  }
  if (publicApp && entry === '/apps/unnecessary-being' && url.searchParams.has('work') &&
      !/^(?!000000)\d{6}$/.test(url.searchParams.get('work'))) return null;
  if (section === 'catalogue') {
    if ((!publicApp && !publicPages.has(normalized)) || url.pathname.includes('%')) return null;
  } else {
    if (!detail.test(path) || !path.startsWith('/' + section + '/')) return null;
    if (section === 'tools' && ['/tools/hole','/tools/dub-riddim','/tools/pure-zeta'].includes(normalized)) return null;
  }
  url.hostname = 'masato-lab.com';
  return new Response(null, {status:302, headers:{
    location:url.href, 'cache-control':'no-store', 'referrer-policy':'no-referrer'
  }});
}
