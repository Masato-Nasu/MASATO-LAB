// 谷の放送: APIキーなしで聴ける放送。SANA ENCYCLOPAEDIAの記述だけを事実として番組を組む。
// 世界の向き: 百科事典が正本(谷)。RADIOの北の港・東の丘・南の島は、谷の川の下流にある放送圏。
// 台本は valley.json の文と下の定型文だけで作り、世界に新しい事実を足さない。
const valleyFailure=/\b(?:jpx|khx|kpx|lit)-|[\u3040-\u30ff\u3400-\u9fff]/i;
const valleyBook='/apps/sana-encyclopaedia/';
let valleyDataPromise=null;
function valleyLoad(){
 return valleyDataPromise||(valleyDataPromise=fetch('valley.json',{signal:AbortSignal.timeout(9500)})
  .then(r=>{if(!r.ok)throw Error();return r.json()})
  .then(d=>{
   if(!Array.isArray(d?.entries)||!d.entries.length)throw Error();
   return {entries:d.entries,byN:new Map(d.entries.map(e=>[e.n,e]))}
  })
  .catch(()=>{valleyDataPromise=null;return null}))
}
function valleyGet(key){try{return JSON.parse(localStorage.getItem('sana-valley-'+key)||'null')}catch{return null}}
function valleySet(key,value){try{localStorage.setItem('sana-valley-'+key,JSON.stringify(value))}catch{}}
const valleyPick=list=>list[Math.floor(Math.random()*list.length)];
// 読んだ項目を一巡するまで繰り返さない。直前の項目の参照先があれば、半分の確率でそこへ進む。
function valleyNext(kind,pool,previous){
 let played=valleyGet(kind);
 if(!Array.isArray(played))played=[];
 let unread=pool.filter(e=>!played.includes(e.n));
 if(!unread.length){played=[];unread=pool}
 const linked=previous?unread.filter(e=>previous.r.includes(e.n)):[];
 const entry=linked.length&&Math.random()<.5?valleyPick(linked):valleyPick(unread);
 valleySet(kind,[...played,entry.n].slice(-200));
 return entry
}
// 定型文だけを翻訳し、辞書にない語で崩れた行は落とす。百科事典の文は保存済みのSANA語をそのまま使う。
async function valleyCompose(parts){
 const need=parts.filter(part=>!part.sana);
 if(need.length){
  const translated=await translate(need.map(part=>part.ja));
  need.forEach((part,i)=>{part.sana=translated[i]?.sana||''})
 }
 return parts.filter(part=>part.sana&&!valleyFailure.test(part.sana)).map(part=>({sana:memorySpeech(part.sana),ja:part.ja,en:part.en}))
}
const valleyEntryLines=entry=>entry.s.map(s=>({ja:s.j,en:s.e,sana:s.a}));

const valleyNewsOpeners=[
 ['谷の村から、今日の便りです。','News from the village in the valley.'],
 ['石の壁の村から、お伝えします。','Reporting from the village in the stone walls.'],
 ['谷から船で、北の港へ便りが届きました。','A message has come by boat from the valley to the northern harbor.'],
 ['東の丘で、谷からの便りを受け取りました。','On the eastern hill, we have received word from the valley.'],
 ['南の島の岸に、谷からの話が流れ着きました。','A tale from the valley has washed up on the shore of the southern island.'],
 ['朝の板が三回、谷に響きました。','The morning board rang three times across the valley.']
];
async function valleyNews(data){
 const pool=data.entries.filter(e=>e.n!==117&&e.n!==118);
 const previous=data.byN.get(valleyGet('last-news'));
 const entry=valleyNext('news',pool,previous);
 valleySet('last-news',entry.n);
 const [openJa,openEn]=previous&&previous.r.includes(entry.n)
  ?['前回の「'+previous.tj+'」の続きです。','Continuing from the story of "'+previous.te+'".']
  :valleyPick(valleyNewsOpeners);
 const parts=[
  {ja:openJa,en:openEn},
  {ja:'今日の話題は、「'+entry.tj+'」です。',en:'Today\'s topic is "'+entry.te+'".'},
  ...valleyEntryLines(entry)
 ];
 const link=entry.r.map(n=>data.byN.get(n)).filter(Boolean);
 if(link.length){const next=valleyPick(link);parts.push({ja:'この話は、「'+next.tj+'」の話につながっています。',en:'This story is connected to the story of "'+next.te+'".'})}
 parts.push({ja:'明日も、ここからお伝えします。',en:'We will report from here again tomorrow.'});
 return {label:'谷だより · '+entry.tj,url:valleyBook+'#'+entry.n,valley:entry.n,lines:await valleyCompose(parts)}
}

const valleyNightOpeners=[
 ['こんばんは。今夜は、谷の古い話を一つ。','Good evening. Tonight, one old story from the valley.'],
 ['夜が深くなりました。谷から聞こえた話をします。','The night has grown deep. Let me tell you something heard from the valley.'],
 ['窓の明かりを一つ置いて、谷の話をしましょう。','Let me set one light in the window and tell you a story of the valley.'],
 ['眠れない方へ。谷の夜の話です。','For those who cannot sleep: a story of the valley at night.'],
 ['手紙の続きに、谷の話を添えます。','Along with the rest of the letter, I will add a story of the valley.']
];
const valleyNightClosings=[
 ['そちらでは今、何が聞こえますか。','What can you hear where you are?'],
 ['少し黙って、一緒に耳を澄ませてみましょう。','Let us pause a moment and listen together.'],
 ['この話は、明日の朝まで置いておきましょう。','Let us leave this story here until tomorrow morning.'],
 ['窓の明かりは、まだ消さないでおきます。','I will leave the light in the window on for now.'],
 ['誰もいない道を、猫が横切りました。','A cat crossed the empty road.']
];
async function valleyNight(data){
 const pool=data.entries.filter(e=>e.night);
 const previous=data.byN.get(valleyGet('last-night'));
 const entry=valleyNext('night',pool,previous);
 valleySet('last-night',entry.n);
 const [openJa,openEn]=valleyPick(valleyNightOpeners);
 const [closeJa,closeEn]=valleyPick(valleyNightClosings);
 const parts=[
  {ja:openJa,en:openEn},
  {ja:'「'+entry.tj+'」という話です。',en:'The story is called "'+entry.te+'".'},
  ...valleyEntryLines(entry),
  {ja:closeJa,en:closeEn},
  {ja:'窓の向こうの皆さんに、おやすみを。',en:'Good night to all of you beyond the window.'}
 ];
 return {label:'真夜中の通信室 · 谷の夜話',url:valleyBook+'#'+entry.n,valley:entry.n,lines:await valleyCompose(parts)}
}

// 谷と海の予報。日付と時間帯から決まるので、同じ時間帯に聴いた人には同じ予報が届く。
const valleyWeatherSlots=[
 {name:'夜',from:0,ja:'今夜の谷と海の予報です。',en:'Here is tonight\'s forecast for the valley and the sea.'},
 {name:'朝',from:6,ja:'今朝の谷と海の予報です。',en:'Here is this morning\'s forecast for the valley and the sea.'},
 {name:'昼',from:12,ja:'昼の谷と海の予報です。',en:'Here is the midday forecast for the valley and the sea.'},
 {name:'夕方',from:17,ja:'夕方の谷と海の予報です。',en:'Here is the evening forecast for the valley and the sea.'},
 {name:'夜',from:21,ja:'今夜の谷と海の予報です。',en:'Here is tonight\'s forecast for the valley and the sea.'}
];
const valleySeasons=[
 ['冬','谷では今、布を繕って春を待つ季節です。','In the valley it is now the season of mending cloth and waiting for spring.',{snow:.25,cloud:.25,clear:.2,wind:.15,fog:.15}],
 ['冬','谷では今、布を繕って春を待つ季節です。','In the valley it is now the season of mending cloth and waiting for spring.',{snow:.25,cloud:.25,clear:.2,wind:.15,fog:.15}],
 ['春','谷では今、橋を直す季節です。','In the valley it is now the season of mending bridges.',{rain:.25,wind:.2,cloud:.2,clear:.2,fog:.15}],
 ['春','谷では今、橋を直す季節です。','In the valley it is now the season of mending bridges.',{rain:.25,wind:.2,cloud:.2,clear:.2,fog:.15}],
 ['春','谷では今、橋を直す季節です。','In the valley it is now the season of mending bridges.',{rain:.25,wind:.2,cloud:.2,clear:.2,fog:.15}],
 ['夏','谷では今、風を測る季節です。','In the valley it is now the season of measuring the wind.',{rain:.25,wind:.25,clear:.3,cloud:.1,fog:.1}],
 ['夏','谷では今、風を測る季節です。','In the valley it is now the season of measuring the wind.',{rain:.25,wind:.25,clear:.3,cloud:.1,fog:.1}],
 ['夏','谷では今、風を測る季節です。','In the valley it is now the season of measuring the wind.',{rain:.25,wind:.25,clear:.3,cloud:.1,fog:.1}],
 ['秋','谷では今、実りを分ける季節です。','In the valley it is now the season of sharing the harvest.',{rain:.2,wind:.25,cloud:.2,clear:.2,fog:.15}],
 ['秋','谷では今、実りを分ける季節です。','In the valley it is now the season of sharing the harvest.',{rain:.2,wind:.25,cloud:.2,clear:.2,fog:.15}],
 ['秋','谷では今、実りを分ける季節です。','In the valley it is now the season of sharing the harvest.',{rain:.2,wind:.25,cloud:.2,clear:.2,fog:.15}],
 ['冬','谷では今、布を繕って春を待つ季節です。','In the valley it is now the season of mending cloth and waiting for spring.',{snow:.25,cloud:.25,clear:.2,wind:.15,fog:.15}]
];
const valleyWeatherText={
 village:{
  rain:[['谷の村では、水を集める葉に雨がたまるでしょう。','In the village in the valley, rain is expected to collect on the water-gathering leaves.'],['谷の村では、雨が降ります。布を干す棚の屋根が下りるかもしれません。','Rain will fall in the village in the valley. The roof of a drying rack may come down.']],
  wind:[['谷の村では、風が強まるでしょう。風の船は岸で待つことになりそうです。','Winds will rise in the village in the valley. The wind boats will probably wait at the shore.'],['谷の村では、風がよく通ります。風で回る羽根がよく回るでしょう。','Wind will pass freely through the village in the valley. The little blades that spin in the wind should spin well.']],
  fog:[['谷の村では、朝まで霧が残るでしょう。','Fog will linger in the village in the valley until morning.'],['谷の村では、霧で対岸が見えにくくなります。窓の明かりが目印になるでしょう。','In the village in the valley, fog will make the far bank hard to see. Lights in the windows will serve as markers.']],
  clear:[['谷の村では、よく晴れるでしょう。石の壁が日に温まります。','It will be clear in the village in the valley. The stone walls will warm in the sun.']],
  night:[['谷の村では、夜に星がよく見えるでしょう。','Stars will be clearly visible at night in the village in the valley.'],['谷の村では、橋の上に星が見えそうです。旅に良い夜になるでしょう。','Stars may be seen above the bridge in the village in the valley. It should be a good night for a journey.']],
  cloud:[['谷の村では、雲が低く、石の壁が濡れて見えます。','In the village in the valley, clouds hang low and the stone walls look damp.'],['谷の村では、空が曇るでしょう。','The sky will be overcast in the village in the valley.']],
  snow:[['谷の村では、雪が降るでしょう。','Snow will fall in the village in the valley.'],['谷の村では、雪になります。窓に明かりを置く夜になりそうです。','It will turn to snow in the village in the valley. It looks like a night to set a light in the window.']]
 },
 harbor:{
  rain:[['北の港では、昼に雨が降るでしょう。','Rain is expected at noon in the northern harbor.'],['北の港では、雨になります。雨の外套があると安心です。','It will rain in the northern harbor. A rain cloak will be a comfort.']],
  wind:[['北の港では、風が強く、波が高くなるでしょう。','Winds will be strong and waves high in the northern harbor.'],['北の港では、風が強まります。船は朝の便だけになりそうです。','Winds will rise in the northern harbor. Boats may run only in the morning.']],
  fog:[['北の港では、朝まで霧が残るでしょう。','Fog will linger in the northern harbor through the morning.']],
  clear:[['北の港では、よく晴れるでしょう。海の音が町まで聞こえます。','It will be clear in the northern harbor. The sound of the sea will reach the town.']],
  night:[['北の港では、夜の海がよく見えるでしょう。船の灯りが遠くまで見えます。','The night sea will be easy to see from the northern harbor. The lights of boats will be seen far out.']],
  cloud:[['北の港では、雲が多くなるでしょう。','Clouds will increase over the northern harbor.']],
  snow:[['北の港では、冷たい雨になるでしょう。','It will be a cold rain in the northern harbor.']]
 },
 hill:{
  rain:[['東の丘では、夕方から雨になるでしょう。','Rain will begin from evening on the eastern hill.']],
  wind:[['東の丘では、風がよく吹きます。布を結ぶなら、今日がよい日です。','Wind will blow well on the eastern hill. If you mean to tie a cloth, today is a good day.']],
  fog:[['東の丘では、霧で遠くが見えにくくなるでしょう。','Fog will make distant things hard to see on the eastern hill.']],
  clear:[['東の丘では、よく晴れるでしょう。','It will be clear on the eastern hill.']],
  night:[['東の丘では、雲の間から月が見えます。','The moon will be visible between the clouds on the eastern hill.']],
  cloud:[['東の丘では、雲が低くなるでしょう。','Clouds will hang low on the eastern hill.']],
  snow:[['東の丘では、雪が積もるでしょう。石を積んだ場所も白くなりそうです。','Snow will settle on the eastern hill. The place where stones are piled may turn white.']]
 },
 island:{
  rain:[['南の島では、夕方に短い雨が降るでしょう。','A brief shower is expected on the southern island this evening.']],
  wind:[['南の島では、朝まで海から風が吹くでしょう。','Breezes will blow in from the sea on the southern island until morning.']],
  fog:[['南の島では、霧が出るでしょう。岸の灯りが目印になります。','Fog will form on the southern island. Lights on the shore will be the marks to steer by.']],
  clear:[['南の島では、よく晴れて、海がきれいに見えるでしょう。','It will be clear on the southern island, and the sea will look beautiful.']],
  night:[['南の島では、夜の海に月が見えるでしょう。','The moon will be seen over the night sea at the southern island.']],
  cloud:[['南の島では、雲が広がるでしょう。','Clouds will spread over the southern island.']],
  snow:[['南の島では、冷たい雨が降るでしょう。','A cold rain will fall on the southern island.']]
 }
};
const valleyWeatherHints={
 rain:['雨の日は、肩を覆う衣をお忘れなく。','On rainy days, do not forget a robe that covers the shoulders.'],
 wind:['風の日は、橋の縄をもう一度見ておきましょう。','On windy days, let us check the bridge ropes once more.'],
 fog:['霧の日は、窓の明かりを一つ多く置きましょう。','On foggy days, set one more light in the window.'],
 clear:['晴れた日は、市で葉の器を見て歩きましょう。','On a clear day, let us walk the market and look at the leaf vessels.'],
 night:['今夜は、星の使いの札を一枚引いてみませんか。','Why not draw one star messenger card tonight?'],
 cloud:['曇りの日は、市で葉の器を見て歩きましょう。','On overcast days, let us walk the market and look at the leaf vessels.'],
 snow:['雪の日は、帰りの遅い人のために窓に明かりを置きましょう。','On snowy days, put a light in the window for those coming home late.']
};
const valleyWeatherShift={rain:'cloud',cloud:'rain',wind:'clear',clear:'wind',fog:'cloud',snow:'cloud'};
function valleyHash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function valleyRandom(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function valleyClock(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
 return {date:parts.year+'-'+parts.month+'-'+parts.day,month:Number(parts.month)-1,hour:Number(parts.hour)}
}
function valleyForecast(now=new Date()){
 const clock=valleyClock(now);
 const slot=[...valleyWeatherSlots].reverse().find(item=>clock.hour>=item.from);
 const season=valleySeasons[clock.month];
 const random=valleyRandom(valleyHash(clock.date+'|'+slot.from));
 let roll=random(),base='cloud';
 for(const [state,weight] of Object.entries(season[3])){if((roll-=weight)<0){base=state;break}}
 const states={village:base};
 let carried=base;
 for(const region of ['harbor','hill','island']){
  carried=random()<.55?carried:valleyWeatherShift[carried];
  states[region]=carried
 }
 const dark=slot.name==='夜'||slot.name==='夕方';
 const tone=state=>state==='clear'&&dark?'night':state;
 const sentences=Object.entries(states).map(([region,state])=>{
  const choices=valleyWeatherText[region][tone(state)];
  return choices[Math.floor(random()*choices.length)]
 });
 return {slot,season,states,sentences,hint:valleyWeatherHints[tone(states.village)]}
}
async function valleyWeather(){
 const forecast=valleyForecast();
 const parts=[
  {ja:forecast.slot.ja,en:forecast.slot.en},
  {ja:forecast.season[1],en:forecast.season[2]},
  ...forecast.sentences.map(([ja,en])=>({ja,en})),
  {ja:forecast.hint[0],en:forecast.hint[1]}
 ];
 return {label:'谷と海の予報 · '+forecast.slot.name,url:valleyBook,lines:await valleyCompose(parts)}
}

// 新着と定型編集のあいだで、谷の放送を差し込む。NEWSは3回に2回、WEATHERとMIDNIGHTは1回おき。
const valleyTurns=[0,0,0];
async function valleyProgram(station){
 const data=await valleyLoad();
 if(!data)return null;
 const turn=valleyTurns[station]++;
 const use=station===0?turn%3!==2:turn%2===0;
 if(!use)return null;
 try{
  const program=station===0?await valleyNews(data):station===1?await valleyWeather():await valleyNight(data);
  return program.lines.length>=3?program:null
 }catch{return null}
}

// AIで台本を作るときの世界の根拠と禁止語。百科事典の谷にない物は使わない。
async function valleyFacts(count=3){
 const data=await valleyLoad();
 if(!data)return '';
 const sample=[...data.entries].sort(()=>Math.random()-.5).slice(0,count);
 return sample.map(e=>'・'+e.tj+'：'+e.s.map(s=>s.j).join('')).join('\n')
}
const valleyForbidden=/鐘|電気|電話|機械|自動車|電車|飛行機|テレビ|インターネット|スマホ|時計/;
function valleyViolations(text){return valleyForbidden.test(String(text).replace(/水の時計|見張る人の時計/g,''))}
