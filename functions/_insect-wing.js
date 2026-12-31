const entry = {
  title: 'INSECT WING', slug: 'insect-wing',
  description: `虫の羽根の動きのシミュレーションです。自分で設計したからくりを、指で回して動かします。羽ばたきながら、羽根の取り付け角度が変わります。

【遊び方】
1. 下の画面で、クランクを時計回りに指で回します。弾くと、しばらく回り続けます。
2. 上の画面は、なぞると向きが変わり、2本指で近づけます。
3. 「目」「羽根」を押すと、そこを大きく見られます。

【仕組み】
・クランクが中央の台を上下させ、羽根が羽ばたきます。
・同じ軸のカムがプッシュロッドを押し上げ、羽根の取り付け角度が0°から27°まで変わります。
・目のような2つの球は、羽根とつながって動きます。

【知っておくこと】
・動きは、設計したCADデータの寸法から計算しています。
・記録も通信もしません。一度開けば、通信がない所でも遊べます。

元のからくりの動画: https://youtu.be/q1lWgRQiBzc`,
  image: '/apps/insect-wing/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/insect-wing/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/insect-wing',
  category: 'art-concept', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2027-01-01', tags: ['3D', 'MECHANISM', 'KARAKURI', 'PWA']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureInsectWing(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/insect-wing');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
