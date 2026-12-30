{
const N=9,V=11,GOAL=3,LEN=5,D=[[0,1],[1,0],[1,1],[1,-1]],$=i=>document.getElementById(i),KEY='gomoku-gaeshi';
const md=x=>(x%N+N)%N,ix=(r,c)=>md(r)*N+md(c); // 座標はすべて一周してつながる
// 置いた結果を返す（連鎖はしない。一周して自分自身に戻る列は挟んだことにしない）
function put(b,i,p){
  const n=b.slice(),r=i/N|0,c=i%N,f=new Set;n[i]=p;
  for(const[y,x]of D)for(const s of[1,-1]){const g=k=>ix(r+y*s*k,c+x*s*k);let k=1;while(k<N&&b[g(k)]===3-p)k++;
    if(k>1&&k<N&&b[g(k)]===p)for(let j=1;j<k;j++)f.add(g(j))}
  f.forEach(j=>n[j]=p);return{b:n,f};
}
function lines(b,p){const w=new Set;w.n=0;
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){if(b[r*N+c]!==p)continue;
    for(const[y,x]of D){let k=1;while(k<N&&b[ix(r+y*k,c+x*k)]===p)k++;
      if(k<N?b[ix(r-y,c-x)]===p:(y?r:c)>0)continue; // 列の先頭だけ数える。一周した列は一本
      if(k>=LEN){w.n++;for(let j=0;j<k;j++)w.add(ix(r+y*j,c+x*j))}}}
  return w}
let mv=[],sc=[0,0,0],ox=0,oy=0;
function replay(){let b=Array(N*N).fill(0),f=new Set;mv.forEach((m,i)=>({b,f}=put(b,m,i%2+1)));
  const p=mv.length?2-mv.length%2:0,k=lines(b,1),w=lines(b,2);let res=-1;
  if(p&&(p===1?k:w).n>=GOAL)res=p;else if(mv.length===N*N)res=k.n===w.n?0:k.n>w.n?1:2;
  return{b,f,res,n:[k.n,w.n],w:res>0?(res===1?k:w):new Set([...k,...w])}}
const bd=$('bd'),vw=$('vw'),cells=[];
const pos=j=>ix((j/V|0)-1+oy,j%V-1+ox);
for(let j=0;j<V*V;j++){const e=document.createElement('button'),r=j/V|0,c=j%V;e.append(document.createElement('i'));
  if(!r||!c||r===V-1||c===V-1){e.tabIndex=-1;e.setAttribute('aria-hidden','true')}
  e.onclick=()=>{if(!moved)play(pos(j))};
  e.onkeydown=v=>{const d={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[v.key];if(!d)return;v.preventDefault();
    let y=r+d[0],x=c+d[1];if(y<1||y>N||x<1||x>N){oy=md(oy+d[0]);ox=md(ox+d[1]);y=r;x=c;draw()}cells[y*V+x].focus()};
  bd.append(e);cells.push(e)}
// 相手: 0 ふたり / 1〜3 コンピュータの強さ。me は自分の色。mix は途中で相手や色を変えた対局（記録しない）
let opp=0,me=1,mix=false,cp={1:[0,0,0],2:[0,0,0],3:[0,0,0]},stop=null,G=replay();
const LV={1:[40,600],2:[600,1500],3:[12000,3000]},NM=['','黒','白'];
const turn=()=>mv.length%2+1,cpu=()=>opp>0&&G.res<0&&turn()!==me;
function save(){try{localStorage.setItem(KEY,JSON.stringify({mv,sc,opp,me,mix,cp}))}catch{}}
// 記録: ふたり=[引き分け,黒,白] コンピュータ=[引き分け,自分,相手]
function tally(d){if(mix||G.res<0)return;const a=opp?cp[opp]:sc,i=!opp||!G.res?G.res:G.res===me?1:2;a[i]=Math.max(0,a[i]+d)}
function draw(anim){const last=mv[mv.length-1],t=turn(),g=G,busy=cpu();
  cells.forEach((e,j)=>{const i=pos(j),v=g.b[i];
    e.firstChild.className=(v?v===1?'k':'w':'')+(i===last?' last':'')+(g.w.has(i)?' win':'')+(anim&&i===last?' new':'')+(anim&&g.f.has(i)?' flip':'');
    e.setAttribute('aria-label',`${(i/N|0)+1}行${i%N+1}列 ${NM[v]||'空き'}`)});
  bd.classList.toggle('end',g.res>0);
  $('st').textContent=g.res===0?'引き分け':g.res>0?(!opp?NM[g.res]+'の勝ち':g.res===me?'あなたの勝ち':'相手の勝ち'):!opp?NM[t]+'の番':busy?'考え中…':'あなたの番';
  $('tn').className=(g.res>0?g.res:t)===1?'k':'w';$('tn').hidden=g.res===0;
  $('l1').textContent=`黒 ${g.n[0]}本`;$('l2').textContent=`白 ${g.n[1]}本`;
  $('un').disabled=!mv.length||(opp>0&&me===2&&mv.length===1);$('nw').textContent=g.res>=0?'もう一局':'最初から';
  for(let i=0;i<4;i++)$('o'+i).setAttribute('aria-pressed',i===opp);
  $('co').hidden=!opp;for(const i of[1,2])$('c'+i).setAttribute('aria-pressed',i===me);
  const r=opp?cp[opp]:sc;r.forEach((v,i)=>$('s'+i).textContent=v);
  $('n1').textContent=opp?'あなたの勝ち':'黒（先手）の勝ち';$('n2').textContent=opp?'相手の勝ち':'白（後手）の勝ち';
  $('rn').textContent=['ふたり','よわい','ふつう','つよい'][opp]}
function go(){stop?.();stop=null;if(cpu())stop=GomokuAI.think(mv,...LV[opp],i=>{stop=null;put1(i)})}
function upd(anim){G=replay();draw(anim);go()}
function put1(i){mv.push(i);G=replay();tally(1);save();draw(true);go()}
function play(i){if(G.res>=0||G.b[i]||cpu())return;put1(i)}
$('un').onclick=()=>{tally(-1);mv.pop();if(opp)while(mv.length&&turn()!==me)mv.pop();save();upd()};
$('nw').onclick=()=>{mv=[];mix=false;save();upd()};
$('rs').onclick=()=>{if(opp)cp[opp]=[0,0,0];else sc=[0,0,0];save();draw()};
const alter=f=>{if(G.res>=0){mv=[];mix=false}else mix=mv.length>0;f();save();upd()};
for(let i=0;i<4;i++)$('o'+i).onclick=()=>{if(i!==opp)alter(()=>opp=i)};
for(const i of[1,2])$('c'+i).onclick=()=>{if(i!==me)alter(()=>me=i)};
// ドラッグ：一マス動くごとに中身を入れ替え、残りだけを平行移動する
let moved=false,dr=null;
vw.onpointerdown=e=>{if(dr||e.button)return;moved=false;dr={id:e.pointerId,x:e.clientX,y:e.clientY,ox,oy};bd.classList.remove('sn')};
vw.onpointermove=e=>{if(!dr||e.pointerId!==dr.id)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;
  if(!moved){if(Math.hypot(dx,dy)<9)return;moved=true;try{vw.setPointerCapture(e.pointerId)}catch{}}
  const s=vw.clientWidth/10,cx=Math.round(dx/s),cy=Math.round(dy/s),nx=md(dr.ox-cx),ny=md(dr.oy-cy);
  if(nx!==ox||ny!==oy){ox=nx;oy=ny;draw()}
  bd.style.transform=`translate(${dx-cx*s}px,${dy-cy*s}px)`};
const up=e=>{if(!dr||e.pointerId!==dr.id)return;dr=null;if(moved){bd.classList.add('sn');bd.style.transform='';setTimeout(()=>moved=false,0)}};
vw.onpointerup=up;vw.onpointercancel=up;
try{const d=JSON.parse(localStorage.getItem(KEY));
  if(Array.isArray(d?.mv)&&Array.isArray(d.sc)&&d.mv.every((m,i)=>Number.isInteger(m)&&m>=0&&m<N*N&&d.mv.indexOf(m)===i)&&d.sc.length===3){mv=d.mv;sc=d.sc.map(v=>v|0);
    if([1,2,3].includes(d.opp))opp=d.opp;if(d.me===2)me=2;mix=!!d.mix;for(const k in cp)if(d.cp?.[k]?.length===3)cp[k]=d.cp[k].map(v=>v|0)}}catch{}
upd();
navigator.serviceWorker?.register('./sw.js').catch(()=>{});
}
