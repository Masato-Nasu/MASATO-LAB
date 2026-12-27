import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../scripts/legacy-app-navigation.js',import.meta.url),'utf8');
function run(path,options={}){
 const base=options.origin||'https://masato-lab.pages.dev';
 let handler,stopped=false,result;
 const cached=new Response('old audio app');
 vm.runInNewContext(code,{URL,Response,self:{registration:{scope:base+'/apps/sana-radio/'},addEventListener:(name,fn)=>handler=fn},fetch:async()=>{if(options.offline)throw Error('offline');return new Response('server app')},caches:{match:async()=>cached}});
 handler({request:{url:base+path,method:'GET',mode:'navigate',headers:new Headers(options.headers)},stopImmediatePropagation:()=>stopped=true,respondWith:p=>result=p});
 return {stopped,result,cached};
}
test('old app worker redirects public navigation and preserves offline access',async()=>{
 const r=run('/apps/sana-radio/?utm_source=twitter');
 assert.equal(r.stopped,true);
 assert.equal((await r.result).headers.get('location'),'https://masato-lab.com/apps/sana-radio/?utm_source=twitter');
 const offline=run('/apps/sana-radio/',{offline:true});
 assert.equal(await offline.result,offline.cached);
 for(const [path,options] of [['/apps/sana-radio/?legacy=1',{}],['/apps/sana-radio/?apiKey=secret',{}],['/apps/sana-radio/sw.js',{}],['/apps/sana-radio/',{origin:'https://masato-lab.com'}],['/apps/sana-radio/',{headers:{'sec-fetch-site':'same-origin'}}]]){
   assert.equal(run(path,options).stopped,false,path);
 }
});
