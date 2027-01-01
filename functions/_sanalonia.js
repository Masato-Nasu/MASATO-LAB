const entry = {
  title: 'サナロニア', slug: 'sanalonia',
  description: `SANA百科事典の世界にある石の街を、実物大で散歩します。看板も本も、読めるサナ語で書かれています。右下の「翻訳」で日本語になります。家は1,798軒あり、名前も部屋の中身も一軒ごとに違います。記録も送信もしません。最初に約35MBを読み込みます。`,
  image: '/apps/sanalonia/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/sanalonia/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/sanalonia',
  category: 'art-concept', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2027-01-01', tags: ['3D', 'SANA', 'WALK']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureSanalonia(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/sanalonia');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
