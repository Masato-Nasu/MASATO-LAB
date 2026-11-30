const installButton = document.getElementById('install');
const guide = document.getElementById('install-guide');
const standalone = matchMedia('(display-mode: standalone)');
const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let promptEvent;
let installed = false;
function label(ja, en) { return document.documentElement.lang === 'en' ? en : ja; }
function update() {
  installButton.hidden = installed || standalone.matches || navigator.standalone === true;
  installButton.textContent = label('アプリを追加', 'Install app');
  guide.querySelector('h2').textContent = label('OMIKUJIを追加', 'Install OMIKUJI');
  guide.querySelector('p').textContent = ios
    ? label('Safariの共有メニューで「ホーム画面に追加」を選び、「追加」を押してください。', 'In Safari, open Share, choose Add to Home Screen, then tap Add.')
    : label('ブラウザのメニューから「アプリをインストール」または「ホーム画面に追加」を選んでください。項目が見つからない場合はChromeまたはEdgeで開いてください。', 'Choose Install app or Add to Home screen in your browser menu. If neither appears, open this page in Chrome or Edge.');
  guide.querySelector('button').textContent = label('閉じる', 'Close');
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  promptEvent = event;
});
installButton.onclick = async () => {
  if (!promptEvent) { guide.showModal(); return; }
  const event = promptEvent;
  promptEvent = null;
  try { await event.prompt(); await event.userChoice; } catch { guide.showModal(); }
};
window.addEventListener('appinstalled', () => { installed = true; promptEvent = null; guide.close(); update(); });
standalone.addEventListener('change', update);
new MutationObserver(update).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
update();
