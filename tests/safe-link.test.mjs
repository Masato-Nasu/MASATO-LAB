import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {safeLink} from '../lib/safe-link.mjs';
const safe=['https://github.com/Masato-Nasu/MASATO-LAB','http://example.org/','/apps/sana-radio/','./tools.html','../about.html','#section','/memory/日本語'];
const unsafe=['javascript:alert(1)','JaVaScRiPt:alert(1)','java\nscript:alert(1)','data:text/html,<h1>x</h1>','vbscript:msgbox(1)','file:///etc/passwd','//external.test/a','https://user:pass@example.org/','https://example.org\\@bad.test/','',null,{}];
function verify(f){for(const x of safe)assert.equal(f(x),x);for(const x of unsafe)assert.equal(f(x),'');}
test('server links permit HTTP(S) and relative links, reject executable or ambiguous schemes',()=>verify(safeLink));
for(const path of ['tools.html','tools-other.html'])test(path+' uses the same safe link logic',()=>{
 const html=readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const src=html.match(/\/\* SAFE_LINK_START \*\/([\s\S]+?)\/\* SAFE_LINK_END \*\//)[1];
 const fn=vm.runInNewContext(src+'\nsafeLink',{URL});verify(fn);
 assert.match(html,/appUrl=safeLink\(tool\.appUrl\),repoUrl=safeLink\(tool\.repoUrl\)/);
});
