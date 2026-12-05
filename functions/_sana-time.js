const entry = {
  title: 'SANA TIME SERVICE', slug: 'sana-time',
  description: '明日までの残り時間をマイナスで表示し、毎分時報を放送する時計。日本標準時の翌日午前0時が基準です。作者自身がデザインした腕時計の反転液晶を再構成した7セグ表示を採用。AI・APIキー不要。',
  image: '/apps/sana-time/lcd.svg', imageRatio: '16:10', imageFit: 'contain',
  appUrl: 'https://masato-lab.pages.dev/apps/sana-time/',
  repoUrl: 'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/sana-time',
  category: 'art-concept', platform: 'web', platforms: ['web'], toolsPlacement: 'main',
  tags: ['SANA','TIME','LCD','CONCEPT ART']
};
export function ensureSanaTime(data) {
  if (!data) return data;
  const items = Array.isArray(data.tools) ? data.tools : [];
  const matches = item => item?.slug === entry.slug || String(item?.title||'').trim().toUpperCase() === entry.title || String(item?.appUrl||'').replace(/^https:\/\/masato-lab\.pages\.dev/,'').replace(/\/$/,'') === '/apps/sana-time';
  const existing = items.find(matches);
  const make = () => ({...entry,platforms:[...entry.platforms],tags:[...entry.tags]});
  return {...data, tools: existing ? items.map(item => item === existing ? {...make(), ...item, slug: entry.slug} : item) : [...items,make()]};
}
