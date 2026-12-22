import {renderGlyphs, renderBlank} from './glyphs.js';
import {toInputs, toSquare} from './image.js';
const $ = id => document.getElementById(id);
const ja = /^ja/i.test(navigator.language || 'ja');
const TEXT = ja ? {
  begin: 'カメラを起動', size: '初回のみ約65MBを読み込みます。以後はオフラインで使えます。',
  loading: '読み込み中', preparing: '準備中', aim: '物を枠に入れて撮影', looking: '認識中',
  sure: '', candidates: '候補(確定できません)', chosen: '候補から選択', unknown: '認識できません',
  hint: '物をひとつ、枠いっぱいに写してください。', missing: 'SANA辞書に未収録', none: '未収録',
  shoot: '撮影', again: '撮り直す', pick: '写真を選ぶ', about: 'このアプリについて',
  denied: 'カメラを使えません。ブラウザの設定で許可するか、写真を選んでください。',
  failed: '読み込めませんでした。通信を確認して、もう一度押してください。', retry: 'もう一度読み込む',
  broken: '画像を処理できませんでした。別の写真でお試しください。'
} : {
  begin: 'Start camera', size: 'Loads about 65 MB the first time, then works offline.',
  loading: 'Loading', preparing: 'Preparing', aim: 'Frame an object and shoot', looking: 'Looking',
  sure: '', candidates: 'Candidates (not certain)', chosen: 'Chosen from candidates', unknown: 'Not recognized',
  hint: 'Fill the frame with a single object.', missing: 'Not in the SANA dictionary', none: 'no SANA word',
  shoot: 'Shoot', again: 'Retake', pick: 'Choose a photo', about: 'About this app',
  denied: 'The camera is unavailable. Allow it in browser settings, or choose a photo.',
  failed: 'Loading failed. Check the connection and press again.', retry: 'Load again',
  broken: 'This image could not be processed. Try another photo.'
};
document.documentElement.lang = ja ? 'ja' : 'en';
for (const element of document.querySelectorAll('[data-t]')) element.textContent = TEXT[element.dataset.t];
for (const element of document.querySelectorAll('[data-label]')) element.setAttribute('aria-label', TEXT[element.dataset.label]);

const video = $('video'), shot = $('shot');
let worker, ready = false, loading = false, stream = null, pending = null, turn = 0, view = 'intro';

function show(next) {
  view = next;
  document.body.dataset.view = next;
  $('shutter').setAttribute('aria-label', next === 'live' ? TEXT.shoot : TEXT.again);
  $('shutter').disabled = next === 'looking' || next === 'intro' || (next === 'live' && !stream);
}
const status = text => { $('status').textContent = text; };
function clearWords() {
  renderBlank($('glyphs'));
  for (const id of ['roman', 'ja', 'yomi', 'en']) $(id).textContent = '';
  $('choices').replaceChildren();
}
function showWord(word) {
  if (word.sana) renderGlyphs($('glyphs'), word.sana); else renderBlank($('glyphs'));
  $('roman').textContent = word.sana || TEXT.missing;
  $('roman').classList.toggle('missing', !word.sana);
  $('ja').textContent = word.ja;
  $('yomi').textContent = word.yomi || '';
  $('en').textContent = word.en;
}
function showResult({state, candidates}) {
  show('result');
  if (state === 'unknown') { clearWords(); status(''); $('ja').textContent = TEXT.unknown; $('yomi').textContent = TEXT.hint; return; }
  if (state === 'sure') { status(TEXT.sure); showWord(candidates[0]); return; }
  clearWords();
  status(TEXT.candidates);
  $('choices').replaceChildren(...candidates.map(word => {
    const item = document.createElement('li'), button = document.createElement('button');
    const spans = [word.ja, word.en, word.sana || TEXT.none].map((text, i) => {
      const span = document.createElement('span');
      span.textContent = text; span.className = ['c-ja', 'c-en', 'c-sana'][i];
      return span;
    });
    button.type = 'button';
    button.append(...spans);
    button.onclick = () => {
      for (const other of $('choices').querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === button));
      showWord(word);
      status(TEXT.chosen);
    };
    button.setAttribute('aria-pressed', 'false');
    item.append(button);
    return item;
  }));
}
function startModel() {
  if (ready || loading) return;
  loading = true;
  $('retry').hidden = true;
  $('meter').hidden = false;
  worker?.terminate();
  worker = new Worker('./worker.js', {type: 'module'});
  worker.onmessage = ({data}) => {
    if (data.type === 'progress') {
      $('meter').value = data.loaded / data.total;
      if (view === 'live' || view === 'looking') status(`${TEXT.loading} ${Math.floor(100 * data.loaded / data.total)}%`);
    } else if (data.type === 'preparing') { if (view === 'live' || view === 'looking') status(TEXT.preparing); }
    else if (data.type === 'ready') {
      ready = true; loading = false;
      $('meter').hidden = true;
      document.body.dataset.timing = JSON.stringify(data.timing);
      if (pending) { status(TEXT.looking); send(); }
      else if (view === 'live') status(TEXT.aim);
    } else if (data.type === 'result' && data.id === turn) {
      document.body.dataset.ms = data.ms;
      showResult(data);
    } else if (data.type === 'error') {
      if (data.phase === 'start') modelFailed();
      else if (data.id === turn) { show('result'); status(TEXT.broken); }
    }
  };
  worker.onerror = event => { event.preventDefault(); if (!ready) modelFailed(); };
  worker.postMessage({type: 'start'});
}
function modelFailed() {
  loading = false;
  $('meter').hidden = true;
  $('retry').hidden = false;
  status(TEXT.failed);
  if (view === 'looking') { pending = null; show(stream ? 'live' : 'result'); }
}
function send() {
  const inputs = pending;
  pending = null;
  worker.postMessage({type: 'look', id: turn, inputs}, inputs.map(input => input.buffer));
}
function look(source, width, height) {
  turn++;
  const square = toSquare(source, width, height);
  shot.width = shot.height = square.width;
  shot.getContext('2d').drawImage(square, 0, 0);
  clearWords();
  show('looking');
  pending = toInputs(square);
  square.width = square.height = 0;
  if (ready) { status(TEXT.looking); send(); } else startModel();
}
function closeCamera() { stream?.getTracks().forEach(track => track.stop()); stream = null; video.srcObject = null; }
async function openCamera() {
  try {
    if (!stream || stream.getTracks().some(track => track.readyState === 'ended')) {
      closeCamera();
      stream = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 1280}}});
      video.srcObject = stream;
      await video.play();
    }
    show('live');
    if (ready) status(TEXT.aim);
  } catch {
    closeCamera();
    show('nocamera');
    status(TEXT.denied);
  }
}
async function live() {
  turn++;
  clearWords();
  await openCamera();
}
$('begin').onclick = () => { startModel(); live(); };
$('retry').onclick = startModel;
$('shutter').onclick = () => {
  if (view === 'live') { if (video.videoWidth) look(video, video.videoWidth, video.videoHeight); }
  else live();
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
  } catch { clearWords(); show('result'); status(TEXT.broken); }
  finally { URL.revokeObjectURL(url); }
};
// 画面を離れたらカメラを止め、戻ったら再開する。
document.addEventListener('visibilitychange', () => {
  if (document.hidden) closeCamera();
  else if (view === 'live') openCamera();
});
clearWords();
show('intro');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).catch(() => {});
