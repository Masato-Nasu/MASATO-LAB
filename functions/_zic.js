const zic = {
  "title": "ZETA ITERATION CIPHER",
  "slug": "zeta-iteration-cipher",
  "description": "計算結果ではなく計算回数を暗号文にする独自暗号の実験。2系統の非整数ゼータ関数だけで観測桁と二値列を決めるPURE ZETA方式（v0.4）。HMACによる桁選択は不使用、認証専用。256ビット乱数鍵から指数を導出。2015年の構想を2026年に再構成。研究用・機密通信には使用しないでください。",
  "image": "/apps/zeta-iteration-cipher/cover.svg",
  "imageRatio": "4:3",
  "imageFit": "contain",
  "appUrl": "https://masato-lab.pages.dev/apps/zeta-iteration-cipher/",
  "repoUrl": "https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/zeta-iteration-cipher",
  "category": "cipher-security",
  "platform": "web",
  "platforms": [
    "web"
  ],
  "toolsPlacement": "other",
  "tags": [
    "ZETA FUNCTION",
    "CIPHER",
    "MATHEMATICS",
    "EXPERIMENT"
  ]
};
const matchesZic = t => t?.slug === zic.slug || String(t?.title || '').trim().toUpperCase() === zic.title || String(t?.appUrl || '').replace(/\/$/, '') === zic.appUrl.replace(/\/$/, '');

const pureZeta = {
  title: 'DECIMALOOP',
  slug: 'pure-zeta',
  description: '割り算の答えから小数部分を取り出し、次の割り算に使う。そんな繰り返しで文章やファイルを暗号化・復号する研究用PWAです。独自方式X004で、SHAを使わずに合言葉から鍵を作ります。機密情報には使わないでください。',
  image: '/apps/pure-zeta/icon-512.png?v=5',
  imageFit: 'contain',
  category: 'cipher-security',
  platform: 'web',
  platforms: ['web'],
  toolsPlacement: 'other',
  tags: ['CIPHER', 'MATHEMATICS', 'PWA'],
};
const matchesPureZeta = tool => tool?.slug === pureZeta.slug || ['DECIMALOOP','MULTIPLY DECIMAL LOOP','DECIMAL LOOP','PURE ZETA'].includes(String(tool?.title || '').trim().toUpperCase());

export function ensureZic(data) {
  if (!data) return data;
  const originalTools = Array.isArray(data.tools) ? data.tools : [];
  const tools = originalTools.map(tool => matchesPureZeta(tool) && (tool.title !== pureZeta.title || tool.description !== pureZeta.description)
    ? {...tool, title:pureZeta.title, description:pureZeta.description, image:tool.image || pureZeta.image}
    : tool);
  const additions = [];
  if (!tools.some(matchesPureZeta)) additions.push({...pureZeta, platforms: [...pureZeta.platforms], tags: [...pureZeta.tags]});
  if (!tools.some(matchesZic)) additions.push({...zic, platforms: [...zic.platforms], tags: [...zic.tags]});
  return additions.length || tools.some((tool, index) => tool !== originalTools[index])
    ? {...data, tools: [...additions, ...tools]}
    : data;
}
