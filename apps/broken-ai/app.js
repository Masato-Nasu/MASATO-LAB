(() => {
'use strict';
const E=window.CNI,$=id=>document.getElementById(id),key='broken-ai-cni-v1';
const I={
 ja:{details:'設定',hideDetails:'閉じる',diagnostic:'システム診断',damage:'故障率',turns:'対話サイクル',memory:'蓄積語句',confidence:'自己信頼度',extracted:'受信キーワード',restart:'会話を新規作成',reset:'完全初期化',note:'新規会話でも故障率と記憶は残ります。',label:'メッセージ',send:'送信',disclaimer:'架空の知能装置です。重要な判断には使用しないでください。',placeholder:'BROKEN AIに質問する…',greeting:'こんにちは。CNI-01です。\n\n現在、正常に故障しています。何かご質問はありますか。',user:'あなた',copy:'コピー',copied:'コピーしました',copyFail:'コピーできませんでした',resetAsk:'会話・記憶・故障率をすべて初期化しますか？',stages:['軽度故障','中度故障','重度故障','末期故障']},
 en:{details:'Settings',hideDetails:'Close',diagnostic:'System diagnostics',damage:'Damage level',turns:'Dialogue cycles',memory:'Stored terms',confidence:'Self-confidence',extracted:'Received keywords',restart:'New conversation',reset:'Factory reset',note:'A new conversation preserves damage and memory.',label:'Message',send:'Send',disclaimer:'Fictional intelligence device. Do not use it for important decisions.',placeholder:'Ask BROKEN AI…',greeting:'Hello. I am CNI-01.\n\nI am currently malfunctioning normally. Do you have a question?',user:'You',copy:'Copy',copied:'Copied',copyFail:'Could not copy',resetAsk:'Erase all conversations, memories and accumulated damage?',stages:['MILD','MODERATE','SEVERE','TERMINAL']}
};
let state=E.initialState(),history=[],lastMeta=null,lang=(navigator.language||'ja').toLowerCase().startsWith('ja')?'ja':'en';
try{
 const saved=JSON.parse(localStorage.getItem(key)||'null');
 if(saved){state=E.normalizeState(saved.state);lang=saved.lang==='en'?'en':'ja';history=Array.isArray(saved.history)?saved.history.filter(x=>x&&['user','bot'].includes(x.role)&&typeof x.text==='string').slice(-60).map(x=>({role:x.role,text:x.text.slice(0,12000),meta:x.meta||null})):[];lastMeta=saved.lastMeta||null;}
}catch{}
const T=()=>I[lang],pad=n=>String(n).padStart(2,'0');
function save(){try{localStorage.setItem(key,JSON.stringify({state,history:history.slice(-60),lastMeta,lang}));}catch{}}
function stats(){
 const d=state.damage,stage=d>=85?3:d>=60?2:d>=30?1:0;
 $('damage').textContent=pad(d);$('stage').textContent=T().stages[stage];$('meterFill').style.width=d+'%';$('meter').setAttribute('aria-valuenow',d);
 $('turn').textContent=pad(state.turn);$('memory').textContent=pad(state.memory.length);$('confidence').textContent=Number.isFinite(lastMeta?.confidence)?lastMeta.confidence+'%':'100%';
 $('keywords').replaceChildren();const words=Array.isArray(lastMeta?.topics)?lastMeta.topics.slice(0,6):[];
 for(const word of words.length?words:['—']){const el=document.createElement('span');el.textContent=String(word).slice(0,32);$('keywords').append(el);}
}
function addMessage(message){
 const template=$('message-template').content.cloneNode(true),article=template.querySelector('article'),bot=message.role==='bot';
 article.classList.add(bot?'bot':'user');template.querySelector('.speaker').textContent=bot?'BROKEN AI':T().user;
 const content=template.querySelector('.message-content');content.textContent=message.text;
 const copy=template.querySelector('.copy');copy.textContent=T().copy;copy.title=T().copy;
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(content.textContent);copy.textContent=T().copied;}catch{copy.textContent=T().copyFail;}setTimeout(()=>{copy.textContent=T().copy},1200)});
 $('messages').append(template);
}
function scroll(){ $('messages').scrollTop=$('messages').scrollHeight; }
function count(){ $('count').textContent=$('prompt').value.length+' / 2400';$('send').disabled=!$('prompt').value.trim(); }
function render(){
 document.documentElement.lang=lang;document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=T()[el.dataset.i]});
 $('language').textContent=lang==='ja'?'EN':'日本語';$('prompt').placeholder=T().placeholder;
 $('diagnosticToggle').textContent=$('diagnostics').classList.contains('is-collapsed')?T().details:T().hideDetails;
 $('messages').replaceChildren();addMessage({role:'bot',text:T().greeting});history.forEach(addMessage);scroll();stats();count();
}
function send(){
 const input=$('prompt').value.trim().slice(0,2400);if(!input)return;
 const result=E.generate(input,state,{lang});state=result.state;lastMeta=result.meta;
 const user={role:'user',text:input},bot={role:'bot',text:result.text,meta:result.meta};
 history.push(user,bot);history=history.slice(-60);save();addMessage(user);addMessage(bot);
 $('prompt').value='';count();stats();scroll();$('prompt').focus({preventScroll:true});
}
$('composer').addEventListener('submit',e=>{e.preventDefault();send()});
$('prompt').addEventListener('input',count);
$('prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();send()}});
$('language').addEventListener('click',()=>{lang=lang==='ja'?'en':'ja';save();render()});
$('diagnosticToggle').addEventListener('click',()=>{const collapsed=$('diagnostics').classList.toggle('is-collapsed');$('diagnosticToggle').setAttribute('aria-expanded',String(!collapsed));$('diagnosticToggle').textContent=collapsed?T().details:T().hideDetails});
$('restart').addEventListener('click',()=>{history=[];lastMeta=null;$('prompt').value='';save();render();$('prompt').focus()});
$('reset').addEventListener('click',()=>{if(!window.confirm(T().resetAsk))return;state=E.initialState();history=[];lastMeta=null;$('prompt').value='';save();render()});
render();
})();
