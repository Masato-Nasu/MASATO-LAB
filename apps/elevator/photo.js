import {layouts} from './photo-data.js';

const SIZE=320, F=190, eyeHeight=1.44, near=.025;
const sideslide=new Set([1,5,8,13,16,18,20]);
const freight=new Set([7,14,21]);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const mix=(a,b,t)=>a+(b-a)*t;
const source=id=>'./photos/'+String(id).padStart(2,'0')+'.webp';

function model(seed) {
  const id=(seed>>>0)%layouts.length;
  const [left,top,seam,right,bottom,pc,pt,pw,ph]=layouts[id];
  const height=bottom-top;
  const depth=2.08*F/height;
  const horizon=bottom-eyeHeight*height/2.08;
  const margin=Math.max(pc+pw/2+5-right,18);
  return {id,left,top,seam,right,bottom,pc,pt,pw,ph,depth,horizon,
    west:left-margin,east:right+margin,ceiling:Math.max(6,top-16),ground:bottom+2.4};
}

function panels(c,progress){
  const {left:l,right:r,top:t,bottom:b,seam:m}=c;
  // UV bounds remain on the photographed leaf. Only its unoccluded portion is drawn.
  if(freight.has(c.id)){
    const middle=(t+b)/2,dy=(b-t)*progress/2;
    return [[l,t,r,middle-dy,0,dy],[l,middle+dy,r,b,0,-dy]];
  }
  if(sideslide.has(c.id)){
    const a=(m-l)*2*progress,bias=(r-m)*progress;
    // The back leaf slides behind the front leaf as both enter the right pocket.
    const cutoff=Math.min(m+a,r);
    return [[Math.min(l+a,r),t,cutoff,b,-a,0],[Math.min(m+bias,r),t,r,b,-bias,0]];
  }
  const a=(m-l)*progress,bias=(r-m)*progress;
  return [[l,t,m-a,b,a,0],[m+bias,t,r,b,-bias,0]];
}

function plateImage(c,floor,target) {
  const panel=document.createElement('canvas');
  panel.width=144;panel.height=Math.round(panel.width*c.ph/c.pw);
  const g=panel.getContext('2d'),w=panel.width,h=panel.height,k=w/100;
  g.scale(k,k);
  const H=h/k;
  const warm=[0,2,3,4,12,15,20,23].includes(c.id);
  const paint=g.createLinearGradient(0,0,100,H*.18);
  paint.addColorStop(0,warm?'#b8a788':'#b1b5ad');paint.addColorStop(.36,warm?'#d6c6a5':'#d8dbd4');paint.addColorStop(1,warm?'#95866b':'#939a95');
  g.fillStyle=paint;g.fillRect(0,0,100,H);
  for(let y=0;y<H;y+=.8){g.fillStyle='rgba(30,27,20,'+(.025+.027*(.5+.5*Math.sin(y*293.9)))+')';g.fillRect(0,y,100,.24);}
  g.strokeStyle='#625f55';g.lineWidth=1.5;g.strokeRect(.8,.8,98.4,H-1.6);
  g.fillStyle='#21251f';g.fillRect(15,H*.06,70,H*.14);
  g.fillStyle='#f4cb89';g.font='600 '+(H*.109)+'px monospace';g.textAlign='center';g.textBaseline='middle';
  const arrow=target!==null && target!==floor?(target>floor?'▴':'▾'):'';
  g.fillText(arrow+floor,50,H*.137);
  for(let i=0;i<8;i++){
    const n=[7,8,5,6,3,4,1,2][i],x=(i%2?68:32),y=H*(.318+Math.floor(i/2)*.154);
    const radius=Math.min(14.2,H*.061);
    g.beginPath();g.arc(x,y,radius+1.1,0,2*Math.PI);g.fillStyle='#60635a';g.fill();
    const metal=g.createLinearGradient(x-radius,y-radius,x+radius,y+radius);
    metal.addColorStop(0,'#e7e4d4');metal.addColorStop(.52,'#c6c6b8');metal.addColorStop(1,'#9e9f92');
    g.beginPath();g.arc(x,y,radius,0,2*Math.PI);g.fillStyle=metal;g.fill();
    g.lineWidth=1.5;g.strokeStyle=target===n?'#ffce78':'#dddaca';g.stroke();
    g.fillStyle=target===n?'#7b4315':'#35392f';g.font='600 '+(radius*1.27)+'px Arial';g.fillText(n,x,y+.75);
  }
  g.fillStyle='#41463b';g.font='600 4.8px Arial';g.fillText((8+c.id%5)+' PERSONS',50,H*.895);
  for(const x of [6,94]) for(const y of [7,H-7]){
    g.beginPath();g.arc(x,y,1.8,0,2*Math.PI);g.fillStyle='#727268';g.fill();
    g.fillStyle='#40433b';g.fillRect(x-1.2,y-.25,2.4,.5);
  }
  return panel;
}

export function createScene(room,redraw){
  const canvas=room.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const loaded=new Map(),plateCache=new Map();
  function roomData(seed,at,open,floor,target){
    const c=model(seed);
    let img=loaded.get(c.id);
    if(!img){
      img=new Image();loaded.set(c.id,img);
      img.onload=redraw;img.src=source(c.id);
      if(loaded.size>4)loaded.delete(loaded.keys().next().value);
    }
    const key=c.id+'/'+floor+'/'+target;
    if(!plateCache.has(key)){
      plateCache.set(key,plateImage(c,floor,target));
      if(plateCache.size>5)plateCache.delete(plateCache.keys().next().value);
    }
    return {c,at,open,img:img.complete&&img.naturalWidth?img:null,plate:plateCache.get(key),plateKey:key};
  }
  const layer=room.querySelector('.photo-hit'),inspect=layer.querySelector('[data-inspect]');
  const choices=layer.querySelector('.photo-choices');
  const nums=[7,8,5,6,3,4,1,2];
  for(const [i,n] of nums.entries()){
    const b=document.createElement('button');b.type='button';b.dataset.floor=String(n);b.setAttribute('aria-label',n+'階');
    Object.assign(b.style,{left:(i%2?50:12)+'%',top:(24.1+Math.floor(i/2)*15.4)+'%',width:'38%',height:'15.4%'});
    choices.append(b);
  }
  let lastW=0,lastH=0;
  return (s,q,p,bob)=>{
    const open=s.phase==='opening'?q:['wait','walk'].includes(s.phase)?1:0;
    const first=roomData(s.seed,0,open,s.floor,s.phase==='ride'?s.target:null);
    const c=first.c,advance=s.phase==='walk'?q:0,step=c.depth+.86;
    const rooms=[first];
    if(s.next!==null)rooms.push(roomData(s.next,step,0,s.target,null));
    const n=rooms[1]?.c||c;
    const screenW=room.clientWidth||innerWidth,screenH=room.clientHeight||innerHeight;
    const w=screenW,h=screenH;
    if(w!==lastW||h!==lastH){
      const ratio=Math.min(devicePixelRatio||1,1.75,1800/Math.max(w,h));
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      lastW=w;lastH=h;
    }
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const base=Math.max(w,h)/SIZE*1.035;
    function framing(car,yaw,pitch,zoom){
      const k=mix(base,Math.max(base,Math.min(w*.54/car.pw,h*.74/car.ph)),zoom);
      const neutral=Math.max(160,car.pc+car.pw/2+5-w/(2*k));
      return {k,x:clamp(w/2-(mix(neutral,car.pc,zoom)+yaw*140*(1-zoom))*k,w-SIZE*k,0),
        y:clamp(h/2-(mix(160,car.pt+car.ph/2,zoom)-pitch*110*(1-zoom))*k+bob*base*30,h-SIZE*k,0)};
    }
    function imageAt(r,f){
      if(!r.img)return;
      const {x,y,k}=f,m=r.c;
      ctx.drawImage(r.img,x,y,SIZE*k,SIZE*k);
      ctx.drawImage(r.plate,x+(m.pc-m.pw/2)*k,y+m.pt*k,m.pw*k,m.ph*k);
    }
    const f=framing(c,s.phase==='walk'?s.walkYaw:s.yaw,s.phase==='walk'?s.walkPitch:s.pitch,s.zoom||0);
    const pw=(c.right-c.left)*f.k,ph=(c.bottom-c.top)*f.k;
    const px=f.x+(c.left+c.right)*.5*f.k,py=f.y+(c.top+c.bottom)*.5*f.k;
    const factor=Math.pow(Math.max(1,w/pw,h/ph)*1.02,advance);
    const cx=mix(px,w/2,advance),cy=mix(py,h/2,advance);
    const outer={k:f.k*factor,x:cx+(f.x-px)*factor,y:cy+(f.y-py)*factor};
    imageAt(first,outer);
    if(open>0 && rooms[1]?.img){
      const initial=Math.max(pw,ph)/SIZE,end=framing(n,0,0,0);
      const inner={k:mix(initial,end.k,advance),x:mix(px-SIZE*initial/2,end.x,advance),y:mix(py-SIZE*initial/2,end.y,advance)};
      const left=Math.max(0,cx-pw*factor/2),right=Math.min(w,cx+pw*factor/2);
      const top=Math.max(0,cy-ph*factor/2),bottom=Math.min(h,cy+ph*factor/2);
      inner.k=Math.max(inner.k,(right-left)/SIZE,(bottom-top)/SIZE);
      inner.x=clamp(inner.x,right-SIZE*inner.k,left);
      inner.y=clamp(inner.y,bottom-SIZE*inner.k,top);
      ctx.save();ctx.beginPath();
      ctx.rect(cx-pw*factor/2,cy-ph*factor/2,pw*factor,ph*factor);ctx.clip();
      imageAt(rooms[1],inner);
      const img=first.img;
      if(img && open<1)for(const [l,t,r,b,du,dv] of panels(c,open)){
        if(r<=l||b<=t)continue;
        ctx.drawImage(img,(l+du)*img.naturalWidth/SIZE,(t+dv)*img.naturalHeight/SIZE,(r-l)*img.naturalWidth/SIZE,(b-t)*img.naturalHeight/SIZE,outer.x+l*outer.k,outer.y+t*outer.k,(r-l)*outer.k,(b-t)*outer.k);
      }
      ctx.restore();
    }
    layer.hidden=s.phase!=='idle';
    if(!layer.hidden){
      layer.style.transform='translate('+ (f.x+(c.pc-c.pw/2)*f.k)+'px,'+(f.y+c.pt*f.k)+'px) scale('+c.pw*f.k/100+','+c.ph*f.k/100+')';
      inspect.hidden=Boolean(s.focus)||c.pw*f.k>=85;
      choices.inert=!inspect.hidden;choices.hidden=!inspect.hidden;
    }
  };
}
