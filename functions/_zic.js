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

export function ensureZic(data) {
  if (!data) return data;
  const tools = Array.isArray(data.tools) ? data.tools : [];
  if (tools.some(matchesZic)) return data;
  return {...data, tools: [...tools, {...zic, platforms: [...zic.platforms], tags: [...zic.tags]}]};
}
