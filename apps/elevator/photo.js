import {layouts, relocatedPanels} from './photo-data.js';

const SIZE=320, F=190, eyeHeight=1.44, near=.025;
const mix=(a,b,t)=>a+(b-a)*t;
const source=id=>'./photos/'+String(id).padStart(2,'0')+'.webp';

function model(seed) {
  const id=(seed>>>0)%layouts.length;
  const [left,top,seam,right,bottom,originalX,pt,originalWidth,originalHeight]=layouts[id];
  const mount=relocatedPanels[id];
  const pc=mount?(mount.left+mount.right)/2:originalX;
  const pw=mount?mount.right-mount.left:originalWidth;
  const ph=mount?Math.min(originalHeight,pw*3.6):originalHeight;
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
  const a=(m-l)*progress,bias=(r-m)*progress;
  return [[l,t,m-a,b,a,0],[m+bias,t,r,b,-bias,0]];
}

// Reuse the opposite wall finish at the same height to cover the old blank
// mounting plate. Feather only the perimeter of the patch into the photograph.
function wallPatch(img,c){
  const mount=relocatedPanels[c.id];
  if(!mount)return null;
  const [left,top,right,bottom]=mount.patch;
  const width=right-left,height=bottom-top;
  const patch=document.createElement('canvas');
  const scale=img.naturalWidth/SIZE;
  patch.width=Math.ceil(width*scale);patch.height=Math.ceil(height*scale);
  const g=patch.getContext('2d');
  g.setTransform(-patch.width/width,0,0,patch.height/height,patch.width,0);
  g.drawImage(img,(2*c.seam-right)*scale,top*scale,width*scale,height*scale,0,0,width,height);
  g.setTransform(patch.width/width,0,0,patch.height/height,0,0);
  g.globalCompositeOperation='destination-in';
  for(const [dx,dy] of [[width,0],[0,height]]){
    const fade=g.createLinearGradient(0,0,dx,dy),edge=2/(dx+dy);
    fade.addColorStop(0,'transparent');fade.addColorStop(edge,'black');
    fade.addColorStop(1-edge,'black');fade.addColorStop(1,'transparent');
    g.fillStyle=fade;g.fillRect(0,0,width,height);
  }
  return {patch,left,top,width,height};
}

function plateImage(c,floor,target) {
  const panel=document.createElement('canvas');
  panel.width=144;panel.height=Math.round(panel.width*c.ph/c.pw);
  const g=panel.getContext('2d'),w=panel.width,h=panel.height,k=w/100;
  g.scale(k,k);
  const H=h/k;
  // Most cabin photographs already contain the metal plate and its screws.
  if(relocatedPanels[c.id]){
    const warm=[0,2,3,4,12,15,20,23].includes(c.id);
    const paint=g.createLinearGradient(0,0,100,H*.18);
    paint.addColorStop(0,warm?'#b8a788':'#b1b5ad');paint.addColorStop(.36,warm?'#d6c6a5':'#d8dbd4');paint.addColorStop(1,warm?'#95866b':'#939a95');
    g.fillStyle=paint;g.fillRect(0,0,100,H);
    for(let y=0;y<H;y+=.8){g.fillStyle='rgba(30,27,20,'+(.025+.027*(.5+.5*Math.sin(y*293.9)))+')';g.fillRect(0,y,100,.24);}
    g.strokeStyle='#625f55';g.lineWidth=1.5;g.strokeRect(.8,.8,98.4,H-1.6);
    for(const x of [6,94]) for(const y of [7,H-7]){
      g.beginPath();g.arc(x,y,1.8,0,2*Math.PI);g.fillStyle='#727268';g.fill();
      g.fillStyle='#40433b';g.fillRect(x-1.2,y-.25,2.4,.5);
    }
  }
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
  return panel;
}

export function createScene(room,redraw){
  const canvas=room.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const loaded=new Map(),plateCache=new Map(),patches=new WeakMap();
  function roomData(seed,at,open,floor,target){
    const c=model(seed);
    let img=loaded.get(c.id);
    if(!img){
      img=new Image();loaded.set(c.id,img);
      img.onload=()=>{patches.set(img,wallPatch(img,c));redraw()};img.src=source(c.id);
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
    const first=roomData(s.roomId??s.seed,0,open,s.floor,s.phase==='ride'?s.target:null);
    const c=first.c,advance=s.phase==='walk'?q:0,step=c.depth+.86;
    const rooms=[first];
    if(s.next!==null)rooms.push(roomData(s.nextRoomId??s.next,step,0,s.target,null));
    const n=rooms[1]?.c||c;
    const screenW=room.clientWidth||innerWidth,screenH=room.clientHeight||innerHeight;
    const w=screenW,h=screenH;
    if(w!==lastW||h!==lastH){
      const ratio=Math.min(devicePixelRatio||1,1.75,1800/Math.max(w,h));
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      lastW=w;lastH=h;
    }
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const backdrop='#171918';
    ctx.fillStyle=backdrop;
    ctx.fillRect(0,0,w,h);
    function framing(car,yaw,pitch,zoom){
      const top=Math.max(0,car.top-24);
      const centerX=car.seam,centerY=(top+car.bottom)/2;
      const radiusX=Math.max(centerX-car.left,car.right-centerX,car.pc+car.pw/2-centerX);
      const radiusY=Math.max(centerY-top,car.bottom-centerY,centerY-car.pt,car.pt+car.ph-centerY);
      const base=Math.min(Math.max(w,h)/SIZE,w/(2*(radiusX+8)),h/(2*(radiusY+8)));
      const k=mix(base,Math.max(base,Math.min(w*.54/car.pw,h*.74/car.ph)),zoom);
      return {k,x:w/2-(mix(centerX,car.pc,zoom)+yaw*140*(1-zoom))*k,
        y:h/2-(mix(centerY,car.pt+car.ph/2,zoom)-pitch*110*(1-zoom))*k+bob*base*30};
    }
    function imageAt(r,f){
      if(!r.img)return;
      const {x,y,k}=f,m=r.c;
      ctx.drawImage(r.img,x,y,SIZE*k,SIZE*k);
      const repair=patches.get(r.img);
      if(repair)ctx.drawImage(repair.patch,x+repair.left*k,y+repair.top*k,repair.width*k,repair.height*k);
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
      ctx.save();ctx.beginPath();
      ctx.rect(cx-pw*factor/2,cy-ph*factor/2,pw*factor,ph*factor);ctx.clip();
      ctx.fillStyle=backdrop;
      ctx.fillRect(0,0,w,h);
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
