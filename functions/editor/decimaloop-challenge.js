import {requireAdmin} from '../_admin-access.js';
import {PREFIX} from '../api/decimaloop-challenge.js';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headers={'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-robots-tag':'noindex, nofollow','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
export async function onRequestGet({request,env}){
 const denied=await requireAdmin(request,env);if(denied)return denied;
 try{
  const kv=env.SITE_DATA;if(!kv)throw Error('binding');
  const url=new URL(request.url),cursor=url.searchParams.get('cursor');
  const list=await kv.list({prefix:PREFIX,limit:50,...(cursor?{cursor}:{})});
  const records=(await Promise.all(list.keys.map(async k=>{try{return JSON.parse(await kv.get(k.name))}catch{return null}}))).filter(Boolean);
  const rows=records.map(r=>'<article><h2>'+escape(r.date)+'</h2><dl><dt>ID</dt><dd>'+escape(r.id)+'</dd><dt>Name</dt><dd>'+escape(r.name||'—')+'</dd><dt>Contact</dt><dd>'+escape(r.contact||'—')+'</dd><dt>Name publication consent</dt><dd>'+(r.publishName?'Yes':'No')+'</dd><dt>Method</dt><dd>'+escape(r.method||'—')+'</dd></dl></article>').join('');
  const next=list.list_complete?'':'<a href="?cursor='+encodeURIComponent(list.cursor)+'">Next page →</a>';
  return new Response('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private DECIMALOOP Challenge reports</title><style>body{font:16px/1.65 system-ui;margin:24px;max-width:900px;color:#222}article{border-top:1px solid #bbb;padding:16px 0}h2{font-size:17px}dt{color:#666}dd{margin:0 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}</style><a href="/editor">← Editor</a><h1>DECIMALOOP CHALLENGE 001 — private reports</h1><p>管理者のみ。報告者の連絡先等は公開しないでください。180日で失効します。This is proof-code possession, not independent cryptanalysis.</p>'+ (rows||'<p>報告はありません。</p>')+next+'</html>',{headers});
 }catch{return new Response('Reports temporarily unavailable',{status:503,headers});}
}
