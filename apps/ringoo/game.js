{
// ---- ルール（0=A … 12=K の輪）----
// 近い側の間にある数字。13は奇数なので、違う二枚なら近い側は必ず一つに決まる
function arc(a,b){let s=a,n=(b-a+13)%13;if(n>6){s=b;n=13-n}const v=[];for(let k=1;k<n;k++)v.push((s+k)%13);return{s,n,v}}
const caught=(me,op)=>{if(me[0]===me[1])return[];const v=arc(...me).v;return op.filter(x=>v.includes(x))};
const pt=(a,b)=>caught(a,b).reduce((s,x)=>s+x+1,0); // 取った札の数字が点
const T=[];for(let i=0;i<28561;i++){const a=i/2197|0,b=(i/169|0)%13,c=(i/13|0)%13,d=i%13;T.push(pt([a,b],[c,d])-pt([c,d],[a,b]))}
const diff=(m,o)=>T[((m[0]*13+m[1])*13+o[0])*13+o[1]];
// ふつうの人の打ち方：三組ながめて、広いのを出す
function usual(h){let bi=0,bj=1,b=-1;for(let t=0;t<3;t++){const i=Math.random()*h.length|0;let j=Math.random()*(h.length-1)|0;if(j>=i)j++;const d=h[i]===h[j]?0:arc(h[i],h[j]).n;if(d>b){b=d;bi=i;bj=j}}
  const m=[h[bi],h[bj]];h.splice(Math.max(bi,bj),1);h.splice(Math.min(bi,bj),1);return m}
const less=(h,m)=>{h=[...h];for(const x of m)h.splice(h.indexOf(x),1);return h};
// 相手の手札は見ない。見えていない札を何通りも配ってみて、平均で一番勝てる組を選ぶ
function think(hand,seen,lead,tries){const c=Array(13).fill(4);for(const x of[...hand,...seen])c[x]--;const pool=c.flatMap((k,x)=>Array(k).fill(x)),op=new Map;
  hand.forEach((a,i)=>hand.slice(0,i).forEach(b=>op.set(Math.min(a,b)*13+Math.max(a,b),[a,b])));const v=[...op.values()],w=v.map(()=>0);
  for(let t=0;t<tries;t++){for(let i=0;i<hand.length;i++){const j=i+(Math.random()*(pool.length-i)|0);[pool[i],pool[j]]=[pool[j],pool[i]]}
    const plays=[],o=pool.slice(0,hand.length);while(o.length)plays.push(usual(o));
    v.forEach((m,k)=>{let s=lead+diff(m,plays[0]);const h=less(hand,m);for(let n=1;h.length;n++)s+=diff(usual(h),plays[n]);w[k]+=Math.sign(s)})}
  return v[w.indexOf(Math.max(...w))]}
// ---- 画面 ----
const $=i=>document.getElementById(i),NM=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'],WHO=['あなた','相手'],wait=ms=>new Promise(r=>setTimeout(r,ms));
const ang=n=>(n/13)*2*Math.PI-Math.PI/2,at=(n,r)=>[50+r*Math.cos(ang(n)),50+r*Math.sin(ang(n))];
// innerHTML に渡すのは、このファイルの中の決まった文字と数字だけ
function path(p,m,r){if(m[0]===m[1])return'';const a=arc(...m),[x,y]=at(a.s,r),[u,v]=at(a.s+a.n,r);return`<path d="M${x} ${y}A${r} ${r} 0 0 1 ${u} ${v}" fill="none" stroke="var(--c${p})" stroke-width="3.4" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/>`}
let hs=[[],[]],sc=[0,0],sel=[],seen=[],rd=0,busy=true,lv=8;
let ac=null;function snd(f,d=.12,v=.18,to=f,type='triangle'){try{ac??=new(window.AudioContext||window.webkitAudioContext);const t=ac.currentTime,o=ac.createOscillator(),k=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);k.gain.setValueAtTime(v,t);k.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(k).connect(ac.destination);o.start(t);o.stop(t+d)}catch{}}
const hand=[];for(let k=0;k<12;k++){const b=document.createElement('button');b.onclick=()=>{if(busy)return;const i=sel.indexOf(k);if(i>=0)sel.splice(i,1);else{if(sel.length>1)sel.shift();sel.push(k)}snd(420+k*20,.05,.1);draw()};$('hd').append(b);hand.push(b)}
const BASE='<circle cx="50" cy="50" r="33" fill="none" stroke="#17130c" stroke-opacity=".16" stroke-width="1"/>',mine=()=>sel.map(k=>hs[0][k]);
NM.forEach((t,n)=>{const[x,y]=at(n,45),e=document.createElement('div');e.className='n';e.textContent=t;e.style.left=x+'%';e.style.top=y+'%';$('nm').append(e)});
function draw(){
  $('sc').innerHTML=sc.map((s,p)=>`<div class="p${p}">${WHO[p]}<b id="s${p}">${s}点</b></div>`).join('');
  hand.forEach((b,k)=>{const n=hs[0][k];b.style.visibility=n===undefined?'hidden':'';b.textContent=n===undefined?'':NM[n];b.disabled=busy;b.classList.toggle('on',sel.includes(k));b.setAttribute('aria-pressed',sel.includes(k))});
  $('go').disabled=busy||sel.length<2;$('om').disabled=busy;
  if(!busy){$('sv').innerHTML=BASE+(sel.length===2?path(0,mine(),33):'');$('ms').textContent=`${rd+1} / 6回め`}}
function start(){const d=[...Array(52).keys()];for(let i=51;i>0;i--){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}
  hs=[0,1].map(p=>d.slice(p*12,p*12+12).map(c=>c%13).sort((a,b)=>a-b));sc=[0,0];sel=[];seen=[];rd=0;busy=false;$('ov').hidden=true;$('cs').textContent='';draw()}
async function go(){if(busy||sel.length<2)return;busy=true;const m0=mine();draw();$('sv').innerHTML=BASE;$('ms').textContent='せーの！';await wait(30);
  const ms=[m0,think(hs[1],seen,sc[1]-sc[0],lv)],R=[33,21],cs=[];
  ms.forEach((m,p)=>m.forEach((n,k)=>{const e=document.createElement('div'),[x,y]=at(n,R[p]+(k&&m[0]===m[1]?-6:0));e.className='c in'+(p?' bk':'');e.textContent=NM[n];e.style.cssText=`left:${x}%;top:${y}%;border-color:var(--c${p})`+(p?`;background:var(--c${p})`:'');$('cs').append(e);cs.push({e,p,n})}));
  await wait(450);cs.forEach(c=>{c.e.classList.remove('bk');c.e.style.background='#fff'});snd(700,.06);$('ms').textContent='';await wait(420);
  const got=[0,0],taken=[];
  for(const p of[0,1]){const t=document.createElementNS($('sv').namespaceURI,'g');t.innerHTML=path(p,ms[p],R[p]);$('sv').append(t);t.firstElementChild?.animate?.([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:320});snd(260+p*70,.3,.12,520+p*90);await wait(340);
    for(const c of cs.filter(c=>c.p!==p&&caught(ms[p],[c.n]).length)){got[p]+=c.n+1;taken.push([c,p]);c.e.classList.remove('in');c.e.classList.add('hit');snd(500+c.n*45,.12,.2,300+c.n*20,'square');await wait(320)}
    await wait(150)}
  for(const[c,p]of taken){c.e.classList.remove('hit');const a=c.e.getBoundingClientRect(),b=$('s'+p).getBoundingClientRect();c.e.style.zIndex=9;c.e.style.transform=`translate(${b.x-a.x}px,${b.y-a.y}px) scale(.5)`}
  $('ms').textContent=got[0]||got[1]?got.map((x,p)=>x?`${WHO[p]} +${x}`:'').filter(Boolean).join('\n'):'どちらも\n取れず';
  if(got[0])try{navigator.vibrate?.(30)}catch{}
  await wait(480);sc=sc.map((s,p)=>s+got[p]);hs=hs.map((h,p)=>less(h,ms[p]));seen.push(...ms[0],...ms[1]);sel=[];rd++;draw();await wait(taken.length?900:600);$('cs').textContent='';
  if(rd===6){$('tt').textContent=sc[0]===sc[1]?'引き分け':sc[0]>sc[1]?'あなたの勝ち！':'相手の勝ち';$('ex').setAttribute('hidden','');$('tx').className='r';$('tx').textContent=`あなた ${sc[0]}点　相手 ${sc[1]}点`;$('ov').hidden=false;if(sc[0]>sc[1])[523,659,784,1046].forEach((f,i)=>setTimeout(()=>snd(f,.2),i*110));return}
  busy=false;draw()}
$('go').onclick=go;$('om').onclick=()=>{if(busy)return;const n=hs[0].length,i=Math.random()*n|0;sel=[i,(i+1+(Math.random()*(n-1)|0))%n];go()};document.querySelectorAll('.rw button').forEach(b=>b.onclick=()=>{lv=+b.dataset.t;WHO[1]=b.textContent;start()});
$('ex').innerHTML='<circle cx="50" cy="50" r="38" fill="none" stroke="#17130c" stroke-opacity=".2" stroke-width="1.5"/>'+path(0,[12,4],38)+[[12,0],[0,1],[4,0]].map(([n,p])=>{const[x,y]=at(n,38);return`<rect x="${x-7.5}" y="${y-10}" width="15" height="20" rx="2.5" fill="#fff" stroke="var(--c${p})" stroke-width="2.4"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="11">${NM[n]}</text>`}).join('');
draw();
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
