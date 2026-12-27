// Both production hostnames serve the same Pages project. Keep internal navigation
// on the current host to preserve its existing browser storage and cookies.
export function sameSitePath(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\u0000-\u0020\u007f\\]/.test(value)) return value;
  try {
    const u = new URL(value);
    if (!['https://masato-lab.pages.dev','https://masato-lab.com'].includes(u.origin) ||
        u.username || u.password || u.pathname.startsWith('//')) return value;
    return u.pathname + u.search + u.hash;
  } catch { return value; }
}
// Explicit mapping of public catalogue hosts with verified HTTPS 200 responses.
// Preserve the original URL alongside the new address; storage/PWA state is origin-specific.
const appDomains = new Map([
  ['phi-code.pages.dev', 'phi-code.masato-lab.com'],
  ['jflatbad.pages.dev', 'jflatbad.masato-lab.com'],
  ['message-bottle.1bitexist.workers.dev', 'message-bottle.masato-lab.com'],
  ['masato-mirror.pages.dev', 'mirror.masato-lab.com'],
  ['masato-jomaku.pages.dev', 'jomaku.masato-lab.com'],
  ['masato-kusudama.pages.dev', 'kusudama.masato-lab.com'],
  ['jiji-fighter.pages.dev', 'jiji-fighter.masato-lab.com'],
  ['afterlight-3kh.pages.dev', 'afterlight.masato-lab.com'],
  ['turing-rdstream-motion.pages.dev', 'turing-rdstream-motion.masato-lab.com'],
  ['masato-tsukumogami.pages.dev', 'tsukumogami.masato-lab.com'],
  ['masato-dream-analyzer.pages.dev', 'dream-analyzer.masato-lab.com'],
  ['realtime-translator.1bitexist.workers.dev', 'realtime-translator.masato-lab.com'],
  ['five-words-3d0.pages.dev', 'five-words.masato-lab.com'],
  ['time-will-tell.1bitexist.workers.dev', 'time-will-tell.masato-lab.com'],
  ['tok-tok-6uz.pages.dev', 'tok-tok.masato-lab.com'],
  ['7d-camera.pages.dev', '7d-camera.masato-lab.com'],
  ['sana-language.pages.dev', 'sana.masato-lab.com'],
  ['glyph-cypher.pages.dev', 'glyph-cypher.masato-lab.com'],
  ['6seg-script.pages.dev', '6seg-script.masato-lab.com'],
  ['kakei-bo3.pages.dev', 'kakei-bo3.masato-lab.com'],
  ['iimachigai-saishucho.pages.dev', 'iimachigai-saishucho.masato-lab.com'],
  ['year4000-o-parts.pages.dev', 'year4000-o-parts.masato-lab.com'],
  ['dem-hidden-cypher.pages.dev', 'dem-hidden-cypher.masato-lab.com'],
  ['turing-cypher-2.pages.dev', 'turing-cypher-2.masato-lab.com'],
  ['turing-cypher.pages.dev', 'turing-cypher.masato-lab.com'],
  ['kakei-bo2.pages.dev', 'kakei-bo2.masato-lab.com'],
  ['inner-animal.pages.dev', 'inner-animal.masato-lab.com'],
  ['ai-kirei-filter-air.pages.dev', 'ai-kirei-filter-air.masato-lab.com'],
  ['ai-no-hitorigoto.pages.dev', 'ai-no-hitorigoto.masato-lab.com'],
  ['mothership-8ii.pages.dev', 'message.masato-lab.com'],
  ['hyper-haiku.pages.dev', 'hyper-haiku.masato-lab.com'],
  ['code-904.pages.dev', 'code-904.masato-lab.com'],
  ['kakei-bo.pages.dev', 'kakei-bo.masato-lab.com'],
  ['ai-kirei-filter.pages.dev', 'ai-kirei-filter.masato-lab.com'],
]);
export function preferredAppLinks(item) {
  if (!item || typeof item.appUrl !== 'string') return item;
  const url = item.appUrl;
  if (!/^https:\/\//i.test(url) || /[\u0000-\u0020\u007f\\]/.test(url)) return item;
  try {
    const u = new URL(url);
    if (u.username || u.password || u.port) return item;
    const host = u.pathname === '/' ? appDomains.get(u.hostname)
      : u.hostname === 'masato-nasu.github.io' && ['/JOMAKU','/JOMAKU/'].includes(u.pathname) ? 'jomaku.masato-lab.com'
      : u.hostname === 'masato-nasu.github.io' && ['/LyricsPocket','/LyricsPocket/'].includes(u.pathname) ? 'lyricspocket.masato-lab.com' : null;
    if (!host) return item;
    const target = 'https://' + host + '/' + u.search + u.hash;
    return {...item, appUrl:target, legacyAppUrl:url};
  } catch { return item; }
}

export function normalizePublicLinks(data) {
  const fields = (item, keys) => {
    if (!item || typeof item !== 'object') return item;
    const out = {...item};
    for (const key of keys) if (typeof out[key] === 'string') out[key] = sameSitePath(out[key]);
    return out;
  };
  const out = {...data};
  if (out.site) out.site = fields(out.site,['profileImage']);
  for (const [key, names] of Object.entries({
    portfolio:['image','link'], memory:['image','url'], tools:['image','appUrl']
  })) if (Array.isArray(out[key])) out[key] = out[key].map(item => key === 'tools' ? preferredAppLinks(fields(item,names)) : fields(item,names));
  return out;
}
