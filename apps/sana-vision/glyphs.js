// 6SEG alphabet-v3。どの線が点くかはSANA LANGUAGE本体と同一(tests/sana-vision.test.mjs で照合)。
// 線の位置は作者の見本から実測。文字の幅と高さを100とし、太さ12の6本が互いに触れない。
export const STROKE = 12;
export const SEG = {T:[27.7,0,72.3,0], UL:[0,0,40.7,40.7], UR:[100,0,59.3,40.7], LL:[0,100,40.7,59.3], LR:[100,100,59.3,59.3], B:[27.7,100,72.3,100]};
const ORDER = ['T','UL','UR','LL','LR','B'];
export const SANA_FONT = {
  a:["T","UL","UR","LR"], b:["UL","LL","LR","B"], c:["T","UL","LL","B"], d:["T","UR","LR"],
  e:["T","UL","B"], f:["T","UL"], g:["T","UL","LL","LR","B"], h:["UL","LL","LR"], i:["T","B"],
  j:["UR","B"], k:["UL","UR","LL"], l:["LL","B"], m:["UL","UR","LR"], n:["UL","LR"],
  o:["T","UL","UR","B"], p:["T","UL","UR","LL","B"], q:["T","UL","UR","LR","B"], r:["UL","UR","LL","B"],
  s:["T","LR","B"], t:["T","LL"], u:["LL","LR","B"], v:["LL","LR"], w:["UL","UR","LL","LR","B"],
  x:["UL","UR","LL","LR"], y:["UL","UR","LR","B"], z:["T","UR","B"],
  "0":["T","UL","UR"], "1":["UR","LL"], "2":["T","UR","LL","B"], "3":["T","UR","LR","B"],
  "4":["T","UL","UR","LL","LR"], "5":["T","UL","LR","B"], "6":["UR","LL","LR","B"], "7":["T","UR","LL"],
  "8":["T","UL","UR","LL","LR","B"], "9":["T","UL","UR","LL"],
  ".":["B"], ",":["UL"], "!":["LR","B"], "?":["LL"], ":":["UR"], ";":["UR","LR"],
  "-":["T","UL","LR"], "_":["B"], "/":["UL","B"], "|":["UL","LR"]
};
const NS = 'http://www.w3.org/2000/svg';
function glyph(ch, index) {
  const on = new Set(SANA_FONT[ch] || []);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-19 -8 138 116');
  for (const name of ORDER) {
    const line = document.createElementNS(NS, 'line');
    ['x1','y1','x2','y2'].forEach((key, i) => line.setAttribute(key, SEG[name][i]));
    line.setAttribute('class', on.has(name) ? 'on' : 'off');
    line.style.setProperty('--i', index);
    svg.append(line);
  }
  return svg;
}
// 語(空白区切り)ごとに折り返せるよう束ねる。読み上げには綴りを渡す。
export function renderGlyphs(element, text) {
  const words = text.toLowerCase().split(' ');
  element.style.setProperty('--n', Math.max(5, ...words.map(word => word.length)));
  element.setAttribute('aria-label', text.trim() ? `SANA: ${text}` : 'SANA');
  let index = 0;
  element.replaceChildren(...words.map(word => {
    const group = document.createElement('span');
    group.append(...[...word].map(ch => glyph(ch, index++)));
    return group;
  }));
}
export function renderBlank(element, count = 6) {
  element.style.setProperty('--n', count);
  element.setAttribute('aria-label', 'SANA');
  const group = document.createElement('span');
  for (let i = 0; i < count; i++) group.append(glyph('', i));
  element.replaceChildren(group);
}
