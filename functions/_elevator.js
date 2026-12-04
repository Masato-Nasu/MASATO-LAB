const entry = {
  title: 'ELEVATOR', slug: 'elevator',
  description: '扉の向こうには、もう一台のエレベーター。階を選び、到着音を聞き、自分のタイミングで次のかごへ歩く、一人称のインタラクティブアート。Every arrival is another departure.',
  image: '/apps/elevator/icon-512.png', imageRatio: '1:1', imageFit: 'contain',
  appUrl: 'https://masato-lab.pages.dev/apps/elevator/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/elevator',
  category: 'art-concept', platform: 'web', platforms: ['web'], toolsPlacement: 'main',
  tags: ['Interactive Art', '空間', 'Sound', 'PWA']
};
export function ensureElevator(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || item?.title?.trim().toUpperCase() === entry.title || item?.appUrl === entry.appUrl);
  return {...data, tools: existing ? items.map(item => item === existing ? {...entry, ...item, slug: entry.slug, appUrl: entry.appUrl, repoUrl: entry.repoUrl} : item) : [...items, {...entry}]};
}

