(() => {
'use strict';
const E=window.CNI,L=window.CNILocal,$=id=>document.getElementById(id),key='broken-ai-cni-v1';
const I={
ja:{cpu:'CPU LLM · 0.5B (GPU不要)',cpuHint:'初回送信で約429MBを取得。Wi-Fi推奨。CPUの複数コアを利用できる場合は自動で高速化します。',gpuUnavailable:'GPUを利用できません。CPU版に切り替えました。もう一度送信してください（初回約429MB）。',enterMessage:'質問を入力してください。',loadTimeout:'モデル準備がしばらく進みません。通信を確認するか旧式CNIを選んでください。',generationTimeout:'LLMの応答がしばらくありません。軽量モデルか旧式CNIをお試しください。',trialNotice:'実験版 · CPU生成はテスト済み。スマートフォン実機は未検証。',useClassic:'旧式CNIで使う',processing:'生成中…',local:'ローカル稼働',engine:'推論エンジン',details:'設定',hideDetails:'閉じる',standard:'標準 LLM · 1.5B',light:'軽量 LLM · 0.5B',classic:'旧式 CNI · 辞書方式',load:'モデルを準備',cancel:'中止',unload:'モデルを解放',unloaded:'モデル未起動',loading:'モデル準備中',ready:'ローカルLLM稼働',classicReady:'旧式CNI稼働',standardHint:'初回送信で約0.9〜1.1GBを取得。Wi-Fi推奨。',lightHint:'初回送信で約0.3〜0.5GBを取得。Wi-Fi推奨。',classicHint:'モデルの取得不要。旧式の辞書・文法エンジンです。',unsupported:'このブラウザではWebGPUを利用できません。CPU版を選択してください。',fileOrigin:'LLM版はHTTPSまたはlocalhostで開いてください。',loaded:'モデルの準備が完了しました。',error:'モデルの処理に失敗しました。CPU版または旧式CNIを試してください。',long:'LLMの入力上限は2,400文字です。入力を短くしてください。',cancelled:'中止しました。再度モデルを準備してください。',tagline:'学習するほど、知能は劣化する。',fiction:'架空の知能装置',diagnostic:'システム診断',damage:'故障率',turns:'対話サイクル',memory:'蓄積語句',confidence:'自己信頼度',extracted:'受信キーワード',restart:'会話を新規作成',reset:'完全初期化',note:'新規会話でも故障と記憶は残ります。完全初期化で工場出荷状態に戻ります。',conversation:'対話インターフェース',try:'試しに質問する',label:'メッセージ',shortcut:' · Ctrl / ⌘ + Enter で送信',send:'送信',disclaimer:'故障を演出する創作アプリです。回答は不正確な場合があります。重要な判断には使用しないでください。',footer:'外部推論API不使用',about:'製品情報 ↗',placeholder:'BROKEN AIに質問する…',greeting:'こんにちは。CNI-01です。\n\n現在の動作には特に問題がないと判断しております。何についてお話ししましょうか。',user:'あなた',copy:'コピー',copied:'コピーしました',copyFail:'コピーできませんでした',resetAsk:'会話・記憶・故障率をすべて初期化しますか？',stages:['軽度故障','中度故障','重度故障','末期故障'],examples:['人工知能と人間の創造性についてどう思いますか？','宇宙はなぜ存在するのですか？','時間とは何でしょうか？'],shorts:['AIと創造性','宇宙の存在理由','時間とは？']},
en:{cpu:'CPU LLM · 0.5B (no GPU)',cpuHint:'First send downloads approx. 429 MB. Wi-Fi recommended. Uses multiple CPU cores when supported.',gpuUnavailable:'GPU unavailable. Switched to CPU mode. Send again to download the model (approx. 429 MB).',enterMessage:'Enter a question.',loadTimeout:'Model preparation stalled. Check your connection or choose legacy CNI.',generationTimeout:'No LLM output for an extended period. Try the light model or legacy CNI.',trialNotice:'Experimental · CPU generation tested; smartphone inference unverified.',useClassic:'Use legacy CNI',processing:'Generating…',local:'Local operation',engine:'Inference engine',details:'Settings',hideDetails:'Close',standard:'Standard LLM · 1.5B',light:'Light LLM · 0.5B',classic:'Legacy CNI · grammar',load:'Prepare model',cancel:'Cancel',unload:'Unload model',unloaded:'Model not loaded',loading:'Loading model',ready:'Local LLM running',classicReady:'Legacy CNI running',standardHint:'First send downloads approx. 0.9–1.1 GB. Wi-Fi recommended.',lightHint:'First send downloads approx. 0.3–0.5 GB. Wi-Fi recommended.',classicHint:'No model download; original dictionary and grammar engine.',unsupported:'WebGPU is unavailable. Select CPU mode.',fileOrigin:'Open the LLM edition over HTTPS or localhost.',loaded:'Model ready for conversation.',error:'Local model failed. Try CPU mode or legacy CNI.',long:'The LLM input limit is 2,400 characters. Please shorten your input.',cancelled:'Cancelled. Prepare the model again.',tagline:'Intelligence deteriorates with learning.',fiction:'Fictional intelligence device',diagnostic:'System diagnostics',damage:'Damage level',turns:'Dialogue cycles',memory:'Stored terms',confidence:'Self-confidence',extracted:'Received keywords',restart:'New conversation',reset:'Factory reset',note:'A new conversation preserves damage and memory. Factory reset restores the initial state.',conversation:'Dialogue interface',try:'Try a question',label:'Message',shortcut:' · Ctrl / ⌘ + Enter to send',send:'Send',disclaimer:'This fictional application simulates malfunctions. Responses may be inaccurate; do not use them to make important decisions.',footer:'NO EXTERNAL INFERENCE API',about:'Product details ↗',placeholder:'Ask BROKEN AI…',greeting:'Hello. I am CNI-01.\n\nI have determined that my current operation is approximately normal. What shall we discuss?',user:'You',copy:'Copy',copied:'Copied',copyFail:'Could not copy',resetAsk:'Erase all conversations, memories and accumulated damage?',stages:['MILD','MODERATE','SEVERE','TERMINAL'],examples:['What do you think about artificial intelligence and human creativity?','Why does the universe exist?','What is time?'],shorts:['AI & creativity','Why the universe exists','What is time?']}
};
let state=E.initialState(),history=[],lastMeta=null,lang='ja',mode='cpu',busy=false,loading=false,storageOK=true,operation=0,messageStatus=null,pendingInput="";
const localEngine=new L.LocalEngine();
const browserLang=(navigator.language||'ja').toLowerCase();if(!browserLang.startsWith('ja'))lang='en';
try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){state=E.normalizeState(saved.state);lang=saved.lang==='en'?'en':'ja';mode=['standard','light','cpu','classic'].includes(saved.mode)?saved.mode:'cpu';history=Array.isArray(saved.history)?saved.history.filter(x=>x&&['user','bot'].includes(x.role)&&typeof x.text==='string').slice(-60).map(x=>({role:x.role,text:x.text.slice(0,12000),meta:x.meta||null})):[];lastMeta=saved.lastMeta||null;}}catch(e){storageOK=false;}
function save(){try{localStorage.setItem(key,JSON.stringify({state,history:history.slice(-60),lastMeta,lang,mode}));storageOK=true}catch(e){storageOK=false}}
function T(){return I[lang]}
const pad=n=>String(n).padStart(2,'0'),canGenerate=()=>mode==='classic'||localEngine.ready;
function stats(){
 const d=state.damage,stage=d>=85?3:d>=60?2:d>=30?1:0;
 $('damage').textContent=pad(d);$('stage').textContent=T().stages[stage];$('meterFill').style.width=d+'%';$('meter').setAttribute('aria-valuenow',d);
 $('turn').textContent=pad(state.turn);$('memory').textContent=pad(state.memory.length);$('confidence').textContent=Number.isFinite(lastMeta?.confidence)?lastMeta.confidence+'%':'100%';
 $('keywords').replaceChildren();const words=Array.isArray(lastMeta?.topics)?lastMeta.topics.slice(0,6):[];
 for(const word of words.length?words:['—']){const el=document.createElement('span');el.textContent=String(word).slice(0,32);if(!words.length)el.className='muted';$('keywords').append(el);}
}
function addMessage(message,scroll=true,pending=false){
 const template=$('message-template').content.cloneNode(true),article=template.querySelector('article'),bot=message.role==='bot';
 article.classList.add(bot?'bot':'user');template.querySelector('.message-icon').textContent=bot?'B':'U';template.querySelector('.speaker').textContent=bot?'BROKEN AI':T().user;
 const info=template.querySelector('.message-info');
 info.textContent=bot?(message.meta?'CNI-01 · '+message.meta.damage+'%':'CNI-01'):'';
 const content=template.querySelector('.message-content');content.textContent=message.text;if(pending)content.classList.add('pending');
 const copy=template.querySelector('.copy');copy.textContent=T().copy;copy.title=T().copy;copy.hidden=pending;
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(content.textContent);copy.textContent=T().copied;}catch(e){copy.textContent=T().copyFail;}setTimeout(()=>{copy.textContent=T().copy},1200)});
 $('messages').append(template);if(scroll)$('messages').scrollTop=$('messages').scrollHeight;return{article,content,copy,info};
}
function redrawMessages(){
 $('messages').replaceChildren();addMessage({role:'bot',text:T().greeting},false);history.forEach(m=>addMessage(m,false));$('messages').scrollTop=$('messages').scrollHeight;$('samples').hidden=history.length>0;
}
function status(text,isError=false){messageStatus={text,isError};$('modelStatus').textContent=text;$('modelStatus').classList.toggle('error',isError)}
function defaultStatus(){
 if(mode==='classic')return status(T().classicHint);
 if(localEngine.ready)return status(T().loaded+' · '+localEngine.model);
 if(location.protocol==='file:')return status(T().fileOrigin,true);
 if(mode==='cpu')return status(T().cpuHint);
 if(!navigator.gpu)return status(T().unsupported,true);
 status(mode==='light'?T().lightHint:T().standardHint);
}
function controls(){
 $('modelSelect').value=mode;$('modelSelect').disabled=busy||loading;
 $('loadModel').hidden=mode==='classic'||!localEngine.ready;$('loadModel').disabled=busy||loading||(mode!=='classic'&&(location.protocol==='file:'||(mode!=='cpu'&&!navigator.gpu)));
 $('loadModel').textContent=localEngine.ready?T().unload:T().load;
 $('cancelModel').hidden=!(loading||busy&&mode!=='classic');$('cancelModel').textContent=T().cancel;
 $('modelProgress').hidden=!loading;
 $('localStatus').textContent=loading?T().loading:mode==='classic'?T().classicReady:localEngine.ready?T().ready:T().unloaded;
 $('prompt').readOnly=busy||loading;$('send').disabled=busy||loading;$('send').textContent=loading?T().loading:busy?T().processing:canGenerate()?T().send:(location.protocol==='file:'?T().useClassic:T().send);$('activity').textContent=loading?'LOADING':busy?'PROCESSING':canGenerate()?'STANDBY':'OFFLINE';
 $('language').disabled=busy||loading;$('restart').disabled=busy||loading;$('reset').disabled=busy||loading;
 const max=mode==='classic'?12000:2400;$('prompt').maxLength=max;$('maxCount').textContent=max;$('count').textContent=$('prompt').value.length;
 document.querySelectorAll('[data-example]').forEach(b=>{b.disabled=busy||loading});
}
function render(){
 document.documentElement.lang=lang;document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=T()[el.dataset.i]});
 $('language').textContent=lang==='ja'?'EN':'日本語';$('prompt').placeholder=T().placeholder;
 document.querySelectorAll('[data-example]').forEach((b,i)=>{b.textContent=T().shorts[i]});
 redrawMessages();stats();controls();defaultStatus();$('diagnosticToggle').textContent=$('diagnostics').classList.contains('is-collapsed')?T().details:T().hideDetails;
}
function switchCPU(){localEngine.dispose();mode='cpu';save();controls();status(T().gpuUnavailable,true)}
async function prepare(){
 if(mode==='classic'||busy||loading)return;
 if(localEngine.ready){localEngine.dispose();controls();defaultStatus();return}
 if(location.protocol==='file:'){defaultStatus();return}
 if(mode!=='cpu'&&!navigator.gpu){switchCPU();return false}
 const token=++operation;loading=true;$('modelProgress').value=0;controls();status(T().loading);
 try{
  await localEngine.load(mode,p=>{if(token!==operation)return;$('modelProgress').value=Math.max(0,Math.min(100,(Number(p.progress)||0)*100));status(T().loading+' · '+Math.round($('modelProgress').value)+'% · '+p.text)});
  if(token!==operation)return false;loading=false;controls();defaultStatus();return true;
 }catch(e){if(token!==operation)return false;loading=false;if(mode!=='cpu'&&/WEBGPU_(?:ADAPTER_)?UNAVAILABLE/.test(e.message)){switchCPU();return false}controls();status(e.message==='MODEL_LOAD_TIMEOUT'?T().loadTimeout:T().error+' ('+String(e.message).slice(0,180)+')',true);return false;}
}
async function send(){
 const input=$('prompt').value.trim();if(busy||loading)return;
 if(!input){status(T().enterMessage);$('prompt').focus();return;}
 if(!canGenerate()){
  if(location.protocol==='file:'){mode='classic';localEngine.dispose();save();controls();defaultStatus();}
  else if(mode!=='cpu'&&!navigator.gpu){switchCPU();return;}
  else {const ready=await prepare();if(!ready||!localEngine.ready)return;}
 }
 if(!input)return;
 if(mode!=='classic'&&input.length>2400){status(T().long,true);return}
 const token=++operation,previous=history.slice();let request=null;
 try{if(mode!=='classic')request=L.buildRequest(input,previous,state,lang,mode)}catch(e){status(T().long,true);return}
 pendingInput=input;busy=true;controls();status(T().processing);const user={role:'user',text:input};addMessage(user);$('samples').hidden=true;$('prompt').value='';$('count').textContent='0';
 let replyNode=null;
 try{
  let reply;
  if(mode==='classic'){
   const a=E.generate(input,state,{lang});a.meta.source='classic';reply={text:a.text,state:a.state,meta:a.meta};
  }else{
   replyNode=addMessage({role:'bot',text:''},true,true);let partial='';
   const finished=await localEngine.generate(request,delta=>{
    if(token!==operation)return;partial+=delta;replyNode.content.textContent=partial;$('messages').scrollTop=$('messages').scrollHeight;
   });
   if(token!==operation)return;
   const res=L.resultState(E,input,state,lang);reply={text:L.deadpan(finished.text,input,state,lang),state:res.state,meta:res.meta};
  }
  if(token!==operation)return;
  state=reply.state;lastMeta=reply.meta;history=[...previous,user,{role:'bot',text:reply.text,meta:{source:reply.meta.source,damage:reply.meta.damage,confidence:reply.meta.confidence}}].slice(-60);
  save();pendingInput='';redrawMessages();stats();busy=false;controls();defaultStatus();$('prompt').focus({preventScroll:true});
 }catch(e){
  if(token!==operation)return;
  busy=false;pendingInput='';redrawMessages();$('prompt').value=input;controls();status(e.message==='GENERATION_TIMEOUT'?T().generationTimeout:T().error+' ('+String(e.message).slice(0,180)+')',true);
 }
}
$('composer').addEventListener('submit',e=>{e.preventDefault();send()});
$('prompt').addEventListener('input',()=>{$('count').textContent=$('prompt').value.length});
$('prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();send()}});
document.querySelectorAll('[data-example]').forEach((b,i)=>b.addEventListener('click',()=>{$('prompt').value=T().examples[i];$('count').textContent=$('prompt').value.length;send()}));
$('language').addEventListener('click',()=>{lang=lang==='ja'?'en':'ja';save();render()});
$('modelSelect').addEventListener('change',()=>{if(busy||loading)return;mode=$('modelSelect').value;localEngine.dispose();save();controls();defaultStatus()});
$('loadModel').addEventListener('click',prepare);
$('diagnosticToggle').addEventListener('click',()=>{const collapsed=$('diagnostics').classList.toggle('is-collapsed');$('diagnosticToggle').setAttribute('aria-expanded',String(!collapsed));$('diagnosticToggle').textContent=collapsed?T().details:T().hideDetails});
$('cancelModel').addEventListener('click',()=>{
 if(!busy&&!loading)return;
 ++operation;localEngine.dispose();busy=false;loading=false;redrawMessages();if(pendingInput){$('prompt').value=pendingInput;pendingInput='';}controls();status(T().cancelled);
});
$('restart').addEventListener('click',()=>{if(busy||loading)return;history=[];lastMeta=null;$('prompt').value='';$('count').textContent='0';save();render();$('prompt').focus()});
$('reset').addEventListener('click',()=>{if(busy||loading||!window.confirm(T().resetAsk))return;state=E.initialState();history=[];lastMeta=null;$('prompt').value='';$('count').textContent='0';save();render()});
render();
})();
