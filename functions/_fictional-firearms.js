const entry = {
  title: 'FICTIONAL FIREARMS', slug: 'fictional-firearms',
  description: `自分で設計した架空の拳銃3丁を、手に取って動かす作品です。百十四年式、HYPENYX、G2026。どれも実在しません。

【遊び方】
1. コンクリートの上の銃に触れて、拾います。
2. 後ろをつまんで右へ引くと、薬室が見えます。最後まで引いて離すと、弾が1発入ります。
3. 「構える」を押し、スマホを動かして照準を的に合わせ、「撃つ」を押します。

【知っておくこと】
・撃ち尽くすと、開いたまま止まります。弾倉を替えると続けて撃てます。
・薬室に1発入れてから弾倉を替えると、満タンより1発多く撃てます。
・9mmと.45では、反動、音、弾の跡が違います。
・狙えるのはスマホだけです。センサーの許可を求められたら、許可してください。LINEなどのアプリ内の画面では使えないことがあります。ChromeやSafariで開いてください。
・大きな音が出ます。
・端末に残すのは照準の向きの設定だけで、どこにも送りません。一度開けば、通信がない所でも遊べます。

操作音: BigSoundBank「Pistol, cocking #2」（CC0）`,
  image: '/apps/fictional-firearms/card.jpg', imageRatio: '16:10', imageFit: 'cover',
  appUrl: '/apps/fictional-firearms/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/fictional-firearms',
  category: 'game', platform: 'web', platforms: ['web'], toolsPlacement: 'other', toolsPlacementEdited: true,
  date: '2026-12-31', tags: ['3D', 'INDUSTRIAL DESIGN', 'MOTION', 'PWA']
};
// 編集画面で保存された内容(掲載先・画像など)を優先し、未登録のときだけ追加する。
export function ensureFictionalFirearms(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title || '').normalize('NFKC').trim() === entry.title
    || String(item?.appUrl || '').replace(/^https:\/\/masato-lab\.(?:pages\.dev|com)/, '').replace(/\/$/, '') === '/apps/fictional-firearms');
  const make = () => ({...entry, platforms: [...entry.platforms], tags: [...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items, make()]};
}
