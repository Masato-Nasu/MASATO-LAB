import {renderGlyphs, renderBlank} from './glyphs.js';
import {toInputs, toSquare, centre} from './image.js';
const $ = id => document.getElementById(id);
const ja = /^ja/i.test(navigator.language || 'ja');
const TEXT = ja ? {
  size: '初回のみ約65MBを読み込みます', aim: '物を写してください', looking: '認識中', preparing: '準備中', loading: '読み込み中',
  unknown: '認識できません', missing: 'SANA辞書に未収録', denied: 'カメラを使えません。写真を選んでください',
  failed: '読み込めません。通信を確認してください', broken: 'この画像は処理できません'
} : {
  size: 'Loads about 65 MB the first time', aim: 'Frame an object', looking: 'Looking', preparing: 'Preparing', loading: 'Loading',
  unknown: 'Not recognized', missing: 'Not in the SANA dictionary', denied: 'No camera. Select a photo instead',
  failed: 'Loading failed. Check the connection', broken: 'This image could not be processed'
};
document.documentElement.lang = ja ? 'ja' : 'en';

const video = $('video'), shot = $('shot'), segments = [...$('cell').children];
let worker, ready = false, loading = false, failed = false, stream = null, pending = null, turn = 0, view = 'intro';

const status = text => { $('line').hidden = false; $('line').textContent = text; };
function show(next) {
  view = document.body.dataset.view = next;
  const label = failed ? 'RETRY' : {intro: 'START CAMERA', live: 'SHOOT', looking: 'SHOOT', nocamera: 'START CAMERA'}[next] || 'RETAKE';
  $('shoot').textContent = label;
  $('tap').setAttribute('aria-label', label);
  $('shoot').disabled = $('tap').disabled = next === 'looking' && !failed;
}
// 読み込みの進み具合を、照準の6本の線が1本ずつ点くことで示す。
function progress(part) {
  if (part === null) { delete document.body.dataset.load; segments.forEach(line => line.classList.remove('lit')); return; }
  document.body.dataset.load = '';
  [0, 2, 4, 5, 3, 1].forEach((at, i) => segments[at].classList.toggle('lit', part * 6 >= i + 1));
}
const pair = word => `${word.ja} / ${word.en.toUpperCase()}`;
function clearWords() {
  renderBlank($('glyphs'));
  $('roman').textContent = '';
  $('choices').replaceChildren();
}
// 確かなら点灯、不確かなら薄く。人が候補を選べば点灯する。
function showSana(word, sure) {
  document.body.dataset.sure = sure ? 'yes' : 'no';
  if (word.sana) renderGlyphs($('glyphs'), word.sana); else renderBlank($('glyphs'));
  $('roman').textContent = word.sana || TEXT.missing;
}
function showResult({state, candidates}) {
  clearWords();
  show('result');
  if (state === 'unknown') { status(TEXT.unknown); return; }
  showSana(candidates[0], state === 'sure');
  status(pair(candidates[0]));
  if (state === 'sure') return;
  $('line').hidden = true;
  $('choices').replaceChildren(...candidates.map((word, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'box';
    button.textContent = `${pair(word)} ?`;
    button.onclick = () => { showSana(word, true); status(pair(word)); $('choices').replaceChildren(); $('shoot').focus({preventScroll: true}); };
    return button;
  }));
}
function broken() { clearWords(); show('result'); status(TEXT.broken); }
function startModel() {
  if (ready || loading) return;
  loading = true; failed = false;
  progress(0);
  worker?.terminate();
  worker = new Worker('./worker.js', {type: 'module'});
  const waiting = () => view === 'live' || view === 'looking';
  worker.onmessage = ({data}) => {
    if (failed) return;
    if (data.type === 'progress') {
      progress(data.loaded / data.total);
      if (waiting()) status(`${TEXT.loading} ${Math.floor(100 * data.loaded / data.total)}%`);
    } else if (data.type === 'preparing') { if (waiting()) status(TEXT.preparing); }
    else if (data.type === 'ready') {
      ready = true; loading = false;
      progress(null);
      document.body.dataset.timing = JSON.stringify(data.timing);
      if (pending) { status(TEXT.looking); send(); }
      else if (view === 'live') status(TEXT.aim);
    } else if (data.type === 'result' && data.id === turn) {
      document.body.dataset.ms = data.ms;
      showResult(data);
    } else if (data.type === 'error') {
      if (data.phase === 'start') modelFailed();
      else if (data.id === turn) broken();
    }
  };
  worker.onerror = event => { event.preventDefault(); if (!ready) modelFailed(); };
  worker.postMessage({type: 'start'});
}
function modelFailed() {
  loading = false; failed = true;
  worker.terminate();
  progress(null);
  show(view);
  status(TEXT.failed);
}
function send() {
  const inputs = pending;
  pending = null;
  worker.postMessage({type: 'look', id: turn, inputs}, inputs.map(input => input.buffer));
}
function look(source, width, height) {
  turn++;
  const square = toSquare(source, centre(width, height));
  shot.width = shot.height = square.width;
  shot.getContext('2d').drawImage(square, 0, 0);
  clearWords();
  pending = toInputs(square);
  square.width = square.height = 0;
  show('looking');
  if (ready) { status(TEXT.looking); send(); } else startModel();
}
function closeCamera() { stream?.getTracks().forEach(track => track.stop()); stream = null; video.srcObject = null; }
async function openCamera() {
  try {
    if (!stream || stream.getTracks().some(track => track.readyState === 'ended')) {
      closeCamera();
      stream = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1920}, height: {ideal: 1080}}});
      video.srcObject = stream;
      await video.play();
    }
    show('live');
    status(ready ? TEXT.aim : TEXT.loading);
  } catch {
    closeCamera();
    show('nocamera');
    status(TEXT.denied);
  }
}
$('tap').onclick = $('shoot').onclick = () => {
  if (failed) { startModel(); show(view); if (view !== 'intro') status(TEXT.loading); return; }
  if (view === 'live') { if (video.videoWidth) look(video, video.videoWidth, video.videoHeight); return; }
  turn++;
  clearWords();
  startModel();
  openCamera();
};
$('file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); // <img>経由にすると、写真の回転情報が正しく反映される
    image.src = url;
    await image.decode();
    look(image, image.naturalWidth, image.naturalHeight);
  } catch { broken(); }
  finally { URL.revokeObjectURL(url); }
};
// 画面を離れたらカメラを止め、戻ったら再開する。
document.addEventListener('visibilitychange', () => {
  if (document.hidden) closeCamera();
  else if (view === 'live') openCamera();
});
clearWords();
show('intro');
status(TEXT.size);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).catch(() => {});
