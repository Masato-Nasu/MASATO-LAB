import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sameSitePath,normalizePublicLinks} from '../lib/site-domain.mjs';
import {assetPaths,projectData} from '../functions/_secret-room.js';
test('internal URLs stay on either hostname; external and unsafe URLs are not reinterpreted',()=>{
 for(const host of ['masato-lab.pages.dev','masato-lab.com']) {
  assert.equal(sameSitePath('https://'+host+'/apps/a/?x=1#z'),'/apps/a/?x=1#z');
  assert.equal(sameSitePath('https://'+host+'//evil.test/'),'https://'+host+'//evil.test/');
 }
 for(const value of ['https://example.com/a','https://masato-lab.com.evil.test/a','https://user@masato-lab.com/a','//evil.test/a','/apps/a/']) assert.equal(sameSitePath(value),value);
});
test('public links normalize without rewriting stored data or prose',()=>{
 const image='https://masato-lab.pages.dev/media/portfolio/a.png';
 const data={site:{},portfolio:[{title:'Work',image,description:image}],memory:[],tools:[]};
 assert.equal(normalizePublicLinks(data).portfolio[0].image,'/media/portfolio/a.png');
 assert.equal(projectData(data).portfolio[0].description,image);
 assert.equal(projectData(data,'editor').portfolio[0].image,image);
 assert.equal(data.portfolio[0].image,image);
});
test('private asset paths must be recognized from both domains',()=>{
 const items=[{image:'https://masato-lab.com/media/new.png'},{image:'https://masato-lab.pages.dev/media/old.png'}];
 for(const origin of ['https://masato-lab.com','https://masato-lab.pages.dev'])
  assert.deepEqual([...assetPaths(items,origin)].sort(),['/media/new.png','/media/old.png']);
});
