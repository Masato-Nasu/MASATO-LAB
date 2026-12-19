'use strict';

const copy = {
  ja: {
    statement: '毎日一つ、無用なものが世界に増えていく。',
    about: 'この作品について', description: '無用なものを無用なまま存在させる、MASATO LABのデジタルアートプロジェクト。\n\nこの試作では、仮の図版と俳句で鑑賞の手触りを確認できます。カードを押すと裏面に記録が現れます。左右のスワイプ、ボタン、矢印キーで別のカードに移ります。',
    prev: '前へ', next: '次へ', flip: '押して裏面へ', unflip: '押して表面へ',
    stage: '試作展示 · 仮データ', share: '作品リンク', close: '閉じる',
    shareText: '架空作品の試作カード。下のURLをコピーできます。',
    link: 'このカードのURL', filename: '同じ端末でこのファイルを開くためのリンクです。',
    collection: '収蔵カード', specimen: '試作番号', category: '分類', material: '設定材質',
    medium: '形式', existence: '実在性', fiction: '架空', origin: '制作', mock: '試作用の仮データ',
    missing: '指定の試作番号が見つかりません。別のカードを表示しています。'
  },
  en: {
    statement: 'Each day, one more unnecessary thing in the world.',
    about: 'About the project', description: 'A digital art project by MASATO LAB that leaves unnecessary things as they are.\n\nThese study images and a haiku are fixtures for trying the gallery. Press a card to read its record. Swipe, use the navigation buttons, or press the left and right arrow keys to move between cards.',
    prev: 'Previous', next: 'Next', flip: 'Press to turn over', unflip: 'Press to turn back',
    stage: 'Prototype exhibition · Study data', share: 'Specimen link', close: 'Close',
    shareText: 'A study for a fictional work. Copy the URL below.',
    link: 'URL for this card', filename: 'This link opens the local file on this device.',
    collection: 'Specimen card', specimen: 'Study no.', category: 'Category', material: 'Material (fictional)',
    medium: 'Format', existence: 'Existence', fiction: 'Fictional', origin: 'Origin', mock: 'Prototype study',
    missing: 'Study number unavailable. Another card is on display.'
  }
};
const el = id => document.getElementById(id);
function read(store, key) {
  try { return window[store].getItem('unnecessary-being.' + key); } catch { return null; }
}
function write(store, key, value) {
  try { window[store].setItem('unnecessary-being.' + key, value); } catch { /* Storage is optional. */ }
}
const ids = studies.map(work => work.id);
function loadOrder() {
  try {
    const saved = JSON.parse(read('sessionStorage', 'order'));
    if (Array.isArray(saved) && saved.length === ids.length && new Set(saved).size === ids.length && saved.every(id => ids.includes(id))) return saved;
  } catch { /* Start a fresh sequence after a fixture update. */ }
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  write('sessionStorage', 'order', JSON.stringify(order));
  return order;
}
const order = loadOrder();
const requested = new URL(location.href).searchParams.get('study');
const last = order.indexOf(read('sessionStorage', 'last'));
let position = order.includes(requested) ? order.indexOf(requested) : (last + 1) % order.length;
let invalidLink = requested !== null && !order.includes(requested);
let language = read('localStorage', 'language') === 'en' ? 'en' : 'ja';
let reverse = false;
function span(text, className) {
  const element = document.createElement('span');
  element.className = className;
  element.textContent = text;
  return element;
}
function showSide() {
  const t = copy[language];
  el('card').setAttribute('aria-pressed', String(reverse));
  el('front').setAttribute('aria-hidden', String(reverse));
  el('back').setAttribute('aria-hidden', String(!reverse));
  el('hint').textContent = reverse ? t.unflip : t.flip;
}
function render() {
  const work = studies.find(item => item.id === order[position]);
  const entry = work[language];
  const t = copy[language];
  document.documentElement.lang = language;
  document.title = language === 'ja' ? '無用生成 — UNNECESSARY BEING' : 'UNNECESSARY BEING — 無用生成';
  for (const lang of ['ja','en']) el(lang).setAttribute('aria-pressed', String(lang === language));
  for (const id of ['statement','about','stage','share','close']) el(id).textContent = t[id];
  el('prevLabel').textContent = t.prev;
  el('nextLabel').textContent = t.next;
  el('exhibit').setAttribute('aria-label', t.collection);
  const media = el('media');
  media.replaceChildren();
  if (work.image) {
    const image = new Image();
    image.alt = entry.alt;
    image.src = work.image;
    image.draggable = false;
    media.append(image);
  } else {
    const wrap = span('', 'poem-wrap');
    const poem = span(work.poem, 'poem');
    poem.lang = 'ja';
    wrap.append(poem);
    if (language === 'en') wrap.append(span(work.translation, 'translation'));
    media.append(wrap);
  }
  el('number').textContent = work.id;
  el('record').textContent = t.specimen + '  ' + work.id;
  const field = entry.medium ? 'medium' : 'material';
  const fields = [[t.category,entry.category],[t[field],entry[field]],[t.existence,t.fiction],[t.origin,t.mock]];
  el('fields').replaceChildren(...fields.map(([key,value]) => {
    const row = span('', 'row');
    row.append(span(key, 'key'),span(value, 'value'));
    return row;
  }));
  el('note').textContent = entry.note || '';
  el('notice').hidden = !invalidLink;
  el('notice').textContent = invalidLink ? t.missing : '';
  el('announce').textContent = t.specimen + ' ' + work.id;
  write('sessionStorage', 'last', work.id);
  showSide();
}
function navigate(delta) {
  invalidLink = false;
  position = (position + delta + order.length) % order.length;
  reverse = false;
  // Reset both faces before displaying another accession.
  const card = el('card');
  card.classList.add('switching');
  render();
  void card.offsetWidth;
  card.classList.remove('switching');
  if (requested !== null) {
    const url = new URL(location.href);
    url.searchParams.set('study', order[position]);
    try { history.replaceState(null, '', url); } catch { /* Some file viewers disallow history changes. */ }
  }
}
for (const lang of ['ja','en']) {
  el(lang).onclick = () => {
    language = lang;
    write('localStorage','language',lang);
    render();
  };
}
el('next').onclick = () => navigate(1);
el('prev').onclick = () => navigate(-1);
document.addEventListener('keydown', event => {
  if (el('dialog').open || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    navigate(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
const card = el('card');
let start;
let consumed = false;
card.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  start = {id:event.pointerId, x:event.clientX, y:event.clientY};
  consumed = false;
  card.setPointerCapture(event.pointerId);
};
card.onpointercancel = () => { start = null; };
card.onpointerup = event => {
  if (start?.id !== event.pointerId) return;
  const dx = event.clientX - start.x, dy = event.clientY - start.y;
  start = null;
  consumed = Math.max(Math.abs(dx), Math.abs(dy)) > 12;
  if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) navigate(dx < 0 ? 1 : -1);
};
card.onclick = event => {
  if (consumed && event.detail !== 0) { consumed = false; return; }
  reverse = !reverse;
  showSide();
};
function openDialog(mode) {
  const t = copy[language];
  const share = mode === 'share';
  el('dialogTitle').textContent = share ? t.specimen + ' ' + order[position] : t.about;
  el('dialogBody').textContent = share ? t.shareText : t.description;
  el('shareUrl').hidden = !share;
  if (share) {
    const url = new URL(location.href);
    url.searchParams.set('study', order[position]);
    el('shareUrl').value = url.href;
    el('shareUrl').setAttribute('aria-label', t.link);
    if (url.protocol === 'file:') el('dialogBody').textContent += '\n' + t.filename;
  }
  el('dialog').showModal();
  if (share) el('shareUrl').select();
}
el('share').onclick = () => openDialog('share');
el('about').onclick = () => openDialog('about');
render();
