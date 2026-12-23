// サナ語の読み上げ。端末に入っている日本語の声に、サナ語の綴りどおりの拍を仮名で渡す。
// サナ語は開音節(子音+母音)と「ん」でできているため、日本語の声なら綴りのとおりに発音できる。
const ROWS = {'': 'アイウエオ', k: 'カキクケコ', g: 'ガギグゲゴ', s: 'サシスセソ', z: 'ザジズゼゾ', t: 'タチツテト', d: 'ダヂヅデド',
  n: 'ナニヌネノ', h: 'ハヒフヘホ', b: 'バビブベボ', p: 'パピプペポ', m: 'マミムメモ', r: 'ラリルレロ', l: 'ラリルレロ'};
const SMALL = {a: 'ャ', u: 'ュ', o: 'ョ', e: 'ェ', i: ''};
const HEAD = {sh: 'シ', ch: 'チ', j: 'ジ', ky: 'キ', gy: 'ギ', ny: 'ニ', hy: 'ヒ', by: 'ビ', py: 'ピ', my: 'ミ', ry: 'リ'};
const ODD = {ya: 'ヤ', yu: 'ユ', yo: 'ヨ', yi: 'イ', ye: 'イェ', wa: 'ワ', wi: 'ウィ', we: 'ウェ', wo: 'ヲ', wu: 'ウ', tsa: 'ツァ', tsi: 'ツィ', tsu: 'ツ', tse: 'ツェ', tso: 'ツォ',
  fa: 'ファ', fi: 'フィ', fu: 'フ', fe: 'フェ', fo: 'フォ', va: 'ヴァ', vi: 'ヴィ', vu: 'ヴ', ve: 'ヴェ', vo: 'ヴォ'};
export function toKana(text) {
  return text.toLowerCase().replace(/(sh|ch|ts|[kgnhbpmr]y|[kgsztdnhbpmyrwfjvl])?([aiueo])|n|[^a-z]+|[a-z]/g, (part, head = '', vowel) => {
    if (part === 'n') return 'ン';
    if (!vowel) return /[a-z]/.test(part) ? '' : ' ';
    if (HEAD[head]) return HEAD[head] + SMALL[vowel];
    return ODD[part] || ROWS[head]['aiueo'.indexOf(vowel)];
  }).trim();
}
const speech = globalThis.speechSynthesis;
export const canSpeak = Boolean(speech && globalThis.SpeechSynthesisUtterance);
if (canSpeak) speech.getVoices(); // 声の一覧は遅れて届くため、先に要求しておく
let current = null;
export function stopSpeaking() {
  if (!current) return;
  const {done} = current;
  current = null;
  speech.cancel();
  done(true);
}
// done(ok) は、読み終えたとき・止めたとき・声が出せなかったときに1度だけ呼ばれる。
export function speak(text, done) {
  stopSpeaking();
  const voices = speech.getVoices(), japanese = voices.filter(voice => /^ja([-_]|$)/i.test(voice.lang));
  if (voices.length && !japanese.length) { done(false); return; }
  const line = new SpeechSynthesisUtterance(toKana(text)), job = current = {done, line};
  line.lang = 'ja-JP';
  line.voice = japanese.find(voice => voice.localService) || japanese[0] || null;
  line.rate = 0.8;
  let started = false;
  const finish = ok => { clearTimeout(timer); if (current === job) { current = null; done(ok); } };
  const timer = setTimeout(() => { if (!started) { speech.cancel(); finish(false); } }, 4000);
  line.onstart = () => { started = true; clearTimeout(timer); };
  line.onend = () => finish(true);
  line.onerror = () => finish(false);
  speech.speak(line);
}
