{
// ---- キャラ: 1文字 = ブロック1個。形を直すときはここだけ変える ----
const PAL={Y:'#f2b91c',K:'#1d0f10',G:'#7cb52c',L:'#6fa032',R:'#db1129',W:'#eeeaf4',B:'#1430b4',N:'#6a2420',O:'#f46a0a',T:'#0c5a58'};
const n=(s,k)=>Array(k).fill(s);
const ART={
yellow:['....YYYY....','...YYYYYY...','.YYYYYYYYYY.','.YYYKYYKYYY.','YYYYKYYKYYYY','YYYYYYYYYYYY','YKKKKKKKKKKY','YYYYYYYYYYYY','YYYYYYYYYYYY','K.YYYYYYYY.K','...YYYYYY...','...YY..YY...','...YY..YY...','...KK..KK...'],
green:['GGG..GGG','..GGGG..','..KGGK..','..GGGG..','..GGGG..','..G..G..'],
orange:['...OW....WO...','.OOOOOOOOOOOO.','...OOOOOOOO...','OOOO......OOOO'],
brown:['..W....W..','..WN..NW..','...NNNN...','...NNNN...','NNNNNNNNNN','.NNNNNNNN.'],
red:['.R..R.','.R..R.','RR..RR','RWRRWR','RRRRRR','RRRRRR','.RRRR.','.RRRR.','.R..R.'],
horn:['...R..R...','...R..R...',...n('...BBBB...',4),'.BBBBBBBB.','.BBBBBBBB.','..BBBBBB..','BBB....BBB','BBB....BBB'],
tee:['TTTTTTTT','WWWWWWWW','TTTWWTTT','TTTWWTTT','TTWWWWTT','TTTTTTTT',...n('...TT...',6),'.TTTTTT.','TTT..TTT'],
robot:['.RRRR.','..RR..','.RRRR.','.K..K.','.RRRR.','..RR..','.RRRR.','RRRRRR','R.RR.R','R.RR.R','.RRRR.',...n('.R..R.',3),'RR..RR'],
white:[...n('.WWWWWW.',2),'.LLWWLL.',...n('.WWWWWW.',2),...n('.WWLLWW.',4),...n('.WWWWWW.',2),'WWWWWWWW','LWWWWWWL',...n('.W....W.',2),'.L....L.'],
tall:['..BB..','.BBBB.','.WBBW.','.BBBB.',...n('..BB..',5),'.BBBB.','BBBBBB',...n('B.BB.B',6),'W.BB.W',...n('..BB..',5),'.BBBB.']};
const CH={};
for(const k in ART){const a=ART[k],w=a[0].length,h=a.length;CH[k]={a,w,h,p:[...Array(w)].map((_,x)=>{const i=a.findIndex(r=>r[x]!=='.');return i<0?0:h-i})}}
// ---- 面: g=[幅,高さ]の並び(-99は穴) s=上の板 f=[だれ,x,y] ----
const LV=[
{g:[[42,0],[16,12]],p:6,f:[['green',17,0]],m:'ランプまで行きたい。仲間の前で「もつ」、行きたい所で「おく」'},
{g:[[28,0],[12,-99],[26,0]],s:[[28,12,18,4]],p:5,f:[['orange',10,0]],m:'頭がつかえて、とび越せない'},
{g:[[16,6],[36,0],[16,12]],p:24,f:[['green',2,6]],m:'仲間は、うしろの棚の上にいる'},
{g:[[30,0],[18,-99],[26,0]],p:6,f:[['orange',11,0]],m:'橋が、向こうまで届かない'},
{g:[[54,0],[16,17]],p:14,f:[['tee',1,0],['horn',21,0],['green',33,0]],m:'高い。だれを、どの順に置く?'},
{g:[[50,0],[16,15]],p:8,f:[['red',17,0],['brown',28,0]],m:'耳の上にも、乗れる'},
{g:[[16,12],[36,0],[18,28]],p:25,f:[['tall',5,12],['green',34,0]],m:'長いやつは、ジャンプを押し続けると登れる'},
{g:[[50,0],[16,16]],p:8,f:[['brown',17,0],['orange',30,0]],m:'仲間の上にも、仲間を置ける'},
{g:[[18,6],[30,0],[9,-99],[18,28]],p:26,f:[['tall',6,6]],m:'てっぺんから、とぶ'},
{g:[[36,0],[30,-20],[24,2]],p:6,f:[['tall',18,0]],m:'深い。長いやつの出番'},
{g:[[34,0],[12,-99],[14,0],[16,12]],s:[[34,12,18,4]],p:5,f:[['green',10,0],['orange',19,0]],m:'渡ったら、戻ってもいい'},
{g:[[28,0],[12,-99],[24,0],[12,-99],[22,0]],s:[[28,12,18,4],[64,12,18,4]],p:5,f:[['orange',11,0]],m:'穴はふたつ、橋はひとつ'},
{g:[[16,12],[56,0],[20,20]],s:[[50,14,12,2]],p:32,f:[['horn',3,12],['brown',38,0]],m:'空中の棚を使う'},
{g:[[50,0],[14,12],[30,0],[16,12]],p:6,f:[['green',12,0],['brown',22,0]],m:'壁の向こうに、また壁'},
{g:[[42,0],[34,-14],[24,5]],p:6,f:[['brown',14,0],['horn',27,0]],m:'仲間を落として、自分も降りる'},
{g:[[46,0],[14,-99],[20,16]],p:6,f:[['green',13,0],['orange',24,0]],m:'橋の先に、段を足す'},
{g:[[70,0],[18,20]],p:26,f:[['tee',4,0],['horn',33,0],['green',46,0]],m:'並べるか、重ねるか'},
{g:[[38,0],[12,-99],[26,0],[12,-99],[14,0],[16,12]],s:[[38,12,18,4],[76,12,18,4]],p:5,f:[['green',11,0],['orange',21,0]],m:'橋はひとつ。段も向こうでいる'},
{g:[[16,12],[76,0],[18,26]],p:24,f:[['white',4,12],['robot',34,0],['green',42,0],['horn',52,0],['orange',74,0]],m:'重ねて、もっと高く'},
{g:[[104,0],[24,22]],p:39,f:[['tee',1,0],['robot',10,0],['white',17,0],['brown',25,0],['horn',46,0],['green',59,0],['red',69,0],['orange',77,0],['tall',109,22]],m:'全員いる。いちばん上へ'}];
const HW=3.5,H=13.6,G=164,JV=49.4,SP=11.5;
const v3=window.deskView?.(document.getElementById('c'),CH,PAL)||null; // 3Dの絵。使えない端末では下の2Dの絵
let lv=0,W=0,gr=[],sl=[],fs=[],p,held=null,won=0,lit=0,time=0,note='',noteT=0,sound=true,done={};
const $=i=>document.getElementById(i),key={L:0,R:0,J:0};
let jp=0,ap=0;
function load(i){lv=i;const l=LV[i];gr=[];l.g.forEach(([w,h])=>{for(let k=0;k<w;k++)gr.push(h)});W=gr.length;sl=l.s||[];
 fs=l.f.map(([k,x,y])=>({k,...CH[k],x,y,vy:0,hx:x,hy:y,dx:x,dy:y}));p={x:l.p,y:0,vy:0,dir:1,g:1,dy:0,climb:0,walk:0};held=null;won=0;note='';noteT=0;
 $('next').hidden=true;$('msg').textContent=l.m;tabs();v3?.load(l,gr,sl,fs);cx=null}
function tabs(){$('pick').textContent=`${lv+1} / ${LV.length}`}
function menu(open){$('menu').hidden=!open;if(!open)return;$('grid').replaceChildren(...LV.map((_,i)=>{const b=document.createElement('button');b.textContent=i+1;b.setAttribute('aria-label',`${i+1}面${done[i]?' 済み':''}`);if(done[i])b.className='ok';if(i===lv)b.setAttribute('aria-current','true');b.onclick=()=>{load(i);menu(false);$('pick').focus()};return b}));$('grid').children[lv].focus()}
// 縦に見た「中身のある区間」 [下,上,通り抜け]
function iv(x0,x1,skip){const o=[];for(let c=Math.floor(x0+1e-6);c<x1-1e-6;c++){if(c<0||c>=W)continue;o.push([-999,gr[c],0,c]);
 for(const[x,w,y,h]of sl)if(c>=x&&c<x+w)o.push([y,y+h,0,c]);
 for(const f of fs)if(f!==held&&f!==skip&&c>=f.x&&c<f.x+f.w)o.push([f.y,f.y+f.p[c-f.x],f.k==='tall'?1:0,c,f])}return o}
const stuck=(x,y,st)=>iv(x-HW,x+HW).some(([b,t,o])=>!o&&b<y+H-.01&&t>y+st+.01);
function settle(f){ // 1マス落とす。止まったら真
 const v=iv(f.x,f.x+f.w,f).filter(i=>i[1]<=f.y+.01),fl=Math.max(...v.map(i=>i[1]));
 if(f.y>fl+.001){f.y=Math.max(fl,f.y-f.d);if(f.y>fl)return false}
 const s=v.filter(i=>i[1]>=fl-.01).map(i=>i[3]),c=f.x+f.w/2,d=Math.min(...s)>c?1:Math.max(...s)+1<c?-1:0; // 重心が外れたら支えの無い側へ
 if(d){const nx=f.x-d;if(nx>=0&&nx+f.w<=W&&!iv(nx,nx+f.w,f).some(i=>!i[2]&&i[0]<f.y+f.h&&i[1]>f.y+.01)){f.x=nx;return false}}
 return true}
function spot(){const f=held,x=p.dir>0?Math.ceil(p.x+HW):Math.floor(p.x-HW)-f.w,y=p.y+14;
 if(x<0||x+f.w>W||iv(x,x+f.w).some(i=>!i[2]&&i[0]<y+f.h&&i[1]>y+.01))return null;return{x,y}}
function ghost(){const s=spot();if(!s)return null;const t={...held,...s,d:99};for(let i=0;i<60&&t.y>-40;i++)if(settle(t))break;return t}
const under=()=>{const v=iv(p.x-HW,p.x+HW).filter(i=>Math.abs(i[1]-p.y)<.05);return v.length&&v.every(i=>i[4])?v[0][4]:null};
function target(){let b=null,bd=9;for(const f of fs){const a=p.dir>0?[p.x,p.x+HW+2.6]:[p.x-HW-2.6,p.x];
 if(f.x<a[1]&&f.x+f.w>a[0]&&f.y<p.y+12&&f.y+f.h>p.y+.5){const d=Math.abs(p.dir>0?f.x-p.x:p.x-f.x-f.w);if(!b||d<bd)b=f,bd=d}}return b||under()}
const loaded=f=>fs.some(g=>g!==f&&g!==held&&g.y>f.y&&g.p.some((_,i)=>{const c=g.x+i-f.x;return c>=0&&c<f.w&&Math.abs(f.y+f.p[c]-g.y)<.1}));
function say(s){note=s;noteT=1.6;$('msg').textContent=s}
function act(){if(!p.g)return;
 if(held){const s=spot();if(!s){say('ここには置けない');beep(110,.12);return}Object.assign(held,s,{vy:0});held=null;beep(330,.06)}
 else{const f=target();if(!f)return;if(loaded(f)){say('上にだれか乗っている');beep(110,.12);return}held=f;beep(520,.06)}}
function tick(dt){time+=dt;if(noteT>0&&(noteT-=dt)<=0&&!won)$('msg').textContent=LV[lv].m;
 if(ap){ap=0;if(!won)act()}
 for(const f of fs){if(f===held)continue;f.vy+=G*.7*dt;f.d=f.vy*dt;const y=f.y;if(settle(f)){if(f.vy>14&&y!==f.y)beep(180,.05);f.vy=0}
  if(f.y<-30){f.x=f.hx;f.y=f.hy+30;f.vy=0;f.dx=f.x;f.dy=f.y}}
 const m=won?0:key.R-key.L;if(m){p.dir=m;p.walk+=dt*9}else p.walk=0;
 const st=p.g?2.1:.3,nx=Math.min(W-6,Math.max(6,p.x+m*SP*dt));
 if(!stuck(nx,p.y,st)||stuck(p.x,p.y,st))p.x=nx;
 // 長い青を登る
 const t=fs.find(f=>f.k==='tall'&&f!==held&&Math.abs(f.x+3-p.x)<3.2&&p.y<f.y+f.h-.05&&p.y+H>f.y);
 if(t&&key.J&&!won&&!stuck(p.x,p.y+.4,0)){p.climb=1;p.g=0;p.vy=0;p.y=Math.min(t.y+t.h,p.y+15*dt);jp=0;if(p.y>=t.y+t.h){p.g=1;p.climb=0}}
 else{if(!t)p.climb=0;
  if(jp&&p.g&&!won){p.vy=JV;p.g=0;beep(420,.07)}jp=0;
  p.vy=p.climb?-7:p.vy-G*dt;if(p.vy<-60)p.vy=-60;
  const v=iv(p.x-HW,p.x+HW),fl=Math.max(...v.filter(i=>i[1]<=p.y+(p.g?2.1:.3)+.001&&(!i[2]||i[1]<=p.y+.31)).map(i=>i[1]));
  let ny=p.y+p.vy*dt;
  if(p.vy>0){for(const i of v)if(!i[2]&&i[0]>=p.y+H-.05&&ny+H>i[0]){ny=i[0]-H;p.vy=-2}p.y=ny}
  else if(ny<=fl||(p.g&&fl>=p.y-2.1)){p.y=fl;p.vy=0;p.g=1;p.climb=0}else{p.y=ny;p.g=0}}
 if(p.y<-24){const h=held;held=null;if(h)Object.assign(h,{x:h.hx,y:h.hy+20,vy:0});Object.assign(p,{x:LV[lv].p,y:0,dy:0,vy:0,g:1})}
 p.dy+=(p.y-p.dy)*Math.min(1,dt*(p.g?22:60));
 for(const f of fs){const X=f===held?p.x-f.w/2:f.x,Y=f===held?p.dy+14:f.y,k=Math.min(1,dt*(f===held?26:40));f.dx+=(X-f.dx)*k;f.dy+=(Y-f.dy)*k;if(f===held&&Math.abs(X-f.dx)<1.5)f.dx=X}
 if(!won&&p.g&&p.x>W-13&&p.y>=gr[W-1]){won=1;done[lv]=1;$('msg').textContent=lv===LV.length-1?'全員のおかげで、ついた。':'ついた。';$('next').textContent=lv===LV.length-1?'さいしょから':'つぎへ';$('next').hidden=false;[392,494,587,784].forEach((f,i)=>setTimeout(()=>beep(f,.16),i*110));
  try{localStorage.setItem('on-the-desk:level',Math.min(LV.length-1,lv+1));localStorage.setItem('on-the-desk:done',Object.keys(done).join())}catch(e){}}
 lit+=((won?1:0)-lit)*Math.min(1,dt*5);if(won)won+=dt}
// ---- 音 ----
let ac;function beep(f,d){if(!sound||!ac)return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}}
// ---- 絵 ----
const cv=$('c');let vw=0,vh=0,u=8,q=10,cx=null,cy=0,spr={},wall,dpr=1;
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const x=v3?null:cv.getContext('2d');let foot=0,head=0,drawn=0;
function size(){foot=document.querySelector('footer').offsetHeight;head=document.querySelector('header').offsetHeight;dpr=Math.min(3,devicePixelRatio||1);vw=cv.clientWidth;vh=cv.clientHeight;if(!vw||!vh)return;if(v3)v3.size(vw,vh);else{cv.width=vw*dpr;cv.height=vh*dpr}
 u=Math.max(5,Math.min(vw/42,(vh-foot-head)/42/1.2,17));u=Math.round(u*dpr)/dpr;q=Math.round(u*1.2*dpr)/dpr;cx=null;if(v3)return;
 for(const k in CH){const c=CH[k],e=document.createElement('canvas'),m=q*.3;e.width=Math.ceil(c.w*u*dpr);e.height=Math.ceil((c.h*q+m)*dpr);const g=e.getContext('2d');g.scale(dpr,dpr);
  c.a.forEach((r,j)=>[...r].forEach((ch,i)=>{if(ch==='.')return;const X=i*u,Y=j*q+m,col=PAL[ch];
   if(!j||c.a[j-1][i]==='.'){g.fillStyle=mix(col,'#ffffff',.22);g.fillRect(X+u*.2,Y-m*.85,u*.6,m)}
   g.fillStyle=col;g.fillRect(X,Y,u+.3,q+.3);g.fillStyle=mix(col,'#ffffff',.16);g.fillRect(X,Y,u+.3,q*.12);g.fillStyle=mix(col,'#000000',.26);g.fillRect(X,Y+q*.9,u+.3,q*.12);
   if((i+j)%2&&r[i+1]===ch){g.fillRect(X+u-.5,Y,.7,q)}}));spr[k]=e}
 wall=document.createElement('canvas');wall.width=64;wall.height=64;const g=wall.getContext('2d');for(let i=0;i<64;i+=2){for(let j=0;j<64;j+=8){g.fillStyle=`rgba(255,255,255,${((i*7+j*13)%11)/110})`;g.fillRect(i,j,1,8)}}}
const PX=X=>X*u-cx,PY=Y=>vh-(Y*q-cy);
function put(k,X,Y,o={}){const c=CH[k],s=spr[k],w=c.w*u,h=s.height/dpr;x.save();x.translate(PX(X)+w/2,PY(Y));if(o.flip)x.scale(1,-1);if(o.rot)x.rotate(o.rot);if(o.a)x.globalAlpha=o.a;x.drawImage(s,-w/2,-h,w,h);x.restore()}
function lamp(X,Y){const a=PX(X),b=PY(Y),on=lit;x.fillStyle='#24120f';x.fillRect(a-u*2.6,b-q*.7,u*5.2,q*.7);x.fillRect(a-u*.3,b-q*8,u*.6,q*8);
 for(let i=0;i<8;i++){const w=u*(2.4+i*.42),y=b-q*13.6+i*q*.75;x.fillStyle=mix(i%3===1?'#8e3b4e':i%2?'#57505c':'#756a72',i%3===1?'#ff8f7a':'#ffe2a0',on*.85);x.fillRect(a-w,y,w*2,q*.8);x.fillStyle='rgba(20,8,14,.28)';for(let k=-w+(i%2)*u*.4;k<w;k+=u*.8)x.fillRect(a+k,y,u*.16,q*.8)}}
function draw(){if(!vw||!u)return;
 const base=foot+q*(5.5-Math.min(0,...gr.filter(h=>h>-50))),tx=W*u<vw?(W*u-vw)/2:Math.max(0,Math.min(W*u-vw,p.x*u-vw*(p.dir>0?.42:.58))),ty=Math.max(-base,(p.dy+(held?Math.min(held.h,8):0)+22)*q-vh+head);
 if(cx===null){cx=tx;cy=ty}else{cx+=(tx-cx)*.09;cy+=(ty-cy)*.12}
 if(v3){const n=performance.now(),d=Math.min(.1,(n-drawn)/1000);drawn=n;const g=held&&!won&&p.g?ghost():null;v3.draw({p,held,won,lit,time,ghost:g&&g.y>-20?g:null,target:!held&&!won&&p.g?target():null},{u,cx,cy},d);$('A').textContent=held?'おく':'もつ';return}
 x.setTransform(dpr,0,0,dpr,0,0);
 x.fillStyle=mix('#463f6b','#d8cfee',lit);x.fillRect(0,0,vw,vh);x.save();x.translate(-(cx*.5%64)-64,0);x.fillStyle=x.createPattern(wall,'repeat');x.fillRect(0,0,vw+192,vh);x.restore();
 const lx=W-5,ly=gr[W-1],gx=PX(lx),gy=PY(ly+10),R=u*(16+lit*50),gd=x.createRadialGradient(gx,gy,0,gx,gy,R);gd.addColorStop(0,`rgba(255,214,130,${.22+lit*.7})`);gd.addColorStop(1,'rgba(255,214,130,0)');x.fillStyle=gd;x.fillRect(0,0,vw,vh);
 // 机
 let s=0;for(let i=1;i<=W;i++)if(i===W||gr[i]!==gr[s]){const h=gr[s];if(h>-50){const a=s?PX(s):Math.min(0,PX(0)),b=i===W?Math.max(vw,PX(W)):PX(i),y=PY(h);const g=x.createLinearGradient(0,y,0,y+q*16);g.addColorStop(0,'#6d3023');g.addColorStop(.07,'#4a1c15');g.addColorStop(1,'#260d0a');x.fillStyle=g;x.fillRect(a,y,b-a,vh-y+q*40);x.fillStyle='#a65b42';x.fillRect(a,y,b-a,q*.25);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(a,y+q*4.5,b-a,q*.2)}s=i}
 for(const[a,w,y,h]of sl){x.fillStyle='#4a1c15';x.fillRect(PX(a),PY(y+h),w*u,h*q);x.fillStyle='#a65b42';x.fillRect(PX(a),PY(y+h),w*u,q*.25);x.fillStyle='#24120f';x.fillRect(PX(a+2),0,u*.4,PY(y+h));x.fillRect(PX(a+w-2.4),0,u*.4,PY(y+h))}
 lamp(lx,ly);
 for(const f of fs)if(f!==held&&gr[f.x]===f.y&&gr[f.x+f.w-1]===f.y){x.save();x.beginPath();x.rect(0,PY(f.y)+q*.25,vw,q*4.2);x.clip();put(f.k,f.dx,f.dy,{flip:1,a:.16});x.restore()}
 const tg=!held&&!won&&p.g?target():null;
 if(held&&!won&&p.g){const t=ghost();if(t&&t.y>-20){put(t.k,t.x,t.y,{a:.34})}}
 const hop=i=>won?Math.abs(Math.sin(won*7+i))*1.6:0;
 fs.forEach((f,i)=>{if(f!==held)put(f.k,f.dx,f.dy+hop(i),{rot:f===tg?Math.sin(time*9)*.018:0})});
 if(tg){const a=PX(tg.dx+tg.w/2),b=PY(tg.dy+tg.h+1.6)+Math.sin(time*6)*3;x.fillStyle='#fff';x.beginPath();x.moveTo(a-9,b-11);x.lineTo(a+9,b-11);x.lineTo(a,b);x.fill()}
 const w=p.walk?Math.sin(p.walk*1.6)*.045:0;
 put('yellow',p.x-6,p.dy+hop(3)*.8+(p.walk&&p.g?Math.abs(w)*6:0),{rot:w});
 if(held)put(held.k,held.dx,held.dy+hop(3)*.8,{rot:w*.8});
 $('A').textContent=held?'おく':'もつ'}
// ---- 操作 ----
const press=(k,d)=>{if(!ac&&d)try{ac=new(window.AudioContext||webkitAudioContext)()}catch(e){}
 if(ac&&ac.state==='suspended')ac.resume();
 if(k==='A'){if(d)ap=1}else{if(k==='J'&&d&&!key.J)jp=1;key[k]=d}$(k).classList.toggle('on',!!d)};
for(const k of['L','R','J','A']){const b=$(k);b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}press(k,1)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>press(k,0);b.oncontextmenu=e=>e.preventDefault()}
const KM={ArrowLeft:'L',a:'L',ArrowRight:'R',d:'R',ArrowUp:'J',w:'J',' ':'J',ArrowDown:'A',s:'A',x:'A',Enter:'A'};
addEventListener('keydown',e=>{if(!$('menu').hidden){if(e.key==='Escape')menu(false);return}const k=KM[e.key];if(!k||(/ |Enter/.test(e.key)&&e.target.tagName==='BUTTON'))return;e.preventDefault();if(!e.repeat)press(k,1)});
addEventListener('keyup',e=>{const k=KM[e.key];if(k)press(k,0)});
addEventListener('blur',()=>['L','R','J','A'].forEach(k=>press(k,0)));
$('pick').onclick=()=>menu($('menu').hidden);$('close').onclick=()=>{menu(false);$('pick').focus()};
$('re').onclick=()=>load(lv);$('next').onclick=()=>load((lv+1)%LV.length);
$('snd').onclick=()=>{sound=!sound;$('snd').textContent=sound?'音あり':'音なし';$('snd').setAttribute('aria-pressed',sound)};
let last=0,acc=0,paused=false;function loop(t){if(!paused){acc+=Math.min(.1,(t-last)/1000||0);last=t;while(acc>=1/120){tick(1/120);acc-=1/120}draw()}requestAnimationFrame(loop)}
const start=()=>{let i=0;try{i=+localStorage.getItem('on-the-desk:level')||0}catch(e){i=0}
 try{(localStorage.getItem('on-the-desk:done')||'').split(',').forEach(k=>{if(k!==''&&LV[k])done[k]=1})}catch(e){}
 size();load(LV[i]?i:0);new ResizeObserver(size).observe(cv);requestAnimationFrame(loop)};
start();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
