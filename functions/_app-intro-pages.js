// Explanation pages (/tools/<slug>) for apps whose cards used to open the app directly.
// The long description is only used on the detail page; the card text stays as it is.
const pages = [
  {
    title: 'BROKEN AI',
    slug: 'broken-ai',
    description: `学習するほど壊れていく、架空の知能装置です。正式名称は CNI-01（クローズド天然インテリジェンス）。AIのように話しますが、AIモデルは使っていません。装置の中のルールだけで、その場で「真面目な不条理」を返します。

【使い方】
質問や言葉を入力して送信すると、BROKEN AI が答えます（PCは Ctrl / ⌘ + Enter でも送信できます）。
話しかけるほど故障が進み、軽度 → 中度 → 重度 → 末期 と変わっていきます。「設定」を開くと、故障率・対話サイクル・蓄積語句・自己信頼度・受信キーワードが見られます。日本語と英語の切り替えにも対応しています。

【知っておくこと】
・入力した言葉は外部に送信されません。APIキーも不要です。
・会話と故障の状態は、このブラウザの中に保存されます。「会話を新規作成」しても故障と記憶は残ります。「完全初期化」で工場出荷状態に戻ります。
・答えは役に立つとは限りません。重要な判断には使わないでください。`,
    image: '/apps/broken-ai/icon.png',
    imageFit: 'contain',
    appUrl: '/apps/broken-ai/',
    repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/broken-ai',
    category: 'art-concept',
    platforms: ['web', 'ai'],
    tags: ['CNI', 'Neo-Dada', 'Local'],
    toolsPlacement: 'other',
    toolsPlacementEdited: true
  },
  {
    title: 'SANA LENS',
    slug: 'sana-lens',
    description: `SANA文字にカメラをかざすと、日本語の訳が重なって表示されます。SANA LENS は、人工言語 SANA の 6SEG 文字（6本の線で描く文字）をカメラで読み取り、日本語に直すアプリです。読み取った行を残しながら、見開きの文章を続けて読めます。

【使い方】
1. 「カメラ起動」を押し、6SEG文字を画面の枠に合わせます。
2. 読み取ったSANA語と日本語訳が、下の結果欄に出ます。
3. 「保持」で読めた行を残し、「新規ページ」で次のページへ進みます。
4. 日本語 / English を切り替えられます。「設定」では、撮影してじっくり読む「詳細読取」、1行かページ全体かの読取モード、画像の回転ができます。「履歴」で過去の読取も見られます。

読み取るコツ：図版・見出し・ページの縁は避けて、文字だけが枠に入るようにします。読み間違いは、設定画面で認識したSANA語を直して訳し直せます。

【知っておくこと】
・文字の認識と日本語への復元は、端末の中で処理されます。読取履歴も端末内にだけ保存され、外部には送信されません。
・英語訳は、ブラウザの端末内翻訳を優先して使います。対応していないときだけ、任意で自分のOpenAI APIキー（BYOK）を使えます。
・カメラが使えるブラウザが必要です。初回はカメラの許可を求められます。
・読み取る文字は SANA LANGUAGE で作れます。まだ試験版（ALPHA）です。`,
    image: '/apps/sana-language/icons/icon-512.png',
    imageFit: 'contain',
    appUrl: '/apps/sana-language/lens/',
    repoUrl: 'https://github.com/Masato-Nasu/SANA-LANGUAGE/tree/main/lens',
    category: 'language-learning',
    platform: 'web',
    tags: ['SANA', 'OCR', 'PWA'],
    toolsPlacement: 'other',
    toolsPlacementEdited: true
  }
];

const key = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g, '');
const matches = (item, page) => {
  if (!item) return false;
  if (item.slug === page.slug) return true;
  const title = key(item.title);
  if (title === key(page.title)) return true;
  // The handover notes call SANA LENS "LENZ" as well.
  return page.slug === 'sana-lens' && title === 'sanalenz';
};

export function ensureAppIntroPages(data) {
  if (!data) return data;
  const tools = Array.isArray(data.tools) ? data.tools.slice() : [];
  for (const page of pages) {
    const index = tools.findIndex(item => matches(item, page));
    // Keep whatever the editor saved (image, links, placement); only the
    // explanation text and a stable slug come from here.
    if (index < 0) tools.push({...page});
    else tools[index] = {...page, ...tools[index], slug: page.slug, description: page.description};
  }
  return {...data, tools};
}
