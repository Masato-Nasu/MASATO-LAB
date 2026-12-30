import * as T from './three.module.min.js';
const cap=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y){let a=Math.imul(x+319,374761393)+Math.imul(y+127,668265263);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295}
function noise(x,y){const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)}
function fractal(x,y){let f=0,a=.52;for(let k=0;k<5;k++){f+=noise(x,y)*a;x*=2.08;y*=2.08;a*=.48}return f}
function canvasTexture(c,repeat=false){let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}return t}
export function surfaceTexture(kind){let c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d'),img=ctx.createImageData(256,256),d=img.data;
for(let y=0;y<256;y++)for(let x=0;x<256;x++){let i=(y*256+x)*4,p=hash(x,y),n=fractal(x/27,y/27),v;
if(kind==='asphalt'){v=cap(.57+(p-.5)*.14+(n-.5)*.052);if(hash(x+17,y+10)>.987)v+=.09;d[i]=v*255;d[i+1]=v*253;d[i+2]=v*250}
else if(kind==='stone'){v=.58+(p-.5)*.17+(n-.5)*.30;d[i]=v*255;d[i+1]=v*244;d[i+2]=v*221}
else if(kind==='green'){v=.55+(p-.5)*.18+(n-.5)*.55;d[i]=v*170;d[i+1]=v*215;d[i+2]=v*146}
else{v=.68+(p-.5)*.12+(n-.5)*.2;d[i]=v*207;d[i+1]=v*244;d[i+2]=v*255}d[i+3]=255}
ctx.putImageData(img,0,0);return canvasTexture(c,true)}
export function skyTexture(){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d'),im=g.createImageData(c.width,c.height),d=im.data;
for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const u=x/1024,v=y/512,h=(.5-v)*2,k=cap(h),p=(y*1024+x)*4;
let r=mix(194,28,Math.pow(k,.62)),gg=mix(223,100,Math.pow(k,.70)),b=mix(228,179,k);
if(h<0){let q=cap(-h*3);r=mix(194,72,q);gg=mix(223,101,q);b=mix(228,98,q)}
else{const cloudH=cap(1-Math.abs(h-.32)*2.35),n=fractal(u*17+Math.sin(h*9)*.12,h*7+2),cloud=cap((n-.46)*4.4)*cloudH;const shade=cap(.73+(n-.49)*1.5);r=mix(r,255*shade,cloud);gg=mix(gg,255*shade,cloud);b=mix(b,255*cap(shade+.055),cloud);let dx=Math.min(Math.abs(u-.82),1-Math.abs(u-.82)),sun=Math.exp(-(dx*dx*420+h*h*2+Math.pow(h-.33,2)*80));r=mix(r,255,sun*.48);gg=mix(gg,239,sun*.25)}
d[p]=r;d[p+1]=gg;d[p+2]=b;d[p+3]=255}g.putImageData(im,0,0);const t=canvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;return t}
export function shadowTexture(){let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),r=g.createRadialGradient(64,64,8,64,64,62);r.addColorStop(0,'rgba(0,0,0,.85)');r.addColorStop(.48,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return canvasTexture(c)}
export function smokeTexture(){let c=document.createElement('canvas');c.width=c.height=64;let g=c.getContext('2d');for(let i=0;i<18;i++){let x=16+hash(i,1)*32,y=16+hash(i,2)*32,r=12+hash(i,3)*10,grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(235,239,242,.38)');grad.addColorStop(1,'rgba(240,245,247,0)');g.fillStyle=grad;g.fillRect(0,0,64,64)}return canvasTexture(c)}
export function facadeTexture(kind){const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');const wall=['#9ca9a9','#d1c7b3','#9db6bc'][kind];g.fillStyle=wall;g.fillRect(0,0,128,256);for(let y=0;y<256;y+=24){g.fillStyle='#555d61';g.fillRect(0,y+21,128,3);for(let x=4;x<124;x+=20){let z=g.createLinearGradient(x,y,x+15,y+19);z.addColorStop(0,'#354a5b');z.addColorStop(.55,'#658398');z.addColorStop(1,'#1f374a');g.fillStyle=z;g.fillRect(x,y+3,15,17);g.fillStyle='#d9e3df';g.fillRect(x,y+3,15,1);g.fillStyle='#273946';g.fillRect(x+7,y+3,1,17);if(hash(x,y)>.82){g.fillStyle='#a2b2ab';g.fillRect(x+2,y+7,11,1)}}}return canvasTexture(c)}
export function makeMountain(cx,cz,seed,width,height){let g=new T.PlaneGeometry(width,width,26,26);g.rotateX(-Math.PI/2);const p=g.attributes.position,colors=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)/(width*.5);let h=Math.max(0,1-r)*height*(.48+fractal(x*.013+seed,z*.013-seed)*.95);h+=Math.max(0,1-r)*Math.sin(x*.037+seed)*14;p.setY(i,h);const v=fractal(x*.028+seed,z*.028);let c=new T.Color(h>height*.62?0x81938d:h>height*.31?0x50756c:0x35645b);c.multiplyScalar(.72+v*.55);colors.push(c.r,c.g,c.b)}g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));m.position.set(cx,-16,cz);return m}
// Original generated photographic texture atlas. Runtime sampling separates the four UV tiles.
export async function useTextureAtlas(textures){
 const img=new Image();img.src=new URL('./coastal-textures.jpg',import.meta.url).href;await img.decode();
 const w=img.naturalWidth/2,h=img.naturalHeight/2;
 function tile(t,x,y){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.drawImage(img,x*w+2,y*h+2,w-4,h-4,0,0,512,512);t.image=c;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.dispose();t.needsUpdate=true;} // 大きさの違う画像に差し替えるときは、先に古い分を捨てる。捨てないと写真が表示されない
 if(textures.facades){tile(textures.facades[0],0,0);tile(textures.facades[1],1,0);tile(textures.facades[2],0,0)}
 tile(textures.asphalt,0,1);tile(textures.grass,1,1);textures.asphalt.repeat.set(.65,.65);
 if(textures.land){textures.land.image=textures.grass.image;textures.land.dispose();textures.land.needsUpdate=true}
}
