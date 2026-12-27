import test from 'node:test';
import assert from 'node:assert/strict';
import {publicDomainRedirect} from '../lib/public-domain-redirect.mjs';
const old = 'https://masato-lab.pages.dev';
const move = (path, section='catalogue', init={}) => publicDomainRedirect(new Request(old+path,init),section);
test('public catalogue links and verified details preserve path and tracking query',()=>{
  for (const [path,section] of [['/','catalogue'],['/tools.html','catalogue'],['/tools-other/','catalogue'],['/tools/dub-racer?utm_source=twitter&ref=x','tools'],['/memory/%E4%BD%9C%E5%93%81','memory'],['/portfolio/example','portfolio']]){
    const res=move(path,section);
    assert.equal(res.status,302);
    assert.equal(res.headers.get('location'),'https://masato-lab.com'+path);
    assert.equal(res.headers.get('cache-control'),'no-store');
  }
  assert.equal(move('/','catalogue',{method:'HEAD'}).status,302);
});
test('stateful, private, unknown and non-navigation URLs stay in place',()=>{
  for (const path of ['/api/data','/editor/','/secret-room','/apps/omikuji/','/pure-zeta/','/admiral-industries/','/tools/no-verified-handler','/portfolio/private','/?gift=secret','/?x=unknown']){
    assert.equal(move(path),null,path);
  }
  for (const path of ['/tools/hole','/tools/dub-riddim/','/tools/pure-zeta','/tools/x/sw.js','/tools/x?key=secret','/tools/a%2Fb','/tools/a%252Fb']){
    assert.equal(move(path,'tools'),null,path);
  }
  for (const init of [{method:'POST'},{headers:{cookie:'x=1; __Host-masato-room=abc'}},{headers:{cookie:'CF_Authorization=abc'}},{headers:{'cf-access-jwt-assertion':'abc'}},{headers:{'sec-fetch-dest':'script'}},{headers:{authorization:'Bearer example'}}]){
    assert.equal(move('/','catalogue',init),null);
  }
  for (const url of ['https://masato-lab.com/','https://preview.masato-lab.pages.dev/','https://masato-lab.pages.dev.evil.example/','http://masato-lab.pages.dev/']){
    assert.equal(publicDomainRedirect(new Request(url)),null);
  }
});
