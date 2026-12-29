const ids=new Set(['toto-nippo','sana-time','sana-search','sana-vision','sana-lens','sana-radio','jflatbad','jiji-fighter','horoscope-100pct','ippuku','dub-siren','kusudama','omikuji','elevator','broken-ai','b-side']);
const json=(value,status=200,extra={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store',...extra}});
async function smallJson(request) {
  const limit=256;
  if(Number(request.headers.get('Content-Length')||0)>limit)throw Error('size');
  const reader=request.body?.getReader();
  if(!reader)throw Error('body');
  const buf=new Uint8Array(limit);let size=0;
  try {
    while(true){
      const {done,value}=await reader.read();if(done)break;
      if(size+value.byteLength>limit){await reader.cancel();throw Error('size');}
      buf.set(value,size);size+=value.byteLength;
    }
  }finally{reader.releaseLock();}
  return JSON.parse(new TextDecoder().decode(buf.subarray(0,size)));
}
export async function onRequestPost({request,env}) {
  const store=env.ADMIRAL_METRICS||env.SITE_DATA;
  if(!store)return json({ok:false,configured:false},503);
  if(request.headers.get('Origin')!==new URL(request.url).origin ||
     (request.headers.has('Sec-Fetch-Site') && request.headers.get('Sec-Fetch-Site')!=='same-origin'))return json({ok:false},403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return json({ok:false},415);
  let input;
  try{input=await smallJson(request);}catch(e){return json({ok:false},e.message==='size'?413:400);}
  if(!input||!ids.has(input.id))return json({ok:false},400);
  const ip=request.headers.get('CF-Connecting-IP');
  if(!ip)return json({ok:false},400);
  try{
    // Approximate deduplication, not a strict distributed rate limit.
    // Short-lived digest only; no raw IP stored. Shared IPs may be undercounted.
    const minute=Math.floor(Date.now()/60000);
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('admiral:'+minute+':'+ip)));
    const digest=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    const seen='admiral:seen:'+input.id+':'+digest;
    if(await store.get(seen))return json({ok:true,counted:false});
    await store.put(seen,'1',{expirationTtl:120});
    const key='admiral:launch:'+input.id;
    const count=Number(await store.get(key)||0);
    await store.put(key,String(count+1));
    return json({ok:true,counted:true});
  }catch{return json({ok:false},503);}
}
