'use strict';
const $=id=>document.getElementById(id);
const stations=[
 {name:'SANA NEWS',f:6100,icon:'<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M6 8h5v5H6zM14 8h4m-4 4h4M6 16h12"/>',format:'架空世界の日々の出来事を淡々と報じるニュース'},
 {name:'SANA WEATHER',f:7850,icon:'<path d="M7 18a4 4 0 1 1 1-7.9 6 6 0 0 1 11 3A2.6 2.6 0 0 1 18 18Z"/><path d="M5 3v3m-4 2 2 1m5-5L7 6"/>',format:'天候と風向きが地理的につながる短い気象情報'},
 {name:'SANA MIDNIGHT',f:9640,icon:'<path d="M18.8 16.9A8 8 0 0 1 8 5a8.6 8.6 0 1 0 10.8 11.9Z"/><path d="M17 3v5m-2.5-2.5h5"/>',format:'夜の静かな独白、奇妙な手紙、素朴な哲学の問い'},
 {name:'PERIPHERAL MEMORY',f:8610,icon:'<path d="M3 5q5-2 9 1 5-3 9-1v14q-6-2-9 1-4-3-9-1zM12 6v14"/>'},
 {name:'SANA MUSIC',f:7020,icon:'<path d="M8 17V6l11-3v11M8 9l11-3"/><circle cx="6" cy="17" r="2"/><circle cx="17" cy="14" r="2"/>'}];
let freq=6100,station=0,on=false,sub=true,audio,master,meter,hiss,hissGain,filter,source,epoch=0,voiceWorker,frameInfo,wordIndex=-1,engine,apiKey='';
let activeWorldIndex=null;
const scheduleQuery=new URLSearchParams(location.search);
let scheduleMode=true,scheduleDate=null,scheduleEntry=null,schedulePlayed='',scheduleIssue=scheduleQuery.get('issue')||'',scheduleToken=0;
let previewDate=scheduleQuery.get('date'),previewSlot=scheduleQuery.get('slot');
async function refreshSchedule(restart=false){
 const token=++scheduleToken;
 try{
 const core=await scheduleModule(),clock=jstClock();
 const preview=core.validDate(previewDate)&&typeof previewSlot==='string';
 const date=preview?previewDate:clock.date;
 const slot=preview?core.radioSchedule(date).find(row=>row.time===previewSlot):core.radioSlot(date,clock.minute);
 if(token!==scheduleToken||!scheduleMode)return false;
 const entry=slot||core.radioSlot(date,clock.minute),key=date+'|'+entry.time;
 const changed=key!==scheduleDate+'|'+scheduleEntry?.time;
 scheduleDate=date;scheduleEntry=entry;
 $('scheduleStatus').textContent=(preview?'紙面からの試聴':'JST 現在の番組')+' · '+date+' '+entry.time+'　'+entry.title;
 if(changed||restart){schedulePlayed='';station=entry.station;freq=stations[station].f;tuneUI();radioNoise();if(on&&restart)play();}
 return changed;
 }catch{if(token===scheduleToken){$('scheduleStatus').textContent='番組表を取得できません。手動選局は利用できます。';scheduleMode=false;scheduleEntry=null;}return false}
}
function manualSchedule(){scheduleMode=false;scheduleToken++;scheduleEntry=null;schedulePlayed='';$('scheduleStatus').textContent='手動選局中 · 現在の放送を押すと番組表に復帰します。'}
$('scheduleLive').onclick=async()=>{previewDate=null;previewSlot=null;scheduleIssue='';scheduleMode=true;await refreshSchedule(true)};
setInterval(async()=>{if(scheduleMode&&!previewDate){const changed=await refreshSchedule();if(changed&&on)play()}},10000);

let nextProgramController=null,weatherVoiceController=null;
let voiceAccent='en-GB',weatherAiVoice=false,weatherAiUnavailable=false;
let resumeSpeech=null, restartNativeSpeech=null;
let screenLock=null, screenLockPending=false;
let lastCaption='',lastGlyph='';
const lastEditions=[-1,-1,-1,-1,-1];
/* BYOK_SESSION_START */
function byokSession(name){
  return {
    read(){
      let current='',legacy='';
      try{current=sessionStorage.getItem(name)||'';}catch{}
      try{legacy=localStorage.getItem(name)||'';localStorage.removeItem(name);}catch{}
      // Prior explicit persistent-save preference becomes tab-only on migration.
      if(!current&&legacy){
        current=legacy;
        try{sessionStorage.setItem(name,current);}catch{}
      }
      return current;
    },
    has(){try{return !!sessionStorage.getItem(name);}catch{return false;}},
    write(value,remember){
      // Always remove the previous persistent copy, even if tab storage fails.
      let failure;
      try{localStorage.removeItem(name);}catch(e){failure=e;}
      try{
        if(value&&remember)sessionStorage.setItem(name,value);
        else sessionStorage.removeItem(name);
      }catch(e){failure??=e;}
      if(failure)throw failure;
    }
  };
}
/* BYOK_SESSION_END */
const keyStorage=byokSession('sana-radio-key');apiKey=keyStorage.read();
try{
 voiceAccent=localStorage.getItem('sana-radio-voice-accent')==='en-US'?'en-US':'en-GB';

 const saved=JSON.parse(localStorage.getItem('sana-radio-last-editions')||'[]');
 for(const index of [0,1,2,4]){
  if(Number.isSafeInteger(saved?.[index])&&saved[index]>=0&&saved[index]<10000)lastEditions[index]=saved[index]
 }
}catch{}
const indices=lastEditions.map(index=>index+1);
let currentDub=composeLocalDub(harborDub);
try{
 const queued=JSON.parse(localStorage.getItem('sana-radio-next-dub'));
 if(validateDub(queued))currentDub=queued
}catch{}

function rememberEdition(station,index){
 lastEditions[station]=index;
 try{localStorage.setItem('sana-radio-last-editions',JSON.stringify(lastEditions))}catch{}
}
function message(s){$('message').textContent=s}
function showWeatherVoice(text){
 const status=$('weatherVoiceStatus');
 status.hidden=!text;
 if(status.textContent!==text)status.textContent=text;
}
function weatherVoiceError(error){
 const details={
  'http-400':'リクエストの形式',
  'http-401':'APIキー認証',
  'http-403':'API利用権限',
  'http-404':'モデルまたはAPIが利用できません',
  'http-429':'利用上限または混雑',
  connection:'Realtime接続',
  response:'Realtime応答',
  timeout:'タイムアウト',
  audio:'音声データ'
 };
 return details[error?.code]||(error?.name==='TimeoutError'?'タイムアウト':'通信または音声処理');
}
function glyph(s){if(s!==lastGlyph){renderSeg($('glyphs'),s);lastGlyph=s}}
function caption(s){lastCaption=s;$('caption').textContent=sub?s:'字幕はオフです。'}
function presetUI(){
 $('presets').innerHTML=stations.map((s,i)=>'<button class="sta" aria-pressed="'+(station===i)+'"><i><svg viewBox="0 0 24 24" aria-hidden="true">'+s.icon+'</svg></i><span><b>'+s.name+'</b><small>'+(s.f/1000).toFixed(3)+' MHz</small></span></button>').join('');
 [...$('presets').children].forEach((b,i)=>b.onclick=()=>tuning(stations[i].f))
}
function stopVoice(){epoch++;resumeSpeech=null;restartNativeSpeech=null;nextProgramController?.abort();nextProgramController=null;weatherVoiceController?.abort();weatherVoiceController=null;endNarration();voiceWorker?.terminate();voiceWorker=null;if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source=null}frameInfo=null;wordIndex=-1}
async function initAudio(){
 if(!audio){
 audio=new AudioContext(); master=audio.createGain();meter=audio.createAnalyser();meter.fftSize=512;master.connect(audio.destination);meter.connect(master);
 const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),channel=noise.getChannelData(0);
 for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1;
 hiss=audio.createBufferSource();hiss.buffer=noise;hiss.loop=true;filter=audio.createBiquadFilter();filter.type='bandpass';filter.Q.value=.8;hissGain=audio.createGain();hissGain.gain.value=0;hiss.connect(filter).connect(hissGain).connect(meter);hiss.start();volume()
 }await audio.resume()
}
function volume(){if(master)master.gain.setTargetAtTime((+$('volume').value/100)**1.6*.94,audio.currentTime,.025)}
function radioNoise(){if(!hissGain)return;filter.frequency.setTargetAtTime([2000,3600,1150][station]||2600,audio.currentTime,.07);hissGain.gain.setTargetAtTime(on&&station<0?.055:0,audio.currentTime,.04)}
function queueNextDub(current,playing,track){
 let nextTrack=composeLocalDub(track);
 playing.onended=()=>{
  if(current!==epoch)return;
  currentDub=nextTrack;
  play()
 };
 if(!apiKey)return;
 const controller=nextProgramController=new AbortController();
 message('次のDUBを編曲中…');
 generateDub(apiKey,track,controller.signal).then(result=>{
  if(current!==epoch||source!==playing)return;
  nextTrack=result;
  try{localStorage.setItem('sana-radio-next-dub',JSON.stringify(result))}catch{}
  message('次の曲 · '+result.title+'（AI作曲）');
 }).catch(error=>{
  if(current===epoch)message('端末で次曲を編曲 · '+error.message)
 }).finally(()=>{if(nextProgramController===controller)nextProgramController=null})
}
function playDub(current){
 const track=currentDub;
 $('origin').textContent=(scheduleMode&&scheduleEntry?scheduleEntry.title+' · ':'')+track.title+' · DUB';
 caption(track.vocal?(track.melody?'♪ SANA語ボーカル':'♪ 島の夜。海の風。'):'♪');
 message(track.bpm+' BPM · '+(track.vocal?'SANA語ボーカル':'インストゥルメンタル'));
 const worker=voiceWorker=new Worker('music.js');
 worker.onerror=()=>{if(current===epoch)message('DUBの音声を作れませんでした。選局し直してください。')};
 worker.onmessage=({data:{pcm,sampleRate}})=>{
  if(current!==epoch)return;
  const buffer=audio.createBuffer(1,pcm.length,sampleRate);
  buffer.copyToChannel(pcm,0);
  source=audio.createBufferSource();
  source.buffer=buffer;
  source.connect(meter);
  source.start();
  worker.terminate();
  voiceWorker=null;
  try{localStorage.removeItem('sana-radio-next-dub')}catch{}
  const recordedIndex=recordedDubs.indexOf(track);
  if(recordedIndex>=0){
   rememberEdition(4,recordedIndex);
   indices[4]=recordedIndex+1
  }
  queueNextDub(current,source,track)
 };
 worker.postMessage(track)
}
async function play(nextBulletin,preferWorld=true){
 stopVoice();activeWorldIndex=null;$('nextWorldNews').hidden=true;message('');setSubtitleLines([]);$('origin').replaceChildren();const current=epoch;radioNoise();
 if(!on||station!==1)showWeatherVoice('');
 else if(!weatherAiVoice||!apiKey)showWeatherVoice(weatherAiVoice?'端末音声 · APIキー未設定':'端末音声 · AI音声オフ');
 if(!on){glyph('sana');caption('POWERを入れると放送が始まります。');return}
 if(station<0){glyph('');caption('局間ノイズ');return}
 glyph('');caption('受信中…');
 try{if(station===4){playDub(current);return}
 const slot=scheduleMode?scheduleEntry:null,slotKey=slot?scheduleDate+'|'+slot.time:'';let p;if(slot&&slot.kind!=='normal'&&schedulePlayed!==slotKey){p=await scheduledProgram(slot,scheduleDate,scheduleIssue);if(epoch!==current)return;schedulePlayed=slotKey;}else p=await program(station,nextBulletin,preferWorld);if(epoch!==current)return;if(station===3)rememberArticle(p.url,p.played);
 else if(p.editionIndex!==undefined)rememberEdition(station,p.editionIndex);
 if(station===0){activeWorldIndex=p.worldNews?p.worldIndex:null;$('nextWorldNews').hidden=!!(scheduleMode&&scheduleEntry);}
 const lines=p.lines;setSubtitleLines(lines);const origin=document.createElement(p.url?'a':'span');origin.textContent=(slot&&!p.scheduled?slot.title+' · ':'')+p.label+(p.date?' · '+new Date(p.date).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST':'');if(p.url){origin.href=p.url;origin.target='_blank';origin.rel='noopener'}$('origin').append(origin);
 if(station===3&&p.url){
  const translation=document.createElement('a');
  const url=new URL('https://translate.google.com/translate');
  url.search=new URLSearchParams({sl:'ja',tl:'en',u:p.url});
  translation.href=url.href;
  translation.target='_blank';
  translation.rel='noopener noreferrer';
  translation.textContent='Read in English';
  $('origin').append(' · ',translation)
 }
 let n=0;
 const voices=await waitForEnglishVoices(station);
 let voiceIndex=0;
 if(current!==epoch)return;
 const worker=station===1?null:(voiceWorker=new Worker('voice.js'));
 let queuedBulletin;
 if(station<3&&apiKey&&!p.scheduled&&(station!==0||p.worldNews)){
  const controller=nextProgramController=new AbortController();
  generateBulletin(station,apiKey,lines,controller.signal).then(next=>{
   if(current===epoch)queuedBulletin=next
  }).catch(()=>{}).finally(()=>{
   if(nextProgramController===controller)nextProgramController=null
  })
 }
 function advance(){
  if(current!==epoch)return;
  n++;
  if(n===lines.length){
   if(p.editionIndex!==undefined)indices[station]=p.editionIndex+1;
   if(p.worldNews)completeWorldNews(p.worldIndex);
   play(queuedBulletin,station!==0||!p.worldNews);return
  }
  if(n%4===0)prepareEnglish();
  speakLine()
 }
 const weatherController=station===1&&apiKey&&weatherAiVoice&&!weatherAiUnavailable
  ?(weatherVoiceController=new AbortController()):null;
 const weatherAudio=new Map();
 function prepareWeatherAudio(index){
  if(!weatherAudio.has(index)){
   const promise=synthesizeWeather(lines[index],apiKey,voiceAccent,weatherController.signal)
    .then(bytes=>audio.decodeAudioData(bytes))
    .then(buffer=>({buffer}),error=>({failure:weatherVoiceError(error)}));
   weatherAudio.set(index,promise)
  }
  return weatherAudio.get(index)
 }
 function playSentence(buffer,cues,line){
  function startSentence(){
   if(current!==epoch)return;
   const playing=source=audio.createBufferSource();
   playing.buffer=buffer;
   playing.connect(meter);
   const start=audio.currentTime+.045;
   wordIndex=-1;
   frameInfo={start,cues,line};
   playing.onended=()=>{
    if(current!==epoch)return;
    playing.disconnect();source=null;frameInfo=null;advance()
   };
   playing.start(start)
  }
  if(document.hidden)resumeSpeech=startSentence;
  else startSentence()
 }
 function speakLine(){
  if(current!==epoch)return;
  if(document.hidden){resumeSpeech=speakLine;return}
  if(!/[a-z0-9]/i.test(lines[n].sana)){
   showLine(lines[n]);glyph('');setTimeout(advance,600);return
  }
  if(weatherController&&!weatherAiUnavailable){
   const index=n,line=lines[index];
   if(!$('weatherVoiceStatus').textContent.includes('AI合成音声'))showWeatherVoice('WEATHER · AI音声を準備中…');
   prepareWeatherAudio(index).then(({buffer,failure})=>{
    if(current!==epoch)return;
    weatherAudio.delete(index);
    if(!buffer){
     showWeatherVoice('端末音声に切替 · '+failure);
     weatherAiUnavailable=true;
     weatherController.abort();
     speakLine();
     return
    }
    showWeatherVoice('WEATHER · AI合成音声');
    if(index+1<lines.length&&!document.hidden)prepareWeatherAudio(index+1);
    const plan=sanaSpeechPlan(line.sana);
    const total=Math.max(1,plan.text.length);
    const cues=plan.parts.filter(part=>/[a-z0-9０-９]/i.test(part.word)).map(part=>({
     word:part.word,at:part.index/total*buffer.duration
    }));
    playSentence(buffer,cues,line)
   });
   return
  }
  const voice=voices[voiceIndex];
  if(voice){
   restartNativeSpeech=speakLine;
   narrate(lines[n],station,voice,()=>{
    restartNativeSpeech=null;
    advance()
   },()=>{
    restartNativeSpeech=null;
    if(!document.hidden)voiceIndex++;
    speakLine()
   });
  }else if(worker){
   worker.postMessage({station,line:lines[n]})
  }else{
   const line=lines[n];
   message('WEATHER · 利用できる英語音声がありません。字幕で放送中です。');
   showLine(line);
   glyph('');
   setTimeout(advance,Math.max(4500,line.ja.length*140))
  }
 }
 if(worker)worker.onerror=()=>{
  if(epoch!==current)return;
  caption('音声を準備できませんでした。');
  message('POWERを入れ直してください。')
 };
 if(worker)worker.onmessage=({data})=>{
  if(current!==epoch)return;
  const buffer=audio.createBuffer(1,data.pcm.length,16000);
  buffer.copyToChannel(data.pcm,0);
  playSentence(buffer,data.cues,lines[n])
 };
 speakLine()

 }catch{if(current===epoch)caption('受信できませんでした。');if(current===epoch)message('放送データを読み込めません。再読み込みしてください。')}
}
async function syncScreenLock(){
 if(!on||document.hidden){
  const currentLock=screenLock;
  screenLock=null;
  if(currentLock&&!currentLock.released)await currentLock.release().catch(()=>{});
  return
 }
 if(!navigator.wakeLock||screenLockPending||(screenLock&&!screenLock.released))return;
 screenLockPending=true;
 try{
  const lock=await navigator.wakeLock.request('screen');
  if(on&&!document.hidden)screenLock=lock;
  else await lock.release()
 }catch{
  // Playback remains available if the device declines to keep the screen awake.
 }finally{screenLockPending=false}
}
document.addEventListener('visibilitychange',()=>{
 void syncScreenLock();
 if(!on||station<0||station===4)return;
 if(document.hidden){
  if(restartNativeSpeech){
   resumeSpeech=restartNativeSpeech;
   restartNativeSpeech=null;
   endNarration()
  }
  if(source)audio.suspend().catch(()=>{});
  return
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{});
 const resume=resumeSpeech;
 resumeSpeech=null;
 resume?.()
});
function tuneUI(){
 $('freq').textContent=(freq/1000).toFixed(3);$('tune').value=freq;$('tune').setAttribute('aria-valuetext',(freq/1000).toFixed(3)+' MHz');let u=(freq-6000)/4000;$('knob').style.transform='rotate('+(-135+270*u)+'deg)';$('needle').style.left=u*100+'%';
 $('screenStation').textContent=stations[station]?.name||'BAND SCAN';$('air').textContent=on?(station<0?'◌  SEARCH':'●  ON AIR'):'●  STANDBY';presetUI();

}
function tuning(f){manualSchedule();freq=Math.min(10000,Math.max(6000,Math.round(f/5)*5));let prev=station;station=stations.findIndex(s=>Math.abs(s.f-freq)<=65);tuneUI();radioNoise();if(station!==prev)play()}
$('nextWorldNews').onclick=()=>{if(!on||station!==0)return;if(activeWorldIndex!==null)completeWorldNews(activeWorldIndex);play(undefined,true)};
$('tune').oninput=e=>tuning(+e.target.value);
let drag=null;const knob=$('tune');knob.onpointerdown=e=>{e.preventDefault();knob.focus();knob.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,f:freq}};knob.onpointermove=e=>{if(drag)tuning(drag.f+(e.clientX-drag.x+drag.y-e.clientY)*10)};knob.onlostpointercapture=()=>drag=null;
$('power').onclick=async()=>{const btn=$('power');btn.disabled=true;try{if(!on){weatherAiUnavailable=false;await initAudio();if(scheduleMode)await refreshSchedule();schedulePlayed=''}on=!on;void syncScreenLock();btn.setAttribute('aria-pressed',on);tuneUI();play();if(!on)await audio.suspend()}catch{message('このブラウザでは音声を開始できませんでした。')}finally{btn.disabled=false}};
$('volume').oninput=volume;$('subtitle').onclick=()=>{sub=!sub;$('subtitle').setAttribute('aria-pressed',sub);caption(lastCaption)};
$('settings').onclick=()=>{
 $('key').value=apiKey;
 $('voiceAccent').value=voiceAccent;
 $('weatherAiVoice').checked=weatherAiVoice;

 $('remember').checked=keyStorage.has();
 $('dialog').showModal()
};
$('cancel').onclick=()=>$('dialog').close();
$('dialog').addEventListener('close',()=>{$('key').value=''});
$('keyForm').onsubmit=e=>{
 e.preventDefault();
 const oldKey=apiKey,oldAccent=voiceAccent,oldWeatherAi=weatherAiVoice;
 const retryWeather=weatherAiUnavailable;
 apiKey=$('key').value.trim();
 voiceAccent=$('voiceAccent').value;
 weatherAiVoice=$('weatherAiVoice').checked;

 weatherAiUnavailable=false;
 try{
  localStorage.setItem('sana-radio-voice-accent',voiceAccent);

  keyStorage.write(apiKey,$('remember').checked);
  message('設定を適用しました。')
 }catch{message('設定は今回のセッションで使用します。')}
 $('key').value='';
 $('dialog').close();
 tuneUI();
 const restartVoice=station>=0&&station<4&&oldAccent!==voiceAccent;
 const restartWeather=station===1&&(oldWeatherAi!==weatherAiVoice||retryWeather&&weatherAiVoice);
 const restartApi=station>=0&&station!==3&&oldKey!==apiKey;
 if(on&&(restartVoice||restartWeather||restartApi))play();
 prepareEnglish()
};
async function translate(lines){const w=new Worker('engine.js');return new Promise((resolve,reject)=>{w.onerror=()=>{w.terminate();reject(Error('変換失敗'))};w.onmessage=e=>{w.terminate();if(e.data.error)reject(Error(e.data.error));else resolve(e.data.lines)};w.postMessage({lines})})}

const canvas=$('scope'),ctx=canvas.getContext('2d'),bins=new Uint8Array(256);
function draw(){let w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 if(on&&meter)meter.getByteFrequencyData(bins);ctx.fillStyle='#dfa04f';
 for(let i=0;i<145;i++){let x=i/144;let idle=.055+.46*Math.exp(-((x-.28)**2)/.0014)+.3*Math.exp(-((x-.64)**2)/.003)+.13*Math.exp(-((x-.79)**2)/.001);
 let v=on?.025+bins[Math.floor(x*210)]/255*.96:idle*(.38+.62*Math.abs(Math.sin(i*15.23)*Math.cos(i*.32)));ctx.fillRect(x*w,h-v*h,Math.max(1,w/145*.64),v*h)}
 if(frameInfo&&on){const clock=audio.getOutputTimestamp?.();const now=clock&&clock.performanceTime>0?clock.contextTime+(performance.now()-clock.performanceTime)/1000:audio.currentTime-(audio.outputLatency||0);const t=now-frameInfo.start;if(t>=0){showLine(frameInfo.line);const cues=frameInfo.cues;let i=wordIndex;while(i+1<cues.length&&cues[i+1].at<=t)i++;if(i!==wordIndex){wordIndex=i;glyph(cues[i].word)}}}
 requestAnimationFrame(draw)}
tuneUI();glyph('sana');draw();void refreshSchedule();
