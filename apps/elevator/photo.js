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

const vertex=`
attribute vec3 point;
attribute vec3 photograph;
uniform vec2 angle;
uniform vec2 viewport;
uniform vec2 origin;
uniform float focus;
uniform float eyeZ;
uniform float bob;
varying highp vec3 texProjection;
void main(){
  vec3 p=point-vec3(0.,bob,eyeZ);
  float cy=cos(angle.x),sy=sin(angle.x),cp=cos(angle.y),sp=sin(angle.y);
  float z=p.x*sy+p.z*cy;
  vec3 v=vec3(p.x*cy-p.z*sy,p.y*cp-z*sp,p.y*sp+z*cp);
  vec2 offset=vec2(2.*origin.x/viewport.x-1.,1.-2.*origin.y/viewport.y);
  gl_Position=vec4(offset*v.z+2.*focus*v.xy/viewport,1.00125*v.z-.050031,v.z);
  texProjection=photograph;
}`;
const fragment=`
precision highp float;
uniform sampler2D image;
varying highp vec3 texProjection;
float edge(float t){
  if(t<0.)return .001+abs(fract(-t*3.)-.5)*.12;
  if(t>1.)return .999-abs(fract((t-1.)*3.)-.5)*.12;
  return t;
}
void main(){
  vec2 uv=texProjection.xy/max(texProjection.z,.001);
  gl_FragColor=texture2D(image,vec2(edge(uv.x),edge(uv.y)));
}`;

function gpuRenderer(canvas) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false,depth:true});
  if(!gl) return null;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null;
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const u={};for(const name of ['angle','viewport','origin','focus','eyeZ','bob'])u[name]=gl.getUniformLocation(program,name);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,offset] of [['point',0],['photograph',12]]){
    const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset);
  }
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.18,.17,.15,1);
  const images=new Map(),plates=new Map();
  function texture(map,key,image){
    let tex=map.get(key);
    if(!tex){
      tex=gl.createTexture();map.set(key,tex);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
      if(map.size>(map===plates?5:3)){
        const first=map.keys().next().value;gl.deleteTexture(map.get(first));map.delete(first);
      }
    } else gl.bindTexture(gl.TEXTURE_2D,tex);
  }
  function draw(data){
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/6);
  }
  function quad(data,a,b,c,d){for(const v of [a,b,c,a,c,d]) data.push(...v);}
  return (view,rooms)=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.viewport,view.w,view.h);gl.uniform2f(u.origin,view.ox,view.oy);gl.uniform2f(u.angle,view.yaw,view.pitch);
    gl.uniform1f(u.focus,view.f);gl.uniform1f(u.eyeZ,view.z);gl.uniform1f(u.bob,view.bob);
    for(const room of rooms){
      const {c,at,img,open,plate,plateKey}=room;
      if(!img)continue;
      texture(images,c.id,img);
      const mesh=[],d=c.depth;
      function front(u,v,du=0,dv=0,shift=0){
        return [(u-c.seam)*d/F,(c.horizon-v)*d/F,at+d+shift,(u+du)/SIZE,(v+dv)/SIZE,1];
      }
      function face(x,y,r,b,du=0,dv=0){
        if(r-x<.001 || b-y<.001)return;
        quad(mesh,front(x,y,du,dv),front(r,y,du,dv),front(r,b,du,dv),front(x,b,du,dv));
      }
      const {west:l,east:r,ceiling:t,ground:b}=c;
      face(l,t,c.left,b);face(c.right,t,r,b);face(c.left,t,c.right,c.top);face(c.left,c.bottom,c.right,b);
      for(const leaf of panels(c,open))face(...leaf);
      // Reproject the original photograph on five physical planes. The texture
      // coordinates carry depth up to the fragment shader to avoid affine seams.
      for(const [u1,v1,u2,v2] of [[l,t,l,b],[r,b,r,t],[r,t,l,t],[l,b,r,b]]){
        const geom=(u,v,z)=>{
          const x=(u-c.seam)*d/F,y=(c.horizon-v)*d/F;
          const tz=Math.max(z,d*.26);
          return [x,y,at+z,(c.seam*tz+x*F)/SIZE,(c.horizon*tz-y*F)/SIZE,tz];
        };
        const ends=[-.86,d*.26,d];
        for(let i=1;i<ends.length;i++){
          quad(mesh,geom(u1,v1,ends[i-1]),geom(u2,v2,ends[i-1]),geom(u2,v2,ends[i]),geom(u1,v1,ends[i]));
        }
      }
      draw(mesh);
      texture(plates,plateKey,plate);
      const panel=[],x=c.pc-c.pw/2,y=c.pt;
      function pv(a,b){return [...front(x+a*c.pw,y+b*c.ph,0,0,-.002).slice(0,3),a,b,1]}
      quad(panel,pv(0,0),pv(1,0),pv(1,1),pv(0,1));draw(panel);
    }
  };
}

function flatRenderer(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  return (v,rooms)=>{
    const k=canvas.width/v.w;ctx.setTransform(k,0,0,k,0,0);
    ctx.fillStyle='#5b574f';ctx.fillRect(0,0,v.w,v.h);
    function paint(i){
      const {c,at,img,open,plate}=rooms[i];
      const depth=at+c.depth-v.z;
      if (!img)return;
      if(depth<near){if(i+1<rooms.length)paint(i+1);return;}
      const scale=v.f*c.depth/(F*depth);
      const x=v.ox-c.seam*scale-Math.tan(v.yaw)*v.f;
      const y=v.oy-c.horizon*scale+Math.tan(v.pitch)*v.f+v.bob*v.f/depth;
      const w=SIZE*scale,iw=img.naturalWidth,ih=img.naturalHeight;
      // Extend the photographed side walls, ceiling and floor to the full screen.
      const ex=[-v.w*2,x,x+w,v.w*3],ey=[-v.h*2,y,y+w,v.h*3];
      for(let iy=0;iy<3;iy++)for(let ix=0;ix<3;ix++){
        const sw=ix===1?iw:1,sh=iy===1?ih:1;
        const dw=ex[ix+1]-ex[ix],dh=ey[iy+1]-ey[iy];
        if(dw>0&&dh>0)ctx.drawImage(img,ix===2?iw-1:0,iy===2?ih-1:0,sw,sh,ex[ix],ey[iy],dw+.4,dh+.4);
      }
      if (open>0 && rooms[i+1]){
        ctx.save();ctx.beginPath();ctx.rect(x+c.left*scale,y+c.top*scale,(c.right-c.left)*scale,(c.bottom-c.top)*scale);ctx.clip();
        paint(i+1);ctx.restore();
        for(const [l,t,r,b,du,dv] of panels(c,open)){
          if(r>l&&b>t)ctx.drawImage(img,(l+du)*iw/SIZE,(t+dv)*ih/SIZE,(r-l)*iw/SIZE,(b-t)*ih/SIZE,x+l*scale,y+t*scale,(r-l)*scale,(b-t)*scale);
        }
      }
      ctx.drawImage(plate,x+(c.pc-c.pw/2)*scale,y+c.pt*scale,c.pw*scale,c.ph*scale);
    }
    paint(0);
  };
}

export function createScene(room,redraw){
  let canvas=room.querySelector('canvas'),gpu=gpuRenderer(canvas),render=gpu;
  if(!render){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;render=flatRenderer(canvas);}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();});
  canvas.addEventListener('webglcontextrestored',()=>{gpu=gpuRenderer(canvas);render=gpu;redraw();});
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
    const w=Math.min(screenW,screenH*1.42),h=Math.min(screenH,screenW*1.48);
    if(w!==lastW||h!==lastH){const ratio=Math.min(window.devicePixelRatio||1,1.75,1800/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));lastW=w;lastH=h;}
    const base=Math.max(w,h)/SIZE;
    const zoom=s.zoom||0,maxScale=Math.min(w*.54/c.pw,h*.74/c.ph);
    const scale=mix(base,Math.max(base,maxScale),zoom);
    const aimX=mix(160,c.pc,zoom),aimY=mix(160,c.pt+c.ph/2,zoom);
    const ox=w/2+(mix(c.seam,n.seam,advance)-aimX)*scale,oy=h/2+(mix(c.horizon,n.horizon,advance)-aimY)*scale;
    const yaw=(s.phase==='walk'?s.walkYaw*(1-q):s.yaw)*(1-zoom),pitch=(s.phase==='walk'?s.walkPitch*(1-q):s.pitch)*(1-zoom);
    const view={w,h,f:F*scale,z:advance*step,ox,oy,yaw,pitch,bob};
    render(view,rooms);
    layer.hidden=s.phase!=='idle';
    const left=c.pc-c.pw/2,top=c.pt;
    function projected(a,b){
      const x=(left+a*c.pw-c.seam)*c.depth/F,y=(c.horizon-top-b*c.ph)*c.depth/F-bob,z=c.depth;
      if(!gpu)return [(ox+(left+a*c.pw-c.seam)*scale-Math.tan(yaw)*view.f)*z,(oy+(top+b*c.ph-c.horizon)*scale+Math.tan(pitch)*view.f+bob*view.f/z)*z,z];
      const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const depth=x*sy+z*cy,rz=y*sp+depth*cp;
      return [ox*rz+view.f*(x*cy-z*sy),oy*rz-view.f*(y*cp-depth*sp),rz];
    }
    if(!layer.hidden){
      const a=projected(0,0),b=projected(1,0),d=projected(0,1);
      const ux=b.map((v,i)=>(v-a[i])/100),uy=d.map((v,i)=>(v-a[i])/100);
      layer.style.transform='scale('+screenW/w+','+screenH/h+') matrix3d('+[ux[0],ux[1],0,ux[2],uy[0],uy[1],0,uy[2],0,0,1,0,...a.slice(0,2),0,a[2]].join(',')+')';
      const small=Math.abs(b[0]/b[2]-a[0]/a[2])<85;
      inspect.hidden=Boolean(s.focus)||!small;
      choices.inert=!inspect.hidden;
      choices.hidden=!inspect.hidden;
    }
  };
}
