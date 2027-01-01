/* 名のある家。題名の「どんな」(34語)と「何の」(66語)が、どちらも部屋に出る。家具の組み合わせも一軒ごとに変わる */
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos;
/* 壁の頁: 題名の物に近い百科事典の項目 */
export const PAGE={鳥:102,月:211,星:46,風:113,雨:69,雪:363,雲:42,石:118,木:105,花:51,葉:30,種:28,根:26,枝:114,川:104,海:120,山:38,谷:36,橋:109,道:37,窓:94,扉:115,火:110,水:31,土:60,砂:369,魚:89,虫:28,犬:99,猫:117,馬:97,羊:72,鈴:66,笛:61,器:111,壺:76,靴:112,帽子:74,糸:82,布:73,紙:377,本:101,鍵:95,船:108,車:41,影:380,光:366,朝:55,夜:52,春:116,夏:56,秋:96,冬:363,声:113,歌:50,夢:79,名前:105,手:104,目:126,足:70,耳:40,波:92,島:120,森:119,泉:107,空:206};
export const TINT={青い:'#5f86b0',赤い:'#b0594a',白い:'#f1ece0',黒い:'#57504a',暗い:'#5d5248',明るい:'#f0dfb4',冷たい:'#a9c2cc',温かい:'#d79a68',甘い:'#dba9a0',古い:'#8f816c',若い:'#bfca94',優しい:'#dcc0b4',静かな:'#b9bcae',深い:'#56717c',美しい:'#dcb9c4'};
export function makeHomes(H){const{raw,box,cy,ball,jar,sack,bowl,sheet,block,flame:fl_,glow:gl_,oil,person,table,stool,rug,within,shelf,jarsRow,booksRow,bread,chair,goat,ladder,hearth,mat,push,isNight,DYE,thing}=H;
 let mini=false;const flame=(...a)=>mini||fl_(...a),glow=(...a)=>mini||gl_(...a),s_=(x,y,z,a,b,c,col,...r)=>raw('sph',x,y,z,a,b,c,col,...r),k_=(x,y,z,a,b,c,col,...r)=>raw('sack',x,y,z,a,b,c,col,...r),N=(n,f)=>{for(let i=0;i<n;i++)f(i,i/n*TAU)};
 const ring=(r,n,f)=>N(n,(i,a)=>f(cos(a)*r,sin(a)*r,i,a));
 /* 66の物は彫った立体(objs.js)。ここでは向きと、炎・明かりだけを足す */
 const TURN={犬:.95,猫:.35,馬:1,羊:.95,靴:.35,虫:.6,足:.6,鳥:.35,船:.3,車:-.3},LIT={月:[0,.65,-.42,1.9],星:[0,.66,-.25,1.7],光:[0,.45,0,2.4],火:[0,.4,.1,2.2]};
 const O={};for(const n of Object.keys(PAGE))O[n]=C=>{const a=TURN[n],g=LIT[n],f=()=>{thing(n,C,mini);if(n==='火'){flame(0,.30,0,.62);flame(.10,.18,.07,.4);flame(-.11,.18,-.05,.45)}if(g)glow(...g)};a?push(mat(0,0,0,0,a),f):f()};
 const A={青い:{c:'#3f6fa3'},赤い:{c:'#b03426'},白い:{c:'#f3efe6'},黒い:{c:'#26211d'},長い:{s:[1.0,1,1],k:1},短い:{},古い:{},小さい:{},大きい:{},高い:{},低い:{},丸い:{},細い:{},太い:{},軽い:{},重い:{},明るい:{},暗い:{},静かな:{},速い:{},遅い:{},深い:{},浅い:{},遠い:{},近い:{},若い:{},強い:{},優しい:{},冷たい:{c:'#b9dbe6'},温かい:{},美しい:{},広い:{},狭い:{},甘い:{}};
 const BARE=new Set(['静かな','広い','遠い','長い','明るい']),FULL=new Set(['狭い']);
 function home(R,x,z,c){const[adj,noun]=c.hn,C=A[adj]?.c,draw=O[noun],rnd=(a,b)=>a+R()*(b-a),pick=a=>a[Math.floor(R()*a.length)],nt=isNight(),Bz=-z+1.05,flip=R()<.5?1:-1;
  const put=(px,py,pz,k,ax=1,ay=1,az=1,ry=0,rz=0,rx=0,col=C)=>push(mat(px,py,pz,rx,ry,rz,k*ax,k*ay,k*az),()=>draw(col)),tiny=(px,py,pz,k,ry=0,col=C)=>{const m=mini;mini=true;put(px,py,pz,k,1,1,1,ry,0,0,col);mini=m};
  const tone=C||pick(DYE),plinth=(w,h,d,px=0,pz=Bz,m='wood')=>{box(px,h/2,pz,w,h,d,m);box(px,h,pz,w+.08,.05,d+.08,'dark')};let bw=1.7,bd=1.2,heads=0;const pgd=c.door>0?1:-1;const P=(pose,px,py,pz,ry,s=1,lie)=>{if(heads<4){heads++;person(R,pose,px,py,pz,ry,s,lie,pick([c.name,{j:noun,a:c.ng[1],g:[[c.ng[1],noun]]}]))}};
  /* ── 題名の「どんな」 ── */
  switch(adj){
  case'青い':case'赤い':case'白い':case'黒い':plinth(1.5,.3,1.0);put(0,.33,Bz,1.45);for(const s of[-1,1])sheet(s*1.35,2.75,-z+.08,.7,2.3,C);rug(0,.1,2.2,1.6,C,C==='#26211d'?'#6a6058':'cream');break;
  case'長い':bw=3.6;put(0,0,Bz,1.15,2.7,1,1);rug(0,.4,1,3.2,'ochre',tone);break;
  case'短い':bw=2.6;for(const i of[-1,0,1])put(i*.95,.02,Bz,1,1,.42,1);rug(0,0,1.6,.8,tone,'ochre');break;
  case'古い':put(0,.02,Bz,1.45,1,1,1,.35,.14,0,'#8b7c66');for(let i=0;i<8;i++)box(rnd(-1,1),.03,Bz+rnd(.3,1),rnd(.06,.2),.05,rnd(.06,.2),i%2?'dark':'#8b7c66',rnd(0,6));for(const s of[-1,1])for(let i=0;i<4;i++)box(s*(1.1-i*.16),2.7-i*.12,-z+.15,.5,.006,.006,'#d8d4ca',0,0,s*(.3+i*.3));cy(1.2*flip,1.1,Bz-.3,.08,2.2,.08,'dark',0,0,.25*flip);break;
  case'小さい':{table(0,Bz+.1,2.2,1);for(let i=0;i<15;i++)tiny(-.88+(i%5)*.44,.77,Bz-.2+Math.floor(i/5)*.33,.3,rnd(-.4,.4));bw=2.3;break}
  case'大きい':put(0,0,Bz+.1,2.15,1.05,1,1);bw=2.4;bd=1.7;P('wave',1.5*flip,0,Bz+1.1,-2.4*flip,.62);break;
  case'高い':{for(let i=0;i<4;i++)box(0,.2+i*.36,Bz,1-i*.12,.36,.9-i*.1,i%2?'wood':'dark');put(0,1.48,Bz,.95);push(mat(1.0*flip,0,Bz+.1,0,-.0),()=>ladder(0,0,0));P('stand',-1.1*flip,0,Bz+.9,2.6*flip);break}
  case'低い':bw=2.2;box(0,.05,Bz+.1,2.2,.08,1.3,'wood2');put(0,.1,Bz,1.5,1,.4,1);for(const s of[-1,0,1])raw('bc',s*.75,.09,Bz+1.05,.5,.16,.45,DYE[(s+4)%7]);break;
  case'丸い':bw=2.2;bd=1.8;cy(0,.03,Bz+.25,2.5,.03,2.2,tone);cy(0,.045,Bz+.25,1.9,.02,1.65,'cream');for(let i=0;i<8;i++){const a=i/8*TAU;put(sin(a)*.95,.05,Bz+.25+cos(a)*.78,.48,1,1,1,a)}break;
  case'細い':bw=2;for(const i of[-1,0,1])put(i*.62,.02,Bz,1.15+(i?0:.35),.34,1.35,.34);break;
  case'太い':bw=2.6;put(0,0,Bz+.05,1.35,1.75,.95,1.2);break;
  case'軽い':bw=.6;bd=.4;for(const[a,b,k]of[[-.95,1.15,.7],[0,1.45,.85],[.95,1.0,.65]]){tiny(a,b,Bz+.1,k,a*.3);for(const s of[-.15,.15])box(a+s,b+k*.9+(2.9-b-k*.9)/2,Bz+.1,.006,2.9-b-k*.9,.006,'#d9cdb4')}for(let i=0;i<5;i++)k_(rnd(-1,1),rnd(.3,1),Bz+rnd(.2,.8),.03,.02,.2,'#f4efe4',rnd(0,6),.4);break;
  case'重い':raw('bs',0,.3,Bz,1.9,.6,1.25,'#77706a');put(0,.6,Bz,1.3);for(const s of[-1,1]){for(let i=0;i<9;i++)s_(s*(.45+i*.07),1.5-i*.16,Bz+.2,.1,.14,.06,'iron');cy(s*1.15,.14,Bz+.3,.4,.28,.4,'iron')}box(0,.64,Bz+.0,2,.07,.12,'iron');bw=2.3;break;
  case'明るい':put(0,.02,Bz,1.45);for(let i=0;i<6;i++){const a=-1.5+i*.6;oil(a,2.1+Math.abs(i-2.5)*.1,Bz+.2)}for(const s of[-1,1])for(let i=0;i<3;i++){cy(s*(1.1+i*.16),.12+i*.05,Bz+.5,.05,.24+i*.1,.05,'cream');fl_(s*(1.1+i*.16),.25+i*.1,Bz+.5,.1)}break;
  case'暗い':put(0,.02,Bz,1.45);for(const s of[-1,0,1])sheet(s*1.1,2.9,-z+.07,1.2,2.6,'#1c1a20');cy(.85*flip,.5,Bz+.6,.3,1,.3,'dark');cy(.85*flip,1.06,Bz+.6,.05,.12,.05,'cream');fl_(.85*flip,1.12,Bz+.6,.1);break;
  case'静かな':put(0,.02,Bz,1.35);stool(0,.35,.36);P('rest',0,0,.35,PI);rug(0,.3,1.2,1.2,'#8f9488','#a9ac9e');break;
  case'速い':bw=3;for(let i=0;i<5;i++){const k=1.25-i*.2;tiny(1.15-i*.62,.25+i*.05,Bz+.05,k,0);}for(let i=0;i<8;i++)box(rnd(-1.5,.2),.3+i*.17,Bz+rnd(.3,.5),rnd(.5,1.1),.012,.012,'#f2e7cb');break;
  case'遅い':bw=2.8;[.5,.75,1,1.25].forEach((k,i)=>put(-1.2+i*.72,.02,Bz,k));push(mat(1.5*flip,0,Bz+.9,0,0,0,.6,.6,.6),()=>O.砂());P('rest',-1.3*flip,0,Bz+1.2,2.4*flip);stool(-1.3*flip,Bz+1.2);break;
  case'深い':bw=2;bd=1.7;ring(.82,14,(a,b,i,q)=>{for(let k=0;k<3;k++)raw('bs',a,.15+k*.3,Bz+.15+b*.85,.38,.3,.2,k%2?'#8d857a':'#a59c8e',-q+PI/2)});cy(0,.3,Bz+.15,1.4,.04,1.2,'#16262c');put(0,.25,Bz+.15,1.15);break;
  case'浅い':bw=2.6;bd=1.5;for(const s of[-1,1]){box(0,.12,Bz+.1+s*.7,2.5,.16,.08,'stone');box(s*1.25,.12,Bz+.1,.08,.16,1.48,'stone')}box(0,.07,Bz+.1,2.44,.04,1.36,'#7fb4c0');for(const i of[-1,0,1])put(i*.75,.08,Bz+.1,.7+(i?0:.25));break;
  case'遠い':bw=1;for(let i=0;i<5;i++){const k=1-i*.17,zz=-z+2.6-i*.53;for(const s of[-1,1])box(s*.95*k,1.15*k,zz,.08,2.3*k,.06,i%2?'wood':'dark');box(0,2.3*k,zz,1.98*k,.08,.06,i%2?'wood':'dark')}tiny(0,.0,-z+.42,.55);glow(0,.5,-z+.25,1);rug(0,.9,.8,2.2,tone,'ochre');break;
  case'近い':bw=.9;put(-.35*pgd,0,-.1,1.6,1,1,1,0);block(-.35*pgd,-.1,1.2,.9);tiny(0,.9,-z+.3,.3);break;
  case'若い':put(0,.02,Bz,.85);for(let i=0;i<5;i++){const a=-1.15+i*.57;raw('jar',a,0,Bz+.75,.24,.24,.24,'clay');for(const s of[-1,1])k_(a+s*.05,.34,Bz+.75,.12,.035,.06,'#7fb04a',0,0,s*.6);cy(a,.28,Bz+.75,.015,.14,.015,'#7fb04a')}P('work',-.7,0,Bz+1.35,PI,.62);P('wave',.6,0,Bz+1.5,PI-.3,.62);P('stand',1.1,0,Bz+1.1,-2.6,.62);break;
  case'強い':plinth(1.4,.25,1.05,0,Bz,'bs'in H?'dark':'dark');put(0,.28,Bz,1.35);for(const s of[-1,1]){box(s*.78,1,Bz,.14,2,.14,'iron');for(const y of[.5,1,1.5])box(s*.66,y,Bz+.1,.3,.07,.05,'iron');cy(s*1.25,.2,Bz+.6,.34,.4,.34,'iron')}box(0,2,Bz,1.75,.16,.16,'iron');bw=2.2;break;
  case'優しい':put(0,.16,Bz,1.15);raw('bc',0,.1,Bz,1.6,.2,1.1,'#e8cfc6');for(let i=0;i<6;i++){const a=i/5*PI;raw('bc',cos(a)*1.05,.12,Bz+.2+sin(a)*.7,.46,.24,.4,['#dcb4ac','#e9dcc0','#b9c7a8','#c9b6cf'][i%4],a)}sheet(0,2.5,-z+.07,2.6,1.5,'#f0ded4');P('sit',-.95*flip,0,Bz+1.3,2.5*flip);stool(-.95*flip,Bz+1.3);P('stand',-.35*flip,0,Bz+1.35,-1.4*flip,.62);break;
  case'冷たい':put(0,.28,Bz,1.35);for(let i=0;i<7;i++)box(-1.05+i*.35,.14+i%2*.04,Bz+.05,.34,.28+i%2*.08,.9,'#cfe6ee',i*.1);for(let i=0;i<12;i++)k_(-1.4+i*.25,2.75-(i%3)*.06,-z+.3,.06,.35+(i%4)*.1,.06,'#dff0f6');bw=2.5;break;
  case'温かい':put(-.75*flip,.02,Bz,1.1);push(mat(.95*flip,0,Bz-.45,0,0,0,.8,.85,.8),()=>hearth(0,0));for(const[a,b]of[[.5,.9],[1.3,1.0]]){stool(a*flip,Bz+b);P('rest',a*flip,0,Bz+b,PI)}rug(.9*flip,Bz+1,1.7,1.1,'madder','ochre');bw=3;break;
  case'美しい':plinth(1.2,.35,.95);put(0,.38,Bz,1.3);for(const s of[-1,1]){sheet(s*1.1,2.9,-z+.08,.95,2.7,'#b77b93');raw('jar',s*1.0,0,Bz+.5,.3,.42,.3,'#e9e2d2');for(let i=0;i<7;i++){const a=i*.9;cy(s*1.0+cos(a)*.1,.55,Bz+.5+sin(a)*.1,.012,.35,.012,'#5b7a3a');s_(s*1.0+cos(a)*.16,.74+i%2*.08,Bz+.5+sin(a)*.16,.11,.1,.11,['#d9738c','#f0d25a','#e9e2f0','#b06ab0'][i%4])}}bw=2.4;break;
  case'広い':put(0,.02,Bz,1.2);rug(0,-.1,x*1.7,z*1.35,tone,'cream');break;
  case'狭い':put(0,.02,Bz+.3,1.1);for(let i=0;i<9;i++){const s=i%2?1:-1,a=s*(.85+Math.floor(i/2)*.42);i%3?jar(a,Bz+rnd(-.2,.4),rnd(.6,1.2)):(box(a,.25,Bz,.5,.5,.5,'wood'),box(a,.7,Bz,.42,.4,.42,'wood2'))}shelf(R,0,-z+.2,3,0,jarsRow(R));bw=3.6;break;
  case'甘い':put(0,.02,Bz,1.45);for(const s of[-1,1]){raw('jar',s*.95,0,Bz+.1,.5,.62,.5,'#d9962e');s_(s*.95,.58,Bz+.1,.3,.08,.3,'#f2b53a')}table(0,Bz+1.0,1.9,.6,.5);for(let i=0;i<7;i++){const a=-.8+i*.27;i%2?raw('sph',a,.59,Bz+1,.16,.14,.16,['#d9738c','#f0c75a','apple'][i%3]):(raw('sph',a,.57,Bz+1,.22,.12,.22,'#c98a4a'),raw('sph',a,.64,Bz+1,.14,.08,.14,'#f6e6e6'))}block(0,Bz+1,1.9,.6);bw=2.4;break;
  }
  if(adj!=='近い'||1)block(0,Bz,bw,bd);
  /* ── 暮らしの家具。壁ぎわの四か所に、毎回ちがう組み合わせ ── */
  const pg=c.door>0?-1:1,cols=[pick(DYE),pick(DYE)],W_={
   棚(s,l){shelf(R,0,.06,l*.95,0,(y,w)=>{let i=0;for(let u=-w/2+.22;u<w/2-.14;u+=.36)if(i++%2===0)tiny(u,y,.02,.24,0);else if(R()<.7)raw('jar',u,y,0,.18,.22,.18,pick(['clay','clay2','#c9b391']))});return .45},
   本棚(s,l){shelf(R,0,.06,l*.95,0,booksRow(R));return .45},壺棚(s,l){shelf(R,0,.06,l*.95,0,jarsRow(R));return .45},
   寝床(s,l){const w=Math.min(l,2);box(0,.2,.45,w,.16,.95,'wood');box(-w/2,.45,.45,.06,.7,.95,'wood');raw('bc',0,.36,.45,w*.97,.18,.88,'cream');raw('bc',-w/2+.28,.5,.45,.36,.14,.6,'#f2eadb');raw('bc',.2,.47,.45,w*.66,.1,.94,cols[0]);return 1},
   台所(s,l){push(mat(0,0,.42,0,0,0,.72,.9,.72),()=>{hearth(0,0);raw('jar',0,.74,.06,.46,.36,.46,'iron')});return .95},
   机(s,l){table(0,.42,1.25,.62);box(-.3,.79,.4,.3,.05,.22,'#6c4a2b',.2);tiny(.3,.77,.42,.26);chair(0,1.0,PI);return .8},
   箱(s,l){box(-.3,.26,.32,.95,.5,.5,'wood');box(-.3,.53,.32,1.0,.06,.54,'dark');box(-.3,.34,.58,.1,.12,.02,'copper');raw('jar',-.1,.56,.3,.18,.28,.18,cols[1]);box(.48,.18,.3,.45,.36,.42,'wood2');return .65},
   壺(s,l){for(let i=0;i<4;i++)jar(-l/2+.3+i*.48,.35+(i%2)*.1,.55+R()*.6,pick(['clay','clay2','#b9a07d','#6f6a5a']));return .8},
   袋(s,l){for(let i=0;i<5;i++)sack(-l/2+.35+(i%3)*.55+(i>2?.27:0),.28+(i>2?.42:0),.35,.58,.56,.5,pick(['cream','#cbb892','#b9a47c']));return .7},
   籠(s,l){for(let i=0;i<3;i++){const u=-l/2+.4+i*.62;raw('basket',u,0,.38,.56,.6,.56,'straw');for(let q=0;q<4;q++)s_(u+[.1,-.1,0,.05][q],.36,.38+[.1,.05,-.12,0][q],.15,.13,.15,pick(['apple','ochre','olive','#c9793c','#e6dcc8']))}return .7},
   干し物(s,l){cy(0,2.15,.5,.03,l,.03,'wood',0,0,PI/2);for(let i=0;i<4;i++)sheet(-l/2+.3+i*(l-.5)/3,2.14,.5,.42,.7+R()*.5,pick(DYE));raw('basket',0,0,.45,.6,.5,.6,'straw');return .7},
   薪(s,l){for(let r=0;r<5;r++)for(let i=0;i<8-r;i++)cy(-.65+i*.17+r*.085,.1+r*.15,.35,.16,.6,.16,i%2?'#8a6a48':'#75573a',0,PI/2);return .7},
   機(s,l){for(const q of[-1,1])box(q*.62,.8,.5,.08,1.6,.08,'wood');cy(0,1.55,.5,.09,1.35,.09,'wood',0,0,PI/2);cy(0,.4,.5,.1,1.3,.1,'wood',0,0,PI/2);for(let i=0;i<22;i++)box(-.5+i*.048,.97,.5,.006,1.1,.006,'cream');for(let i=0;i<7;i++)box(0,.48+i*.055,.515,1.08,.055,.02,i%2?cols[0]:cols[1]);return .8},
   腰掛け(s,l){box(0,.42,.3,1.5,.06,.42,'wood');for(const q of[-.6,.6])box(q,.2,.3,.08,.4,.36,'dark');P('rest',-.35,0,.34,0);if(R()<.5)P('sit',.4,0,.34,0);return .6},
   楽器(s,l){cy(-.4,.35,.45,.6,.7,.6,'#7a4a2a');cy(-.4,.71,.45,.62,.03,.62,'cream');box(.35,.75,.12,.5,1.5,.04,'dark');for(let i=0;i<5;i++)raw('cup',.15+i*.1,1.3-i*.2,.2,.14,-.2,.14,'clay');return .8},
   ゆりかご(s,l){for(const q of[-.3,.3])box(q,.1,.5,.05,.12,.66,'dark');box(0,.34,.5,.8,.34,.5,'wood');raw('bc',0,.5,.5,.7,.12,.42,cols[0]);s_(-.22,.57,.5,.17,.16,.17,'#d9ab88');P('work',.1,0,1.25,PI);return .9},
   草(s,l){cy(0,2.3,.35,.03,l,.03,'wood',0,0,PI/2);for(let i=0;i<7;i++)for(let q=0;q<3;q++)k_(-l/2+.2+i*(l-.3)/6,2.15-q*.1,.35,.14,.2,.1,pick(['#7a7a3e','#8f9a4a','#a9834a','#9a6a8a']),q);table(0,.35,1.3,.5);for(let i=0;i<4;i++)bowl(-.45+i*.3,.77,.35,.2,pick(['clay','#c9b391','olive']));return .7}};
  const pool=Object.keys(W_).sort(()=>R()-.5);if(c.k>14&&R()<.5)pool.unshift('袋','籠');/* 火は一軒に一つ */
  let n=BARE.has(adj)?1+Math.floor(R()*2):FULL.has(adj)?4:3+Math.floor(R()*2);const slots=[[flip,-1.75,2.1],[-flip,-1.75,2.1],[-pg,.35,1.7],[pg,-.05,1.5]];
  for(let i=0;i<4&&n>0;i++){const[s,zc,l]=slots[i];if(Math.abs(bw/2)+.9>x&&zc<-1)continue;if(adj==='近い'&&s===flip&&zc>-1)continue;let k=pool.pop();if(s===pg&&zc>-1)while(['棚','本棚','壺棚','干し物','機','草','台所'].includes(k))k=pool.pop();if(!k)break;if((adj==='冷たい'||adj==='温かい')&&k==='台所')k=pool.pop();if(!W_[k])break;n--;let d=.5;push(mat(s*(x-.06),0,zc,0,-s*PI/2),()=>{d=W_[k](s,l)});block(s*(x-d/2),zc,d,l*.95)}
  if(!BARE.has(adj)&&!['温かい','優しい','若い','甘い','近い','小さい','低い'].includes(adj)&&R()<.45){const u=-.95*flip,v=.55;table(u,v,1,.7);tiny(u,.77,v,.34,.3);bowl(u-.3,.765,v+.1,.2);bread(u+.3,.765,v-.1,.22);if(R()<.6){stool(u,v-.65);P('sit',u,0,v-.62,0)}}
  if(!['暗い','明るい'].includes(adj))oil(.1*flip,2.15,-.3);
  if(!nt&&adj!=='静かな'&&heads<2){const q=(R()<.5?1:-1)*rnd(bw/2+.35<x-.9?Math.max(1.15,bw/2+.3):1.5,Math.max(1.5,Math.min(x-.9,bw/2+.6))),v=Bz+rnd(.55,1.1);P(pick(['work','stand','talk','stand']),q,0,v,Math.atan2(-q,Bz-v))};if(!nt&&!BARE.has(adj)&&heads<3&&R()<.35)P('stand',-flip*(x-1.15),0,.1,flip*rnd(.8,1.6)+(flip>0?0:0),R()<.5?.62:1)}
 return{home,O,put:draw=>draw}}
