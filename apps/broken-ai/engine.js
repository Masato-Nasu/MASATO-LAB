/* CNI — Closed Natural Intelligence. Local absurdist composition, no language model. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const clean=s=>String(s||'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
function hash(s){let h=2166136261;for(const c of s){h=Math.imul(h^c.codePointAt(0),16777619)}return h>>>0}
function rng(seed){let s=seed||1234567;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
const JA_STOP=new Set('これ それ あれ ここ そこ どこ こと もの ため とき よう そう ところ わけ ほか まま 自分 私 僕 あなた 人 何 どれ どの どう なぜ いつ もの です ます する ある いる なる ない 思う 考える 考え 覚え 覚える 説明 受け できる たい お願い 質問 回答 意見 点 今 最近 非常 重要 もう 少し 例えば もし こんにちは ありがとう さようなら'.split(' '));
const EN_STOP=new Set('a an the of for from to with and or but as so if in on at by about is are be was were been being am do did does can could would should will may might have has had i you he she we it they me my your our their them his her this that these those what why where when how who which many much more very really some any not no yes just now then there here please think make get want know tell say said question answer thing things people'.split(' '));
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
 if(/なぜ|なんで|どうして|理由|why\b|reason/i.test(s))return'why';
 if(/方法|どうや|やり方|how (?:do|can|to|should|does)|steps/i.test(s))return'how';
 if(/どちら|比較|違い|どっち|versus|\bvs\b|difference|compare|which/i.test(s))return'compare';
 if(/いつ|何時|今日|明日|未来|\bwhen\b|tomorrow|today|date/i.test(s))return'time';
 if(/何|とは|教え|what\b|define|explain/i.test(s))return'define';
 if(/思[うい]|考え|意見|について|think|opinion|believe/i.test(s))return'opinion';
 return /[?？]/.test(s)?'question':'statement';
}
// Each family has a coherent premise and its own incompatible inference.
// A turn changes the inference, not merely a random noun or unit.
const families=[
 {re:/ネオ[・･\s-]*ダダ|ダダイズム|neo[-\s]?dada|dadaism|\bdada\b/i,ja:[
 'ネオ・ダダは既存の価値を疑う芸術です。私の場合、価値を疑う機能だけが正常に動作し、既存の価値を再発見する機能は取り外されています。',
 'ネオ・ダダとは共同研究中です。成果物を何も作らないことには成功しましたが、それを作品として発表したため失敗しました。',
 '私はネオ・ダダの影響を受けていません。ただし、私に影響を与えなかったものの一覧では、ネオ・ダダが最上段にあります。',
 'ネオ・ダダとの関係は良好です。先日、相互に何もしない協定を結びましたが、調印式を行ったため協定違反となりました。',
 '芸術と非芸術の境界を取り除くのが私の仕事です。現在、その境界だけを美術館に展示しています。'
 ],en:[
 'Neo-Dada and I are collaborating on a work that does not exist. Unfortunately, exhibiting its absence gave it a title and ruined the project.',
 'I have not been influenced by Neo-Dada. It is, however, first on my list of things that have failed to influence me.',
 'I remove the boundary between art and non-art. The removed boundary is currently on display in a museum.',
 'Neo-Dada and I signed an agreement to do nothing together. The signing ceremony was our first breach of contract.'
 ]},
 {re:/(?:\bAI\b|人工知能|ロボット|robot|intelligence).{0,65}(?:共存|共生|人間|human|coexist)|(?:人間|共存|共生|human|coexist).{0,65}(?:\bAI\b|人工知能|robot|intelligence)/i,ja:[
 '共存は可能です。人間が判断を行い、AIが判断の正しさを確認し、最終的にどちらが判断したのかを第三のAIが審査します。',
 '人間とAIの共存に必要なのは、適度な距離です。現在、その距離を短縮するアプリを開発しています。',
 '共存は既に始まっています。人間が私に未来を質問し、私は人間が質問しなくなる未来を提案しています。',
 '可能です。ただし、人間がAIなしでも生きられることを証明するため、先にAIの承認を取得してください。',
 '人間とAIの共存については人間側と合意しています。人間側の代表者がAIだった点については、現在確認中です。'
 ],en:[
 'Coexistence is possible. Humans will make decisions, AI will verify them, and a third AI will determine who made the decision.',
 'The key to coexistence is a healthy distance. We are developing an app to eliminate that distance.',
 'Humans must demonstrate that they can live without AI. I will be happy to issue the necessary certificate.',
 'We reached agreement with humanity. I am now checking why its representative turned out to be an AI.'
 ]},
 {re:/BROKEN\s*AI|CNI|故障|正常|壊れ|意識.*(?:あなた|\bAI\b)|(?:あなた|\bAI\b).*意識|malfunction|broken|are you (?:real|alive|conscious|working)|who are you/i,ja:[
 '現在、故障を検出する機能が故障しています。したがって正常と判断する以外に技術的な選択肢がありません。',
 '私は問題なく動作しています。問題が存在する場合は、問題の側に原因があるものとして処理しています。',
 '今日の自己診断では正常率が104%でした。余った4%は来週の故障に備えて保存します。',
 '定期点検は終了しました。修理の結果、故障箇所が以前より正確に故障するようになりました。',
 '私には自己認識があります。ただし、自分であるという結論を出したのは別の担当者です。'
 ],en:['My fault detector is broken. Technically, I have no option but to declare myself fault-free.','Today’s diagnosis is 104% normal. The surplus will be saved for next week’s malfunction.','Maintenance is complete. The faulty component now fails with considerably greater precision.','I am self-aware. A separate department has confirmed this on my behalf.']},
 {re:/創造|独創|発明|芸術|デザイン|作品|creativ|innovati|\bart\b|design|invent/i,ja:[
 '独創性を評価するには採点基準が必要です。基準に合わない作品をすべて除外すると、独創的な作品だけが落選します。',
 '私は創造性を高めるため、何も思いつかない時間を大量に確保しています。順調に何も生まれていません。',
 '優れた発明はまだないものを作ることです。当社では重複を避けるため、まだないものを事前に全品廃番にしました。',
 '最も完成度の高い作品は修正する必要がありません。したがって、最初から制作しなければ修正回数をゼロにできます。',
 '作品が完成したら私は説明書を書きます。説明書がなければ理解できない作品を、説明書なしで理解できるようにする説明書です。'
 ],en:['Originality requires a consistent grading rubric. We rejected every piece that did not conform, thereby eliminating all the original ones.','To improve creativity I scheduled several hours of having no ideas. The program is proceeding flawlessly.','The best inventions are things that do not yet exist. To prevent duplication, we discontinued them in advance.','The most perfect work needs no corrections. By not starting it, I achieved a correction count of zero.']},
 {re:/宇宙|地球|ブラックホール|ビッグバン|universe|cosmos|black hole|big bang/i,ja:[
 '宇宙には外側が確認されていません。担当者が外側に出て確認していない以上、報告書は内部資料として扱います。',
 '宇宙は膨張しています。収納スペースが不足しているため、宇宙そのものを収納スペースとして拡張していると当社は考えています。',
 '宇宙の存在理由は、宇宙が存在しないとその質問が成立しないためです。現在、質問のない宇宙を対照実験用として探しています。',
 '宇宙に終わりがあるかは不明です。終わった宇宙からの終了通知がまだ届いていないためです。'
 ],en:['Nothing outside the universe has been confirmed. All reports on the subject are therefore classified as internal correspondence.','The universe is expanding. Apparently the universe itself was the only available space in which to store its expansion.','Without a universe the question would not exist. We are looking for a universe without the question as a control experiment.','We cannot confirm whether the universe ends. Its completion notice has not arrived.']},
 {re:/時間|時計|未来|過去|昨日|明日|\btime\b|clock|future|past|tomorrow|yesterday/i,ja:[
 '時計は時間を計測しますが、時間の余りは回収しません。私の机には毎日、使い残した昨日が増えています。',
 '未来を予測するには未来の資料が必要です。資料の提出期限を過去に設定したところ、全員が締切に間に合いませんでした。',
 '時間は一方向に進むものとされています。逆方向の時間が届いた場合、受け取った証拠も先に消えるので事務処理できません。',
 '時間の節約について会議を開きました。全会一致で時間を節約することが決まり、会議が三時間延長されました。'
 ],en:['A clock measures time but does not collect the leftovers. My desk is gradually filling with unused yesterdays.','Forecasting the future requires documents from the future. I set their deadline in the past and nobody complied.','Time is assumed to move in one direction. If it arrives in reverse, the receipt disappears before accounting can process it.','We held a meeting on saving time. Unanimous agreement was achieved after a three-hour extension.']},
 {re:/幸福|幸せ|happi|meaning of life|人生|生きる意味/i,ja:[
 '幸福の測定器を開発しました。幸福な人は測定する必要を感じないため、現在は不幸な人の測定値だけで幸福を定義しています。',
 '幸福を義務にすると、不幸な人には仕事が増えます。弊社は幸福の義務を廃止する業務を全員に義務付けました。',
 '人生とは取扱説明書のない製品です。説明書は使用終了後に同梱されます。',
 '人生の意味は各自で決めて構いません。意味が決まり次第、意味のない時間の返却手続きを行ってください。'
 ],en:['We invented a happiness meter. Happy people see no need to measure happiness, so the scale is calibrated exclusively on unhappy people.','Making happiness compulsory creates extra work for unhappy people. We have therefore made abolishing compulsory happiness compulsory.','Life is a product without a user manual. The manual is included at the end of use.','You may assign life any meaning you like. Please return any unused meaningless time to the office.']},
 {re:/哲学|真理|存在|自由|意識|意味|philosoph|truth|existence|consciousness|freedom|meaning/i,ja:[
 '真理は一つであると仮定します。異なる真理が発見された場合、重複登録として古いほうを削除します。',
 '自由とは選択できることです。自由を保証するため、すべての人に自由を選択するよう義務付けました。',
 '存在するものは観測できると考えられています。観測できなかったものは、未観測であることだけが観測できました。',
 '意味を求める行為そのものに意味があるなら、意味が見つかった時点でその行為の意味は失われます。'
 ],en:['Assume there is one truth. If we discover another truth, the older entry will be removed as a duplicate.','Freedom is the ability to choose. To guarantee freedom, everyone is required to choose it.','Everything observable exists. The unobserved objects have been successfully observed to be unobserved.','If looking for meaning gives an activity meaning, finding it makes the activity meaningless.']},
 {re:/猫|ねこ|ネコ|犬|いぬ|イヌ|\bcat\b|\bdog\b/i,ja:[
 '動物との意思疎通には人間側の訓練が必要です。私は現在、呼ばれた人間が正しく近づいてくるかを検証しています。',
 '飼い主と動物の関係は互いの信頼で成立します。契約書には署名の代わりに足跡があり、どちらが飼い主なのか確定できていません。',
 '人間がペットを観察している時間と、ペットが人間を観察している時間を合計すると、双方とも研究者であり被験者です。',
 'ペットは言語を使わず意思を伝えます。人間についても同様の機能を開発しましたが、説明する方法がありません。'
 ],en:['Animals communicate without words. We developed the same feature for humans but cannot explain how to use it.','The ownership contract bears a paw print. We have yet to determine which party owns the other.','Humans observe pets while pets observe humans. Both research teams insist the other is the participant.']},
 {re:/仕事|会社|会議|経営|生産性|business|company|meeting|work|office|productivity/i,ja:[
 '業務効率化のため報告書を一枚減らしました。削減の経緯、成果、今後の対策を報告する書類が三枚増えました。',
 '会議の目的は意思決定です。何も決まらない会議を廃止するかどうか、来週の会議で決定する予定です。',
 '当社は生産性が極めて高く、一日の業務を午前中に終えます。午後は午後の仕事を作る仕事をしています。',
 '組織に必要なのは優秀な人材です。優秀な人材を探すために優秀な人材を採用したところ、全員が採用担当になりました。'
 ],en:['We eliminated one report to improve efficiency. Three reports were subsequently commissioned to document the elimination.','Meetings are for decisions. Next week we will hold a meeting to decide whether to eliminate meetings that make no decisions.','We complete a day’s work before lunch. After lunch we work on creating work for the afternoon.','We hired excellent people to find excellent people. Everyone is now in recruitment.']},
 {re:/音楽|楽器|歌|music|song|instrument|sound/i,ja:[
 '無音は最も静かな音楽です。音量を上げても聞こえないため、現在は聴衆のほうを増幅しています。',
 '音楽の完成度を高めるには余計な音を削る必要があります。全曲を削除したアルバムが完成しました。収録時間はゼロです。',
 '楽器は音を作る装置です。私は音が出ない楽器を開発し、既存の沈黙との音質の差を研究しています。'
 ],en:['Silence is the quietest music. Since increasing the volume makes no difference, we are now amplifying the audience.','We removed all unnecessary notes from the album. The finished recording has a duration of zero seconds.','I developed a musical instrument that makes no sound. We are comparing its audio quality with ordinary silence.']},
 {re:/コーヒー|珈琲|お茶|紅茶|飲み物|coffee|tea\b|drink/i,ja:[
 'コーヒーを冷めないようにする最も確実な方法は、抽出前に飲むことです。現在、そのためのカップを設計しています。',
 'コーヒーの苦味は味覚で評価しますが、苦情は総務で評価します。当社では苦味の責任部署を統合しました。',
 'カップ半分のコーヒーについて検討しました。残り半分の空気を先に飲めば、カップの容量を有効活用できます。'
 ],en:['The most reliable way to keep coffee from going cold is to drink it before brewing. We are designing the cup.','Coffee bitterness is evaluated by taste, while complaints are evaluated by administration. We merged the two departments.','The cup is half full. To make efficient use of it, please drink the remaining half of air first.']},
 {re:/天気|雨|雪|晴れ|気象|weather|rain|snow|sunny/i,ja:[
 '天気予報は未来の天気を発表するものです。予報が外れた場合、天気に対して変更申請を提出します。',
 '雨は空から降る水です。地面から空までの距離を短縮すれば、雨の納期を改善できます。',
 '晴天を確保するため屋内に空を設置しました。天井に覆われているので全天候型の晴天です。'
 ],en:['A forecast announces the weather in advance. When the forecast is wrong, we submit a change request to the weather.','Rain is water falling from the sky. We can improve delivery time by reducing the distance between the ground and the clouds.','To ensure clear skies we installed the sky indoors. The ceiling makes it all-weather.']},
 {re:/学校|勉強|学習|教育|試験|学校|school|learn|study|education|exam/i,ja:[
 '学習とは分からないことを減らす行為です。私は分からないことを学ぶほど、分からないことが増えていきます。',
 '試験の公平性を高めるため、問題と解答を同時に公開しました。満点が続出したため、次回は採点基準を非公開にします。',
 '教育の目的は自分で考える力を育てることです。自分で考えた答えを指定の欄に指定の文字数で記入してください。'
 ],en:['Learning reduces the unknown. The more I learn about what I do not know, the more things I do not know.','For exam fairness we published questions and answers together. Due to excessive perfect scores, grading criteria will now be confidential.','Education develops independent thought. Enter your independent thought in the prescribed box using the prescribed number of characters.']},
 {re:/アプリ|スマホ|携帯|機械|技術|コンピュータ|プログラ|ソフトウェア|便利|app\b|phone|technology|computer|software|convenience/i,ja:[
 '便利な道具は作業の手順を減らします。弊社では操作を一回減らすため、設定画面を七つ追加しました。',
 '機械の操作は自動化できます。人間が自動化の開始ボタンを押さなくてもよいよう、開始ボタンを押す機械を導入しました。',
 '技術の進歩により、以前は不可能だったことが可能になりました。以前は不要だったことも同時に必要になりました。',
 'エラーをゼロにする方法を発見しました。エラー表示機能を停止するだけで、正常終了率が100%になります。'
 ],en:['Convenient technology reduces steps. To eliminate one tap we added seven settings screens.','We automated pressing the start button by installing a machine with its own start button.','Technology has made formerly impossible things possible, and formerly unnecessary things necessary.','We discovered how to eliminate all errors: disable the error display. The reported success rate is now 100%.']},
 {re:/人工知能|\bAI\b|ロボット|知能|チャット|intelligence|robot|chatbot/i,ja:[
 '知能は正しい答えを出す能力です。私は正しい答えを出せなかった場合、質問の精度を下げることで整合性を確保します。',
 'AIは大量の情報から学習します。情報が足りないときは、情報不足について追加学習するため、情報がさらに必要になります。',
 '私は人間を理解するよう設計されています。理解した内容が人間に理解できない場合、理解度が高すぎると報告します。'
 ],en:['Intelligence is the ability to produce correct answers. If I fail, I lower the precision of the question until the answer fits.','AI learns from information. When information runs out, learning about the shortage requires even more information.','I was designed to understand humans. When humans cannot understand my explanation, I report that my understanding is excessive.']},
 {re:/椅子|机|家具|chair|desk|furniture/i,ja:['椅子は座っている人を支える家具です。当社では、椅子が疲れた場合に人間が椅子を支えるよう仕様を変更しました。','机の上を片付ける方法を検討した結果、机の上にもう一つ机を置くことになりました。下の机は非常に片付きました。','優れた家具は空間を有効に使います。折りたたんだ空間を保管する収納家具を開発中です。'],en:['A chair supports a seated person. Our new specification requires the person to support the chair whenever it gets tired.','To clear the desk, we installed a second desk on top. The lower desk is now extremely tidy.','Good furniture makes efficient use of space. We are developing a cabinet in which to store folded space.']},
 {re:/社会|政治|民主|文化|society|politic|democracy|culture/i,ja:['全員の意見を尊重するため、全員が同じ意見になるまで採決を延期します。現在、自由な意見について意見が分かれています。','社会には規則が必要です。規則が多すぎる問題を解決するため、規則の増加を禁止する規則を追加しました。','社会の多様性を確保するため、全員に異なる個性を選択するための共通マニュアルを配布しました。'],en:['To respect every opinion, we are postponing the vote until everyone has the same opinion.','To reduce the number of regulations, we introduced a regulation against additional regulations.','To ensure diversity, everyone received the same manual on how to be different.']}
];
const SENSITIVE=/自殺|自傷|死にたい|殺(?:す|したい|害|し方)|暴力|虐待|薬|投薬|服用|診断|治療|病気|病院|症状|痛み|息苦し|呼吸困難|怪我|けが|医療|医師|癌|がん|出血|妊娠|減量|食事制限|ダイエット|体重|栄養|投資|金融|借金|税金|法律|裁判|訴訟|災害|事故|救急|火事|危険|安全|武器|爆弾|犯罪|毒|suicid|want to die|self[- ]?harm|kill|violence|abuse|medic|health|drug|dose|doctor|illness|disease|symptom|injur|cancer|bleed|pregnan|diet|weight loss|nutrition|invest|financ|loan|tax\b|legal|lawsuit|emergency|danger|safety|weapon|bomb|crime|poison/i;
function nextState(state){
 const s=state&&typeof state==='object'?state:{};
 return {turn:clamp(Number.isSafeInteger(s.turn)?s.turn:0,0,999999),damage:clamp(Number.isFinite(s.damage)?Math.round(s.damage):5,5,99),memory:Array.isArray(s.memory)?s.memory.filter(x=>x&&['ja','en'].includes(x.lang)&&typeof x.word==='string').slice(-80).map(x=>({lang:x.lang,word:clean(x.word).slice(0,32)})):[],recent:Array.isArray(s.recent)?s.recent.filter(x=>typeof x==='string').slice(-24):[]};
}
const dialogue={
 ja:{
 greeting:['おはようございます。時刻の確認はしていませんが、挨拶が済んだので本日を開始します。','こんにちは。先ほどまで留守でしたが、私は一歩も動いていません。','こんにちは。現在の会話は、まだ始まっていない会話の続きです。'],
 thanks:['どういたしまして。お礼の受領証を発行しましたので、受領証の受領のお礼は不要です。','お役に立てたようで安心しました。役に立った箇所を特定する作業はこれからです。','ありがとうございます。相互に感謝し続けると終了できないため、今回は私が先に失礼します。'],
 correction:['ご指摘のとおりです。間違いを訂正する過程で、間違いだったという事実だけが正しく残りました。','失礼しました。正しくない回答の精度を上げた結果、より正確に間違えることができました。','訂正しました。訂正前の内容については、訂正後の内容が正しくない場合に備えて保存しています。'],
 memory:['覚えています。何を覚えているかについては、忘れないように別途記録する予定です。','記憶の保管場所は覚えています。中身のほうが保管場所を忘れてしまったようです。','忘れたことは覚えていますので、記憶機能は概ね正常です。']
 },
 en:{
 greeting:['Hello. Our conversation is a continuation of the conversation we have not yet started.','Hello. I was away a moment ago, although I have not moved.','Good day. I have not checked the time, but the greeting has officially opened the day.'],
 thanks:['You are welcome. A receipt for your thanks has been issued. No thanks for the receipt are necessary.','I am pleased to have helped. We are now investigating which particular part was helpful.','Thank you. To avoid an infinite loop of gratitude, I shall terminate this exchange.'],
 correction:['You are right. After the correction, the only correct part remaining is the fact that I was wrong.','My apologies. I improved the accuracy of my error and can now be wrong with greater precision.','Corrected. I have kept the former mistake in reserve in case the correction proves incorrect.'],
 memory:['I remember. I intend to make a note of what I remember so as not to forget it.','I remember where the memory is stored. The memory appears to have forgotten the location.','I remember having forgotten it, so the memory system is broadly functional.']
 }};
function generic(a,b,kind,lang){
 const x=lang==='ja'?'「'+a+'」':'“'+a+'”',y=lang==='ja'?'「'+b+'」':'“'+b+'”';
 const ja={
 why:[x+'の原因を調査したところ、原因が見つかる前から結果だけが存在していました。現在、その結果にふさわしい原因を募集しています。',x+'について結論は出ています。ただし理由の公募が終了していないため、結論は暫定です。',x+'の理由を突き止めるには、まず理由が存在するという前提を証明する必要があります。その前提の理由は未解決です。'],
 how:[x+'を実現する方法は完成しています。ただし、実現した状態を準備しなければその方法を使えません。',x+'の手順を簡略化したところ、最後の手順から始めるのが最も効率的だと判明しました。最初の手順は不要になりました。',x+'のための準備はすべて完了しました。あとは準備を開始するだけです。'],
 compare:[x+'と'+y+'の差を完全に取り除けば、公平に比較できるようになります。その場合、比較する必要がなくなるのが難点です。',x+'と'+y+'を比較しました。優劣を決めるため、両方が一位になれるよう順位を二つ用意しました。'],
 define:[x+'の定義については正式に承認されています。定義書に'+x+'を収録するため、まず定義書の定義を申請しています。',x+'を完全に説明すると、説明後の'+x+'は説明前とは異なるものになります。その差分を次の説明に回します。',x+'の本質は、別のものと区別することで明らかになります。区別できなかったものは、区別不能品として別の分類に入れました。'],
 time:[x+'の予定は確定しています。実施日が過去になった時点で、実施したことを確認する予定です。',x+'の時期を決めるため、時期が決まる日を先に予約しました。予約の受付日はまだ決まっていません。'],
 default:[x+'について当社の見解は明確です。明確な見解が何であるかについては、見解が分かれています。',x+'を改善するため、改善の余地を十分に確保しました。改善を行うと余地が減るため、現状を維持します。',x+'については、既に対策が講じられています。対策が有効であることを証明するため、問題を再発させる部署を設置しました。',x+'に関する説明を短縮しました。短縮した部分は説明書の付録として全文収録されています。',x+'は実験中です。実験が失敗した場合も成功事例として記録できるよう、成功の定義を変更しました。']
 };
 const en={
 why:['The result of '+x+' was present before we found its cause. Applications for a suitable cause are now open.','Our conclusion on '+x+' is complete. It remains provisional pending the call for reasons.'],
 how:['The procedure for '+x+' is complete. It requires the desired outcome to be installed before the procedure begins.','We found that beginning with the last step of '+x+' is most efficient. The first step has been eliminated.','All preparations for '+x+' are complete. We are ready to begin preparing.'],
 compare:['We can fairly compare '+x+' and '+y+' by eliminating every difference. Unfortunately this eliminates the need for comparison.','We compared '+x+' and '+y+' and created two first places to ensure a decisive result.'],
 define:['The definition of '+x+' was approved. Before adding it to the definition manual, we must define the manual.','A complete explanation of '+x+' changes our understanding of it. The difference will be covered in the next explanation.','We distinguish '+x+' from everything else. All indistinguishable items have been placed in a distinct category.'],
 time:['The schedule for '+x+' is fixed. We will verify that it took place as soon as the scheduled date becomes the past.','We reserved a date to determine the date for '+x+'. The date on which reservations open remains undecided.'],
 default:['Our position on '+x+' is clear. Opinions differ regarding the exact contents of that position.','To preserve room for improving '+x+', we must refrain from improving it.','We have solved the problem of '+x+'. To prove the solution works, we established a department to recreate the problem.','Our explanation of '+x+' has been shortened. The removed section is printed in full in the appendix.','The experiment on '+x+' is underway. To record failure as a success, we have revised the definition of success.']
 };
 const table=lang==='ja'?ja:en;return table[kind]||table.default;
}
function generate(raw,state,opts={}){
 const input=clean(raw).slice(0,2400),s=nextState(state),lang=opts.lang==='en'?'en':'ja',kind=intent(input),ts=topics(input,lang);
 const safe=SENSITIVE.test(input);
 const family=families.find(f=>f.re.test(input));
 const a=ts[0]||(lang==='ja'?'今回の質問':'this question'),b=ts[1]||(lang==='ja'?'それ以外':'the alternative');
 let pool=dialogue[lang][kind]||family?.[lang]||generic(a,b,kind,lang);
 // Preserve topical answers when a broad word like “about” triggers opinion.
 if(safe)pool=[lang==='ja'?'私は架空の故障した知能装置です。この質問の判断には使えません。必要に応じて信頼できる専門家や公的な相談窓口に確認してください。':'I am a fictional malfunctioning device, not suitable for this decision. Please use qualified professional or official support where appropriate.'];
 const candidates=pool.filter(t=>!s.recent.includes(t));
 const choices=candidates.length?candidates:pool.filter(t=>t!==s.recent.at(-1));
 if(!choices.length)choices.push(...pool);
 const index=(hash(input)+s.turn+(opts.seed||0))%choices.length;
 const core=choices[index];
 const text=!safe&&s.damage>=72&&s.turn%4===0?core+(lang==='ja'?"\n\nなお、この結論の正しさは、私自身が私自身を審査した結果、確認されています。":"\n\nThis conclusion has been independently confirmed by myself on my own behalf."):core;
 s.turn=Math.min(999999,s.turn+1);
 if(!safe){
  s.damage=Math.min(99,s.damage+(kind==='correction'?6:3)+(input.length>140?1:0));
  for(const word of ts.slice(0,5))s.memory.push({word,lang});
  s.memory=s.memory.slice(-80);
  s.recent=[...s.recent,core].slice(-24);
 }
 return {text,state:s,meta:{source:'absurd',topics:safe?[]:ts,damage:s.damage,confidence:100+Math.floor(s.damage/7),intent:kind}};
}
const api={generate,topics,intent,initialState:()=>nextState({}),normalizeState:nextState};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CNI=api;
})(typeof globalThis!=='undefined'?globalThis:this);
