// Use the browser's installed English voices. A device may report none.
const nativeSpeech=window.speechSynthesis;
let activeNarration=null;
nativeSpeech?.getVoices();
const nameOf=voice=>voice.name.replace(/[_-]/g,' ');
const matchesAccent=voice=>voice.lang.replace('_','-').toLowerCase()===voiceAccent.toLowerCase();
const male=/\b(male|alex|daniel|fred|arthur|oliver|tom|reed|ralph|jorge|gordon|mark|david|guy|ryan|eric|christopher|brian|andrew|steffan|aaron|evan|nathan|lee|malcolm)\b/i;
const female=/\b(female|samantha|zira|jenny|aria|libby|sonia|victoria|karen|moira|ava|allison|serena)\b/i;
const basicVoice=/\b(fred|compact|robotic|espeak|whisper|zarvox|bubbles|trinoids)\b/i;
function voiceGender(voice){
 const name=nameOf(voice);
 return female.test(name)?3:male.test(name)?1:0
}
function englishVoices(station){
 const voices=nativeSpeech?.getVoices().filter(voice=>/^en([-_]|$)/i.test(voice.lang))||[];
 function rank(voice){
  const name=nameOf(voice);
  const gender=voiceGender(voice);
  const preferred=station===1||station===3?station:0;
  const preference=station===1?(gender===1?128:gender===3?64:0)
   :preferred?(gender===preferred?32:gender===0?16:0):0;
  const accent=matchesAccent(voice)?(station===1?256:16):0;
  const quality=/natural|neural|enhanced|premium/i.test(name)?12:0;
  const basic=basicVoice.test(name)?-24:0;
  return preference+accent+quality+basic+(/google/i.test(name)?6:0)+(voice.localService?2:0)
 }
 const eligible=station===1?voices.filter(voice=>!basicVoice.test(nameOf(voice))):voices;
 return eligible.sort((a,b)=>rank(b)-rank(a))
}
function waitForEnglishVoices(station){
 const ready=englishVoices(station);
 const hasPreferred=voices=>station===1?voices.some(voice=>matchesAccent(voice)&&voiceGender(voice)===1):voices.length>0;
 if(hasPreferred(ready)||!nativeSpeech?.addEventListener)return Promise.resolve(ready);
 return new Promise(resolve=>{
  const timer=setTimeout(finish,1200);
  function finish(){
   clearTimeout(timer);
   nativeSpeech.removeEventListener('voiceschanged',voicesChanged);
   resolve(englishVoices(station))
  }
  function voicesChanged(){if(hasPreferred(englishVoices(station)))finish()}
  nativeSpeech.addEventListener('voiceschanged',voicesChanged)
 })
}
function endNarration(){
 if(!activeNarration)return;
 const {utterance,timer}=activeNarration;
 clearTimeout(timer);clearInterval(activeNarration.progress);activeNarration=null;
 utterance.onstart=utterance.onend=utterance.onerror=utterance.onboundary=null;
 nativeSpeech.cancel()
}
function narrate(line,station,voice,advance,recover){
 const plan=sanaSpeechPlan(line.sana);
 const text=plan.text;
 const words=plan.parts.filter(part=>/[a-z0-9０-９]/i.test(part.word));
 const u=new SpeechSynthesisUtterance(text);
 u.voice=voice;u.lang=voice.lang;u.rate=[.88,.96,.79,.86][station];
 u.pitch=[1,1,.92,.98][station];u.volume=(+$('volume').value/100)**1.4;
 const state=activeNarration={utterance:u,timer:null,progress:null};
 function failed(){
  if(activeNarration!==state)return;
  endNarration();recover()
 }
 let wordIndex=0,anchorIndex=0,anchorTime=0;
 const msPerChar=72/u.rate;
 function displayThrough(position){
  while(wordIndex+1<words.length&&words[wordIndex+1].index<=position){
   wordIndex++;
  }
  if(words[wordIndex])glyph(words[wordIndex].word)
 }
 u.onstart=()=>{
  if(activeNarration!==state)return;
  clearTimeout(state.timer);showLine(line);displayThrough(0);
  anchorTime=performance.now();
  state.progress=setInterval(()=>{
   if(activeNarration!==state)return;
   displayThrough(anchorIndex+(performance.now()-anchorTime)/msPerChar)
  },75);
  state.timer=setTimeout(failed,Math.max(15000,text.length*350))
 };
 u.onboundary=e=>{
  if(activeNarration!==state||e.name!=='word'||!Number.isFinite(e.charIndex))return;
  if(e.charIndex<=anchorIndex)return;
  anchorIndex=e.charIndex;anchorTime=performance.now();
  displayThrough(anchorIndex)
 };
 u.onerror=failed;
 u.onend=()=>{if(activeNarration!==state)return;clearTimeout(state.timer);clearInterval(state.progress);activeNarration=null;advance()};
 state.timer=setTimeout(failed,3500);
 try{nativeSpeech.speak(u)}catch{failed()}
}

async function synthesizeWeather(line,key,accent,signal){
 const dialect=accent==='en-GB'?'Standard Southern British English':'General American English';
 const {synthesizeRealtimeSpeech}=await import('../../shared/ai/realtime-speech.mjs');
 return synthesizeRealtimeSpeech({
  key,signal,input:sanaSpeechPlan(line.sana).text,
  instructions:[
   'Read the supplied SANA script exactly as written, with no introduction, translation, or extra words.',
   'Speak SANA with the consonants and stress timing of a native '+dialect+' male radio presenter giving a short weather bulletin. Use English consonants and avoid tapped or rolled r sounds.',
   'Give each short phrase one clear stress, with lighter unstressed syllables between the stresses. Use a restrained pitch range, pause briefly at commas, and end each sentence with a gentle fall without holding the last vowel.',
   'Keep the supplied SANA vowel sounds and expanded number words. Connect the syllables smoothly and keep them clear without spelling them out or replacing them with English numbers.'
  ].join(' ')
 })
}
