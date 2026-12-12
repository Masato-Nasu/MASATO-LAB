import {ensureSanaTime} from '../_sana-time.js';
import {ensureSanaSearch} from '../_sana-search.js';
import {ensureElevator} from '../_elevator.js';
import {ensureSequenceMicroscope} from '../_sequence-microscope.js';
import {ensureOmikuji} from '../_omikuji.js';
import {ensureUnnecessaryBeing} from '../_unnecessary-being.js';
import {ensurePhiCode} from '../_phi-code.js';
import {ensureAdmiralIndustries} from '../_admiral-industries.js';
import {ensureSanaRadio} from '../_sana-radio.js';
import {ensureTotoNippo} from '../_toto-nippo.js';
import {ensureFeaturedMemory} from '../_featured-memory.js';
const DEFAULT_DATA = {
  "site": {
    "name": "MASATO NASU",
    "tagline": "Product Design · Computational Experiments · Personal Lab",
    "homeTitle": "Portfolio / Peripheral Memory / Tools",
    "homeIntro": "Product designer / computational experiments. Physical products, topology-driven objects, web tools, and quiet records gathered in one place.",
    "homePortfolioText": "Selected works, objects, and experiments.",
    "homeMemoryText": "Links, notes, and records that stay at the edge of memory.",
    "homeToolsText": "Apps, prototypes, and utilities built for actual use.",
    "aboutIntro": "A compact overview of what this site is for and what kind of work is collected here.",
    "about": "Product designer / computational experiments.\n\nThis pack is designed so a person without a website can start one and run it seriously on GitHub Pages.",
    "portfolioIntro": "Selected works, objects, and experiments.",
    "memoryIntro": "Links and notes that remain nearby, ready to be revisited.",
    "toolsIntro": "Apps, prototypes, and utilities built for actual use."
  },
  "portfolio": [
    {
      "title": "Example Work",
      "year": "2026",
      "role": "Design",
      "description": "Replace this with your own portfolio work.",
      "image": "",
      "imageRatio": "4:3",
      "imageFit": "contain",
      "link": "",
      "tags": [
        "example"
      ]
    },
    {
      "title": "Ouroboros Mobius Ring",
      "year": "2005",
      "role": "Accessories Design",
      "description": "このリングは、表と裏の区別をもたない、一続きの面からできています。\n外周に現れるエッジもまた一つだけで、どこまでも辿っていくことができます。\n見た目は静かでミニマルですが、内部にはきわめて特異な位相幾何学的構造が潜んでいます。\n\nこの形を中央で分けると、互いに鏡像関係にある二つのメビウスの輪として捉えることができます。\nそのためこのリングは、位相幾何学的には**「クラインの壺に一つ穴を開けたもの」**と同じ性質をもつ形態です。\n内と外、表と裏、始まりと終わりといった通常の区別がゆるやかにほどけ、一つの連続体として成立しています。\n\n造形としては、数学的な厳密さだけでなく、腕に通したときのやわらかな流れと自然ななじみも重視しました。\nサイズ感は女性の手に美しく収まりやすいバランスを意識しており、強い主張をしすぎず、それでいて見るたびに構造の不思議さが立ち上がるリングです。\n\n単なる装飾品ではなく、\n触れられるトポロジーとしてのジュエリー。\n身につけることで、かたちそのものが持つ知性と詩性を静かに感じられる作品です。",
      "image": "images/ouroboros-mobius-ring.png",
      "imageRatio": "4:3",
      "imageFit": "contain",
      "link": "",
      "tags": []
    }
  ],
  "memory": [
    {
      "title": "Example Memory",
      "url": "https://example.com",
      "comment": "Peripheral Memory is the blog section inside this site.\nURL + comment + tags.",
      "tags": [
        "example",
        "memory"
      ],
      "date": "2026-03-06"
    }
  ],
  "tools": [
    {
      "title": "Example Tool",
      "description": "Replace with your own app or tool.",
      "image": "",
      "imageRatio": "4:3",
      "imageFit": "contain",
      "appUrl": "",
      "repoUrl": "",
      "tags": [
        "example"
      ]
    }
  ]
};

// An always-visible launch card for the hosted DUB RIDDIM version.
// Keep distinct from the original compact DUB SIREN.
function applyFixedClassifications(data) {
  data = ensureOmikuji(data);
  data = ensureSequenceMicroscope(data);
  data = ensureSanaTime(ensureSanaSearch(ensureElevator(data)));
  data = ensurePhiCode(ensureAdmiralIndustries(ensureFeaturedMemory(ensureSanaRadio(ensureUnnecessaryBeing(ensureTotoNippo(data))))));
  if (!data || !Array.isArray(data.tools)) return data;
  // ZIC: newly added research tools default to the other tools page.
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
  if (!data.tools.some(matchesZic)) data.tools.push(zic);
  for (const tool of data.tools) {
    const title = String(tool?.title || '').normalize('NFKC').toLowerCase();
    if (title.includes('oulipo')) {
      tool.category = 'art-concept';
    }
  }
  const exists = data.tools.some(tool => /^dub[\s_-]*riddim\b/i.test(String(tool?.title || '')));
  if (!exists) {
    data.tools.push({
      title: 'DUB RIDDIM',
      description: 'DUB RIDDIMは、ドラム、ベース、スカンク、バブルなど6パートの音をステップとピアノロールで編集し、パターンを組み合わせて一曲作れるDUB専用リズムマシーン。AIR HORN、DUB SPACE、REWIND、THUNDERを演奏中に操作でき、録音やWAV書き出しにも対応。',
      image: 'https://raw.githubusercontent.com/Masato-Nasu/DUB-RIDDIM/main/icon-512.png',
      imageRatio: '4:3',
      imageFit: 'contain',
      appUrl: 'https://masato-lab.pages.dev/apps/dub-riddim/',
      repoUrl: 'https://github.com/Masato-Nasu/DUB-RIDDIM',
      category: 'music-sound',
      platform: 'web',
      platforms: ['web'],
      toolsPlacement: 'main',
      tags: ['DUB', 'MUSIC', 'PIANO ROLL', 'PWA']
    });
  }
  return data;
}

export async function onRequestGet(context) {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  };

  try {
    const raw = await context.env.SITE_DATA.get("site-data");
    if (raw) {
      const data = applyFixedClassifications(JSON.parse(raw));
      return new Response(JSON.stringify(data), { headers });
    }
  } catch (error) {
    console.error("KV read failed", error);
  }

  return new Response(JSON.stringify(applyFixedClassifications(DEFAULT_DATA)), { headers });
}

