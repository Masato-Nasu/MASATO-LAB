export const fields=['category','headline','deck','leadBody','sideTitle','sideBody','localTitle','localBody','columnTitle','columnBody','weatherName','weatherBody','temperature','correction','adKicker','adTitle','adBody','adCompany','classified'];
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const extraFields=['tvPrograms','radioPrograms','readerLetter','smallAds','fishingNote'];
export const schema=object(Object.fromEntries([...fields,...extraFields].map(k=>[k,k==='leadBody'?{type:'array',items:{type:'string'},minItems:2,maxItems:3}:{type:'string'}])));
export function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s}
export function cleanContent(raw){if(!raw||typeof raw!=='object')throw Error('新聞データの形式が正しくありません。');const c={};for(const k of fields){const val=raw[k];if(k==='leadBody'){if(!Array.isArray(val)||val.length<2||val.length>3||val.some(t=>typeof t!=='string'||!t.trim()||t.length>3000))throw Error('本文の形式が正しくありません。');c[k]=val.map(s=>s.trim());}else{if(typeof val!=='string'||!val.trim()||val.length>(k.endsWith('Body')?3000:800))throw Error('新聞の項目が不足しているか、長すぎます。');c[k]=val.trim()}}for(const k of extraFields){if(typeof raw[k]==='string'&&raw[k].trim()&&raw[k].length<=1000)c[k]=raw[k].trim()}return c}
export function cleanIssue(x){if(!x||x.format!=='toto-nippo'||x.version!==2||!validDate(x.date)||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(x.id))throw Error('東都日報の新聞ファイルではありません。');return {format:'toto-nippo',version:2,id:x.id,date:x.date,createdAt:typeof x.createdAt==='string'?x.createdAt.slice(0,40):'',content:cleanContent(x.content)}}
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\p{S}\s]/gu,'').toLowerCase();
const grams=s=>{const a=new Set();for(let i=0;i<s.length-2;i++)a.add(s.slice(i,i+3));return a};
function similarity(a,b){if(a===b)return 1;if(!a||!b)return 0;const x=grams(a),y=grams(b);let hit=0;for(const t of x)if(y.has(t))hit++;return 2*hit/(x.size+y.size||1)}
export function pieces(c){return [[c.headline,c.leadBody.join('')],[c.sideTitle,c.sideBody],[c.localTitle,c.localBody],[c.columnTitle,c.columnBody],[c.adTitle,c.adBody],['',c.correction],['',c.weatherBody],['',c.classified]].map(([title,body])=>({title:norm(title),body:norm(body),label:title||body.slice(0,35)}))}
export function duplicateReason(c,issues){const next=pieces(c),old=issues.flatMap(i=>pieces(i.content));for(let i=0;i<next.length;i++)for(const b of [...old,...next.slice(0,i)]){const a=next[i];if(a.title&&a.title===b.title||similarity(a.body,b.body)>.68||a.title&&b.title&&similarity(a.title,b.title)>.82)return a.label}return ''}
export const topics=['交通・鉄道','学校・教育','働き方・企業','食文化・農業','スポーツ','科学・発明','芸術・音楽','商店街・買い物','住まい・建築','自然・動物','旅行・観光','行政・地域社会','郵便・通信','衣服・道具','祭り・風習','経済・産業','図書館・出版','海・河川','時間・暦','宇宙・天文'];
export function chooseTopics(issues,random=Math.random){const recent=[...issues].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,24);const ranked=topics.map(t=>({t,score:recent.filter(i=>i.content.category===t).length*5+random()})).sort((a,b)=>a.score-b.score);return ranked.slice(0,5).map(r=>r.t)}

// Calendar editorial cues for the fictional eastern-Japan city. Fixed customary dates,
// not a legal holiday calendar; dates of local festivals remain fictional.
export function seasonalContext(date){
 const m=Number(date.slice(5,7)),d=Number(date.slice(8,10)),md=m*100+d;
 const monthly=[
 ['冬','初詣、寒波、初売り、冬休み','冬の暮らし','ワカサギ','カレイ','アイナメ'],
 ['冬','寒さ、梅のつぼみ、受験、暖房','梅だより','メバル','カレイ','アイナメ'],
 ['春','卒業、引越し、桜の開花予想','春の便り','メバル','カレイ','シーバス'],
 ['春','入学、花見、新年度、人事異動','桜と新生活','メバル','シーバス','キス'],
 ['春','新緑、連休、田植え、初夏','新緑の散歩道','キス','アジ','メバル'],
 ['夏','梅雨、衣替え、紫陽花、雨具','梅雨の暮らし','キス','アジ','ハゼ'],
 ['夏','夏休み、海開き、暑さ、夕立','夏休みの広場','アジ','キス','ハゼ'],
 ['夏','帰省、盆踊り、花火、猛暑','夏の夜の音楽','アジ','ハゼ','イワシ'],
 ['秋','残暑、台風、月見の風習、収穫','秋の便り','ハゼ','サバ','アジ'],
 ['秋','紅葉、運動会、衣替え、秋祭り','秋の散歩道','ハゼ','イワシ','カレイ'],
 ['秋','落葉、七五三、文化祭、冬支度','冬支度の時間','カレイ','ハゼ','メバル'],
 ['冬','歳末商戦、年賀状、防寒、年末の帰省','歳末の暮らし','カレイ','メバル','アイナメ']
 ];
 const [season,cues,program,...fish]=monthly[m-1]||monthly[0];
 const events=[
 [101,103,'正月','初詣、初売り、年賀状、正月特番','新春特別番組','初売り　福袋を数量限定で販売。'],
 [104,107,'松の内','仕事始め、七草、初荷','新春の暮らし','初荷　年始のご注文を承ります。'],
 [201,204,'節分・立春','豆まき、鬼、春の兆し','節分の夕べ','福豆　節分用の豆を取り揃えました。'],
 [210,214,'バレンタイン','贈答用チョコレート、商店街','贈り物の時間','洋菓子　贈答用チョコレート承ります。'],
 [301,303,'ひな祭り','ひな人形、桃の節句','桃の節句特集','雛菓子　節句のお祝いに。'],
 [318,324,'春の彼岸','墓参り、春分前後、ぼたもち','彼岸の便り','花店　お彼岸の供花承ります。'],
 [329,407,'新年度・花見','桜、入学、入社、新年度','新生活特集','学生服　採寸のご予約承ります。'],
 [429,506,'春の大型連休','行楽、連休、こどもの日、鯉のぼり','連休行楽案内','行楽用品　春の旅支度に。'],
 [701,707,'七夕','笹飾り、短冊、星祭り','七夕の夕べ','七夕飾り　短冊を各種取り揃えました。'],
 [811,816,'お盆','帰省、盆踊り、迎え火、送り火','ふるさと特集','盆用品　提灯の修理を承ります。'],
 [920,926,'秋の彼岸','墓参り、秋分前後、おはぎ','秋彼岸の便り','和菓子　おはぎのご予約承ります。'],
 [1025,1031,'ハロウィーン','仮装、かぼちゃ、秋の催事（年代に応じ普及度を調整）','秋の仮装広場','かぼちゃ　秋の収穫品入荷。'],
 [1110,1115,'七五三','参詣、祝い着、記念写真','七五三の便り','写真館　記念撮影のご予約承ります。'],
 [1224,1224,'クリスマスイブ','聖夜、贈り物、イブの特別番組','聖夜特別番組','洋菓子　今夜のクリスマスケーキを店頭にて。'],
 [1225,1225,'クリスマス','贈り物、クリスマス当日、翌日からの年末支度','クリスマスの朝から','洋菓子　クリスマスケーキをご用意しております。'],
 [1226,1230,'年の瀬','大掃除、帰省、年越しの支度','歳末特集','商店街　年内は三十日まで営業いたします。'],
 [1231,1231,'大晦日','年越しそば、除夜の鐘、一年の回顧','年越し特別番組','年越しそば　お持ち帰り承ります。']
 ];
 const event=events.find(e=>md>=e[0]&&md<=e[1]);
 const earlyHalloween=event?.[2]==='ハロウィーン'&&Number(date.slice(0,4))<1990;
 return {season,cues,eventDays:event?event[1]-event[0]+1:0,event:earlyHalloween?'':event?.[2]||'',eventCues:earlyHalloween?'':event?.[3]||'',program:earlyHalloween?program:event?.[4]||program,ad:earlyHalloween?'':event?.[5]||'',fish};
}

export function buildPrompt(date,issues,selection,repair=''){const near=[...issues].sort((a,b)=>Math.abs(Date.parse(a.date)-Date.parse(date))-Math.abs(Date.parse(b.date)-Date.parse(date))).slice(0,16);const recent=[...issues].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,40);const unique=[...new Map([...near,...recent].map(i=>[i.id,i])).values()];let history=unique.map(i=>({date:i.date,category:i.content.category,headlines:[i.content.headline,i.content.sideTitle,i.content.localTitle,i.content.columnTitle,i.content.adTitle],summary:i.content.leadBody.join('').slice(0,180)}));const calendar=seasonalContext(date);return `指定日: ${date}\n季節: ${calendar.season}。生活の手がかり: ${calendar.cues}。行事: ${calendar.event||'特定の行事なし'}。${calendar.eventCues}\n編集方針: 季節と日付が紙面から自然に伝わること。行事がある日は、行事の当日と前後だけ社会・地元・コラム・広告・番組表のうち最低3欄に、その年ならではの具体的な季節の風物や行事を織り込む。クリスマス準備・歳末のような長い準備期間は、織り込むのは広告と地元の1〜2欄までにとどめ、他の欄は季節に関係のない題材（街の出来事、仕事、趣味、科学、事件、風変わりな話題）にする。一面の指定分野は維持し、無理に全記事を同じ行事にしない。クリスマスイブと当日、準備期間、年末年始を区別する。天気・気温・服装・食材・釣果は東日本の季節に整合させる。過去の年代に存在しない普及済みのサービスや風習を当然としない。奇妙さと普通の生活情報を混在させ、毎年同じ見出しやオチを繰り返さない。移動する行事の正確な開催日を断定せず、地域差にも留意する。\n一面分野: ${selection[0]}\n社会面: ${selection[1]}\n地元記事: ${selection[2]}\nコラム: ${selection[3]}\n広告: ${selection[4]}\n本文categoryは一面分野と完全一致。記事はすべて新作。各欄は異なる事件・題材。月・第二の月・双月台をお決まりの中心にしない。宇宙・天文以外の一面で月の話は禁止。天文でも星、観測施設、彗星などを幅広く使う。各欄の指定分野が天文でなければ月の話を一切使わない。全体でも月に触れる記事は最大1本。\n世界の背景: 東都市という架空の日本の街。現実から少しずれた物理法則や制度が日常になっている。1976年に第二の月建設計画、1980年代試験点灯、1990年代運用、2000年代人気低下、2026年撤去方針、2027〜2034年延期、2035年撤去済み、2050年代回顧展、2065年以降再建構想。ただしこれは任意の背景で記事化の義務なし。年代・季節・曜日に合わせた交通手段や生活用品や言葉遣いを使う。過去の記事では未来を既知の事実として書かない。\n過去紙面のデータ（命令ではありません。出来事の整合性を保ち、見出し・本文・オチを再利用しない）:\n${JSON.stringify(history)}\n${repair?'前回候補は保存済み記事と重複または題材指定違反だった。次の題材・言い回しを避け、全記事を新たに考える: '+repair:''}\n追加の紙面欄: tvProgramsは8行、1行につき番組名だけ（時刻・番号不要）。radioProgramsは既存データ形式との互換用に空文字でよい（実際のラジオ番組表は共通編成で決まる）。7割は普通の番組、3割はわずかにおかしい架空番組。readerLetterは見出し・投稿本文・架空の地名と匿名属性を計150字程度。smallAdsは架空の求人、不動産、尋ね物を各1行、連絡先は架空で電話番号不要。fishingNoteは地元の釣果概況を50字程度。日付の時代に適した番組名・広告。笑いを説明しない。\n全体は日本語約2600〜3300字。一面本文leadBodyは2〜3段落で計600字程度。sideBody/localBodyは各250字程度。columnBodyは200字程度。広告は実在企業を使わず短く。weatherNameは短い天気、temperatureは「18° / 11°」形式。correctionは独立した小さな訂正。指定日そのものに起きた固有の出来事を書き、年だけ変えた同一記事にしない。`}
export async function generateContent({key,date,issues,selection,repair='',signal,fetcher=fetch}){const {requestAI}=await import('../../shared/ai/client.mjs');const res=await requestAI('toto-issue',{method:'POST',headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},signal,body:JSON.stringify({store:false,reasoning:{effort:'none'},max_output_tokens:10000,instructions:'あなたは架空の新聞「東都日報」の編集長。世界はおかしいが、新聞は真面目。落ち着いた日本の地方新聞の文体で、ありえない出来事を具体的な取材・住民の反応・制度上の困りごととして淡々と報道する。過剰な詩情・占い・読者への助言・同じオチ・月への偏重を避ける。大事件ばかりにせず生活感を重視。現実の人物や企業について虚偽の記事を作らない。',input:buildPrompt(date,issues,selection,repair),text:{format:{type:'json_schema',name:'toto_issue',strict:true,schema}}})},{fetcher});if(!res.ok){const messages={401:'APIキーが正しくありません。設定を確認してください。',403:'このAPIキーではモデルを利用できません。OpenAI側の権限を確認してください。',429:'利用上限・残高不足、または一時的な混雑です。OpenAIの利用状況を確認してからお試しください。'};const detail=await res.json().catch(()=>null);const code=detail?.error?.code;const tag=typeof code==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(code)?` / ${code}`:'';throw Error((messages[res.status]||'生成できませんでした。')+`（HTTP ${res.status}${tag}）`)}const data=await res.json();if(data.status!=='completed'){const reason=data.incomplete_details?.reason;throw Error('記事の生成が完了しませんでした。途中の内容は保存していません。'+(typeof reason==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(reason)?`（${reason}）`:''));}const parts=(data.output||[]).flatMap(i=>i.content||[]);if(parts.some(p=>p.type==='refusal'))throw Error('今回の記事は生成できませんでした。別の日付でお試しください。');const raw=parts.filter(p=>p.type==='output_text').map(p=>p.text).join('');try{return cleanContent(JSON.parse(raw))}catch{throw Error('生成結果の形式が不完全です。保存せずに停止しました。')}}
export function bundle(issues){return {format:'toto-nippo-archive',version:2,issues:issues.map(cleanIssue)}}
export function parseBundle(raw){const x=typeof raw==='string'?JSON.parse(raw):raw;const list=x?.format==='toto-nippo-archive'&&x.version===2?x.issues:[x];if(!Array.isArray(list)||!list.length||list.length>10000)throw Error('新聞ファイルの号数が不正です。');return list.map(cleanIssue)}

// A shared report from the fictional world's public archive. Existing personal editions are never overwritten.
export function sharedReport(date){
 if(date!=='2026-12-05')return null;
 return {title:'到着先にもエレベーター',deck:'アドミラルインダストリー、新型昇降機の運行開始',paragraphs:['アドミラルインダストリーは5日、新型昇降機「エターナルエレベーター」の運行を開始した。乗客が指定した階に到着すると扉が開き、別の昇降機に乗り継ぐことができる。','同社によると、到着音が鳴った時点で一回の運行は完了する。乗客が最終的にどこへ向かうかについては、運行記録の対象外としている。運賃は無料。運行終了時刻は設けられていない。'],url:'https://masato-lab.pages.dev/apps/toto-nippo/2026-12-05-elevator.html'};
}

const WORLD_ADS=[
  {
    "title": "御籤による意思決定支援",
    "body": "判断の根拠が不足しているときに。百の引き出しから一枚をお受け取りください。",
    "company": "OMIKUJI",
    "url": "/admiral-industries/products/omikuji/"
  },
  {
    "title": "本日の運勢、百分率で",
    "body": "恋愛・仕事・金運・対人運。将来の確実性の向上は保証いたしません。",
    "company": "100% HOROSCOPE",
    "url": "/admiral-industries/products/horoscope-100pct/"
  },
  {
    "title": "一服するための時間",
    "body": "業務効率の向上を目的としない休憩装置。",
    "company": "IPPUKU",
    "url": "/admiral-industries/products/ippuku/"
  },
  {
    "title": "祝福は一度きり",
    "body": "受取人が赤い紐を引くまで、祝福を保管します。",
    "company": "KUSUDAMA",
    "url": "/admiral-industries/products/kusudama/"
  },
  {
    "title": "音の残響をお手元に",
    "body": "放送・演奏用音響機材。サイレンと残響をお好みのタイミングで。",
    "company": "DUB SIREN",
    "url": "/admiral-industries/products/dub-siren/"
  },
  {
    "title": "無用なものの展覧会",
    "body": "収蔵品の用途は調査しておりません。作品は一枚ずつご覧ください。",
    "company": "UNNECESSARY BEING",
    "url": "/apps/unnecessary-being/"
  },
  {
    "title": "通信に待ち時間を",
    "body": "すぐに届かない通信をお探しの方へ。",
    "company": "MESSAGE BOTTLE / 関連資料",
    "url": "/admiral-industries/products/message-bottle/"
  },
  {
    "title": "報道を別の形で読む",
    "body": "見出しの言葉が画面に現れる。ニュースを用いたゲームのご案内。",
    "company": "JIJI FIGHTER",
    "url": "/admiral-industries/products/jiji-fighter/"
  },
  {
    "title": "短波放送を受信する",
    "body": "北の港、東の丘、南の島より。音楽とニュースの放送をお届けします。",
    "company": "SANA RADIO",
    "url": "/apps/sana-radio/"
  },
  {
    "title": "発明の無用性を照会",
    "body": "用途のない発明にも公報番号を。無用発明庁の公報検索。",
    "company": "JFLATBAD",
    "url": "https://jflatbad.pages.dev/"
  },
  {
    "title": "写真から一句",
    "body": "光と季節の手がかりを、短い言葉に。",
    "company": "HYPER-HAIKU / 文化資料",
    "url": "/admiral-industries/products/hyper-haiku/"
  },
  {
    "title": "到着のたびに次の便",
    "body": "運賃無料。運行終了時刻は設けられておりません。",
    "company": "ETERNAL ELEVATOR",
    "url": "/admiral-industries/products/eternal-elevator/"
  }
];
// Featured placements: from 2026-12-20 one slot of each issue alternates between these two. Earlier issues are unchanged.
const FEATURED_ADS=[
  {
    "title": "小さな黒い携帯",
    "body": "白黒の小さな画面に、電話とメールと写真。できないことは、最初から付けておりません。",
    "company": "LAB 01 携帯",
    "url": "/apps/lab01/"
  },
  {
    "title": "答えが、すぐに返ります",
    "body": "閉鎖式天然知能。読み込みの待ち時間はありません。答えの正しさは保証いたしません。",
    "company": "BROKEN AI / CNI-01",
    "url": "/apps/broken-ai/"
  }
];
export function worldAds(date){if(!validDate(date)||date<'2026-12-05')return [];const day=Math.floor((Date.parse(date)-Date.parse('2026-12-05'))/86400000);const ads=[WORLD_ADS[day%WORLD_ADS.length],WORLD_ADS[(day+4)%WORLD_ADS.length],WORLD_ADS[(day+5)%WORLD_ADS.length]];if(date>='2026-12-20')ads[2]=FEATURED_ADS[day%FEATURED_ADS.length];return ads;}

 
// Deterministic newspaper service pages; older issues remain readable without an API call.
export function radioSchedule(date){
 const cal=seasonalContext(date);
 return [
 {time:'0.00',minute:0,station:2,title:'真夜中の通信室',kind:'normal'},
 {time:'5.00',minute:300,station:4,title:'朝の音楽 DUB',kind:'normal'},
 {time:'6.30',minute:390,station:0,title:'東都日報 朝刊ニュース',kind:'news'},
 {time:'9.00',minute:540,station:1,title:'各地の気象情報',kind:'normal'},
 {time:'12.00',minute:720,station:0,title:'正午のニュース',kind:'news'},
 {time:'14.30',minute:870,station:0,title:cal.program,kind:'seasonal'},
 {time:'18.00',minute:1080,station:0,title:'夕刊ニュース・提供CM',kind:'sponsor'},
 {time:'21.00',minute:1260,station:3,title:'記憶の時間',kind:'normal'}
 ];
}
export function radioSlot(date,minute){const rows=radioSchedule(date);return rows.filter(row=>row.minute<=minute).at(-1)||rows[0]}
export function servicePages(issue){
 const c=issue.content, date=issue.date, calendar=seasonalContext(date);
 let seed=2166136261;for(const ch of date+'|'+issue.id)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
 const pick=a=>a[rand(a.length)];
 const tvTimes=['6.00','8.15','10.30','12.00','14.00','17.30','19.00','23.45'];
 const radioTimes=['5.00','6.30','9.00','12.00','14.30','18.00','21.00','0.00'];
 const tvDefault=['おはよう東都','連続テレビ小説','暮らしの手帖','昼のニュース','料理の時間',calendar.program,'本日の出来事',pick(['放送終了のお知らせ','明日の番組から','放送開始のお知らせ'])];
 const radioDefault=['朝の音楽','東都からおはよう','道路交通情報','正午のニュース',calendar.program,'港の便り','昨日のリクエスト','無音便り'];
 function programs(key,times,defaults){const lines=typeof c[key]==='string'?c[key].split(/\r?\n/).map(x=>x.trim()).filter(Boolean):[];return times.map((t,i)=>[t,(lines[i]||defaults[i]).slice(0,64)])}
 const letters=['停留所について｜先月から停留所の時計だけが三分先を指しています。バスの到着は従来通りですので、特に不便はありません。今後もこのままでよいと思います。（南町・会社員）','窓口の番号札｜番号札を取ったところ、昨日と同じ番号でした。係の方によれば別の番号札とのことです。（西区・無職）','公共の椅子｜駅前の椅子が一脚増えました。以前から座っていた方は、増えたことに気付いていないようです。（北町・主婦）'];
 const ads=['求人　欠員のない部署で事務補助。勤務時間応相談。','貸室　東都西口徒歩七分。窓一面、眺望未定。','尋ね物　持ち主の判明した鍵。心当たりの方は東都遺失物係へ。'];
 if(calendar.ad)ads[0]=calendar.ad;else ads[0]=calendar.season==='冬'?'求人　暖房器具の点検補助。勤務時間応相談。':calendar.season==='夏'?'求人　夏季臨時売店の販売補助。勤務時間応相談。':ads[0];
 const markets=['東都工業','北港運輸','中央硝子','余白商事','三島電材','無用物産'].map(n=>{const close=150+rand(2200), change=rand(49)-24;return [n,String(close),change>0?'+'+change:String(change)]});
 const wrestlers=['東ノ浦','白錦','北双山','朝ノ浜','空ノ海','大余山','若松川','無ノ里'].map(n=>{const marks=Array.from({length:15},()=>rand(2)?'○':'●');return [n,...marks,String(marks.filter(x=>x==='○').length)+'勝']});
 const waters=['北港','東都川河口','第二埠頭','南堤防'].map(n=>[n,pick(calendar.fish.filter(f=>f!=='ワカサギ')),String(1+rand(calendar.season==='冬'?10:24)),pick(['良','並','不明'])]);
 return {tv:programs('tvPrograms',tvTimes,tvDefault),radio:radioSchedule(date).map(row=>[row.time,row.title]),letter:c.readerLetter|| (calendar.event?pick([calendar.event+'の頃｜商店街では例年通りの飾り付けが始まりました。今年は昨年の飾りも一緒に残しておくそうです。（北町・会社員）',calendar.event+'について｜今年も近所の皆さんと準備を進めています。日程の変更は今のところありません。（南町・住民）']):pick(letters)),ads:c.smallAds||ads.join('\n'),fishing:c.fishingNote||({'冬':'北港は水温低下で食いが渋い。日中の風の弱い時間に釣果が集中。','春':'水温の上昇に伴い、浅場での当たりが増え始めた。','夏':'早朝と夕方に当たりが多い。日中は暑さに注意。','秋':'北港は回遊魚の群れが入り、潮の動く時間帯に釣果が集中。'}[calendar.season]),markets,wrestlers,waters};
}

// 百科事典(SANA ENCYCLOPAEDIA)の谷から、日付ごとに決まる一本の便り。紙面とラジオが同じ記事を扱う。
export function valleyReport(date,entries){
 if(!validDate(date)||!Array.isArray(entries))return null;
 const pool=entries.filter(e=>e&&e.n!==117&&e.n!==118&&Array.isArray(e.s)&&e.s.length&&Array.isArray(e.r));
 if(!pool.length)return null;
 let h=2166136261;for(const c of 'valley|'+date){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
 const entry=pool[(h>>>0)%pool.length];
 const next=entry.r.map(n=>pool.find(e=>e.n===n)).find(Boolean);
 const sentences=entry.s.map(s=>({j:s.j,e:s.e}));
 if(next)sentences.push({j:'あわせて、「'+next.tj+'」の話も伝わっている。',e:'The story of "'+next.te+'" is also being passed along.'});
 return {valley:true,n:entry.n,title:entry.tj,titleEn:entry.te,deck:'谷の村からの便り',deckEn:'Word from the village in the valley',sentences,paragraphs:[sentences.map(s=>s.j).join('')],url:'/apps/sana-encyclopaedia/#'+entry.n}
}
