/* サナ語: 文字(6SEG)を公式の線分データで描き、看板・頁・訳を作る。文は百科事典のもの。 */
import * as T from './vendor/three.module.min.js';
export let DB=null;export const byN={};
export async function loadSana(u){DB=await(await fetch(u)).json();for(const e of DB.entries)byN[e.n]=e;return DB}
/* 1文字=100単位の枠。線は互いに離れた棒。 */
export function glyphs(g,text,x,y,s,col,w=8.6){g.strokeStyle=col;g.lineWidth=Math.max(.8,w*s/100);g.lineCap='butt';g.beginPath();let px=x;
 for(const ch of text.toLowerCase()){if(ch===' '){px+=s*.62;continue}const f=DB.font[ch];if(f)for(const k of f){const q=DB.seg[k];g.moveTo(px+q[0]*s/100,y+q[1]*s/100);g.lineTo(px+q[2]*s/100,y+q[3]*s/100)}px+=s*.96}g.stroke();return px-x}
export const width=(t,s)=>{let w=0;for(const c of t)w+=c===' '?s*.62:s*.96;return w};
export function wrap(text,s,max){const out=[];let l='';for(const w of text.split(' ')){const t=l?l+' '+w:w;if(width(t,s)>max&&l){out.push(l);l=w}else l=t}if(l)out.push(l);return out}
const can=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const grain=(g,w,h,a,n=900)=>{for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(60,40,20,${a*Math.random()})`:`rgba(255,250,235,${a*Math.random()})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*2)}};
export function signCanvas(text,style='wood',chars=13){const S=64,max=S*chars,ls=wrap(text,S,max),w=Math.ceil(Math.max(...ls.map(l=>width(l,S))))+76,h=ls.length*S*1.24+48,c=can(w,h),g=c.getContext('2d');
 if(style==='wood'){g.fillStyle='#3f2c1d';g.fillRect(0,0,w,h);for(let i=0;i<150;i++){g.strokeStyle=`rgba(${Math.random()<.5?'20,12,6':'120,84,54'},.28)`;g.lineWidth=.6+Math.random()*1.4;const y=Math.random()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+6*Math.random(),w*.6,y-6*Math.random(),w,y+3);g.stroke()}g.strokeStyle='#8a6a42';g.lineWidth=4;g.strokeRect(11,11,w-22,h-22)}
 else if(style==='stone'){g.fillStyle='#a79b8b';g.fillRect(0,0,w,h);grain(g,w,h,.22,w*h/60)}
 else{g.fillStyle='#eadcbc';g.fillRect(0,0,w,h);grain(g,w,h,.1)}
 ls.forEach((l,i)=>{const x=(w-width(l,S))/2,y=24+i*S*1.24+4;if(style==='stone'){glyphs(g,l,x+1.5,y+2,S,'rgba(255,248,230,.55)',10);glyphs(g,l,x,y,S,'#3a3129',10)}else if(style==='wood'){glyphs(g,l,x+1,y+2.5,S,'#150d07',10);glyphs(g,l,x,y,S,'#f0dfb8',9.6)}else glyphs(g,l,x,y,S,'#21180f')});return c}
export function paper(g,w,h){const r=g.createRadialGradient(w*.47,h*.46,0,w*.5,h*.5,h*.75);r.addColorStop(0,'#f5ead2');r.addColorStop(.76,'#ecddba');r.addColorStop(1,'#c9ad7e');g.fillStyle=r;g.fillRect(0,0,w,h);grain(g,w,h,.09,1400)}
export function pageCanvas(e,img){const w=760,h=1040,c=can(w,h),g=c.getContext('2d');paper(g,w,h);g.strokeStyle='#8a6b3e';g.lineWidth=2;g.strokeRect(22,22,w-44,h-44);
 let y=52;let S=42;while(wrap(e.a,S,w-120).length>2&&S>26)S-=2;for(const l of wrap(e.a,S,w-120)){glyphs(g,l,(w-width(l,S))/2,y,S,'#21180f',9);y+=S*1.2}y+=8;g.fillStyle='#b08d57';g.fillRect(60,y,w-120,2);y+=18;
 if(img){const iw=w-130,ih=Math.min(400,iw*img.height/img.width),jw=ih*img.width/img.height;g.globalCompositeOperation='multiply';g.drawImage(img,(w-jw)/2,y,jw,ih);g.globalCompositeOperation='source-over';y+=ih+22}
 const body=e.s.map(s=>s.a).join(' ');let z=30;while(z>15&&wrap(body,z,w-120).length*z*1.42>h-60-y)z-=1;for(const l of wrap(body,z,w-120)){glyphs(g,l,60,y,z,'#21180f',8.4);y+=z*1.42}return c}
/* 文字の見分け方の板 */
export function letterCanvas(){const w=1000,h=1000,c=can(w,h),g=c.getContext('2d');paper(g,w,h);g.strokeStyle='#8a6b3e';g.lineWidth=3;g.strokeRect(24,24,w-48,h-48);glyphs(g,DB.extra.letters.a.split(' ').slice(1).join(' '),(w-width('goaro no jimoro',48))/2,50,48,'#21180f');
 const L='abcdefghijklmnopqrstuvwxyz0123456789';g.textAlign='center';[...L].forEach((ch,i)=>{const x=60+(i%6)*150,y=140+Math.floor(i/6)*138;glyphs(g,ch,x+28,y,82,'#21180f',9);g.fillStyle='#7c3f1d';g.font='600 30px Georgia,serif';g.fillText(ch,x+69,y+112)});return c}
export const textOf=e=>({j:e.j,a:e.a,g:e.g});
/* DOM用の小さな文字画像 */
export function glyphEl(text,s=30,col='#f5ead2'){const d=Math.min(2,devicePixelRatio||1),c=can(Math.ceil((width(text,s)+4)*d),Math.ceil(s*1.05*d)),g=c.getContext('2d');g.scale(d,d);glyphs(g,text,1,0,s,col,9);c.style.width=c.width/d+'px';c.style.height=c.height/d+'px';c.setAttribute('role','img');c.setAttribute('aria-label',text);return c}
