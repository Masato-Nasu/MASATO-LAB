import {ensureBSide} from './_b-side.js';
import {ensureDubRacer} from './_dub-racer.js';
import {ensureVirtualArena} from './_virtual-arena.js';
import {ensureOnTheDesk} from './_on-the-desk.js';
import {ensureMizukiri} from './_mizukiri.js';
import {ensureGomokuGaeshi} from './_gomoku-gaeshi.js';
import {ensureFictionalFirearms} from './_fictional-firearms.js';
import {ensureInsectWing} from './_insect-wing.js';
import {ensureSanalonia} from './_sanalonia.js';
import {ensureRingoo} from './_ringoo.js';
import {ensureTomorrowWasToday} from './_tomorrow-was-today.js';
import {ensureZic} from './_zic.js';
import {ensureSanaTime} from './_sana-time.js';
import {ensureSanaVision} from './_sana-vision.js';
import {ensureSanaSearch} from './_sana-search.js';
import {ensureElevator} from './_elevator.js';
import {ensureSequenceMicroscope} from './_sequence-microscope.js';
import {ensureOmikuji} from './_omikuji.js';
import {ensureUnnecessaryBeing} from './_unnecessary-being.js';
import {ensurePhiCode} from './_phi-code.js';
import {ensureAdmiralIndustries} from './_admiral-industries.js';
import {ensureSanaRadio} from './_sana-radio.js';
import {ensureTotoNippo} from './_toto-nippo.js';
import {ensureFeaturedMemory} from './_featured-memory.js';
// Previously browser-only cards. Make them visible and editable through the same server catalogue.
const extraTools = [
{title:'DECIMALOOP CHALLENGE 001',description:'暗号解読チャレンジ — MENTHOL PIPE。元のSTEPデータを復元できるか。',image:'/decimaloop-challenge/menthol-pipe.webp',imageFit:'contain',appUrl:'/decimaloop-challenge/',category:'cipher-security',platform:'web',toolsPlacement:'other',toolsPlacementEdited:true,tags:['DECIMALOOP','CHALLENGE']},
      {title:'DECIMALOOP RESEARCH REPORT',description:'DECIMALOOPの暗号研究の成果・論文・再現資料。',image:'/apps/pure-zeta/icon-512.png',imageFit:'contain',appUrl:'/research/decimaloop/',category:'cipher-security',platform:'web',toolsPlacement:'other',toolsPlacementEdited:true,tags:['DECIMALOOP','RESEARCH']},
{title:'SANA LENS',description:'SANA文字にカメラをかざすと、日本語の訳が重なって表示されます。読み取った行を残しながら、見開きの文章を続けて読めます。',image:'/apps/sana-language/icons/icon-512.png',imageFit:'contain',appUrl:'/apps/sana-language/lens/',repoUrl:'https://github.com/Masato-Nasu/SANA-LANGUAGE/tree/main/lens',category:'language-learning',platform:'web',tags:['SANA','OCR','PWA'],toolsPlacement:'other',toolsPlacementEdited:true,slug:'sana-lens'},
{title:'BROKEN AI',description:'学習するほど壊れていくクローズド天然インテリジェンス。モデル不要で、真面目な不条理を即座に生成する対話装置。',image:'/apps/broken-ai/icon.png',imageFit:'contain',appUrl:'/apps/broken-ai/',repoUrl:'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/broken-ai',category:'art-concept',platforms:['web','ai'],tags:['CNI','Neo-Dada','Local'],toolsPlacement:'other',toolsPlacementEdited:true,slug:'broken-ai'},
{title:'SANA ENCYCLOPAEDIA',description:'An illustrated encyclopaedia from another world, written in SANA.',image:'/apps/sana-encyclopaedia/pages/cover.svg',imageFit:'contain',appUrl:'/apps/sana-encyclopaedia/',category:'art-concept',platform:'web',toolsPlacement:'other'},
{
      title:'DUB SIREN',
      description:'指の動きで音を操るダブ・サイレン。AIR HORN、THUNDER、TAPE DELAYを備え、音楽と重ねて録音もできるブラウザー楽器。',
      image:'https://masato-nasu.github.io/DUB-SIREN/icon-512.png',
      imageFit:'contain',
      appUrl:'https://masato-nasu.github.io/DUB-SIREN/',
      repoUrl:'https://github.com/Masato-Nasu/DUB-SIREN',
      category:'music-sound',
      platform:'web',
      tags:['DUB','SOUND','PWA']
    }
];
const key = value => String(value || '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g, '');
export function ensureCatalogueExtras(data) {
  if (!data || !Array.isArray(data.tools)) return data;
  const tools = [...data.tools];
  for (const entry of extraTools) {
    const name = key(entry.title);
    const exists = tools.some(tool => key(tool?.title) === name ||
      (entry.slug && tool?.slug === entry.slug) ||
      (name === 'sanalens' && key(tool?.title) === 'sanalenz') ||
      (name === 'dubsiren' && key(tool?.title).startsWith('dubsiren')));
    if (!exists) tools.push({...entry});
  }
  return {...data, tools};
}

export function applyFixedClassifications(data) {
  data = ensureBSide(ensureTomorrowWasToday(ensureOmikuji(data)));
  data = ensureSanalonia(ensureInsectWing(ensureRingoo(ensureFictionalFirearms(ensureGomokuGaeshi(ensureMizukiri(ensureOnTheDesk(ensureVirtualArena(ensureDubRacer(data)))))))));
  data = ensureSequenceMicroscope(data);
  data = ensureSanaVision(ensureSanaTime(ensureSanaSearch(ensureElevator(data))));
  data = ensurePhiCode(ensureAdmiralIndustries(ensureFeaturedMemory(ensureSanaRadio(ensureUnnecessaryBeing(ensureTotoNippo(data))))));
  if (!data || !Array.isArray(data.tools)) return data;
  data = ensureZic(data);
  for (const tool of data.tools) {
    const title = String(tool?.title || '').normalize('NFKC').toLowerCase();
    // Rename the existing Decimal Loop card without changing its URL or stored KV data.
    if (['multiply decimal loop', 'decimal loop', 'decimaloop', 'pure zeta'].includes(title.trim()) || /^(?:https:\/\/masato-lab\.pages\.dev)?\/(?:apps\/)?pure-zeta\/?$/.test(String(tool?.appUrl || ''))) {
      tool.title = 'DECIMALOOP';
      if (typeof tool.description === 'string') tool.description = tool.description.replace(/(?:MULTIPLY )?DECIMAL LOOP/gi, 'DECIMALOOP');
    }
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
  return ensureCatalogueExtras(data);
}

