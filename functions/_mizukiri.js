const entry = {
  title: 'バーチャ水切り', slug: 'mizukiri',
  description: `スマホを石のように握って振る、水切りのゲームです。遠心力が一番かかった瞬間に石が飛び、霧の川を跳ねていきます。

【遊び方】
1. スマホのブラウザで開き、右手か左手を選んで「川に立つ」を押します。センサーの許可を求められたら、許可してください。
2. 画面を上に向け、石のように平たく握ります。
3. 横から、手首を小さく返して振ります。

【知っておくこと】
・スマホは最後まで離さず、周りに人や物がない所で遊んでください。強く振っても回数は伸びません。
・差がつくのは、石の傾きと、水面に平行な振りの正確さです。同じ振りなら、必ず同じ回数になります。
・結果は、測った値と日時が入った画像つきで投稿できます。タグは #バーチャ水切り です。
・記録は端末の中だけに保存し、どこにも送りません。
・LINEなどのアプリ内の画面ではセンサーが使えないことがあります。ChromeやSafariで開いてください。`,
  image: '/apps/mizukiri/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/mizukiri/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/mizukiri',
  category: 'game', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2026-12-30', tags: ['GAME', '3D', 'MOTION', 'RIVER', 'PWA']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureMizukiri(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/mizukiri');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
