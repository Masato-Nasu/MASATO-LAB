import test from 'node:test';
import assert from 'node:assert/strict';
import {preferredAppLinks,normalizePublicLinks} from '../lib/site-domain.mjs';
test('explicit healthy catalogue aliases retain legacy origin and full query/fragment',()=>{
  for(const [old,newHost] of [["phi-code.pages.dev","phi-code"],["jflatbad.pages.dev","jflatbad"],["message-bottle.1bitexist.workers.dev","message-bottle"],["masato-mirror.pages.dev","mirror"],["masato-jomaku.pages.dev","jomaku"],["masato-kusudama.pages.dev","kusudama"],["jiji-fighter.pages.dev","jiji-fighter"],["afterlight-3kh.pages.dev","afterlight"],["turing-rdstream-motion.pages.dev","turing-rdstream-motion"],["masato-tsukumogami.pages.dev","tsukumogami"],["masato-dream-analyzer.pages.dev","dream-analyzer"],["realtime-translator.1bitexist.workers.dev","realtime-translator"],["five-words-3d0.pages.dev","five-words"],["time-will-tell.1bitexist.workers.dev","time-will-tell"],["tok-tok-6uz.pages.dev","tok-tok"],["7d-camera.pages.dev","7d-camera"],["sana-language.pages.dev","sana"],["glyph-cypher.pages.dev","glyph-cypher"],["6seg-script.pages.dev","6seg-script"],["kakei-bo3.pages.dev","kakei-bo3"],["iimachigai-saishucho.pages.dev","iimachigai-saishucho"],["year4000-o-parts.pages.dev","year4000-o-parts"],["dem-hidden-cypher.pages.dev","dem-hidden-cypher"],["turing-cypher-2.pages.dev","turing-cypher-2"],["turing-cypher.pages.dev","turing-cypher"],["kakei-bo2.pages.dev","kakei-bo2"],["inner-animal.pages.dev","inner-animal"],["ai-kirei-filter-air.pages.dev","ai-kirei-filter-air"],["ai-no-hitorigoto.pages.dev","ai-no-hitorigoto"],["mothership-8ii.pages.dev","message"],["hyper-haiku.pages.dev","hyper-haiku"],["code-904.pages.dev","code-904"],["kakei-bo.pages.dev","kakei-bo"],["ai-kirei-filter.pages.dev","ai-kirei-filter"]]){
    const oldUrl='https://'+old+'/?gift=demo#key';
    const input={appUrl:oldUrl,title:'example'};
    const out=preferredAppLinks(input);
    assert.equal(out.appUrl,'https://'+newHost+'.masato-lab.com/?gift=demo#key');
    assert.equal(out.legacyAppUrl,oldUrl);
    assert.equal(input.appUrl,oldUrl);
  }
});
test('JOMAKU Github link migrates without rewriting other paths or unrelated services',()=>{
  assert.equal(preferredAppLinks({appUrl:'https://masato-nasu.github.io/JOMAKU/'}).appUrl,'https://jomaku.masato-lab.com/');
  for(const value of ['https://masato-nasu.github.io/JOMAKU/legacy-links.html','https://main.fog-glass.pages.dev/','https://masato-kusudama.pages.dev.evil.test/','https://user@masato-kusudama.pages.dev/','https://masato-kusudama.pages.dev/api/shares','https://example.com/','/apps/foo/']){
    assert.equal(preferredAppLinks({appUrl:value}).appUrl,value);
  }
});
test('public projection has new and legacy app URLs while stored catalogue is unchanged',()=>{
  const old='https://masato-kusudama.pages.dev/';
  const original={tools:[{appUrl:old,description:old}],portfolio:[]};
  const data=normalizePublicLinks(original);
  assert.equal(data.tools[0].appUrl,'https://kusudama.masato-lab.com/');
  assert.equal(data.tools[0].legacyAppUrl,old);
  assert.equal(data.tools[0].description,old);
  assert.deepEqual(original,{tools:[{appUrl:old,description:old}],portfolio:[]});
});

test('LyricsPocket migrates to its verified custom URL and retains old app storage link',()=>{
 const old='https://masato-nasu.github.io/LyricsPocket/';
 assert.deepEqual(preferredAppLinks({appUrl:old}),{appUrl:'https://lyricspocket.masato-lab.com/',legacyAppUrl:old});
 const rescue=old+'rescue.html';
 assert.equal(preferredAppLinks({appUrl:rescue}).appUrl,rescue);
});
