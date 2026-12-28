const entry = {
  title: 'VIRTUAL ARENA', slug: 'virtual-arena',
  description: `携帯を傾けて操縦する、3Dのロボット対戦ゲームです。性格の違う4機から1機を選び、コンピューターの相手と一対一で戦います。

【遊び方】
1. 携帯のブラウザで開き、遊ぶ角度で横向きに両手で持って「この持ち方で始める」を押します。
2. 最初に、実際に動かしながら覚える操作の練習が始まります。
3. 傾けて移動、鋭く傾けるとダッシュ。左を押すと突進してナイフ、右を押し続けると連射、右を上へドラッグするとジャンプ、両方の親指を同時に上へ動かすと大技です。

【知っておくこと】
・舞台は4つ。相手の機体ごとに場所が変わり、戦い方も変わります。
・敵の強さは10段階です。勝つと1つずつ上がります。
・画面が速く動き、光の点滅もあります。気分が悪くなったら、すぐに休んでください。携帯を振り回さず、周りに注意して遊んでください。
・LINEなどのアプリ内の画面では傾きが使えないことがあります。ChromeやSafariで開いてください。
・PCではキーボードで遊べます。`,
  image: '/apps/virtual-arena/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/virtual-arena/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/virtual-arena',
  category: 'game', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2026-12-28', tags: ['GAME', '3D', 'ROBOT', 'TILT', 'PWA']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureVirtualArena(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim().toUpperCase() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/virtual-arena');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
