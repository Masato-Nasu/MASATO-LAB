const entry = {
  title: 'リングー', slug: 'ringoo',
  description: `AからKまでを輪につないだトランプゲームです。Kの次はA。いちばん強い数字がありません。相手はコンピュータです。

【遊び方】
1. 相手の強さを「よわい・ふつう・つよい」から選びます。12枚ずつ配られます。
2. 手札から2枚選び、「せーの！」で同時に出します。
3. 自分の2枚の、輪の近い側の間に入った相手の札をもらいます。もらった札の数字が点です。
4. 6回出して、点の多い方の勝ちです。

【知っておくこと】
・Aは1点、Jは11点、Qは12点、Kは13点です。
・お互いに1枚ずつ取り合うこともあります。
・同じ数字を2枚出すと、何も取れません。
・コンピュータは、あなたの手札を見ていません。
・音が出ます。
・記録は残さず、どこにも送りません。
・一度開けば、通信がない所でも遊べます。`,
  image: '/apps/ringoo/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/ringoo/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/ringoo',
  category: 'game', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2026-12-31', tags: ['GAME', 'CARD GAME', '1 PLAYER', 'PWA']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureRingoo(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/ringoo');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
