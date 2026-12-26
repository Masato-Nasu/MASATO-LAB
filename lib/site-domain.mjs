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
  })) if (Array.isArray(out[key])) out[key] = out[key].map(item => fields(item,names));
  return out;
}
