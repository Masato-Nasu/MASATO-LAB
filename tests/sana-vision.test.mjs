import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {judge, loadWords, RULE} from '../apps/sana-vision/core.js';
import {SANA_FONT, SEG, STROKE} from '../apps/sana-vision/glyphs.js';
import {ensureSanaVision} from '../functions/_sana-vision.js';
const app = new URL('../apps/sana-vision/', import.meta.url);
const read = path => readFileSync(new URL(path, app));
const text = path => read(path).toString();
const manifest = JSON.parse(text('model/manifest.json')), meta = JSON.parse(text('model/words.json'));

test('SANA VISION words and glyphs match the current SANA LANGUAGE', () => {
  const load = createRequire(import.meta.url)('../scripts/sana-vision/extract.cjs');
  const sana = load(fileURLToPath(new URL('../apps/sana-language/index.html', import.meta.url)));
  const nouns = new Map();
  for (const entry of sana.DICT) if (entry.pos === 'noun') nouns.set(entry.ja, [...(nouns.get(entry.ja) || []), sana.nounToken(entry)]);
  let checked = 0;
  for (const word of meta.words) {
    assert.ok(word.en && word.ja);
    if (!word.sana) continue;
    const key = word.key || word.ja;
    const accepted = [...(nouns.get(key) || []), sana.chunksToSana(sana.translate(key))];
    assert.ok(accepted.includes(word.sana), `${key}: ${word.sana} / ${accepted}`);
    assert.doesNotMatch(word.sana, /(?:jpx|khx|kkx)-/, `${key} must be a real word, not an escaped literal`);
    assert.match(word.sana, /^[a-z0-9 -]+$/);
    for (const ch of word.sana.replaceAll(' ', '')) assert.ok(SANA_FONT[ch], `glyph ${ch}`);
    checked++;
  }
  assert.ok(checked > 690);
  assert.equal(JSON.stringify(SANA_FONT), JSON.stringify(sana.SANA_FONT));
});
test('SANA VISION model files are intact and fit the Cloudflare Pages file limit', () => {
  for (const file of [...manifest.vision, manifest.runtime]) {
    const bytes = read(file.path);
    assert.equal(bytes.length, file.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256);
    assert.ok(statSync(new URL(file.path, app)).size < 25 * 1024 * 1024);
  }
  assert.ok(!readdirSync(new URL('ort/', app)).some(name => name.endsWith('.map')));
});
test('SANA VISION judges sure, candidates and unknown', () => {
  const bytes = read('model/words.bin');
  const bank = loadWords(meta, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  const row = index => Array.from(bank.matrix.subarray(index * 512, index * 512 + 512), value => value * bank.scales[index]);
  const cat = meta.owner.findIndex(owner => owner >= 0 && meta.words[owner].en === 'cat');
  const sure = judge(bank, row(cat), row(cat));
  assert.equal(sure.state, 'sure');
  assert.equal(sure.candidates[0].ja, '猫');
  assert.equal(sure.candidates[0].sana, 'konero');
  const dog = meta.owner.findIndex(owner => owner >= 0 && meta.words[owner].en === 'dog');
  assert.notEqual(judge(bank, row(cat), row(dog)).state, 'sure', 'the two crops disagree');
  const nothing = meta.owner.indexOf(-1);
  assert.equal(judge(bank, row(nothing), row(nothing)).state, 'unknown');
  assert.equal(judge(bank, row(cat).map(value => -value), row(cat).map(value => -value)).state, 'unknown');
  assert.ok(RULE.sure > RULE.plausible);
});
test('SANA VISION stays on the device and uses its own caches', () => {
  const headers = readFileSync(new URL('../_headers', import.meta.url), 'utf8');
  const block = headers.split('\n/apps/sana-vision/*\n')[1].split('\n/')[0];
  assert.match(block, /connect-src 'self';/);
  assert.match(block, /script-src 'self' 'wasm-unsafe-eval';/);
  assert.match(block, /camera=\(self\)/);
  assert.match(block, /Cross-Origin-Embedder-Policy: require-corp/);
  const own = ['app.js', 'worker.js', 'core.js', 'image.js', 'glyphs.js', 'sw.js'].map(text).join('\n');
  assert.doesNotMatch(own.replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\//);
  const sw = text('sw.js');
  assert.match(sw, /key\.startsWith\(PREFIX\)/);
  assert.equal(sw.match(/KEEP = MODEL \+ '([^']+)'/)[1], manifest.version);
  assert.ok(text('worker.js').includes(`'sana-vision-model-${manifest.version}'`));
  assert.doesNotMatch(text('index.html'), /<script(?![^>]*src=)|\son\w+=|style="/);
});
test('SANA VISION is listed once in Tools and keeps what the editor saved', () => {
  const added = ensureSanaVision({tools: [{title: 'X', slug: 'x'}]});
  assert.equal(added.tools.length, 2);
  assert.equal(added.tools[1].appUrl, 'https://masato-lab.pages.dev/apps/sana-vision/');
  const kept = ensureSanaVision({tools: [{...added.tools[1], toolsPlacement: 'main', image: '/mine.png'}]});
  assert.equal(kept.tools.length, 1);
  assert.equal(added.tools[1].toolsPlacement, 'other');
  assert.equal(kept.tools[0].toolsPlacement, 'main');
  assert.equal(kept.tools[0].image, '/mine.png');
  assert.equal(ensureSanaVision(null), null);
});
test('SANA VISION draws six separate bars that never touch', () => {
  const points = ([x1, y1, x2, y2]) => Array.from({length: 101}, (_, i) => [x1 + (x2 - x1) * i / 100, y1 + (y2 - y1) * i / 100]);
  const bars = Object.values(SEG).map(points);
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++)
    assert.ok(Math.min(...bars[a].flatMap(p => bars[b].map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))) > STROKE + 5);
});
test('SANA VISION has a launch date, so Other tools can place it newest first', () => {
  assert.match(readFileSync(new URL('../tools-other.html', import.meta.url), 'utf8'), /"SANA VISION": \{"date":"2026-12-22","source":"confirmed-launch"/);
});
