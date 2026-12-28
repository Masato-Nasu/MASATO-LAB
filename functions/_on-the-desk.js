const entry = {
  title: '机の上のやつら', slug: 'on-the-desk',
  description: `ブロックで作った10体のキャラが、机の上で動くパズルアクションです。黄色い主人公が仲間を頭にのせて運び、足場にして、ランプまで行きます。

キャラクターデザイン by Sana

【遊び方】
1. 左右のボタンで歩き、「ジャンプ」でとびます。
2. 仲間の前で「もつ」、行きたい所で「おく」を押します。置く前に、落ち着く位置が薄く見えます。
3. ランプまで着けば、その面は終わりです。全20面あります。

【知っておくこと】
・仲間の使い道は体型で決まります。長いやつは橋に、背の高いやつは登れる柱になります。
・動けなくなったら「やり直す」を押してください。上の「1 / 20」を押すと好きな面を選べます。
・PCでは矢印キーで遊べます。`,
  image: '/apps/on-the-desk/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/on-the-desk/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/on-the-desk',
  category: 'game', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2026-12-28', tags: ['GAME', 'PUZZLE', 'BLOCK', 'PWA']
};
// 編集画面で保存された内容を優先し、未登録のときだけ追加する。
export function ensureOnTheDesk(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/on-the-desk');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
