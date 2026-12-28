const previousDescription='MAZZ MIDSHIPで高低差のあるコースを駆け抜ける3Dアーケードレース。スマートフォンの傾きで操舵し、ゲーム映像の水平を維持。オリジナルのダブ・ジャングルBGM、PC操作にも対応。';
const entry = {
 title:'DUB RACER', slug:'dub-racer',
 description:'90年代のアーケードレースの疾走感を現代のブラウザで楽しむ、オリジナル3Dレーシングゲーム。自作デザインのMAZZ MIDSHIPで、海岸都市・東京の高架道路・ジャングルの3コースを駆け抜ける。スマートフォンの傾き操舵と水平補正、アクセルを一瞬離して踏み直すドリフト、オリジナルのダブ・ラガジャングルBGMを実装。スマートフォンは横画面専用、PCではキーボード操作に対応。',
 appUrl:'/apps/dub-racer/', repoUrl:'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/dub-racer',
 category:'game', platform:'web', platforms:['web'], toolsPlacement:'other', toolsPlacementEdited:true,
 date:'2026-12-26', tags:['GAME','90s','RACING','3D','DUB','JUNGLE']
};
export function ensureDubRacer(data) {
 if(!data)return data;
 const items=Array.isArray(data.tools)?data.tools:[];
 const isMatch=t=>t?.slug===entry.slug||String(t?.title||'').trim().toUpperCase()===entry.title||String(t?.appUrl||'').replace(/^https:\/\/masato-lab\.pages\.dev/,'').replace(/\/$/,'')==='/apps/dub-racer';
 const existing=items.find(isMatch);
 const fresh=()=>({...entry,tags:[...entry.tags],platforms:[...entry.platforms]});
 return {...data,tools:existing?items.map(t=>{
  if(t!==existing)return t;
  const merged={...fresh(),...t,slug:entry.slug};
  if(!t.description||t.description===previousDescription)merged.description=entry.description;
  // 公開時の分類ART・CONCEPTのまま保存されているデータは、GAMEとして扱う(2026-12-28に変更)。
  if(t.category==='art-concept')merged.category=entry.category;
  merged.tags=[...new Set([...(Array.isArray(t.tags)?t.tags:entry.tags),'90s','RACING'])];
  return merged;
 }):[...items,fresh()]};
}
