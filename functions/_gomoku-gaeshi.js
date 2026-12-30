const entry = {
  title: '五目返し', slug: 'gomoku-gaeshi',
  description: `五目並べに、挟むと裏返るルールを加えたゲームです。二人でも、コンピュータとでも遊べます。盤は上下左右がつながっていて、指でずらすと同じ盤面がどこまでも続きます。角も端もありません。

【遊び方】
1. 盤の下で、相手を「ふたり」か、コンピュータの「よわい・ふつう・つよい」から選びます。黒から交互に石を置きます。
2. 縦・横・斜めに挟んだ相手の石は、自分の色になります。
3. 五つ以上並んだ列を、同時に三本持てば勝ちです。

【知っておくこと】
・作った列も、裏返されると消えます。
・画面の端で切れて見える列も、反対側へつながっています。盤をずらして確かめられます。
・コンピュータの手は端末の中で計算します。離れた相手との対戦はありません。
・途中の盤面と勝敗の数は端末の中だけに保存し、どこにも送りません。
・一度開けば、通信がない所でも遊べます。`,
  image: '/apps/gomoku-gaeshi/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/gomoku-gaeshi/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/gomoku-gaeshi',
  category: 'game', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2026-12-30', tags: ['GAME', 'BOARD GAME', '1-2 PLAYERS', 'PWA']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureGomokuGaeshi(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/gomoku-gaeshi');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
