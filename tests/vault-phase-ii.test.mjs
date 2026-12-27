import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestGet} from '../functions/tools/[slug].js';
const vault={title:'ONE-TIME VAULT',slug:'legacy-vault',description:'PHASE I original description',appUrl:'https://github.com/Masato-Nasu/ONE-TIME-VAULT',repoUrl:'https://github.com/Masato-Nasu/ONE-TIME-VAULT',image:'/example.png',category:'cipher-security',platform:'desktop'};
const other={title:'Other experiment',slug:'other-experiment',description:'Other description'};
function call(slug,origin='https://masato-lab.com'){
 const data=JSON.stringify({site:{name:'MASATO NASU'},tools:[vault,other]});
 return onRequestGet({env:{SITE_DATA:{get:async()=>data}},request:new Request(origin+'/tools/'+slug),params:{slug}});
}
test('existing vault page adds Phase II without replacing Phase I',async()=>{
 for(const slug of ['one-time-vault','legacy-vault']){
  const res=await call(slug);assert.equal(res.status,200);
  const html=await res.text();
  for(const marker of ['PHASE I original description','ONE-TIME VAULT — PHASE II','128 MiB','DOWNLOAD v0.1.13','ONE-TIME-VAULT-DESKTOP-v0.1.13.zip.sha256','/releases/tag/v0.1.12','PROJECT SITE','独立した暗号監査は未実施'])assert.ok(html.includes(marker),marker);
 }
});
test('unrelated tool page is unchanged',async()=>{
 const res=await call('other-experiment');assert.equal(res.status,200);
 const html=await res.text();assert.ok(html.includes('Other description'));assert.ok(!html.includes('PHASE II'));
});

test('historical vault detail links move to the current domain',async()=>{
 const res=await call('one-time-vault','https://masato-lab.pages.dev');
 assert.equal(res.status,302);
 assert.equal(res.headers.get('location'),'https://masato-lab.com/tools/one-time-vault');
});
