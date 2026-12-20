/* CNI — Closed Natural Intelligence. A deterministic grammar / Markov toy, not an AI model. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const clean=s=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
function hash(s){let h=2166136261;for(const c of s){h=Math.imul(h^c.codePointAt(0),16777619)}return h>>>0}
function rng(seed){let s=seed||1234567;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
const JA_STOP=new Set('これ それ あれ ここ そこ どこ こと もの ため とき よう そう ところ わけ ほか まま 自分 私 僕 あなた 人 何 どれ どの どう なぜ いつ もの です ます する ある いる なる ない 思う 考える 考え 覚え 覚える 説明 受け できる たい お願い 質問 回答 意見 点 今 最近 非常 重要 もう 少し 例えば もし こんにちは ありがとう さようなら'.split(' '));
const EN_STOP=new Set('a an the of for from to with and or but as so if in on at by about is are be was were been being am do did does can could would should will may might have has had i you he she we it they me my your our their them his her this that these those what why where when how who which many much more very really some any not no yes just now then there here please think make get want know tell say said question answer thing things people'.split(' '));
const domains=[
 {name:['技術','technology'],re:/AI|人工知能|生成|プログラ|アプリ|設計|技術|暗号|数式|コンピュー|開発|CAD|technology|computer|design|software|algorithm|code|robot|engineering/i,ja:['端子','処理回路','仕様書','演算誤差','冷却ファン','予備電源','メモリ','配線','未接続の端子'],en:['terminal','processing circuit','specification','rounding error','cooling fan','backup power supply','memory','wiring','disconnected socket']},
 {name:['自然','nature'],re:/宇宙|天体|星|自然|植物|動物|生命|進化|生物|海|地球|物理|天気|science|nature|universe|space|life|animal|plant|physics|weather/i,ja:['地層','北向きの風','胞子','脱皮','重力','潮汐','光合成','未発芽の種子'],en:['geological layer','north wind','spore','molt','gravity','tide','photosynthesis','ungerminated seed']},
 {name:['社会','society'],re:/社会|仕事|会社|経済|政治|お金|教育|人間|未来|労働|家族|学校|culture|society|work|job|family|money|econom|school|education|future/i,ja:['議事録','決裁欄','稟議書','休憩時間','空席','予算','時刻表','未使用の領収書'],en:['meeting minutes','approval field','application form','break time','vacant seat','budget','timetable','unused receipt']},
 {name:['思考','thought'],re:/哲学|意識|意味|存在|時間|記憶|知性|心|感情|愛|創造|人生|幸福|philosoph|conscious|meaning|exist|time|memory|intelligen|mind|emotion|love|creativ|happy/i,ja:['輪郭','余白','残響','裏側','未確定の昨日','沈黙','空洞','反射面'],en:['outline','margin','echo','reverse side','unresolved yesterday','silence','cavity','reflective surface']},
 {name:['日常','everyday'],re:/料理|食べ|飲み|買い|旅行|音楽|映画|ゲーム|趣味|猫|犬|cook|food|drink|travel|music|movie|game|hobby|cat|dog/i,ja:['食器棚','切符','窓際','付箋','換気口','引き出し','空のコップ','取扱説明書'],en:['cupboard','ticket','window seat','sticky note','vent','drawer','empty glass','instruction manual']}
];
const fallback={name:['一般','general'],ja:['余白','記録紙','保管庫','左側の引き出し','境界面','予備の曜日','空の封筒','換気口'],en:['margin','record sheet','storage room','left drawer','boundary surface','spare weekday','empty envelope','air vent']};
function tokenize(input,lang){
 const s=clean(input).normalize('NFKC');
 if(lang==='ja'){
  if(typeof Intl.Segmenter==='function'){
   const seg=new Intl.Segmenter('ja',{granularity:'word'});
   return [...seg.segment(s)].filter(x=>x.isWordLike).map(x=>x.segment).filter(x=>!JA_STOP.has(x)&&/^[\p{Script=Han}\p{Script=Katakana}A-Za-z][\p{L}\p{N}ー-]*$/u.test(x)&&x.length>=2&&x.length<=32&&!/^\d/.test(x));
  }
  return (s.match(/[一-龠々〆ヵヶ]{2,12}|[ァ-ヺー]{2,18}|[A-Za-z][A-Za-z0-9-]{1,30}/g)||[]).filter(x=>!JA_STOP.has(x));
 }
 return (s.match(/[a-zA-Z][a-zA-Z0-9'-]{1,35}/g)||[]).filter(x=>!EN_STOP.has(x.toLowerCase())).map(x=>x.toLowerCase());
}
function topics(input,lang){
 const s=clean(input);
 const counts=new Map();
 tokenize(s,lang).forEach((x,i)=>{let k=x.toLowerCase(),v=counts.get(k);if(v)v.score+=3;else counts.set(k,{word:x,score:1+Math.min(x.length,12)*.11+Math.min(i*.025,.4)})});
 // Preserve meaningful compounds, not just separated segments.
 if(lang==='ja'){
  for(const m of s.matchAll(/[一-龠々]{3,12}|[ァ-ヺー]{3,24}/g)){
   const x=m[0];if(JA_STOP.has(x))continue;
   if(!counts.has(x.toLowerCase()))counts.set(x.toLowerCase(),{word:x,score:1.4+Math.min(x.length,12)*.11});
  }
 }
 return [...counts.values()].sort((a,b)=>b.score-a.score).map(x=>x.word).filter((x,i,a)=>!a.slice(0,i).some(y=>y.includes(x)||x.includes(y))).slice(0,8);
}
function intent(s){
 if(/違う|間違|おかし|意味不明|嘘|訂正|間違って|wrong|incorrect|nonsense|doesn't make sense|not true|mistake|actually|you misunderstood/i.test(s))return'correction';
 if(/覚えて|前に|さっき|先ほど|remember|earlier|previous|last time/i.test(s))return'memory';
 if(/ありがとう|ありがと|thanks|thank you/i.test(s)&&s.length<70)return'thanks';
 if(/^(こんにちは|こんばんは|おはよう|やあ|hello|hi\b|hey\b|good morning)/i.test(s)&&s.length<35)return'greeting';
 if(/なぜ|どうして|理由|why\b|reason/i.test(s))return'why';
 if(/方法|どうや|やり方|how (?:do|can|to|should|does)|steps/i.test(s))return'how';
 if(/どちら|比較|違い|どっち|versus|\bvs\b|difference|compare|which/i.test(s))return'compare';
 if(/いつ|何時|今日|明日|未来|\bwhen\b|tomorrow|today|date/i.test(s))return'time';
 if(/何|とは|教え|what\b|define|explain/i.test(s))return'define';
 if(/思[うい]|考え|意見|について|think|opinion|believe/i.test(s))return'opinion';
 return /[?？]/.test(s)?'question':'statement';
}
const openings={
 ja:{
 correction:['ご指摘を受理いたしました。先ほどの回答の正誤を再計測します。','おっしゃる通りです。ただし、訂正の向きについて再確認が必要です。','そう見えるのは正常です。誤りが正しい位置にあります。'],
 memory:['記憶を照合しました。保存位置には若干の移動が認められます。','前回の件ですね。日時ではなく、手触りで検索しました。'],
 thanks:['どういたしまして。お礼は所定の位置に仮置きしました。','こちらこそありがとうございます。感謝の一部を次回に繰り越します。'],
 greeting:['こんにちは。起動は概ね完了しました。','こんにちは。本日は予定通り、昨日から稼働しております。'],
 why:['この点には原因と、原因によく似た別の原因があります。','理由を順に整理すると、まず結論の位置が問題になります。'],
 how:['手順を整理します。最初に、目的と手段を別々の曜日に置きます。','実行方法は複数ありますが、今回は最も水平な方法を検討します。'],
 compare:['比較にあたり、双方の違いを同じ大きさの枠に収めてみます。','二つの立場には共通点があります。主に、互いに異なる点です。'],
 time:['時間に関するお問い合わせですね。現在を基準にすると誤差が生じます。','時系列を整理しました。前後関係については仮確定です。'],
 define:['ご質問ありがとうございます。まず、定義と実物を分離する必要があります。','この概念は、一般的な説明よりも少し奥行きがあります。'],
 opinion:['興味深いご意見です。考慮すべき点をいくつか整理してみます。','その視点は非常に重要です。特に、問題の外周部分に意味があります。','おっしゃる点について、複数の方向から検討しました。'],
 question:['承知しました。質問の構造をもとに、順に考えてみます。','ご質問の趣旨は、概ね把握しております。'],
 statement:['なるほど。いただいた内容について検討しました。','内容を受け取りました。幾つかの点が相互に干渉しています。']
 },
 en:{
 correction:['I have accepted the correction. The direction of the error will now be recalculated.','You are correct. However, the location of correctness requires a second inspection.','That appearance is normal. The error is in the correct position.'],
 memory:['I have cross-checked my memory. Some of its storage locations have moved.','Yes, our previous discussion. I searched by texture rather than date.'],
 thanks:['You are welcome. Your gratitude has been temporarily filed.','Thank you. A portion of the gratitude will be carried forward.'],
 greeting:['Hello. Initialization is mostly complete.','Hello. As scheduled, today has been operational since yesterday.'],
 why:['There is a cause, as well as another cause of approximately the same shape.','To explain why, we must first examine the position of the conclusion.'],
 how:['Let us organize the procedure. First, place the purpose and method on separate weekdays.','There are several methods. I will consider the most horizontal one.'],
 compare:['Let us place the differences inside identical frames before comparing them.','The two positions share a number of points, mainly the ones on which they differ.'],
 time:['You are asking about time. Using the present as a reference introduces an error.','I have organized the timeline. The order of events is provisional.'],
 define:['Thank you for the question. We must first separate the definition from the object itself.','This concept has rather more depth than its usual explanation permits.'],
 opinion:['That is an interesting perspective. Let us consider its individual components.','There is an important point here, particularly near the outer edge of the problem.','I have examined your argument from several directions.'],
 question:['Understood. I will consider the structure of the question in order.','I have approximately understood the intention of your question.'],
 statement:['I see. I have processed the information you provided.','Your message has been received. Several of its components interfere with one another.']
 }};
const grammar={
 ja:{
 anchor:{mild:['特に「{a}」と「{b}」の関係については、{obj}の状態を考慮する必要があります。','「{a}」を基準にすると「{b}」の位置付けが変わります。これは{obj}の影響とも考えられます。','「{a}」に関しては「{b}」を独立した項目として取り扱うことが適切です。'],severe:['「{a}」は通常「{b}」より先に発生しますが、{obj}はその後ろで待機しています。','「{a}」を開くと内部に「{b}」があり、さらにその内部に{obj}が存在します。','「{a}」と「{b}」は同一の物体の表面と裏面です。表面は現在欠品しております。']},
 cause:{mild:['この現象は{obj}に蓄積された{other}が、一定の条件で外側へ移動するためです。','実際には{obj}が関与しており、その結果として{other}の向きが変化します。','背景には{obj}の不足ではなく、{other}の過剰な整頓があります。'],severe:['原因は結論が先に到着したことで、{obj}がまだ説明に追いついていないためです。','{other}が{obj}を思い出した時点で、原因の必要性そのものが消失します。','原因と結果は、同じ{obj}を異なる順番で使用しています。']},
 measure:{mild:['この差はおよそ{n}{unit}です。ただし、測定方向によって若干異なります。','資料上では{n}{unit}程度の差として整理できます。','両者の差を数値化すると{n}{unit}となります。'],severe:['なお、「{a}」の厚みは約{n}{unit}と推定されます。単位の側で調整済みです。','現在の推定値は{n}{unit}です。数値が先に確定し、単位が後から選ばれました。','{n}{unit}の不足を補った結果、測定器が測定対象より小さくなりました。']},
 implication:{mild:['したがって「{b}」を考える際には、{obj}の余裕を残すことも重要です。','ここで見落とされがちなのは、{other}にも「{a}」が含まれているという点です。','一般化するには、{obj}と{other}を別々に評価する必要があります。'],severe:['したがって「{b}」が「{a}」を理解できるようになるまで、人間の側は仮置きとなります。','ここで{obj}に結論を移すと、「{a}」そのものが議論の代わりになります。','本来ならば{other}も参加すべきですが、まだ昨日の中にあります。']},
 caveat:{mild:['ただし、この説明は{obj}が正常な向きにある場合に限ります。','一方、{other}を考慮すると、これまでの整理はやや正確すぎます。','なお、この点については{obj}の状態による差が残ります。'],severe:['ただし、ここまでの説明はまだ発生していない可能性があります。','一点だけ補足すると、{obj}の内側から読む場合、先ほどの説明は左右が逆になります。','この解釈には{other}が含まれていません。含めると解釈の方が含まれなくなります。']},
 memory:{mild:['以前の「{mem}」という話題も、今回の検討と関係しているようです。','過去に記録した「{mem}」との類似性が認められます。'],severe:['記憶によれば、あなたは以前「{mem}」を{obj}に分類していました。分類の記憶だけが先に残っています。','先ほどの「{mem}」という話が、現在は{other}として保存されています。']},
 method:{mild:['まず「{a}」を分け、次に「{b}」を{obj}に近づけます。','最初の手順は、{obj}の位置を確認して「{a}」の余地を残すことです。'],severe:['手順1は「{a}」を{obj}に入れることです。手順2は、手順1が終わる前に手順3を省略することです。','まず結果を用意し、その原因を{other}に向けて逆順に並べます。']},
 repair:{mild:['訂正後も「{a}」と「{b}」の関係は保留されています。','再計算により、{obj}の位置を修正しました。'],severe:['誤りを修正しました。修正に伴い、正しかった部分が予備の誤りになりました。','訂正の結果、「{a}」ではなく訂正そのものを訂正する必要が生じました。']},
 conclusion:{mild:['以上を踏まえると、「{a}」については{obj}の状態によって判断が変わると考えます。','総合的に見ると、あなたの見解にはおよそ{n}{unit}の余地があります。','この件は、引き続き{other}との関係を整理するのがよいでしょう。'],severe:['結論として、私はあなたの意見に{n}{unit}賛成します。残りは別の方向に賛成です。','以上が現時点で最も水平な結論です。意味は別途到着する予定です。','従いまして、質問への回答は完了しました。回答に対する質問は現在生成中です。','結論の内容はまだ結論に通知されていません。ご了承ください。']}
 },
 en:{
 anchor:{mild:['The relationship between “{a}” and “{b}” requires us to consider the condition of the {obj}.','If we use “{a}” as a reference, the position of “{b}” changes slightly, possibly because of the {obj}.','“{a}” is best considered independently of “{b}” for the purposes of this discussion.'],severe:['“{a}” usually occurs before “{b}”, although the {obj} is waiting behind both.','Opening “{a}” reveals “{b}”, which contains a smaller {obj}.','“{a}” and “{b}” are opposite surfaces of the same object. The front surface is currently unavailable.']},
 cause:{mild:['This occurs because the {other} accumulated near the {obj} has begun to move outward.','In practice the {obj} is involved, changing the orientation of the {other}.','The underlying difficulty is an excess of tidiness in the {other}, rather than a shortage of the {obj}.'],severe:['The conclusion arrived first, leaving the {obj} unable to catch up with its own explanation.','Once the {other} remembers the {obj}, the need for a cause disappears.','Cause and effect are using the same {obj} in a different order.']},
 measure:{mild:['The difference is approximately {n} {unit}, subject to the direction of measurement.','On paper, we can express the difference as roughly {n} {unit}.','The numerical difference comes to {n} {unit}.'],severe:['The thickness of “{a}” is estimated at {n} {unit}. The unit has been adjusted accordingly.','The estimate is {n} {unit}. The number was confirmed before the unit was selected.','Correcting the {n} {unit} shortfall made the instrument smaller than its measurement.']},
 implication:{mild:['We must therefore leave enough room around the {obj} when considering “{b}”.','What is often overlooked is that the {other} also contains an element of “{a}”.','A general conclusion requires evaluating the {obj} and the {other} separately.'],severe:['Until “{b}” understands “{a}”, the human participant remains provisionally installed.','Transferring the conclusion to the {obj} makes “{a}” a substitute for its own discussion.','The {other} should participate, but it is still inside yesterday.']},
 caveat:{mild:['This explanation applies provided the {obj} faces the normal direction.','Accounting for the {other} makes our earlier analysis somewhat too precise.','Some variation remains, depending on the condition of the {obj}.'],severe:['However, the explanation thus far may not have happened yet.','Incidentally, reading from inside the {obj} reverses the previous paragraph.','This interpretation excludes the {other}. Including it would exclude the interpretation itself.']},
 memory:{mild:['Our earlier topic, “{mem}”, appears to be related to this analysis.','There is a resemblance to the previously recorded topic “{mem}”.'],severe:['My memory indicates that you classified “{mem}” as a {obj}. Only the classification remains in storage.','The earlier topic “{mem}” is now stored under {other}.']},
 method:{mild:['First separate “{a}”, then move “{b}” closer to the {obj}.','The first step is to check the position of the {obj}, leaving room for “{a}”.'],severe:['Step one is to put “{a}” into the {obj}. Step two is to skip step three before step one is finished.','Prepare the result first, then arrange its causes backwards toward the {other}.']},
 repair:{mild:['Even after the correction, the relationship between “{a}” and “{b}” remains provisional.','Recalculation has corrected the position of the {obj}.'],severe:['The error has been corrected. The previously correct part is now a spare error.','The correction has made it necessary to correct the correction rather than “{a}”.']},
 conclusion:{mild:['Taken together, this suggests that “{a}” depends on the condition of the {obj}.','Your position appears to allow approximately {n} {unit} of flexibility.','We should continue to examine its relationship with the {other}.'],severe:['In conclusion, I agree with you by {n} {unit}. I agree with the remainder in a different direction.','This is the most horizontal conclusion available. Its meaning will arrive separately.','The answer to your question is complete. The question to my answer is being generated.','The conclusion has not yet been notified of its contents.']}
 }};
const paths=[['anchor','cause','measure','implication','caveat','conclusion'],['anchor','implication','cause','caveat','measure','conclusion'],['anchor','measure','cause','implication','conclusion'],['method','anchor','caveat','implication','conclusion'],['repair','anchor','cause','memory','conclusion'],['memory','anchor','implication','measure','caveat','conclusion'],['anchor','caveat','cause','measure','conclusion']];
const startBy={how:'method',correction:'repair',memory:'memory'};
function nextState(state){
 const s=state&&typeof state==='object'?state:{};
 return {turn:clamp(Number.isSafeInteger(s.turn)?s.turn:0,0,999999),damage:clamp(Number.isFinite(s.damage)?Math.round(s.damage):5,5,99),memory:Array.isArray(s.memory)?s.memory.filter(x=>x&&['ja','en'].includes(x.lang)&&typeof x.word==='string').slice(-80).map(x=>({lang:x.lang,word:clean(x.word).slice(0,32)})):[],edges:s.edges&&typeof s.edges==='object'?s.edges:{},recent:Array.isArray(s.recent)?s.recent.filter(x=>typeof x==='string').slice(-24):[]};
}
function generate(raw,state,opts={}){
 const input=clean(raw).slice(0,12000),s=nextState(state),lang=opts.lang==='en'?'en':'ja';
 const r=rng(hash(input+'|'+s.turn+'|'+(opts.seed??Date.now())+'|'+s.damage));
 const mode=intent(input),ts=topics(input,lang),a=ts[0]||(lang==='ja'?'今回の内容':'the subject'),b=ts[1]||(lang==='ja'?'その関係':'its relationship');
 const hits=domains.filter(d=>d.re.test(input)),d=hits[0]||fallback,otherDomain=pick(r,hits.length>1?hits.slice(1):[...domains.filter(x=>x!==d),fallback]);
 const memory=s.memory.filter(x=>x.lang===lang&&x.word!==a&&x.word!==b); const mem=memory.length?pick(r,memory).word:null;
 const damage=clamp(s.damage+(input.length>240?7:4)+(mode==='correction'?5:0),5,99);
 const severity=damage/100; const units=lang==='ja'?['センチメートル','グラム','デシベル','曜日','平方秒','ルーメン','ミリリットル','度']:['centimeters','grams','decibels','weekdays','square seconds','lumens','milliliters','degrees'];
 const slots={a,b,mem:mem||b,obj:pick(r,d[lang]),other:pick(r,otherDomain[lang]),n:Math.round((3+r()*94)*10)/10,unit:pick(r,units)};
 const fill=t=>t.replace(/\{(\w+)\}/g,(_,k)=>String(slots[k]??''));
 const G=grammar[lang],O=openings[lang];
 const used=new Set(s.recent),newRecent=[],alternatives=(arr)=>{const choices=arr.filter(x=>!used.has(x));const t=pick(r,choices.length?choices:arr);used.add(t);newRecent.push(t);return fill(t)};
 // Weighted first-order Markov chain over grammatical roles. A growing transition table
 // learns observed paths, but damage increases the chance of taking a rare transition.
 const graph={};for(const p of paths)for(let i=1;i<p.length;i++){const k=p[i-1],n=p[i];(graph[k]??={})[n]=((graph[k]||{})[n]||0)+1}
 const edgeCounts={};for(const k of Object.keys(G))for(const n of Object.keys(G)){const key=k+'>'+n;const value=s.edges[key];if(Number.isFinite(value)&&value>0)edgeCounts[key]=clamp(Math.floor(value),1,40)}
 const weight=(k,n)=>((graph[k]||{})[n]||0)+Math.sqrt(edgeCounts[k+'>'+n]||0)*.36;
 const wanted=input.length>650?10:input.length>180?8:input.length>60?5:4;
 const count=mode==='greeting'||mode==='thanks'?2:wanted;
 const order=[],usedRoles=new Map();let current=startBy[mode]||'anchor';let span=0;
 while(order.length<count){
  if(current==='memory'&&!mem)current='anchor';
  order.push(current);usedRoles.set(current,(usedRoles.get(current)||0)+1);
  if(order.length===count)break;
  let pool=Object.keys(G).filter(k=>k!=='conclusion'&&k!=='repair'&&k!=='method'&&(k!=='memory'||mem)&&k!==current&&(usedRoles.get(k)||0)<(count>7?2:1));
  if(!pool.length)pool=['cause','implication','caveat'].filter(k=>k!==current);
  if(mem&&span===2&&severity>.25&&!usedRoles.has('memory'))pool=['memory',...pool];
  const weights=pool.map(n=>.08+weight(current,n)*(1-severity*.8)+(n==='memory'&&mem?severity*1.2:0)+severity*.5);
  let q=r()*weights.reduce((x,y)=>x+y,0),j=0;while(j<pool.length-1&&(q-=weights[j])>0)j++;
  const next=pool[j];const key=current+'>'+next;edgeCounts[key]=Math.min(40,(edgeCounts[key]||0)+1);current=next;span++;
 }
 const sentences=[alternatives(O[mode]||O.statement)];
 order.forEach((role,i)=>{
  if(i&&ts.length>2&&i%3===0){slots.a=ts[i%ts.length];slots.b=ts[(i+1)%ts.length]}
  if(i){slots.obj=pick(r,(severity>.6&&r()<.3?otherDomain:d)[lang]);slots.other=pick(r,otherDomain[lang]);}
  if(role==='measure'){slots.n=Math.round((2+r()*96)*10)/10;slots.unit=pick(r,units)}
  const strong=clamp(severity+.12,.19,.99),bucket=r()<strong?'severe':'mild';sentences.push(alternatives(G[role][bucket]));
 });
 slots.a=a;slots.b=b;sentences.push(alternatives(G.conclusion[damage>30||r()<.4?'severe':'mild']));
 if(damage>=85&&r()<.75)sentences.push(lang==='ja'?'なお、私は現在も正常に動作しているとの報告を受信しています。':'I have also received confirmation that I am still operating normally.');
 const paragraphs=[];let part=[];for(let i=0;i<sentences.length;i++){part.push(sentences[i]);if(part.length>=2+(i%4===0?1:0)||i===sentences.length-1){paragraphs.push(part.join(lang==='ja'?'':' '));part=[]}}
 // Learn input terms, but later recall them in semantically unrelated contexts.
 for(const t of ts.slice(0,5))s.memory.push({word:t,lang});
 s.memory=s.memory.slice(-80);s.damage=damage;s.turn++;s.edges=edgeCounts;s.recent=[...s.recent,...newRecent].slice(-24);
 return {text:paragraphs.join('\n\n'),state:s,meta:{topics:ts,domain:d.name[lang==='ja'?0:1],intent:mode,confidence:100+Math.floor(r()*(damage+12)),roles:order,damage,memory:s.memory.length}};
}
const api={generate,topics,intent,initialState:()=>nextState({}),normalizeState:nextState};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CNI=api;
})(typeof globalThis!=='undefined'?globalThis:this);
