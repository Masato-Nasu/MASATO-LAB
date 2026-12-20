(() => {
'use strict';
const E=window.CNI,$=id=>document.getElementById(id),key='broken-ai-cni-v1';
const I={
ja:{local:'ローカル稼働',tagline:'学習するほど、知能は劣化する。',fiction:'架空の知能装置',diagnostic:'システム診断',damage:'故障率',turns:'対話サイクル',memory:'蓄積語句',confidence:'自己信頼度',extracted:'受信キーワード',restart:'会話を新規作成',reset:'完全初期化',note:'新規会話でも故障と記憶は残ります。完全初期化で工場出荷状態に戻ります。',conversation:'対話インターフェース',try:'試しに質問する',label:'メッセージ',shortcut:' · Ctrl / ⌘ + Enter で送信',send:'送信',disclaimer:'これは実際のAIではありません。意図的に無意味な文章を生成する創作アプリです。情報の正確性は保証されません。',footer:'外部AI・API不使用',about:'製品情報 ↗',placeholder:'BROKEN AIに質問する…',greeting:'こんにちは。CNI-01です。\n\n現在の動作には特に問題がないと判断しております。何についてお話ししましょうか。',user:'あなた',copy:'コピー',copied:'コピーしました',copyFail:'コピーできませんでした',resetAsk:'会話・記憶・故障率をすべて初期化しますか？',stages:['軽度故障','中度故障','重度故障','末期故障'],examples:['人工知能と人間の創造性についてどう思いますか？','宇宙はなぜ存在するのですか？','時間とは何でしょうか？'],shorts:['AIと創造性','宇宙の存在理由','時間とは？']},
en:{local:'Local operation',tagline:'Intelligence deteriorates with learning.',fiction:'Fictional intelligence device',diagnostic:'System diagnostics',damage:'Damage level',turns:'Dialogue cycles',memory:'Stored terms',confidence:'Self-confidence',extracted:'Received keywords',restart:'New conversation',reset:'Factory reset',note:'A new conversation preserves damage and memory. Factory reset restores the initial state.',conversation:'Dialogue interface',try:'Try a question',label:'Message',shortcut:' · Ctrl / ⌘ + Enter to send',send:'Send',disclaimer:'This is not actual AI. It is a fictional application that generates deliberately nonsensical text. Accuracy is not guaranteed.',footer:'NO EXTERNAL AI OR API',about:'Product details ↗',placeholder:'Ask BROKEN AI…',greeting:'Hello. I am CNI-01.\n\nI have determined that my current operation is approximately normal. What shall we discuss?',user:'You',copy:'Copy',copied:'Copied',copyFail:'Could not copy',resetAsk:'Erase all conversations, memories and accumulated damage?',stages:['MILD','MODERATE','SEVERE','TERMINAL'],examples:['What do you think about artificial intelligence and human creativity?','Why does the universe exist?','What is time?'],shorts:['AI & creativity','Why the universe exists','What is time?']}
};
let state=E.initialState(),history=[],lastMeta=null,lang='ja',busy=false,timer=null,storageOK=true;
const browserLang=(navigator.language||'ja').toLowerCase();if(!browserLang.startsWith('ja'))lang='en';
try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){state=E.normalizeState(saved.state);lang=saved.lang==='en'?'en':'ja';history=Array.isArray(saved.history)?saved.history.filter(x=>x&&['user','bot'].includes(x.role)&&typeof x.text==='string').slice(-60).map(x=>({role:x.role,text:x.text.slice(0,12000),meta:x.meta||null})):[];lastMeta=saved.lastMeta||null;}}catch(e){storageOK=false;}
function save(){try{localStorage.setItem(key,JSON.stringify({state,history:history.slice(-60),lastMeta,lang}));storageOK=true}catch(e){storageOK=false}}
function T(){return I[lang]}
const pad=n=>String(n).padStart(2,'0');
function stats(){
 const d=state.damage,stage=d>=85?3:d>=60?2:d>=30?1:0;
 $('damage').textContent=pad(d);$('stage').textContent=T().stages[stage];$('meterFill').style.width=d+'%';$('meter').setAttribute('aria-valuenow',d);
 $('turn').textContent=pad(state.turn);$('memory').textContent=pad(state.memory.length);$('confidence').textContent=Number.isFinite(lastMeta?.confidence)?lastMeta.confidence+'%':'100%';
 $('keywords').replaceChildren();const words=Array.isArray(lastMeta?.topics)?lastMeta.topics.slice(0,6):[];
 for(const word of words.length?words:['—']){const el=document.createElement('span');el.textContent=String(word).slice(0,32);if(!words.length)el.className='muted';$('keywords').append(el);}
}
function addMessage(message,scroll=true){
 const template=$('message-template').content.cloneNode(true),article=template.querySelector('article'),bot=message.role==='bot';
 article.classList.add(bot?'bot':'user');template.querySelector('.message-icon').textContent=bot?'B':'U';template.querySelector('.speaker').textContent=bot?'BROKEN AI':T().user;
 template.querySelector('.message-info').textContent=bot?(message.meta?'CNI-01 · '+message.meta.damage+'%':'CNI-01'):'';
 template.querySelector('.message-content').textContent=message.text;
 const copy=template.querySelector('.copy');copy.textContent=T().copy;copy.title=T().copy;copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(message.text);copy.textContent=T().copied;}catch(e){copy.textContent=T().copyFail;}setTimeout(()=>{copy.textContent=T().copy},1200)});
 $('messages').append(template);if(scroll)$('messages').scrollTop=$('messages').scrollHeight;
}
function render(){
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=T()[el.dataset.i]});
 $('language').textContent=lang==='ja'?'EN':'日本語';$('prompt').placeholder=T().placeholder;
 document.querySelectorAll('[data-example]').forEach((b,i)=>{b.textContent=T().shorts[i]});
 $('messages').replaceChildren();addMessage({role:'bot',text:T().greeting},false);history.forEach(m=>addMessage(m,false));$('messages').scrollTop=$('messages').scrollHeight;
 $('samples').hidden=history.length>0;stats();
}
function setBusy(flag){busy=flag;$('send').disabled=flag;$('activity').textContent=flag?'PROCESSING':'STANDBY';$('language').disabled=flag;$('restart').disabled=flag;$('reset').disabled=flag}
function send(){
 const input=$('prompt').value.trim();if(!input||busy)return;
 const msg={role:'user',text:input};history.push(msg);history=history.slice(-60);addMessage(msg);$('prompt').value='';$('count').textContent='0';$('samples').hidden=true;setBusy(true);
 const reply=E.generate(input,state,{lang});state=reply.state;lastMeta=reply.meta;const m={role:'bot',text:reply.text,meta:{damage:reply.meta.damage,confidence:reply.meta.confidence}};history.push(m);history=history.slice(-60);save();
 timer=setTimeout(()=>{timer=null;addMessage(m);stats();setBusy(false);$('prompt').focus({preventScroll:true});},320+Math.min(750,input.length*1.7));
}
$('composer').addEventListener('submit',e=>{e.preventDefault();send()});
$('prompt').addEventListener('input',()=>{$('count').textContent=$('prompt').value.length});
$('prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();send()}});
document.querySelectorAll('[data-example]').forEach((b,i)=>b.addEventListener('click',()=>{$('prompt').value=T().examples[i];$('count').textContent=$('prompt').value.length;send()}));
$('language').addEventListener('click',()=>{lang=lang==='ja'?'en':'ja';save();render()});
$('restart').addEventListener('click',()=>{if(busy)return;history=[];lastMeta=null;$('prompt').value='';$('count').textContent='0';save();render();$('prompt').focus()});
$('reset').addEventListener('click',()=>{if(busy||!window.confirm(T().resetAsk))return;state=E.initialState();history=[];lastMeta=null;$('prompt').value='';$('count').textContent='0';save();render()});
render();
})();
