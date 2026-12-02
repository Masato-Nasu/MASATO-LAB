const entry = {
  title: 'SEQUENCE MICROSCOPE', slug: 'sequence-microscope',
  description: '数列顕微鏡。17種類の数列を13種類の座標変換で展開し、等密度乱数やシャッフル標本と並べて秩序を探る実験観測装置。',
  image: '/apps/sequence-microscope/field.svg', imageRatio: '1:1', imageFit: 'contain',
  appUrl: 'https://masato-lab.pages.dev/apps/sequence-microscope/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/sequence-microscope',
  category: 'art-concept', platform: 'web', platforms: ['web'], toolsPlacement: 'main',
  tags: ['数列', 'Mathematics', 'Visualization', 'PWA']
};
export function ensureSequenceMicroscope(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const existing = items.find(item => item?.slug === entry.slug || item?.title?.trim().toUpperCase() === entry.title || item?.appUrl === entry.appUrl);
  return {...data, tools: existing ? items.map(item => item === existing ? {...entry, ...item, slug: entry.slug, appUrl: entry.appUrl, repoUrl: entry.repoUrl} : item) : [...items, {...entry}]};
}

