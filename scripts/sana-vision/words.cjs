// vocabulary.txt をSANA LANGUAGE本体の辞書と照合し、3言語の語彙をJSONで出力する。
const fs = require('fs'), path = require('path');
const sana = require('./extract.cjs')(path.join(__dirname, '../../apps/sana-language/index.html'));
// 画面での読みやすさのための表記。サナ語は辞書の語のものをそのまま使う。
const SHOW = {'俎板':'まな板','御玉':'お玉','塵箱':'ごみ箱','擂り鉢':'すり鉢','薬缶':'やかん','焜炉':'コンロ','桜ん坊':'さくらんぼ','ジャガ芋':'じゃがいも','さしみ':'刺身','からあげ':'唐揚げ','ふでばこ':'筆箱','むしめがね':'虫眼鏡','つめきり':'爪切り','イチジク':'いちじく','大蒜':'にんにく','胡瓜':'きゅうり','葡萄':'ぶどう','林檎':'りんご','苺':'いちご','西瓜':'すいか','玉蜀黍':'とうもろこし','菠薐草':'ほうれん草','カボチャ':'かぼちゃ','饂飩':'うどん','蕎麦':'そば','天麩羅':'天ぷら','ギョーザ':'餃子','賽子':'さいころ','螺子':'ねじ','発条':'ばね','鬘':'かつら','蒲公英':'たんぽぽ','向日葵':'ひまわり','薔薇':'バラ','ラン':'蘭','羊歯':'シダ','団栗':'どんぐり','栗鼠':'リス','驢馬':'ロバ','麒麟':'キリン','駱駝':'ラクダ','川獺':'カワウソ','海豹':'アザラシ','鸚鵡':'オウム','駝鳥':'ダチョウ','飛蝗':'バッタ','蚯蚓':'ミミズ','蝸牛':'カタツムリ','蜻蛉':'トンボ','甲虫':'カブトムシ','海月':'クラゲ','烏賊':'イカ','蛸':'タコ','蜥蜴':'トカゲ','鼬':'イタチ','蠅':'ハエ','竹の子':'たけのこ','蜜柑':'みかん','葉書':'はがき','ごきぶり':'ゴキブリ','タバコ':'たばこ','石榴':'ざくろ','雲丹':'ウニ','牡蠣':'カキ','錨':'いかり'};
const nouns = new Map();
for (const entry of sana.DICT) if (entry.pos === 'noun' && !nouns.has(entry.ja)) nouns.set(entry.ja, entry);
const out = [];
for (const line of fs.readFileSync(path.join(__dirname, 'vocabulary.txt'), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [en, ja, more] = line.split('|').map(part => part.trim());
  const prompts = [en, ...more.split(',').map(part => part.trim()).filter(Boolean)];
  const word = {en: en.replace(/^(mouse|bat|crane) (animal|bird)$/, '$1'), ja: '', sana: null};
  if (ja.startsWith('=')) { word.ja = ja.slice(1); word.sana = sana.chunksToSana(sana.translate(word.ja)); } // 辞書の語を組み合わせた句
  else {
    const names = ja.split('/'), key = names.find(name => nouns.has(name));
    word.ja = key ? SHOW[key] || key : names[0].replace('（ふうしゃ）', '');
    if (key) {
      const entry = nouns.get(key);
      word.sana = sana.nounToken(entry);
      if (entry.yomi !== word.ja) word.yomi = entry.yomi;
      if (key !== word.ja) word.key = key;
    }
  }
  out.push({word, prompts});
}
process.stdout.write(JSON.stringify(out));
