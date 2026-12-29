import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const root = new URL('../apps/unnecessary-being/', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const sw = readFileSync(new URL('sw.js', root), 'utf8');
const works = JSON.parse(html.match(/const works=(\[[\s\S]*?\]);\s*const \$=/)[1]);
const cached = JSON.parse(sw.match(/const files = (\[[\s\S]*?\]);/)[1]);

test('catalogue has at least 500 consecutive bilingual works and a matching offline archive', () => {
  assert.ok(works.length >= 500);
  const categories = new Set(['THOMASSON', 'FUNNY INVENTION', 'INFRAMINCE', 'FLUXKIT', 'AUTOMATISM']);
  for (const [i, work] of works.entries()) {
    assert.equal(work.image, './art/' + String(i + 1).padStart(6, '0') + '.webp');
    for (const field of ['cat', 'note', 'alt']) {
      assert.ok(Array.isArray(work[field]) && work[field].length === 2);
      assert.ok(work[field].every(s => typeof s === 'string' && s.trim().length));
    }
    assert.ok(categories.has(work.cat[1]));
  }
  assert.deepEqual(cached.filter(path => path.startsWith('./art/')), works.map(work => work.image));
  assert.equal(new Set(cached).size, cached.length);
});

test('each archived work has a WebP image file', () => {
  for (const work of works) {
    const image = readFileSync(new URL(work.image, root));
    assert.equal(image.toString('ascii', 0, 4), 'RIFF', work.image);
    assert.equal(image.toString('ascii', 8, 12), 'WEBP', work.image);
  }
});
