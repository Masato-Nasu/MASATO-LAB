// Editorial references, not claims that a tool has been integrated into another app.
const groups=[
 {pattern:/sana|サナ|radio|ラジオ|dub|ダブ|riddim|音響|音楽|music|sound|audio/i,refs:[['放送資料｜SANA RADIO','/apps/sana-radio/'],['音響機材｜DUB SIREN','/admiral-industries/products/dub-siren/'],['DUB制作｜DUB RIDDIM','/tools/dub-riddim']]},
 {pattern:/toto|東都|新聞|news|jiji|時事|報道/i,refs:[['新聞資料｜東都日報','/apps/toto-nippo/'],['放送資料｜SANA RADIO','/apps/sana-radio/'],['報道を題材とするゲーム｜JIJI FIGHTER','/admiral-industries/products/jiji-fighter/']]},
 {pattern:/cipher|cypher|crypt|暗号|通信|bottle|ボトル|afterlight|rdstream|qr|vault|kusudama|くす[だ玉]|jomaku|phi.code|光学/i,refs:[['光による通信実験｜PHI CODE','/apps/phi-code/'],['一度限りの祝福｜KUSUDAMA','/admiral-industries/products/kusudama/'],['遅延通信資料｜MESSAGE BOTTLE','/admiral-industries/products/message-bottle/']]},
 {pattern:/omikuji|おみくじ|御籤|horoscope|占い|運勢/i,refs:[['意思決定支援｜OMIKUJI','/apps/omikuji/'],['運勢の定量化｜100% HOROSCOPE','/admiral-industries/products/horoscope-100pct/']]},
 {pattern:/sequence|数列|数学|math|fractal|reaction|反応拡散|gray.scott|visualizer|可視化|simulation/i,refs:[['数列観測｜SEQUENCE MICROSCOPE','/apps/sequence-microscope/'],['発明・研究資料｜JFLATBAD','/admiral-industries/products/jflatbad/']]},
 {pattern:/haiku|俳句|dummism|無用|unnecessary|jflatbad|発明|art|造形|陶芸|rokuro|観察|芸術/i,refs:[['収蔵資料｜無用生成','/apps/unnecessary-being/'],['思想・文献｜DUMMISM','/dummism/'],['架空公報｜JFLATBAD','https://jflatbad.pages.dev/']]},
 {pattern:/elevator|エレベーター|game|ゲーム|fighter|superdeterminism|決定論/i,refs:[['運行資料｜ETERNAL ELEVATOR','/admiral-industries/products/eternal-elevator/'],['別の規則のゲーム｜SUPERDETERMINISM','/apps/superdeterminism/'],['関連報道｜東都日報','/apps/toto-nippo/']]},
 {pattern:/english|英語|語学|grammar|tango|language|言語/i,refs:[['人工言語の放送｜SANA RADIO','/apps/sana-radio/'],['架空世界の文章｜東都日報','/apps/toto-nippo/']]},
 {pattern:/mirror|認知|意識|心理|memory|記憶/i,refs:[['知覚の実験｜PHI CODE','/apps/phi-code/'],['観察と存在｜DUMMISM','/dummism/']]},
];
export function relatedReferences(item={},items=[],slugs=[]){
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u3400-\u9fff]/g,'');
 const tags=Array.isArray(item.tags)?item.tags.join(' '):item.tags||'';
 const key=[item.title,item.slug,item.category,tags].join(' ');
 const title=norm(item.title), app=String(item.appUrl||'').replace(/^https:\/\/masato-lab\.pages\.dev/,'').replace(/\/$/,'');
 const ownAliases=new Set([title,norm(item.slug),norm(app.split('/').filter(Boolean).at(-1))].filter(Boolean));
 const result=[],seen=new Set();
 const add=(label,url)=>{const canonical=url.replace(/\/$/,'');const end=norm(canonical.split('/').at(-1));if(canonical===app||ownAliases.has(end)||seen.has(canonical))return;seen.add(canonical);result.push({label,url});};
 for(const group of groups){if(group.pattern.test(key))for(const ref of group.refs)add(...ref);}
 const category=String(item.category||'').trim();
 if(category){for(let i=0;i<items.length&&result.length<3;i++){const other=items[i];if(other===item||norm(other.title)===title||String(other.category||'').trim()!==category||!slugs[i])continue;add('関連する実験｜'+other.title,'/tools/'+encodeURIComponent(slugs[i]));}}
 if(result.length<2){add('関連する創作・研究｜MASATO LAB','/tools-other');add('架空企業の研究・製品資料｜ADMIRAL INDUSTRIES','/admiral-industries/');}
 return result.slice(0,3);
}
