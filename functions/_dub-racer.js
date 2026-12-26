const entry = {
 title:'DUB RACER', slug:'dub-racer',
 description:'MAZZ MIDSHIPで高低差のあるコースを駆け抜ける3Dアーケードレース。スマートフォンの傾きで操舵し、ゲーム映像の水平を維持。オリジナルのダブ・ジャングルBGM、PC操作にも対応。',
 appUrl:'/apps/dub-racer/', repoUrl:'https://github.com/Masato-Nasu/MASATO-LAB/tree/main/apps/dub-racer',
 category:'art-concept', platform:'web', platforms:['web'], toolsPlacement:'other', toolsPlacementEdited:true,
 date:'2026-12-26', tags:['GAME','3D','DUB','JUNGLE']
};
export function ensureDubRacer(data) {
 if(!data)return data;
 const items=Array.isArray(data.tools)?data.tools:[];
 const isMatch=t=>t?.slug===entry.slug||String(t?.title||'').trim().toUpperCase()===entry.title||String(t?.appUrl||'').replace(/^https:\/\/masato-lab\.pages\.dev/,'').replace(/\/$/,'')==='/apps/dub-racer';
 const existing=items.find(isMatch);
 const fresh=()=>({...entry,tags:[...entry.tags],platforms:[...entry.platforms]});
 return {...data,tools:existing?items.map(t=>t===existing?{...fresh(),...t,slug:entry.slug}:t):[...items,fresh()]};
}
