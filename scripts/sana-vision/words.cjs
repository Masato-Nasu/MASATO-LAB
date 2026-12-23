// vocabulary.txt をSANA LANGUAGE本体の辞書と照合し、3言語の語彙をJSONで出力する。
const fs = require('fs'), path = require('path');
const sana = require('./extract.cjs')(path.join(__dirname, '../../apps/sana-language/index.html'));
// 画面での読みやすさのための表記。サナ語は辞書の語のものをそのまま使う。
const SHOW = {'俎板':'まな板','御玉':'お玉','塵箱':'ごみ箱','擂り鉢':'すり鉢','薬缶':'やかん','焜炉':'コンロ','桜ん坊':'さくらんぼ','ジャガ芋':'じゃがいも','さしみ':'刺身','からあげ':'唐揚げ','ふでばこ':'筆箱','むしめがね':'虫眼鏡','つめきり':'爪切り','イチジク':'いちじく','大蒜':'にんにく','胡瓜':'きゅうり','葡萄':'ぶどう','林檎':'りんご','苺':'いちご','西瓜':'すいか','玉蜀黍':'とうもろこし','菠薐草':'ほうれん草','カボチャ':'かぼちゃ','饂飩':'うどん','蕎麦':'そば','天麩羅':'天ぷら','ギョーザ':'餃子','賽子':'さいころ','螺子':'ねじ','発条':'ばね','鬘':'かつら','蒲公英':'たんぽぽ','向日葵':'ひまわり','薔薇':'バラ','ラン':'蘭','羊歯':'シダ','団栗':'どんぐり','栗鼠':'リス','驢馬':'ロバ','麒麟':'キリン','駱駝':'ラクダ','川獺':'カワウソ','海豹':'アザラシ','鸚鵡':'オウム','駝鳥':'ダチョウ','飛蝗':'バッタ','蚯蚓':'ミミズ','蝸牛':'カタツムリ','蜻蛉':'トンボ','甲虫':'カブトムシ','海月':'クラゲ','烏賊':'イカ','蛸':'タコ','蜥蜴':'トカゲ','鼬':'イタチ','蠅':'ハエ','竹の子':'たけのこ','蜜柑':'みかん','葉書':'はがき','ごきぶり':'ゴキブリ','タバコ':'たばこ','石榴':'ざくろ','雲丹':'ウニ','牡蠣':'カキ','錨':'いかり'};
const nouns = new Map();
for (const entry of sana.DICT) if (entry.pos === 'noun' && !nouns.has(entry.ja)) nouns.set(entry.ja, entry);
// 辞書にない語の名前は、SANA LANGUAGE本体の語形成の関数(読みの拍を逆順に並べ、-ro を付ける)にそのまま渡して作る。
// 登録済みの全単語と衝突しない形が返る。本体の辞書ファイルは書き換えない。
const numerals = require('../../apps/sana-language/sana-numerals.js');
const hira = text => text.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 96));
const READ = {'急須':'きゅうす','食器洗い機':'しょっきあらいき','栓抜き':'せんぬき','缶切り':'かんきり','計量カップ':'けいりょうかっぷ','漏斗':'ろうと','茶筒':'ちゃづつ','コピー機':'こぴーき','ＣＤ':'しーでぃー','充電器':'じゅうでんき','鉛筆削り':'えんぴつけずり','画鋲':'がびょう','洗濯籠':'せんたくかご','洗濯ばさみ':'せんたくばさみ','風鈴':'ふうりん','砂時計':'すなどけい','蝶ネクタイ':'ちょうねくたい','手押し車':'ておしぐるま','道具箱':'どうぐばこ','木琴':'もっきん','銅鑼':'どら','気球':'ききゅう','灯籠':'とうろう','風車':'ふうしゃ','時計台':'とけいだい','雪だるま':'ゆきだるま'};
function make(word, reading) {
  if (!/^[ぁ-ゖー]+$/.test(reading || '')) throw Error('読みがありません: ' + word.ja);
  word.sana = sana.nounToken(sana.addRootGuarded(word.ja, reading, 'noun', null, null));
  word.made = 1;
}
const added = new Set(sana.SEED_VISION.map(([ja]) => ja));
const out = [], pending = [];
for (const line of fs.readFileSync(path.join(__dirname, 'vocabulary.txt'), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [en, ja, more] = line.split('|').map(part => part.trim());
  const prompts = [en, ...more.split(',').map(part => part.trim()).filter(Boolean)];
  const word = {en: en.replace(/^(mouse|bat|crane) (animal|bird)$/, '$1'), ja: '', sana: null};
  if (ja.startsWith('=')) { word.ja = ja.slice(1); word.sana = sana.chunksToSana(sana.translate(word.ja)); } // 辞書の語を組み合わせた句
  else {
    const names = ja.split('/'), key = names.find(name => nouns.has(name) && !added.has(name)) || names.find(name => nouns.has(name)); // 元からある語を優先
    word.ja = key ? SHOW[key] || key : names[0].replace('（ふうしゃ）', '');
    if (key) {
      const entry = nouns.get(key);
      word.sana = sana.nounToken(entry);
      if (key !== word.ja) word.key = key;
    } else pending.push([word, READ[word.ja] || hira(word.ja)]);
  }
  out.push({word, prompts});
}
const core = new Map(out.map((row, index) => [row.prompts[0], index])), count = out.length;
for (const line of fs.readFileSync(path.join(__dirname, 'extended.txt'), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [en, kind, ja, reading, parent = ''] = line.split('|').map(part => part.trim());
  const word = {en, ja, sana: null}, entry = nouns.get(ja);
  if (entry) word.sana = sana.nounToken(entry); else pending.push([word, reading]);
  if (parent) { if (!core.has(parent)) throw Error('上位語がありません: ' + parent); word.up = core.get(parent); }
  out.push({word, prompts: [en], kind});
}
for (const [word, reading] of pending) make(word, reading);
// 同音語を分ける数字は、SANAの数詞で読む(例: ujo2ro → ujo ni ro)。
for (const {word} of out) if (/[0-9]/.test(word.sana)) word.say = numerals.pronounceIdentifier(word.sana);
process.stdout.write(JSON.stringify({core: count, rows: out}));
