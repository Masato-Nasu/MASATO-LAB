import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const exec = promisify(execFile);
const app = new URL('../apps/elevator/', import.meta.url);
const page = `<!doctype html><body><output>pending</output><script type="module">
import {fresh, collectionSize} from './state.js';
const key = 'masato-elevator-world-1';
const result = document.querySelector('output');
async function visit(width, phase, roomId = 0) {
  const frame = document.createElement('iframe');
  frame.width = width;
  frame.height = 700;
  localStorage.setItem(key, JSON.stringify({...fresh(3), phase, roomId}));
  const loaded = new Promise(resolve => frame.onload = resolve);
  frame.src = './index.html';
  document.body.append(frame);
  await loaded;
  return frame;
}
function press(frame, selector, fy = .5) {
  const doc = frame.contentDocument;
  const button = doc.querySelector(selector);
  const rect = button.getBoundingClientRect();
  const target = doc.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height * fy);
  if (target !== button) throw Error('Hit missed ' + selector);
  target.click();
}
try {
  for (const width of [390, 1280]) {
    for (const phase of ['closing', 'idle']) {
      for (const zoom of [false, true]) {
        const frame = await visit(width, phase);
        if (zoom) {
          press(frame, '[data-inspect]', .12);
          if (!JSON.parse(localStorage.getItem(key)).focus) throw Error('Zoom missed');
        }
        press(frame, '[data-floor="7"]');
        const state = JSON.parse(localStorage.getItem(key));
        if (state.phase !== 'ride' || state.target !== 7) throw Error('First selection missed');
        frame.remove();
      }
    }
  }
  await Promise.all(Array.from({length:collectionSize}, async (_,id) => {
    const image = new Image();
    image.src = './photos/' + String(id).padStart(2,'0') + '.webp';
    await image.decode();
    if (!image.naturalWidth || image.naturalWidth !== image.naturalHeight)
      throw Error('Invalid photo ' + id);
  }));
  for (const width of [390, 1280]) {
    for (const id of [100,104,108,112,116,120]) {
      const frame = await visit(width, 'idle', id);
      press(frame, '[data-inspect]', .12);
      press(frame, '[data-floor="7"]');
      const state = JSON.parse(localStorage.getItem(key));
      if (state.roomId !== id || state.phase !== 'ride' || state.target !== 7)
        throw Error('New panel hit missed ' + id + ' at ' + width);
      frame.remove();
    }
  }
  result.textContent = 'passed';
} catch (error) { result.textContent = String(error); }
</script>`;

test('first click selects a floor immediately after entry, with optional panel zoom', async t => {
  const browser = process.env.CHROME_BIN || 'google-chrome';
  try { await exec(browser, ['--version']); }
  catch (error) { if (error.code !== 'ENOENT' || process.env.GITHUB_ACTIONS) throw error; return t.skip('Chrome unavailable'); }
  const server = createServer(async (req, res) => {
    if (req.url === '/test') return res.writeHead(200, {'Content-Type':'text/html'}).end(page);
    const file = req.url.slice(1);
    if (!/^(?:[\w.-]+|photos\/\d+\.webp)$/.test(file)) { res.writeHead(404).end(); return; }
    try {
      const content = await readFile(new URL(file, app));
      const types = {js:'text/javascript', html:'text/html', css:'text/css', webp:'image/webp'};
      res.writeHead(200, {'Content-Type':types[file.split('.').pop()] || 'application/octet-stream'}).end(content);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const profile = await mkdtemp(join(tmpdir(), 'elevator-chrome-'));
  t.after(() => rm(profile, {force:true, recursive:true, maxRetries:3}));
  const {stdout} = await exec(browser, ['--headless','--no-sandbox','--disable-gpu',
    '--window-size=1600,1000','--window-size=1600,1000','--disable-dev-shm-usage','--user-data-dir='+profile,'--virtual-time-budget=8000','--dump-dom',
    'http://127.0.0.1:'+server.address().port+'/test'], {timeout:45000});
  assert.match(stdout, /<output>passed<\/output>/);
});
