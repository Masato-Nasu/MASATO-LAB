// Same-origin raster-image proxy. Never follow redirects with viewer cookies.
const raster=new Set(['image/png','image/jpeg','image/gif','image/webp','image/avif','image/bmp','image/tiff','image/x-icon','image/vnd.microsoft.icon']);
const protection={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, noimageindex','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; sandbox"};
function error(status){return new Response(null,{status,headers:protection});}
export async function onRequestGet(context) {
  const requestUrl=new URL(context.request.url);
  const src=requestUrl.searchParams.get('src')?.trim();
  if(!src||src.length>4096)return error(400);
  let assetUrl,path;
  try{assetUrl=new URL(src,requestUrl.origin);path=decodeURIComponent(assetUrl.pathname);}
  catch{return error(400);}
  if(assetUrl.origin!==requestUrl.origin||!['http:','https:'].includes(assetUrl.protocol)||assetUrl.username||assetUrl.password||
     !/^\/(?:images|media)\/.+/.test(path)||/%[0-9a-f]{2}|[\\\x00-\x1f]/i.test(path)||path.split('/').some(p=>p==='.'||p==='..'))return error(400);
  let upstream;
  try{upstream=await fetch(assetUrl.href,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{cookie:context.request.headers.get('cookie')||''}});}
  catch{return error(502);}
  if(!upstream.ok){await upstream.body?.cancel();return error([401,403,404].includes(upstream.status)?upstream.status:502);}
  const type=(upstream.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  if(!raster.has(type)){await upstream.body?.cancel();return error(415);}
  return new Response(upstream.body,{status:200,headers:{...protection,'Content-Type':type}});
}
