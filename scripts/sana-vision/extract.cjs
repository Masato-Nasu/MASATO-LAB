// SANA LANGUAGE本体のindex.htmlから変換エンジンをそのまま読み出す(本体は変更しない)。
const fs = require('fs'), vm = require('vm');
module.exports = file => {
  const html = fs.readFileSync(file, 'utf8');
  const start = html.indexOf('<script>\n') + 9, source = html.slice(start, html.indexOf('</script>', start));
  // 画面部品の代わり。辞書と変換関数の定義が済めばよく、その後の画面処理の失敗は無視できる。
  const el = new Proxy(function () {}, {
    get: (_, key) => key === Symbol.toPrimitive ? () => '' : key === 'length' ? 0 : key === Symbol.iterator ? function* () {} : el,
    apply: () => el, set: () => true, construct: () => el
  });
  const context = {console, document: el, window: el, navigator: el, localStorage: {getItem: () => null, setItem() {}},
    location: {search: '', hash: '', href: ''}, setTimeout() {}, requestAnimationFrame() {}, URL, TextEncoder, TextDecoder, Image: el, matchMedia: () => el, addEventListener() {}};
  vm.createContext(context);
  try { vm.runInContext(source, context); } catch (error) { if (!(error instanceof Error) && !error?.stack) throw error; }
  return vm.runInContext('({SEED_VISION:typeof SEED_VISION==="undefined"?[]:SEED_VISION,DICT,addRootGuarded,nounToken,translate,chunksToSana,SANA_FONT})', context);
};
