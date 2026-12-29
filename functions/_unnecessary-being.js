const entry = {
  "title": "UNNECESSARY BEING / 無用生成",
  "slug": "unnecessary-being",
  "description": "無用なものを無用なまま収蔵する、5ジャンル・500枚のAIアート作品。カードを返すと、短い観察記録や一句が現れます。日英対応。",
  "image": "/apps/unnecessary-being/art/000001.webp",
  "imageRatio": "1:1",
  "imageFit": "contain",
  "appUrl": "/apps/unnecessary-being/",
  "repoUrl": "https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/unnecessary-being",
  "category": "art-concept",
  "platform": "web",
  "platforms": [
    "web"
  ],
  "toolsPlacement": "main",
  "tags": [
    "ART",
    "PWA"
  ]
};

export function ensureUnnecessaryBeing(data) {
  if (Array.isArray(data?.tools)) {
    const existing = data.tools.find(tool => tool.slug === entry.slug || tool.appUrl === entry.appUrl);
    if (!existing) data.tools.push({...entry});
    else if (typeof existing.description === 'string') {
      existing.description = existing.description.replace(/5ジャンル・\d+枚のAIアート作品/, '5ジャンル・500枚のAIアート作品');
    }
  }
  return data;
}
