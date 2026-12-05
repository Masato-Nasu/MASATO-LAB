const entry = {
  title: 'SANA SEARCH', slug: 'sana-search',
  description: 'もうひとつの世界を検索する。SANAの平行世界に存在する企業、大学、交通機関、個人サイトなどを探索する架空の検索エンジン。MASATO LABの公開アプリも検索でき、検索結果を10件すぐに表示します。OpenAI APIキー（BYOK）で新しい架空サイトを追加し、閲覧したページを深掘りできます。生成データはブラウザーに保存します。',
  image: '/apps/sana-search/icon.svg', imageRatio: '1:1', imageFit: 'contain',
  appUrl: 'https://masato-lab.pages.dev/apps/sana-search/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/sana-search',
  category: 'art-concept', platform: 'web', platforms: ['web','ai'], toolsPlacement: 'main',
  tags: ['SANA','PARALLEL INTERNET','SEARCH','BYOK','AI']
};
export function ensureSanaSearch(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || String(item?.title||'').trim().toUpperCase() === entry.title || String(item?.appUrl||'').replace(/\/$/,'') === entry.appUrl.replace(/\/$/,''));
  return {...data,tools:existing?items.map(item=>item===existing?{...entry,...item,slug:entry.slug,appUrl:entry.appUrl,repoUrl:entry.repoUrl}:item):[...items,{...entry}]};
}
