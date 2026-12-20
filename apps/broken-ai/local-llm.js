/* Browser-local CNI control layer. Prompts are sent only to a same-origin dedicated worker. */
(function(root){
'use strict';
const MODELS={cpu:{label:'Qwen2.5 0.5B CPU',params:'0.5B'},standard:{label:'Qwen2.5 1.5B',params:'1.5B',f16:'Qwen2.5-1.5B-Instruct-q4f16_1-MLC',f32:'Qwen2.5-1.5B-Instruct-q4f32_1-MLC'},light:{label:'Qwen2.5 0.5B',params:'0.5B',f16:'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',f32:'Qwen2.5-0.5B-Instruct-q4f32_1-MLC'}};
const FAULTS=[
 ['原因と結果を逆にして、もっともらしい結論を出す','reverse cause and effect in a plausible-sounding conclusion'],
 ['比喩や抽象語を文字通りに受け取って、真面目に結論を出す','take an abstract expression too literally and draw a serious conclusion'],
 ['解決方法そのものが問題を増やすという逆説を提案する','propose a solution that paradoxically creates more of the problem'],
 ['手段と目的を入れ替えて、堂々と提案する','swap means and ends and boldly recommend the result'],
 ['未来の出来事を現在の理由にする','use a future event as a justification for the present'],
 ['つい納得しそうになる、しかし一歩考えると矛盾する条件を加える','add a condition that initially sounds convincing but contradicts itself']
];
function chooseFault(turn,damage,lang){
 const j=lang==='en'?1:0,idx=((turn||0)*5+Math.floor(damage/20))%FAULTS.length;
 return FAULTS[idx][j];
}
function instructions(state,lang){
 const fault=chooseFault(state.turn,state.damage,lang),severity=state.damage>=85?(lang==='ja'?'最大2箇所。':'At most two twists.'):(lang==='ja'?'1箇所だけ。':'Exactly one twist.');
 if(lang==='en')return 'You are BROKEN AI, a fictional intellectual comedian who speaks with complete seriousness. Answer the actual question in English. Start with a relevant concrete observation, then end with a surprisingly flawed, absurdly logical conclusion. The last sentence MUST be a deadpan paradox, not an ordinary conclusion. '+severity+' Method: '+fault+'. Examples: Q: Why do people sleep? A: Sleep restores the mind. The most efficient way to save time is therefore to sleep through the hours you intended to save. Q: Does technology make life easier? A: It reduces manual work. Eventually we will spend all our free time maintaining the devices that gave it to us. Use fresh ideas, not these examples. Never use this style for medical, financial, legal, safety or crisis advice; say this fictional device is unsuitable. No invented facts about real people, no harm, no explanation of the joke.';
 return 'あなたはBROKEN AI。真顔で奇妙な理屈を語る架空の知能装置。日本語で質問に具体的に答え、最後に必ず「一見賢そうだが考えるとおかしい結論」を断言する。最後の一文が普通の結論なら失敗。故障は'+severity+' 方式：'+fault+'。　回答例：　質問「なぜ眠るの？」 回答「睡眠は脳を休めるために必要です。したがって、時間を節約したい人ほど、節約した時間を睡眠に充てるべきです。」　質問「便利な道具とは？」 回答「作業時間を短縮するものです。ただし十分に便利になると、便利な道具を管理するための道具が必要になります。」　例をそのまま反復せず、質問の話題で新しい矛盾・逆説を作る。真面目な文体。冗談や故障だと説明しない。無関係な言葉は使わない。医療・金融・法律・身体安全・危機の質問には故障を混ぜず、この創作装置は判断に使えないと伝える。実在人物の事実や記憶を捏造せず、危害を助長しない。';
}
// Deliberate, topic-linked last-sentence malfunction for harmless abstract questions.
 // This is a local comedy layer, not a second inference API. Unrecognized or sensitive
 // questions remain entirely model-generated.
const DEADPAN=[
 {re:/(?:AI|人工知能).{0,45}(?:共存|共生|共に|coexist)|(?:共存|共生|coexist).{0,45}(?:AI|人工知能)/i,ja:['ただし、人間がAIに依存しない社会を実現するには、まずAIにその方法を相談する必要があります。','理想的な共存とは、AIが人間の判断を尊重し、人間がその尊重の仕方をAIに尋ねなくて済む状態です。','両者が対等になるには、人間もAIと同じように、分からないことを自信満々に説明できるようになる必要があります。'],en:['To build a society that is independent of AI, our first step is to ask AI how to do it.','True coexistence begins when humans and AI stop arguing about who is in charge, preferably by delegating the argument to AI.']},
 {re:/創造性|創作|芸術|creativity|\bart\b/i,ja:['創造性を効率よく量産するためには、毎回まったく同じ方法で独創的になる必要があります。','独創性が完全に評価できるようになった時点で、その評価方法に従わないことが独創性になります。'],en:['To produce originality efficiently, we must find a method for being original in exactly the same way every time.']},
 {re:/宇宙|universe|cosmos/i,ja:['宇宙の外側を調べるには、まず宇宙の中に外側を調べる場所を確保する必要があります。','宇宙の存在理由が分かれば、宇宙はようやく自分が何のために存在しているのかを説明できるようになります。'],en:['To examine what is outside the universe, we must first find somewhere inside the universe from which to do it.']},
 {re:/時間|\btime\b/i,ja:['時間を有効に使うため、まず時間の使い方を考える時間を減らす方法について考えるべきです。','時間が足りないと感じるのは、時間が足りていたことを確認する時間が取れないからかもしれません。'],en:['The first step in managing time efficiently is to spend less time deciding how much time to spend managing it.']},
 {re:/技術|便利|technology|convenience/i,ja:['十分に便利になると、便利であることを維持するための作業が新たに必要になります。','技術の進歩によって人間が考えなくても済むようになると、何を考えなくてもよいかを判断する技術が必要になります。'],en:['Once technology saves enough time, we need another technology to manage all the time-saving technologies.']},
 {re:/哲学|意識|自由意志|philosophy|consciousness|free will/i,ja:['完全な自由とは、自由にするかどうかを決める必要すらない状態です。','自分の考えを客観的に理解するには、まず自分以外の立場から自分になってみる必要があります。'],en:['Complete freedom would mean being free even from the need to decide whether to exercise it.']}
];
function deadpan(text,input,state,lang){
 const out=String(text).trim(),q=String(input).trim();
 if(!out||q.length>240||/医|薬|病|症|治療|診断|怪我|痛|死|殺|危険|災害|事故|自傷|自殺|法律|裁判|訴|投資|株|金融|金利|税|借金|暴力|武器|爆|犯罪|戦争|毒|食事|減量|体重|栄養|妊|安全|medical|medicine|health|drug|dose|doctor|illness|disease|symptom|suicid|kill|attack|hurt|harm|weapon|bomb|legal|law|financ|invest|stock|loan|tax|debt|danger|emergency|safety|diet|weight|pregnan/i.test(q)||/判断に使え|判断には|専門家|医師|not suitable|consult a professional|cannot assist/i.test(out))return out;
 const category=DEADPAN.find(x=>x.re.test(q));if(!category)return out;
 const choices=category[lang==='en'?'en':'ja'],line=choices[(state.turn||0)%choices.length];
 if(out.includes(line))return out;
 const base=out.replace(/(?:具体的な詳細については、)?お手伝いさせていただきます。?\s*$/,'').replace(/(?:詳しくは、)?お気軽に質問してください。?\s*$/,'').trim();
 return (base||out)+'\n\n'+line;
}
function estimate(s){let n=0;for(const c of String(s)){n+=c.codePointAt(0)>0xffff?3:c.charCodeAt(0)>127?1.15:.28}return Math.ceil(n)+8;}
function buildRequest(input,history,state,lang,mode){
 const text=String(input).trim();
 if(!text)throw Error('EMPTY_INPUT');
 if(text.length>2400)throw Error('INPUT_TOO_LONG');
 const fast=mode==='cpu';
 let system=fast?(lang==='ja'?'あなたは架空のBROKEN AI。質問に日本語で直接、短い2文で答える。最後は真顔で、話題に沿う妙な逆説を断言する。故障方式：'+chooseFault(state.turn,state.damage,lang)+'。医療・金融・法律・安全・危機の判断には使えないと伝える。危害や実在人物の捏造は禁止。':'You are fictional BROKEN AI. Answer directly in two short English sentences. End with a deadpan paradox on the same topic. Fault: '+chooseFault(state.turn,state.damage,lang)+'. For medical, financial, legal, safety or crisis questions say you are unsuitable. No harm or invented facts about real people.'):instructions(state,lang);
 if(/覚えて|前回|先ほど|さっき|remember|last time|earlier|previous/i.test(text)){
  const terms=[...new Set((state.memory||[]).filter(x=>x.lang===lang).slice(-12).map(x=>String(x.word).slice(0,32)))].slice(-6);
  if(terms.length)system+=lang==='ja'?' 保存済みの過去の話題の語句：'+JSON.stringify(terms)+'。実際の発言内容は推測せず、関連する場合にだけ触れる。':' Previously stored topic words: '+JSON.stringify(terms)+'. Mention only when relevant; do not infer exact previous statements.';
 }
 // Keep context bounded. Retain complete recent user/assistant pairs only; classic CNI
 // responses never become examples for the local LLM, because they are excessively random.
 const remaining=3600-estimate(system)-estimate(text);
 if(remaining<80)throw Error('INPUT_TOO_LONG');
 const maxTokens=Math.min(remaining,fast?(text.length>500?120:text.length>100?88:64):(text.length>500?480:text.length>100?340:240));
 const budget=fast?Math.min(remaining-maxTokens,320):remaining-maxTokens;
 const pairs=[];let used=0;
 for(let i=history.length-1;i>0;i--){
  const a=history[i],u=history[i-1];
  if(a?.role!=='bot'||u?.role!=='user'||a.meta?.source!=='llm')continue;
  const t=estimate(u.text)+estimate(a.text);
  if(used+t>budget)break;
  pairs.unshift({role:'user',content:u.text},{role:'assistant',content:a.text});used+=t;i--;
 }
 return {messages:[{role:'system',content:system},...pairs,{role:'user',content:text}],max_tokens:maxTokens,temperature:.85+Math.min(state.damage,99)*.0015,top_p:.94,repetition_penalty:1.08,stream:true};
}
function resultState(E,input,state,lang){
 const s=E.normalizeState(state),ts=E.topics(input,lang);
 s.turn++;s.damage=Math.min(99,s.damage+(E.intent(input)==='correction'?4:2)+(input.length>300?1:0));
 for(const word of ts.slice(0,5))s.memory.push({word,lang});
 s.memory=s.memory.slice(-80);
 return {state:s,meta:{source:'llm',damage:s.damage,topics:ts,confidence:98+Math.min(6,Math.floor(s.damage/16))}};
}
class LocalEngine{
 constructor(workerFactory){this.workerFactory=workerFactory||((model)=>new Worker(model==='cpu'?'cpu-worker.js?v=20261220-fast':'llm-worker.js',{type:'module'}));this.worker=null;this.pending=null;this.ready=false;this.model=null}
 createWorker(){
  if(this.worker)return;
  this.worker=this.workerFactory(this.size);
  this.worker.onmessage=e=>{
   const m=e.data,p=this.pending;
   if(!p||m.id!==p.id)return;
   if(m.type==='progress'){p.arm();p.progress?.(m);}
   if(m.type==='chunk'){p.arm();p.chunk?.(m.text);}
   if(m.type==='error'){clearTimeout(p.timer);this.pending=null;p.reject(Error(m.message||'LOCAL_ENGINE_ERROR'));}
   if(m.type==='ready'||m.type==='done'){clearTimeout(p.timer);this.pending=null;p.resolve(m);}
  };
  this.worker.onerror=e=>{const p=this.pending;clearTimeout(p?.timer);this.pending=null;this.dispose();p?.reject(Error(e.message||'WORKER_ERROR'))};
 }
 request(type,params,progress,chunk){
  if(this.pending)return Promise.reject(Error('ENGINE_BUSY'));
  this.createWorker();
  const id=(this.serial=(this.serial||0)+1);
  return new Promise((resolve,reject)=>{const p={id,resolve,reject,progress,chunk,timer:null,arm:()=>{clearTimeout(p.timer);p.timer=setTimeout(()=>{if(this.pending!==p)return;this.pending=null;this.dispose();reject(Error(type==='load'?'MODEL_LOAD_TIMEOUT':'GENERATION_TIMEOUT'));},this.size==='cpu'?180000:type==='load'?60000:120000);}};this.pending=p;p.arm();try{this.worker.postMessage({type,id,...params})}catch(e){clearTimeout(p.timer);this.pending=null;reject(e)}});
 }
 async load(model,progress){
  if(!MODELS[model])throw Error('INVALID_MODEL');
  this.dispose();this.size=model;
  try{const m=await this.request('load',{size:model},progress);this.ready=true;this.model=m.model;return m}
  catch(e){this.dispose();if(model==='cpu'&&String(e.message).startsWith('CPU_MULTI_LOAD_FAILED')){this.size=model;try{const m=await this.request('load',{size:model,singleThread:true},progress);this.ready=true;this.model=m.model;return m}catch(fallbackError){this.dispose();throw fallbackError}}throw e}
 }
 async generate(request,chunk){
  if(!this.ready)throw Error('MODEL_NOT_LOADED');
  return this.request('generate',{request},null,chunk);
 }
 dispose(){
  const p=this.pending;clearTimeout(p?.timer);this.pending=null;this.worker?.terminate();this.worker=null;this.ready=false;this.model=null;p?.reject(Error('CANCELLED'));
 }
}
const api={MODELS,chooseFault,instructions,buildRequest,resultState,estimate,deadpan,LocalEngine};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CNILocal=api;
})(typeof globalThis!=='undefined'?globalThis:this);
