// The proof digest is public verification material, not the challenge key or code.
const PROOF_DIGEST = 'a31c91c6d0df8c319eea33005c24789c009335221758284a601d1cb9ac909659';
export const PREFIX='decimaloop-001:report:';
const RETENTION=180*86400, RATE_PREFIX='decimaloop-001:rate:';
const headers={'cache-control':'no-store','content-type':'application/json; charset=utf-8','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
function eq(a,b){let d=a.length^b.length;for(let i=0;i<Math.min(a.length,b.length);i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
async function parse(request){
 const max=12288;
 if(Number(request.headers.get('content-length')||0)>max)throw Error('size');
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))throw Error('type');
 const reader=request.body?.getReader();if(!reader)throw Error('body');
 let n=0;const bytes=new Uint8Array(max);
 try{while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>max){await reader.cancel();throw Error('size')}bytes.set(value,n);n+=value.length}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n)));
 }finally{reader.releaseLock()}
}
function field(value,max){if(value==null)return '';if(typeof value!=='string'||value.length>max)throw Error('field');return value.trim()}
export function makeHandlers(proofDigest=PROOF_DIGEST){
 return {
 async get({env}){
  if(!env.SITE_DATA)return reply({ok:false,error:'unavailable'},503);
  try{const l=await env.SITE_DATA.list({prefix:PREFIX,limit:1000});const latest=l.keys.reduce((max,k)=>{const date=k.name.slice(PREFIX.length,PREFIX.length+24);return date>max?date:max},'');return reply({ok:true,count:l.keys.length,more:!l.list_complete,retentionDays:180,latestReportAt:latest||null});}
  catch{return reply({ok:false,error:'unavailable'},503)}
 },
 async post({request,env}){
  if(request.headers.get('origin')!==new URL(request.url).origin)return reply({ok:false,error:'origin'},403);
  if(!env.SITE_DATA)return reply({ok:false,error:'unavailable'},503);
  let data,proof,report;
  try{
   data=await parse(request);
   if(!data||typeof data!=='object'||Array.isArray(data))throw Error('data');
   proof=field(data.proof,64).toLowerCase();
   if(!/^[a-f0-9]{64}$/.test(proof))return reply({ok:false,error:'invalid_proof'},401);
   report={name:field(data.name,80),contact:field(data.contact,250),method:field(data.method,2000),publishName:data.publishName===true};
  }catch{return reply({ok:false,error:'invalid_request'},400)}
  if(!eq(await digest(proof),proofDigest))return reply({ok:false,error:'invalid_proof'},401);
  // Rate limit only valid proofs so guessed codes cannot fill KV. Cloudflare KV
  // is eventually consistent: this is a coarse backstop, not strict uniqueness.
  try{
   const ip=request.headers.get('cf-connecting-ip')||'unknown';
   const rateKey=RATE_PREFIX+await digest(proof+':'+ip+':'+new Date().toISOString().slice(0,10));
   if(await env.SITE_DATA.get(rateKey))return reply({ok:false,error:'slow_down'},429);
   const id=crypto.randomUUID(),date=new Date().toISOString();
   await env.SITE_DATA.put(PREFIX+date+':'+id,JSON.stringify({id,date,...report}),{expirationTtl:RETENTION});
   // A rate-marker outage must not misreport a successfully saved submission.
   try{await env.SITE_DATA.put(rateKey,'1',{expirationTtl:600})}catch{}
   return reply({ok:true,id},201);
  }catch{return reply({ok:false,error:'unavailable'},503)}
 }
 }
}
const handlers=makeHandlers();
export const onRequestGet=handlers.get;
export const onRequestPost=handlers.post;
