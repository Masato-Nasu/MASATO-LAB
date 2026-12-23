const entry = {
  title: 'SANA VISION', slug: 'sana-vision',
  description: `物を撮影すると、その名前をサナ語・日本語・英語で表示するアプリです。AIモデルを端末の中で動かすので、APIキーは不要。写真は外部に送信されません。

【使い方】
1. 「START CAMERA」を押します。初回のみ約70MBを読み込みます。
2. 物をひとつ、枠いっぱいに写して「SHOOT」を押します。
3. サナ文字が白く点灯すれば確定です。灰色のときは「?」の付いた候補から選べます。
「LISTEN」を押すと、サナ語を音声で聞けます。
「SELECT PHOTO」で、保存済みの写真も調べられます。

【知っておくこと】
・見分けられるのは、日用品・食べ物・乗り物・動植物など約9,200種類です。珍しい物ほど間違えやすく、似た別の名前が出ることがあります。
・サナ語は SANA LANGUAGE の辞書の語です。辞書にない物は、同じ語形成の規則で作り、そのことを画面に表示します。
・一度読み込めば、オフラインでも使えます。`,
  image: '/apps/sana-vision/card.svg', imageRatio: '16:10', imageFit: 'contain',
  appUrl: 'https://masato-lab.pages.dev/apps/sana-vision/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/sana-vision',
  category: 'language-learning', platform: 'web', platforms: ['web', 'ai'], toolsPlacement: 'other', toolsPlacementEdited: true,
  tags: ['SANA', '6SEG', 'CAMERA', 'PWA']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureSanaVision(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const matches = item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim().toUpperCase() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.pages\.dev/, '').replace(/\/$/, '') === '/apps/sana-vision';
  const existing = items.find(matches);
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
