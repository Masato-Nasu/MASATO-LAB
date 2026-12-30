// VIRTUAL ARENA の絵: 光・空・床・装甲の質感・火花・仕上げの光のにじみ。遊びの計算には関わらない
{const T=THREE,sh=T.Color.prototype.setHex;T.Color.prototype.setHex=function(h){return sh.call(this,h).convertSRGBToLinear()}} // 色指定をすべて線形の光として扱う
window.GFX=(()=>{
const T=THREE,H=(c,k=1)=>new T.Color(c).multiplyScalar(k),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const NOISE='float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}\n';
/* ---------- 装甲と建物の表面: パネルの継ぎ目、面ごとの色むら、ふちの光 ---------- */
const rim={value:H(0x88aaff,.5)};
function panel({color=0xffffff,s=.42,rough=.4,metal=.2,vertex=false,world=false,win=0,winC=0xffb45e,dirt=.3,line=.6}={}){
  const m=new T.MeshStandardMaterial({color,vertexColors:vertex,roughness:rough,metalness:metal,envMapIntensity:.9});m.extensions={derivatives:true};
  const u={uS:{value:s},uWin:{value:win},uWinC:{value:H(winC)},uDirt:{value:dirt},uLine:{value:line},uWorld:{value:world?1:0},uRim:rim,uArmor:{value:vertex?1:0}};m.userData.u=u;
  m.onBeforeCompile=S=>{Object.assign(S.uniforms,u);
    S.vertexShader='varying vec3 vOP,vON;uniform float uWorld;\n'+S.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=uWorld>.5?(modelMatrix*vec4(position,1.)).xyz:position;vON=uWorld>.5?mat3(modelMatrix)*normal:normal;');
    S.fragmentShader='varying vec3 vOP,vON;uniform float uS,uWin,uDirt,uLine,uArmor;uniform vec3 uWinC,uRim;\n'+NOISE+S.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      vec3 an=abs(normalize(vON));vec2 q=an.x>an.y&&an.x>an.z?vOP.zy:an.y>an.z?vOP.xz:vOP.xy;
      // 四角い升を、縦か横に不規則に割って装甲板の継ぎ目にする
      float big=uS*2.2;vec2 g=q/big+vec2(.31,.17),id=floor(g),f=fract(g),sz=vec2(big);
      for(int i=0;i<3;i++){float k=h2(id+float(i)*7.13+.5),c=.32+.36*h2(id*1.7+float(i)*3.1);if(k<.16)break;bool X=sz.x*(.75+.5*h2(id+2.2))>sz.y;float v=X?f.x:f.y,hi=step(c,v),l=mix(c,1.-c,hi),nv=(v-c*hi)/l;if(X){f.x=nv;sz.x*=l;}else{f.y=nv;sz.y*=l;}id+=vec2(hi*13.7+float(i)*3.3+1.1,hi*5.1+2.7);}
      float ka=h2(id+.37),kb=h2(id+9.1);vec2 e=min(f,1.-f)*sz;float d=min(e.x,e.y),w=min(uS*.018,.009),aa=fwidth(q.x)+fwidth(q.y),far=1.-smoothstep(uS*.12,uS*.6,aa),ln=(1.-smoothstep(w,w+aa*.7,d))*far;
      float slot=step(.84,ka)*step(sz.y*.18,e.y)*step(sz.x*.2,e.x)*step(.5,fract(f.y*sz.y/uS*6.))*far;
      float gr=fbm(q*2.2/uS*.42+3.),lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
      diffuseColor.rgb*=(.88+.17*kb)*(1.-uLine*ln)*(1.-.5*slot)*(1.-uDirt*smoothstep(.42,.75,gr));
      float roughnessFactor=clamp(roughness+(kb-.5)*.22+gr*uDirt*.4,.08,1.);float bare=uArmor*(1.-smoothstep(.05,.12,lum))*step(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b),.05);roughnessFactor=mix(roughnessFactor,.34,bare);`)
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(metalness,.85,bare);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*2.4,bare);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=uRim*pow(1.-nv,3.)*(.35+.65*clamp(vON.y*.5+.5,0.,1.))*uArmor;
      if(uWin>0.&&an.y<.5){vec2 k=q/vec2(1.5,1.15),c=floor(k),z=fract(k);float on=step(1.-uWin,h2(c+floor(vOP.xz/9.)*3.7)),in1=step(.16,z.x)*step(z.x,.84)*step(.24,z.y)*step(z.y,.76);totalEmissiveRadiance+=mix(uWinC,uWinC.bgr,step(.86,h2(c+4.4)))*on*in1*(.35+1.1*h2(c+2.));diffuseColor.rgb*=1.-.6*in1;}}`)};
  return m}
/* ---------- 舞台ごとの空気 ---------- */
const AIR={
 ailes:{top:0x0a2c9c,mid:0x3f8be8,low:0xcfe6ff,sun:[-.45,.42,-.8],sc:0xfff1d6,si:2.1,hs:0x9cc4ff,hg:0x8e9dbb,hi:.5,cloud:.35,cc:0xffffff,star:0,fog:0xb5d4fa,f:[60,190],rim:0x9fd0ff,floor:0xaab4c4,line:0x2fa8ff,kind:0,refl:.3,ex:.92},
 crow:{top:0x0a0620,mid:0x2c0e48,low:0x6a2066,sun:[.5,.5,-.7],sc:0xe2d8ff,si:1.9,hs:0xa590ff,hg:0x7a3a68,hi:1.35,cloud:.75,cc:0x8a2d7c,star:1,fog:0x4a1550,f:[36,130],rim:0xff62c0,floor:0x4a4458,line:0xff4fae,kind:1,refl:.95,ex:1.2},
 bastion:{top:0x2f4a86,mid:0xe08a4c,low:0xffc98a,sun:[-.72,.27,-.62],sc:0xffb46a,si:3,hs:0x8fa6d8,hg:0x9a6a3e,hi:.5,cloud:.6,cc:0xffd2a0,star:0,fog:0xe0a06a,f:[45,175],rim:0xffb070,floor:0xb08a5c,line:0x5a4028,kind:2,refl:0,ex:.95},
 lumina:{top:0x04303c,mid:0x0b7484,low:0x9fece9,sun:[.35,.8,.45],sc:0xffffff,si:1.9,hs:0xc4fbff,hg:0x9ec4c8,hi:.5,cloud:.2,cc:0xb6ffff,star:.4,fog:0x5fb9c0,f:[50,150],rim:0x9ffcff,floor:0xc3d0d4,line:0x16c5c9,kind:3,refl:.55,ex:.92}};
const setup=(ren,scene,cam,sun,hemi)=>{
  const gl=ren.getContext(),gl2=ren.capabilities.isWebGL2,Q={level:0,slow:0,n:0};
  const RTo={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
  let post=gl2&&!window.GFX_PLAIN;if(post){const t=new T.WebGLRenderTarget(4,4,RTo);ren.setRenderTarget(t);post=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;ren.setRenderTarget(null);t.dispose()}
  if(!post){ren.toneMapping=T.ACESFilmicToneMapping;ren.outputEncoding=T.sRGBEncoding}
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0022;sun.shadow.normalBias=.05;sun.shadow.radius=2.5;Object.assign(sun.shadow.camera,{near:5,far:150});scene.add(sun.target);
  const lamp=new T.PointLight(0xffffff,0,26,1.8);scene.add(lamp);
  /* 空 */
  const su={top:{value:H(0)},mid:{value:H(0)},low:{value:H(0)},sd:{value:new T.Vector3(0,1,0)},sc:{value:H(0)},cc:{value:H(0)},cl:{value:0},st:{value:0},t:{value:0}};
  const skyM=new T.ShaderMaterial({uniforms:su,side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;uniform vec3 top,mid,low,sd,sc,cc;uniform float cl,st,t;\n'+NOISE+`void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(low,mid,smoothstep(-.01,.2,y));c=mix(c,top,smoothstep(.12,.75,y));
      float s=max(dot(v,sd),0.);c+=sc*(pow(s,1400.)*14.+pow(s,90.)*.55+pow(s,9.)*.2);
      if(y>.015){vec2 p=v.xz/(y+.13);float n=fbm(p*1.15+vec2(t*.006,0.)),n2=fbm(p*1.15+sd.xz*.22+vec2(t*.006,0.)),a=smoothstep(.62-cl*.3,.92-cl*.2,n)*smoothstep(.015,.14,y);c=mix(c,cc*(.55+clamp((n-n2)*3.,-.3,.7))+sc*pow(s,8.)*.35,a*.85);
        if(st>0.){vec2 k=v.xz/(abs(y)+.4)*70.;float q=h2(floor(k));c+=st*step(.988,q)*smoothstep(.45,.05,length(fract(k)-.5))*(1.-a)*1.6;}}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`});
  const sky=new T.Mesh(new T.SphereGeometry(250,32,20),skyM);sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
  /* 床の映り込み */
  const mir=new T.WebGLRenderTarget(8,8,RTo),mcam=new T.PerspectiveCamera(),mm=new T.Matrix4(),floorU={uMir:{value:mir.texture},uMM:{value:mm},uRe:{value:0},uKind:{value:0},uL:{value:H(0)},uLim:{value:40},uT:{value:0}};let floor=null,air=AIR.ailes;
  function makeFloor(a,lim){
    const m=new T.MeshStandardMaterial({color:a.floor,roughness:a.kind===2?.92:.36,metalness:.05,envMapIntensity:a.kind===2?.35:.6});m.extensions={derivatives:true};
    m.onBeforeCompile=S=>{Object.assign(S.uniforms,floorU);S.vertexShader='varying vec3 vW;varying vec4 vM;uniform mat4 uMM;\n'+S.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vM=uMM*vec4(vW,1.);');
      S.fragmentShader='varying vec3 vW;varying vec4 vM;uniform sampler2D uMir;uniform float uRe,uKind,uLim,uT;uniform vec3 uL;\n'+NOISE+`float ln(float v,float p,float w){float d=abs(fract(v/p-.5)-.5)*p,a=fwidth(v);return(1.-smoothstep(w,w+a*1.2,d))*min(1.,w*2.5/a);}\n`+S.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        vec2 p=vW.xz;float R=length(p),sq=max(abs(p.x),abs(p.y)),aa=fwidth(p.x)+fwidth(p.y),near=1.-smoothstep(.12,.7,aa);float n=fbm(p*.32),n2=fbm(p*2.7+9.);vec3 glow=vec3(0.);float wet=1.,rg=roughness;
        vec2 t3=floor(p/3.),t6=floor((p+vec2(0.,3.*mod(floor(p.x/6.),2.)))/6.);float cell=h2(t3+31.);
        float edge=smoothstep(uLim-.55,uLim-.5,sq)*(1.-smoothstep(uLim-.3,uLim-.25,sq));
        if(uKind<.5){float l=max(ln(p.x,3.,.03),ln(p.y,3.,.03)),l2=max(ln(p.x,12.,.09),ln(p.y,12.,.09)),b=step(.8,cell);
          diffuseColor.rgb*=(.86+.2*cell)*(1.-.5*l)*(.86+.24*n);vec2 z=abs(fract(p/3.)-.5);diffuseColor.rgb*=1.-.35*b*step(z.x,.3)*step(z.y,.3)*step(.5,fract(p.y*2.))*near;
          float a1=fwidth(R),c1=1.-smoothstep(.09,.09+a1,abs(R-9.)),c2=1.-smoothstep(.3,.3+a1,abs(R-10.)),c3=(1.-smoothstep(.05,.05+a1,abs(R-19.5)))*step(.4,fract(atan(p.y,p.x)*5.0929));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.09,.35),c2*step(.12,abs(fract(atan(p.y,p.x)*1.2732)-.5)));glow+=uL*(l2*.75+c1*1.5+c3*1.2);rg=.44+.2*cell+.15*n2;}
        else if(uKind<1.5){float pud=smoothstep(.5,.6,n);float cr=smoothstep(.022,.0,abs(fbm(p*.55+4.)-.5))*near;diffuseColor.rgb*=(.55+.9*n2)*(1.-.55*cr)*(1.-.5*pud);
          float road=(1.-smoothstep(.16,.16+aa,abs(abs(p.x)-3.4)))*step(.35,fract(p.y/4.))+(1.-smoothstep(.16,.16+aa,abs(abs(p.y+1.)-13.)))*step(.35,fract(p.x/4.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.47,.42),clamp(road,0.,1.)*.55*smoothstep(.2,.55,n2+.12)*(1.-pud));
          float gx=max(ln(p.x,6.,.035),ln(p.y,6.,.035));glow+=uL*gx*.13*smoothstep(.35,.6,n);rg=mix(.62,.2,pud);wet=.18+.82*pud;}
        else if(uKind<2.5){float sand=smoothstep(.34,.58,n+.22*n2),l=max(ln(p.x,6.,.07),ln(p.y,6.,.07)),cr=smoothstep(.02,0.,abs(fbm(p*.4+2.)-.48));vec3 con=vec3(.30,.27,.22)*(.75+.4*h2(floor(p/6.)+3.))*(1.-.6*l)*(1.-.6*cr)*(.75+.5*n2);
          float rip=sin(p.x*2.6+p.y*1.1+n*22.)*.5+.5;diffuseColor.rgb=mix(con,diffuseColor.rgb*(.82+.22*rip*near+.2*n2),sand);rg=.95;float y=1.-smoothstep(.22,.22+aa,abs(R-14.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.42,.05),y*(1.-sand)*.7*step(.3,n2));}
        else{float l=max(ln(p.x,2.,.018),ln(p.y,2.,.018)),l2=max(ln(p.x,10.,.07),ln(p.y,10.,.07));diffuseColor.rgb*=(.93+.09*h2(floor(p/2.)))*(1.-.3*l)*(.95+.08*n);float a1=fwidth(R);
          float cx=step(max(min(abs(p.x),abs(p.y))-1.,max(abs(p.x),abs(p.y))-3.4),0.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.27,.02),cx*.85);glow+=uL*(l2*.55+(1.-smoothstep(.1,.1+a1,abs(R-5.4)))*1.3);rg=.3+.14*n2;}
        glow+=uL*edge*2.6;float roughnessFactor=rg;`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular*.22,vec3(.5));')
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`if(uRe>0.){float nv=clamp(dot(floorUp(),normalize(vViewPosition)),0.,1.),fr=.12+.88*pow(1.-nv,3.);vec2 uvm=vM.xy/vM.w+(vec2(n2,vn(p*3.1+5.))-.5)*.018*(rg+.1);vec3 r=texture2D(uMir,uvm).rgb*.4+(texture2D(uMir,uvm+vec2(0.,.006+.02*rg)).rgb+texture2D(uMir,uvm-vec2(0.,.006+.02*rg)).rgb+texture2D(uMir,uvm+vec2(.004+.01*rg,0.)).rgb+texture2D(uMir,uvm-vec2(.004+.01*rg,0.)).rgb)*.15;outgoingLight=mix(outgoingLight,min(r,vec3(6.)),clamp(uRe*fr*wet*(1.-rg*.45),0.,.9));}
        gl_FragColor=vec4(min(outgoingLight,vec3(3.)),diffuseColor.a);`)
      .replace('void main() {','vec3 floorUp(){return normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);}\nvoid main() {')};
    const f=new T.Mesh(new T.PlaneGeometry(lim*2+4,lim*2+4),m);f.rotation.x=-Math.PI/2;f.receiveShadow=true;return f}
  /* 舞台の組み立て */
  const pm=new T.PMREMGenerator(ren);let env=null;
  function stage(id,world,lim){const a=air=AIR[id];su.top.value.setHex(a.top);su.mid.value.setHex(a.mid);su.low.value.setHex(a.low);su.sc.value.setHex(a.sc);su.cc.value.setHex(a.cc);su.sd.value.set(...a.sun).normalize();su.cl.value=a.cloud;su.st.value=a.star;
    scene.background=null;scene.fog=new T.Fog(a.fog,...a.f);sun.color.setHex(a.sc);sun.intensity=a.si;hemi.color.setHex(a.hs);hemi.groundColor.setHex(a.hg);hemi.intensity=a.hi;rim.value.copy(H(a.rim,id==='crow'?1.5:.5));
    {const s=new T.Scene(),d=new T.Mesh(sky.geometry,skyM),g=new T.Mesh(new T.CircleGeometry(200,40),new T.MeshBasicMaterial({color:H(a.floor,id==='crow'?.5:.6)}));g.rotation.x=-Math.PI/2;g.position.y=-3;s.add(d,g);const tm=ren.toneMapping,oe=ren.outputEncoding;ren.toneMapping=T.NoToneMapping;env?.dispose();env=pm.fromScene(s,.02,1,400);ren.toneMapping=tm;ren.outputEncoding=oe;scene.environment=env.texture;g.geometry.dispose();g.material.dispose()}
    floorU.uKind.value=a.kind;floorU.uL.value.copy(H(a.line,id==='crow'?1.5:1.1));floorU.uLim.value=lim+1.6;floor=makeFloor(a,lim);world.add(floor);
    // 足場の側面
    const side=new T.Mesh(new T.BoxGeometry(lim*2+4,5,lim*2+4),panel({color:id==='crow'?0x1a1424:id==='bastion'?0x6a5438:0x8c99ad,s:2.4,world:true,rough:.5}));side.position.y=-2.52;world.add(side);return a}
  /* ---------- 火花・煙 ---------- */
  const N=700,pp=new Float32Array(N*3),pc=new Float32Array(N*4),ps=new Float32Array(N),D=Array.from({length:N},()=>({t:1,l:1,v:[0,0,0],g:0,k:1}));let pi=0;
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('aC',new T.BufferAttribute(pc,4));pg.setAttribute('aS',new T.BufferAttribute(ps,1));
  const pmat=new T.ShaderMaterial({uniforms:{k:{value:400}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:'attribute vec4 aC;attribute float aS;varying vec4 c;uniform float k;void main(){c=aC;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(aS*k/max(.1,-m.z),420.);}',fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);a*=a;gl_FragColor=vec4(c.rgb*a,abs(c.a)*a);}'});
  const pts=new T.Points(pg,pmat);pts.frustumCulled=false;pts.renderOrder=6;scene.add(pts);
  function emit(x,y,z,vx,vy,vz,life,size,col,o={}){const i=pi++%N,d=D[i];d.t=0;d.l=life;d.v=[vx,vy,vz];d.g=o.g||0;d.k=o.drag??2;d.s=size;d.gs=o.grow||0;d.c=col;d.a=o.a||0;pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;if(o.floor)d.fl=1;else d.fl=0}
  const R=(k=1)=>(Math.random()-.5)*2*k;
  const spark=(x,y,z,c,n=10,v=14,s=.45)=>{const k=H(c,5);for(let j=0;j<n;j++)emit(x,y,z,R(v),R(v)*.8+v*.3,R(v),.18+Math.random()*.35,s*(.5+Math.random()),k,{g:26,drag:2.5,floor:1})};
  const smoke=(x,y,z,n=6,v=5,s=2,c,a=.3)=>{const k=H(c??air.fog,.55);for(let j=0;j<n;j++)emit(x+R(.8),y+Math.random()*.4,z+R(.8),R(v),Math.random()*v*.35,R(v),.5+Math.random()*.6,s*(.6+Math.random()*.7),k,{drag:3,grow:3.2,a})};
  const lit={k:0};const flash=(x,y,z,c,k=3)=>{if(k<lit.k)return;lamp.position.set(x,y,z);lamp.color.setHex(c);lit.k=k};
  const ringT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),q=g.createRadialGradient(128,128,0,128,128,127);for(const[a,b]of[[0,0],[.55,0],[.8,28],[.93,120],[.965,255],[.985,120],[1,0]])q.addColorStop(a,`rgb(${b},${b},${b})`);g.fillStyle=q;g.fillRect(0,0,256,256);return new T.CanvasTexture(c)})();
  const waves=Array.from({length:5},()=>{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:ringT,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.visible=false;m.t=9;scene.add(m);return m});let wi=0;
  const wave=(x,y,z,c,r=6,flat=true,life=.45)=>{const m=waves[wi++%5];m.t=0;m.l=life;m.r=r;m.flat=flat;m.visible=true;m.position.set(x,y,z);m.material.color.copy(H(c,2.6))};
  const boom=(x,y,z,c,big=1)=>{spark(x,y,z,c,22*big|0,20*big,.6);const h=H(c,3);for(let j=0;j<10*big;j++)emit(x+R(),y+R(),z+R(),R(7*big),R(6*big)+2,R(7*big),.25+Math.random()*.3,2.6*big,h,{drag:4,grow:2,a:.15});smoke(x,y,z,8*big|0,7*big,2.6,0x55525c,.45);wave(x,y,z,c,6*big,false);flash(x,y,z,c,5*big)};
  /* ---------- 弾の光 ---------- */
  const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.25,'#999');q.addColorStop(.6,'#222');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})(),hm={};
  function aura(m,c,s){const k=c;hm[k]=hm[k]||new T.SpriteMaterial({map:halo,color:H(c,1.7),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false});const p=new T.Sprite(hm[k]),q=m.scale.x||1;p.scale.setScalar(s/q);m.add(p);return m}
  const band=(()=>{const c=document.createElement('canvas');c.width=4;c.height=64;const g=c.getContext('2d'),q=g.createLinearGradient(0,64,0,0);q.addColorStop(0,'#fff');q.addColorStop(.18,'#aaa');q.addColorStop(.6,'#333');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,4,64);return new T.CanvasTexture(c)})();
  const ringMat=c=>new T.MeshBasicMaterial({map:band,color:H(c,3.4),side:T.DoubleSide,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending,fog:false});
  /* ---------- 噴射炎 ---------- */
  const JET={ailes:[.25,2.68,.8],crow:[.22,2.35,.4],bastion:[.28,1.96,.95],lumina:[.38,2.62,1.05]},jc={ailes:0x46d8ff,crow:0xff4bab,bastion:0xff9326,lumina:0x46e8ff},coneG=new T.ConeGeometry(1,1,14,1,true).rotateX(Math.PI/2).translate(0,0,.5);
  function arm(J){const c=JET[J.id];if(!c)return;const b=J.body,pv=b.userData.pivot;J.jets=[];for(const s of[1,-1]){const g=new T.Group();g.position.set(c[0]*s,c[1]-pv[1],c[2]-pv[2]);for(const[r,l,k,o]of[[.3,1,1.6,.55],[.15,.7,5,1]]){const m=new T.Mesh(coneG,new T.MeshBasicMaterial({color:H(jc[J.id],k),transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));m.scale.set(r,r,l);g.add(m)}g.rotation.x=.35;b.add(g);J.jets.push(g)}J.jp=0;
    J.root.traverse(m=>{if(m.isMesh&&!m.material.transparent&&m.material.isMeshStandardMaterial){m.castShadow=true;m.receiveShadow=true}})}
  const w3=new T.Vector3();
  function jets(J,on,dt,t){if(!J?.jets)return;J.jp+=((on?1:.16)-J.jp)*(1-Math.exp(-dt*18));for(const g of J.jets){const q=J.jp*(1+.18*Math.sin(t*70+g.position.x*9));g.scale.set(.6+q*.7,.6+q*.7,.25+q*2.7);if(on&&dt>0&&Math.random()<dt*55){g.getWorldPosition(w3);emit(w3.x+R(.15),w3.y+R(.15),w3.z+R(.15),R(2),R(2)-1,R(2),.28+Math.random()*.2,.9,H(jc[J.id],1.6),{grow:-.5})}}}
  /* ---------- 仕上げ ---------- */
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',qs=new T.Scene(),qm=new T.Mesh(new T.PlaneGeometry(2,2)),qc=new T.Camera();qm.frustumCulled=false;qs.add(qm);const sm=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false});
  const pre=sm({m:{value:null},px:{value:new T.Vector2()}},'uniform sampler2D m;uniform vec2 px;varying vec2 v;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*2.*px;vec3 s=min(texture2D(m,v+o).rgb,vec3(24.));c+=s/(1.+max(s.r,max(s.g,s.b))*.12);}c*=.25;float b=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.7,3.,b),1.);}'),
   dn=sm({m:{value:null},px:{value:new T.Vector2()}},'uniform sampler2D m;uniform vec2 px;varying vec2 v;void main(){gl_FragColor=vec4((texture2D(m,v+px).rgb+texture2D(m,v-px).rgb+texture2D(m,v+vec2(px.x,-px.y)).rgb+texture2D(m,v+vec2(-px.x,px.y)).rgb)*.25,1.);}'),
   up=sm({m:{value:null},px:{value:new T.Vector2()}},'uniform sampler2D m;uniform vec2 px;varying vec2 v;void main(){vec3 c=texture2D(m,v).rgb*4.;c+=(texture2D(m,v+vec2(px.x,0.)).rgb+texture2D(m,v-vec2(px.x,0.)).rgb+texture2D(m,v+vec2(0.,px.y)).rgb+texture2D(m,v-vec2(0.,px.y)).rgb)*2.;c+=texture2D(m,v+px).rgb+texture2D(m,v-px).rgb+texture2D(m,v+vec2(px.x,-px.y)).rgb+texture2D(m,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.,1.);}'),
   fin=sm({m:{value:null},b:{value:null},ex:{value:1},sp:{value:0},t:{value:0}},'uniform sampler2D m,b;uniform float ex,sp,t;varying vec2 v;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec2 d=v-.5;vec3 c=texture2D(m,v).rgb;if(sp>.01){float e=smoothstep(.12,.7,length(d))*sp;c*=.2;for(int i=1;i<5;i++)c+=texture2D(m,v-d*float(i)*.028*e).rgb*.2;}c+=texture2D(b,v).rgb*.42;c*=ex*(1.-.5*pow(length(d*vec2(1.,.9))*1.25,2.6));c=aces(c*.78);c=pow(c,vec3(1./2.2));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.1);c+=(fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(c,1.);}');
  up.blending=T.AdditiveBlending;up.transparent=true;
  let main=null,mips=[],vw=1,vh=1;const pass=(mt,tex,to,x,y)=>{mt.uniforms.m.value=tex;mt.uniforms.px?.value.set(x,y);qm.material=mt;ren.setRenderTarget(to);ren.render(qs,qc)};
  function resize(w,h){vw=w;vh=h;const dpr=Math.min([2,2,1.5,1.1,.85][Q.level],window.devicePixelRatio||1);ren.setPixelRatio(dpr);ren.setSize(w,h,false);if(!post)return;const W=Math.round(w*dpr),h2=Math.round(h*dpr);main?.dispose();mips.forEach(m=>m.dispose());
    main=new T.WebGLMultisampleRenderTarget(W,h2,{...RTo,stencilBuffer:true});main.samples=Q.level<3?4:2;mips=[];let a=W>>1,b=h2>>1;for(let i=0;i<5&&a>4&&b>4;i++){mips.push(new T.WebGLRenderTarget(a,b,{...RTo,depthBuffer:false}));a>>=1;b>>=1}
    const k=Math.min(1,560/Math.max(w,h));mir.setSize(Math.round(w*k),Math.round(h*k));pmat.uniforms.k.value=h2*.9}
  let speed=0;const FRONT=new T.Vector3(-.5,.62,.75);const v1=new T.Vector3(),v2=new T.Vector3();
  function reflect(){cam.updateMatrixWorld();cam.getWorldPosition(v1);cam.getWorldDirection(v2);const y=v1.y;mcam.position.set(v1.x,-y,v1.z);mcam.up.set(0,1,0).applyQuaternion(cam.quaternion);mcam.up.y*=-1;v2.y*=-1;mcam.lookAt(v2.add(mcam.position));mcam.projectionMatrix.copy(cam.projectionMatrix);mcam.updateMatrixWorld();mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
    mm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);const hide=[];for(const o of api.noMirror){if(o.visible){o.visible=false;hide.push(o)}}floor.visible=false;sky.position.copy(mcam.position);const au=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;floorU.uRe.value=0;ren.setRenderTarget(mir);ren.clear();ren.render(scene,mcam);ren.shadowMap.autoUpdate=au;floor.visible=true;for(const o of hide)o.visible=true}
  // s: {time,P,F,on,me,you,dash,fdash}
  let py=0,fy=0,step=0;
  function frame(dt,s){su.t.value=s.time;floorU.uT.value=s.time;fin.uniforms.t.value=s.time%7;const{P,F}=s;
    for(let i=0;i<N;i++){const d=D[i];if(d.t>=d.l){if(ps[i]){ps[i]=0;pc[i*4]=pc[i*4+1]=pc[i*4+2]=pc[i*4+3]=0}continue}d.t+=dt;const k=Math.exp(-d.k*dt),q=clamp(1-d.t/d.l,0,1);d.v[1]-=d.g*dt;for(let j=0;j<3;j++){d.v[j]*=k;pp[i*3+j]+=d.v[j]*dt}if(d.fl&&pp[i*3+1]<.05){pp[i*3+1]=.05;d.v[1]*=-.45}ps[i]=Math.max(0,d.s*(1+d.gs*(1-q)));const e=q*(d.a?Math.min(1,(1-q)*8):1);pc[i*4]=d.c.r*(d.a?e*d.a:q);pc[i*4+1]=d.c.g*(d.a?e*d.a:q);pc[i*4+2]=d.c.b*(d.a?e*d.a:q);pc[i*4+3]=d.a*e}
    for(const k in pg.attributes)pg.attributes[k].needsUpdate=true;
    for(const m of waves)if(m.visible){m.t+=dt;const q=m.t/m.l;if(q>=1){m.visible=false;continue}const e=1-Math.pow(1-q,3);m.scale.setScalar(Math.max(.01,m.r*e));m.material.opacity=(1-q)*(1-q);if(m.flat)m.rotation.set(-Math.PI/2,0,0);else m.quaternion.copy(cam.quaternion)}
    lit.k*=Math.exp(-dt*11);lamp.intensity=lit.k<.02?0:lit.k;
    if(s.on){const land=(x,z,o)=>{smoke(x,.2,z,10,9,1.8);wave(x,.12,z,air.rim,4.6,true,.35)};if(py>.6&&P.y<=0)land(P.x,P.z);if(fy>.6&&F.y<=0)land(F.x,F.z);
      step+=dt;if(step>.045){step=0;if(s.dash&&P.y<1)smoke(P.x,.15,P.z,1,2.5,1.5);if(s.fdash&&F.y<1)smoke(F.x,.15,F.z,1,2.5,1.5)}}
    py=P.y;fy=F.y;jets(s.me,s.dash||P.y>.3&&P.vy>-4,dt,s.time);if(s.on)jets(s.you,s.fdash||F.y>.3&&F.vy>0&&!F.down,dt,s.time);
    speed+=((s.dash&&s.on?1:0)-speed)*(1-Math.exp(-dt*9));fin.uniforms.sp.value=speed;
    // 影は二機のあいだを中心に落とす
    const mx=s.on?(P.x+F.x)/2:0,mz=s.on?(P.z+F.z)/2:0,r=s.on?clamp(Math.ceil((Math.hypot(P.x-F.x,P.z-F.z)/2+9)/6)*6,18,48):8,c=sun.shadow.camera;if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix()}
    const front=!s.on;sun.intensity=front?1.35:air.si;const st=r*2/2048*4,gx=Math.round(mx/st)*st,gz=Math.round(mz/st)*st,d=front?FRONT:su.sd.value;sun.target.position.set(gx,0,gz);const el=Math.max(d.y,.5);v1.set(d.x,el,d.z).normalize();sun.position.set(gx+v1.x*80,v1.y*80,gz+v1.z*80)}
  function pace(raw){ // 重い端末では、映り込み→解像度の順に軽くする
    if(document.hidden||raw>.4)return;if(++Q.n<50)return;Q.slow+=((raw>1/42?1:0)-Q.slow)*.03;if(Q.slow>.55&&Q.level<4){Q.level++;Q.slow=0;Q.n=0;resize(vw,vh)}}
  function render(){const re=post&&Q.level<1&&air.refl>0;if(re){reflect();floorU.uRe.value=air.refl}else floorU.uRe.value=0;sky.position.copy(cam.position);
    if(!post){ren.toneMappingExposure=air.ex;ren.render(scene,cam);return}
    ren.setRenderTarget(main);ren.clear();ren.render(scene,cam);const ac=ren.autoClear;ren.autoClear=false;let q=main,n=mips.length;pass(pre,main.texture,mips[0],1/main.width,1/main.height);for(let i=1;i<n;i++)pass(dn,mips[i-1].texture,mips[i],1/mips[i-1].width,1/mips[i-1].height);for(let i=n-1;i>0;i--)pass(up,mips[i].texture,mips[i-1],1/mips[i].width,1/mips[i].height);
    fin.uniforms.b.value=mips[0].texture;fin.uniforms.ex.value=air.ex;pass(fin,main.texture,null,0,0);ren.autoClear=ac}
  const api={stage,panel,H,spark,smoke,boom,flash,wave,aura,ringMat,arm,frame,render,resize,pace,noMirror:[],Q,AIR,post};return api};
setup.panel=panel;return setup})();
