import {mountOffer} from './offer.js';
const $ = id => document.getElementById(id);
const scene = $('scene');
const strings = {
 ja:{title:['五十円を納める','御籤筒を振る','竹の籤を引く','引き出しを開ける','御籤をひらく','御籤を結ぶ'], hint:['硬貨を指でつまみ、木箱の投入口へ。','願いをひとつ思い浮かべ、筒を揺らしてください。','筒を逆さにして、竹の籤を一本受け取ります。','竹の籤と同じ番号を探してください。','折り目に沿って、和紙を一段ずつ広げます。','引いた御籤を、結び所の縄へ。'],concept:'携帯電話の中に、小さな寺社がある。',tradition:'観音百籤',snd:'音',route:'参拝の手順'},
 en:{title:['Offer a 50-yen coin','Shake the lot box','Draw a bamboo lot','Open the drawer','Unfold your fortune','Tie your fortune'],hint:['Drag the coin into the slot on top of the wooden box, or tap the coin. It’s a virtual offering.','Hold a wish in mind as you gently shake the box.','Turn the box upside down to receive a single bamboo lot.','Match the number on your stick to a drawer. Slide the cabinet sideways to see more drawers.','Open the washi paper one fold at a time.','You can leave your fortune here by tying the paper to the rope.'],concept:'In Japan, an omikuji is a paper fortune drawn at a shrine or temple. Shake out a numbered stick to find the drawer that holds yours.',tradition:'The hundred Kannon lots',snd:'Sound',route:'Ritual steps'}
};
const read = k => {try{return localStorage.getItem(k)}catch{return null}};
const remember = (k,v) => {try{localStorage.setItem(k,v)}catch{}};
const requestedLanguage = new URL(location.href).searchParams.get('lang');
const savedLanguage = ['ja','en'].includes(requestedLanguage) ? requestedLanguage : read('omikuji-lang');
const preferredLanguage = navigator.languages?.[0] || navigator.language || 'ja';
let lang = ['ja','en'].includes(savedLanguage) ? savedLanguage : (/^ja(?:-|$)/i.test(preferredLanguage) ? 'ja' : 'en'), sound=read('omikuji-sound')!=='off', phase=0, number, cleanup, sequence=0;
function uniform(){const sample=new Uint32Array(1);do{crypto.getRandomValues(sample)}while(sample[0]>=4294967200);return sample[0]%100+1;}
function labels(){
 const s=strings[lang];document.documentElement.lang=lang;
 $('language').textContent=lang==='ja'?'English':'日本語';
 $('audio').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+(sound?'<path d="M15 8q5 4 0 8m3-11q8 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg><span>'+s.snd+'</span>';
 $('audio').setAttribute('aria-pressed',sound);
 $('concept').textContent=s.concept;document.querySelector('.kicker').textContent=lang==='en'?'JAPANESE PAPER FORTUNES':'THE ART OF DRAWING LOTS';$('tradition').textContent=s.tradition;
 $('step').textContent=phase===5?'05 / 05':'0'+(phase+1)+' / 05';$('title').textContent=s.title[phase];$('hint').textContent=s.hint[phase];
 $('route').setAttribute('aria-label',s.route);$('route').innerHTML=s.title.slice(0,5).map((title,i)=>'<li aria-label="'+title+'" '+(i===Math.min(phase,4)?'aria-current="step"':i<phase?'class="done"':'')+'></li>').join('');
}
async function enter(p) {
 const token=++sequence;
 cleanup?.(); cleanup=null;scene.replaceChildren();phase=p; labels();
 if (p!==0) window.scrollTo(0,0);
 const opts={lang,number,sound:()=>sound,getSound:()=>sound,soundEnabled:()=>sound,onRestart:()=>enter(0)};
 if(p===0){number=uniform();cleanup=mountOffer(scene,{...opts,onComplete:()=>enter(1)});return}
 const [mount,extra]=p===1?[(await import('./barrel.js')).mountBarrel,{onPhase:()=>{phase=2;labels()},onComplete:()=>enter(3)}]:
 p===3?[(await import('./drawers.js')).mountDrawers,{onComplete:()=>enter(4)}]:
 p===4?[(await import('./paper.js')).mountPaper,{onTie:()=>enter(5)}]:[(await import('./tie.js')).mountTie,{}];
 if(token===sequence)cleanup=mount(scene,{...opts,lang,...extra});
}
$('language').onclick=()=>{lang=lang==='ja'?'en':'ja';remember('omikuji-lang',lang);const url=new URL(location.href);if(url.searchParams.has('lang')){url.searchParams.set('lang',lang);history.replaceState(null,'',url)}labels();cleanup?.setLanguage?.(lang)};
$('audio').onclick=()=>{sound=!sound;remember('omikuji-sound',sound?'on':'off');labels()};
enter(0);
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
