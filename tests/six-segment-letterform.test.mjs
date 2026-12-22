import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {convert} from '../scripts/six-segment-letterform.mjs';
import {SEG} from '../apps/sana-vision/glyphs.js';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
// 100分率の見本の字形を、各アプリの枠(16〜84)へ移した値
const expected = Object.fromEntries(Object.entries(SEG).map(([name, points]) => [name, points.map(value => 16 + value * 0.68)]));
const same = (actual, label) => {
  for (const [name, points] of Object.entries(expected)) points.forEach((value, i) => assert.ok(Math.abs(actual[name][i] - value) < 0.02, `${label} ${name}`));
};
test('every SANA app draws the same letterform with separate bars', () => {
  for (const path of ['apps/sana-language/index.html', 'apps/sana-radio/glyphs.js']) {
    const source = read(path), start = source.indexOf('const G_SEG=');
    same(runInNewContext('(' + source.slice(start + 12, source.indexOf('};', start) + 1) + ')'), path);
  }
});
test('the SVG converter corrects lettering once and leaves drawings alone', () => {
  const old = '<svg><path d="M14.384 13.384L15.152 14.152M16.952 15.016L18.008 15.016" stroke="#3a3226" stroke-width="0.204" fill="none" stroke-linecap="round"/><path d="M0 0V2" stroke="#ad9a7b" stroke-width=".23"/><line x1="1" y1="2" x2="3" y2="4"/></svg>';
  const once = convert(old), twice = convert(once.svg);
  assert.equal(once.changed, 2);
  assert.equal(twice.changed, 0);
  assert.equal(twice.svg, once.svg);
  assert.ok(once.svg.includes('<path d="M0 0V2" stroke="#ad9a7b" stroke-width=".23"/><line x1="1" y1="2" x2="3" y2="4"/>'));
  assert.ok(once.svg.includes('M14.384 13.384L15.048 14.048'));
});
test('publishing corrects encyclopaedia pages that arrive in the old letterform', () => {
  assert.match(read('scripts/prepare-migrated-apps.py'), /prepare\(staging\)\n    correct_letterform\(staging\)/);
});
