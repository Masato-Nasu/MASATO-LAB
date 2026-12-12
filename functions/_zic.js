const zic = {
  "title": "ZETA ITERATION CIPHER",
  "slug": "zeta-iteration-cipher",
  "description": "計算結果ではなく計算回数を暗号文にする独自暗号の実験。非整数のゼータ関数、均衡可変桁抽出、奇数・偶数による二値化を利用。256ビット乱数鍵とHMAC認証に対応。2015年の構想を2026年に再構成。研究用・機密通信には使用しないでください。",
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
