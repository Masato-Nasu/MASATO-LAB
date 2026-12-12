import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';

const narrator = readFileSync(new URL('../apps/sana-radio/narrator.js', import.meta.url), 'utf8');
const voices = [
  {name:'Daniel', lang:'en-IN', localService:true},
  {name:'Liam', lang:'en-GB', localService:true},
  {name:'Alex', lang:'en-US', localService:true}
];

function rank(station, voiceAccent, available = voices) {
  return vm.runInNewContext(narrator+'\nenglishVoices(station)', {
    window:{speechSynthesis:{getVoices:() => available}},
    station,
    voiceAccent
  });
}

test('WEATHER places the selected English accent before other voices', () => {
  assert.equal(rank(1,'en-GB')[0].lang,'en-GB');
  assert.equal(rank(1,'en-US')[0].lang,'en-US');
  assert.equal(rank(1,'en-GB',voices.filter(voice => voice.lang!=='en-GB')).length,2);
});
