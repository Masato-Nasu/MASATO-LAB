import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('../apps/unnecessary-being/sw.js',import.meta.url),'utf8');

function harness(origin,{offline=false,legacy=false,failArt=null}={}){
  const handlers={};
  const root=origin+'/apps/unnecessary-being/';
  const current=new Response('current gallery');
  const cached=new Response('offline gallery');
  const moved=new Response(null,{status:302,headers:{location:'https://masato-lab.com/apps/unnecessary-being/?work=000094'}});
  const image=new Response('artwork');
  const stores=new Map();
  const ensure=name=>{if(!stores.has(name))stores.set(name,new Map());return stores.get(name)};
  const key=request=>typeof request==='string'?request:request.url;
  const fresh='masato-unnecessary-being-10', old='masato-unnecessary-being-8', art='masato-unnecessary-being-artworks';
  ensure(legacy?old:fresh).set(root,cached);
  if(legacy)ensure(old).set(root+'art/000001.webp',image);
  let network=0, installed=[], skipped=0, claimed=0;
  vm.runInNewContext(code,{
    URL,Request,Response,
    self:{location:{href:root+'sw.js'},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{skipped++},clients:{claim:async()=>{claimed++}}},
    caches:{
      keys:async()=>[...stores.keys()],
      delete:async name=>stores.delete(name),
      open:async name=>{
        const store=ensure(name);
        return {
          match:async request=>store.get(key(request)),
          put:async(request,response)=>store.set(key(request),response),
          keys:async()=>[...store.keys()].map(url=>new Request(url)),
          addAll:async requests=>{installed=requests.map(key);for(const request of requests)store.set(key(request),current)}
        };
      }
    },
    fetch:async(request,options)=>{
      network++;
      if(offline)throw new Error('offline');
      if(key(request).includes('/art/')) {
        if(failArt&&key(request).endsWith(failArt))return new Response('unavailable',{status:503});
        return new Response('artwork');
      }
      return origin==='https://masato-lab.pages.dev'?moved:current;
    }
  });
  function fire(name,event={}){
    let result;
    handlers[name]({...event,respondWith:p=>result=p,waitUntil:p=>result=p});
    return result;
  }
  return {current,cached,moved,image,stores,fresh,old,art,root,get network(){return network},get installed(){return installed},get skipped(){return skipped},get claimed(){return claimed},
    read(path,mode='navigate'){return fire('fetch',{request:{method:'GET',mode,url:origin+path}})},
    install:()=>fire('install'),activate:()=>fire('activate'),warm:()=>fire('message',{data:{type:'UB_CACHE_ARTWORKS'}})};
}
test('legacy numbered artwork URL reaches canonical redirect, with offline fallback',async()=>{
  const old='https://masato-lab.pages.dev';
  const active=harness(old);
  assert.equal(await active.read('/apps/unnecessary-being/?work=000094'),active.moved);
  assert.equal(active.network,1);
  const offline=harness(old,{offline:true});
  assert.equal(await offline.read('/apps/unnecessary-being/?work=000094'),offline.cached);
});
test('the canonical gallery always checks the network before the offline page',async()=>{
  const canonical=harness('https://masato-lab.com');
  assert.equal(await canonical.read('/apps/unnecessary-being/?work=000500'),canonical.current);
  assert.equal(canonical.network,1);
  assert.equal(await canonical.read('/apps/unnecessary-being/'),canonical.current);
  assert.equal(canonical.network,2);
  const offline=harness('https://masato-lab.com',{offline:true});
  assert.equal(await offline.read('/apps/unnecessary-being/?work=000500'),offline.cached);
});
test('only the four core files block installation, and old cache survives activation',async()=>{
  const h=harness('https://masato-lab.com',{legacy:true});
  await h.install();
  assert.equal(h.installed.length,4);
  assert.ok(h.installed.every(url=>!url.includes('/art/')));
  assert.equal(h.skipped,1);
  await h.activate();
  assert.equal(h.claimed,1);
  assert.ok(h.stores.has(h.old));
});
test('old cached artwork is reused without network and transferred to stable image cache',async()=>{
  const h=harness('https://masato-lab.com',{offline:true,legacy:true});
  const image=await h.read('/apps/unnecessary-being/art/000001.webp','no-cors');
  assert.equal(image,h.image);
  assert.equal(h.network,0);
  assert.ok(h.stores.get(h.art).has(h.root+'art/000001.webp'));
});
test('background fill installs every image without deleting old versions until complete',async()=>{
  const h=harness('https://masato-lab.com',{legacy:true});
  await h.warm();
  assert.ok(h.stores.get(h.art).size>=500);
  assert.ok(!h.stores.has(h.old));
  const incomplete=harness('https://masato-lab.com',{legacy:true,failArt:'000500.webp'});
  await incomplete.warm();
  assert.ok(incomplete.stores.has(incomplete.old));
  assert.ok(!incomplete.stores.get(incomplete.art).has(incomplete.root+'art/000500.webp'));
});
