// 認識は画面を止めないよう別スレッドで行う。画像はこの端末の外へ出ない。
import * as ort from './ort/ort.wasm.min.mjs';
import {loadWords, judge} from './core.js';
const at = path => new URL(path, import.meta.url).href;
const STORE = 'sana-vision-model-tinyclip-45m-int8-1';
let session, bank;

async function openStore() { try { return await caches.open(STORE); } catch { return null; } }
async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(value => value.toString(16).padStart(2, '0')).join('');
}
async function take(file, store, target, offset, onBytes) {
  const url = at(file.path);
  for (let attempt = 0; attempt < 2; attempt++) {
    const kept = attempt ? null : await store?.match(url);
    const response = kept || await fetch(url, {cache: attempt ? 'reload' : 'default'});
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    const reader = response.body.getReader();
    let size = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (size + value.length > file.bytes) { size = -1; await reader.cancel(); break; }
      target.set(value, offset + size);
      size += value.length;
      onBytes(size);
    }
    const bytes = target.subarray(offset, offset + file.bytes);
    if (size === file.bytes && await digest(bytes) === file.sha256) {
      if (!kept && store) try { await store.put(url, new Response(bytes.slice())); } catch { /* 容量不足なら保存せず続ける */ }
      return;
    }
    await store?.delete(url);
  }
  throw Error('integrity');
}
async function start() {
  const began = performance.now();
  const store = await openStore();
  const [manifest, meta, vectors] = await Promise.all([
    fetch(at('model/manifest.json')).then(r => r.json()),
    fetch(at('model/words.json')).then(r => r.json()),
    fetch(at('model/words.bin')).then(r => r.arrayBuffer())
  ]);
  bank = loadWords(meta, vectors);
  const files = [...manifest.vision, manifest.runtime];
  const total = files.reduce((sum, file) => sum + file.bytes, 0), got = files.map(() => 0);
  let model = new Uint8Array(manifest.vision.reduce((sum, file) => sum + file.bytes, 0));
  const wasm = new Uint8Array(manifest.runtime.bytes);
  let offset = 0;
  await Promise.all(files.map((file, i) => {
    const inModel = i < manifest.vision.length, place = inModel ? offset : 0;
    if (inModel) offset += file.bytes;
    return take(file, store, inModel ? model : wasm, place, size => {
      got[i] = size;
      postMessage({type: 'progress', loaded: got.reduce((a, b) => a + b, 0), total});
    });
  }));
  const fetched = performance.now();
  postMessage({type: 'preparing'});
  ort.env.wasm.wasmBinary = wasm;
  ort.env.wasm.wasmPaths = {mjs: at('ort/ort-wasm-simd-threaded.mjs')};
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  session = await ort.InferenceSession.create(model, {executionProviders: ['wasm'], graphOptimizationLevel: 'all'});
  model = null;
  ort.env.wasm.wasmBinary = undefined;
  await embed(new Float32Array(3 * 224 * 224)); // 初回だけ遅い準備を済ませておく
  postMessage({type: 'ready', timing: {fetch: fetched - began, prepare: performance.now() - fetched, threads: ort.env.wasm.numThreads}});
}
async function embed(input) {
  const x = new ort.Tensor('float32', input, [1, 3, 224, 224]);
  const {y} = await session.run({x});
  const out = Array.from(y.data);
  y.dispose(); x.dispose();
  return out;
}
// 将来のリアルタイム認識でも、同じ {type:'look'} を連続して送れば動く。
self.onmessage = async ({data}) => {
  try {
    if (data.type === 'start') await start();
    if (data.type === 'look') {
      const began = performance.now();
      const wide = await embed(data.inputs[0]), close = await embed(data.inputs[1]);
      postMessage({type: 'result', id: data.id, ...judge(bank, wide, close), ms: performance.now() - began});
    }
  } catch (error) {
    postMessage({type: 'error', id: data.id, phase: data.type, message: String(error?.message || error)});
  }
};
