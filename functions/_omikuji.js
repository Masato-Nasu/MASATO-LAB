const entry = {
  title: 'OMIKUJI', slug: 'omikuji',
  description: '五十円玉を納め、木筒を振り、竹籤と同じ番号の引き出しを開ける。寺社でおみくじを引く所作を再現した作品。観音百籤の漢詩四句を日英の意訳で読み、和紙を持ち帰るか、縄に結ぶことができます。',
  image: '/apps/omikuji/art/offering.webp', imageRatio: '1:1', imageFit: 'cover',
  appUrl: 'https://masato-lab.pages.dev/apps/omikuji/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/omikuji',
  category: 'art-concept', platform: 'web', platforms: ['web'], toolsPlacement: 'main',
  tags: ['おみくじ', '観音百籤', 'DIGITAL RITUAL', 'PWA']
};
export function ensureOmikuji(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || item?.title?.trim().toUpperCase() === entry.title || item?.appUrl === entry.appUrl);
  return {...data, tools: existing ? items.map(item => item === existing ? {...entry, ...item, slug: entry.slug, appUrl: entry.appUrl, repoUrl: entry.repoUrl} : item) : [...items, {...entry}]};
}
