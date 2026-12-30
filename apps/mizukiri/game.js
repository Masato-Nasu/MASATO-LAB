{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
let store={};try{store=JSON.parse(localStorage.mizukiri||'{}')}catch(e){}
const save=()=>{try{localStorage.mizukiri=JSON.stringify(store)}catch(e){}};
let hand=store.hand===-1?-1:1;               // 1=右手 -1=左手

/* ───────── 1. 絵 ───────── */
const cv=$('c'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const VS=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2D;
out vec4 O;
uniform vec2 R;uniform float T,F;uniform vec3 C;uniform mat3 V;
uniform vec3 sP;uniform mat3 sR;uniform float sOn;
uniform vec4 B[14];          // 波紋: x,z,経過秒,強さ
uniform sampler2D bank,peb,pebn,wn;
const float D=95.,SH=1.35,SL=.17;
const vec3 FOG=vec3(.69,.715,.71);
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 lin(vec3 c){return c*c*(c*.305+.695);}
// 対岸と空（実写の松林を95m先に立てる）
vec3 far(vec3 o,vec3 d,float lod){
 float t=(D-o.z)/max(d.z,.02);vec3 q=o+d*t;
 float y=q.y+.35*(ns(vec3(q.x*.35,1.,2.))-.5);
 float deg=y*1.62-9.;                      // 仰角へ
 vec2 uv=vec2(.305+q.x*1.62/360.,(62.-min(deg,60.))/78.);
 vec3 c=lin(textureLod(bank,uv,lod).rgb);
 c=mix(c,FOG*1.12,smoothstep(38.,60.,deg));
 float mist=.2+.5*exp(-max(y,0.)*.3)*(.55+.75*ns(vec3(q.x*.05-T*.05,y*.12,T*.04)));
 return mix(c,FOG,clamp(mist,0.,.9));
}
float shore(float x){return SH+.22*sin(x*1.1+.6)+.1*sin(x*2.7);}
vec3 pebbles(vec3 q,vec2 dx,vec2 dy,float wet,out vec3 n){
 vec2 uv=q.xz*.85;
 vec3 a=lin(textureGrad(peb,uv,dx,dy).rgb);
 vec3 m=textureGrad(pebn,uv,dx,dy).xyz*2.-1.;
 n=normalize(vec3(m.x*1.1,m.z,m.y*1.1+SL));
 float l=.52+.5*n.y-.16*n.z;
 a*=mix(1.55,.72,wet)*l*l*1.1;a=mix(a,a*a*1.5+a*.35,wet*.45);
 return a;
}
/* 石 */
float sd(vec3 p){
 float a=atan(p.z,p.x);
 float r=.030+.0024*sin(a*2.+.7)+.0014*sin(a*3.+2.1)+.0007*sin(a*5.);
 float th=.0072+.0011*sin(p.x*70.+1.)+.0008*sin(p.z*90.);
 vec2 q=vec2(length(p.xz*vec2(1.,1.13)),p.y);
 float e=length(vec2(q.x/(r+th),q.y/th*(.93)));
 float disc=length(vec2(max(q.x-r,0.),q.y))-th;
 float el=(e-1.)*th*.8;
 return mix(disc,el,.42);
}
float edge;
bool stone(vec3 o,vec3 d,out vec3 col,out float tt){
 edge=1.;float mn=1.,mt=0.;
 vec3 lo=sR*(o-sP),ld=sR*d;
 float b=dot(lo,ld),c=dot(lo,lo)-.0024,h=b*b-c;if(h<0.)return false;
 h=sqrt(h);float t=max(-b-h,0.),te=-b+h;if(te<0.)return false;
 bool hit=false;for(int i=0;i<40;i++){float s=sd(lo+ld*t);if(s<.00012){hit=true;break;}if(s<mn){mn=s;mt=t;}t+=s*.8;if(t>te)break;}
 if(!hit){float w=2.6*F/R.y*mt;if(mn>w)return false;edge=1.-mn/w;t=mt;}tt=t;
 vec3 p=lo+ld*t;vec2 e=vec2(.0004,-.0004);
 vec3 n=normalize(e.xyy*sd(p+e.xyy)+e.yyx*sd(p+e.yyx)+e.yxy*sd(p+e.yxy)+e.xxx*sd(p+e.xxx));
 float fd=smoothstep(1.4,.3,t);                      // 近い時だけ細かい肌
 vec3 g=vec3(ns(p*900.),ns(p*900.+31.),ns(p*900.+67.))-.5;
 vec3 g2=vec3(ns(p*260.),ns(p*260.+31.),ns(p*260.+67.))-.5;
 n=normalize(n+(g*.34+g2*.3)*fd);
 vec3 wp=mat3(.8,.36,-.48,-.6,.48,-.64,0.,.8,.6)*p+.006*vec3(ns(p*110.),ns(p*110.+9.),ns(p*110.+17.));
 float band=ns(vec3(p.x*60.+p.z*22.,p.y*520.,p.z*44.)),blot=ns(p*75.+5.)*.6+ns(p*170.)*.4;
 vec3 a=mix(vec3(.082,.092,.098),vec3(.225,.228,.215),smoothstep(.25,.8,blot*.65+band*.35));
 a=mix(a,vec3(.27,.215,.15),smoothstep(.5,.78,ns(wp*44.+11.)*.6+ns(wp.zxy*97.+3.)*.28+ns(wp.yzx*210.)*.12)*.38);
 float vein=abs(p.x*.8+p.z*.55+.004*sin(p.z*190.)+.003*ns(p*130.)-.009);
 a=mix(a,vec3(.55,.54,.5),smoothstep(.0013,.0003,vein)*.75);
 a*=.72+.56*ns(p*1500.)*fd+.28*(1.-fd);a+=smoothstep(.83,.95,ns(p*1150.+3.))*.14*fd;
 vec3 w=n*sR;vec3 v=d;
 float up=w.y*.5+.5;
 vec3 amb=mix(vec3(.10,.105,.095),vec3(1.12,1.16,1.17),smoothstep(.12,1.,up));
 amb+=.38*max(dot(w,normalize(vec3(-.55,.6,.35))),0.);
 col=a*amb*1.25;
 vec3 r=reflect(v,w);float fr=.035+.5*pow(1.-max(dot(-v,w),0.),5.);
 col+=fr*mix(vec3(.10,.12,.10),FOG*1.1,smoothstep(-.15,.5,r.y))*.8;
 return true;
}
void main(){
 vec2 s=(gl_FragCoord.xy*2.-R)/R.y;
 vec3 d=normalize(V*vec3(s*F,1.));
 vec3 col,sc;float st;
 vec2 px=vec2(2.*F/R.y,0.);
 bool isS=sOn>.5&&stone(C,d,sc,st);
 float ed=edge;
 if(isS&&ed>.999){col=mix(sc,FOG,1.-exp(-st*.012));}
 else if(d.y>=-.0015||(-C.y/d.y)>D-C.z+4.){col=far(C,d,0.);}
 else{
  float tw=-C.y/d.y;vec3 q=C+d*tw;
  float sh=shore(q.x);
  float tb=(-(C.z-sh)*SL-C.y)/(d.y+SL*d.z);
  vec3 n;
  bool land=tb>0.&&tb<tw;
  float t=land?tb:tw;q=C+d*t;
  // 微分は解析的に（境目の乱れを避ける）
  float fp=t*px.x*.85;vec2 rd=normalize(d.xz+1e-5);float st2=fp/max(-d.y,.05);
  vec2 dx=vec2(rd.y,-rd.x)*fp,dy=rd*st2;
  float dep=(q.z-sh)*SL;
  if(land){
   float wet=smoothstep(-.075,-.012,dep);
   col=pebbles(q,dx,dy,wet,n);
   vec3 r=reflect(d,n);col+=wet*(.03+.35*pow(1.-max(dot(-d,n),0.),5.))*FOG*smoothstep(0.,.6,r.y);
  }else{
   float stone_h=dot(textureGrad(peb,q.xz*.85,dx,dy).rgb,vec3(.33));
   float dd=dep-stone_h*.03;
   // 水面の法線（実写由来の法線画像を流れに乗せて重ねる）
   vec2 f=vec2(T*.16,0.);
   float calm=.55+.75*smoothstep(.25,.8,ns(vec3(q.xz*vec2(.12,.3)-f*.5,T*.03)));
   vec2 w=(textureGrad(wn,q.xz*.9-f*1.1+vec2(0,T*.03),dx,dy).xy-.5)*.075
        +(textureGrad(wn,q.zx*.31-f.yx*.4+vec2(T*.02,0),dx*.35,dy*.35).xy-.5)*.10
        +(textureGrad(wn,q.xz*.085-f*.1-vec2(0,T*.008),dx*.1,dy*.1).xy-.5)*.075;
   w*=calm*(.35+.65*smoothstep(0.,.12,dd));
   float foam=0.;
   for(int i=0;i<14;i++){vec4 b=B[i];if(b.w<=0.||b.z>6.)continue;
    vec2 e=q.xz-b.xy-vec2(b.z*.12,0.);float r=length(e);float c=b.z*.72,wd=.07+b.z*.12;
    if(r>c+wd*3.)continue;
    float x=(r-c)/wd,am=b.w*exp(-b.z*.62)/(1.+r*.8);
    float g=am*exp(-x*x)*cos((r-c)*(34./(1.+b.z*.55)));
    g+=am*.5*exp(-pow((r-c*.5)/wd,2.))*cos((r-c*.5)*46.);
    w+=e/(r+.01)*g*.42;
    float fr=.05+.16*sqrt(b.z);
    foam+=b.w*exp(-b.z*4.6)*smoothstep(fr,fr*.3,abs(r-fr*.75))*smoothstep(.45,.85,ns(vec3(q.xz*70.,b.z*7.))*.45+ns(vec3(q.zx*190.,b.z*9.))*.55)*.4;
   }
   n=normalize(vec3(w.x,1.,w.y));
   vec3 r=reflect(d,n);r.y=abs(r.y)+.002;r=normalize(r);
   vec3 rc=far(q,r,clamp(log2(1.+t*.02),0.,1.5));
   vec3 rs;float rt;if(sOn>.5&&stone(q+vec3(0,.0005,0),r,rs,rt))rc=mix(rs,rc,.15);
   float fr=.02+.98*pow(1.-max(dot(-d,n),0.),5.);
   vec3 rr=refract(d,n,.75);
   float path=min(max(dd,.0),2.3)/max(-rr.y,.25);
   vec3 bq=q+rr*path;vec3 bn;
   vec3 bed=pebbles(bq,dx,dy,1.,bn);
   float ca=textureLod(wn,bq.xz*.7+T*.03,1.).x*textureLod(wn,bq.xz*.8-T*.025,1.).y;
   bed*=.72+1.1*ca;
   vec3 ab=exp(-path*vec3(1.75,.95,1.12));
   vec3 under=bed*ab+vec3(.026,.048,.040)*(1.-ab);
   col=mix(under,rc,fr);
   if(dd<.012){vec3 ln;vec3 l=pebbles(q,dx,dy,1.,ln);col=mix(l+.03,col,smoothstep(-.004,.012,dd));}
   col=mix(col,vec3(.82,.86,.86),clamp(foam,0.,.8));
  }
  float mist=min(1.-exp(-t*.0075-max(t-8.,0.)*.008*(ns(vec3(q.xz*.06-vec2(T*.06,0),T*.05)))),.74);
  col=mix(col,FOG,mist);
 }
 if(isS&&ed<=.999)col=mix(col,sc,ed);
 // 仕上げ
 col*=1.13;col=col*(1.+col*.12)/(1.+col*.42);
 vec2 v=gl_FragCoord.xy/R-.5;col*=1.-.32*dot(v,v);
 col=pow(max(col,0.),vec3(1./2.2));
 col+=(fract(sin(dot(gl_FragCoord.xy+fract(T)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.014;
 O=vec4(col,1);
}`;
const DV=`#version 300 es
in vec4 a;in float k;uniform vec3 C;uniform mat3 V;uniform vec2 R;uniform float F;out float A;
void main(){vec3 p=(a.xyz-C)*V;float z=p.z;A=k;
 gl_Position=z<.1?vec4(9,9,9,1):vec4(p.x/(F*z)*R.y/R.x,p.y/(F*z),0,1);A*=smoothstep(.35,1.3,z);gl_PointSize=clamp(a.w*R.y/(F*z),1.2,k<0.?90.:9.*R.y/900.);}`;
const DF=`#version 300 es
precision mediump float;in float A;out vec4 O;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;
 float soft=step(A,0.);float al=soft>.5?-A*(1.-r)*(1.-r):A*(1.-r*r*.6);
 vec3 c=soft>.5?vec3(.9,.93,.93):mix(vec3(.42,.48,.47),vec3(.97),smoothstep(-.5,.5,-p.y+.25*r));O=vec4(c,al);}`;
let ok=!!gl,P,Q,U={},W={};
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
 if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const uni=(p,l,o)=>l.forEach(n=>o[n]=gl.getUniformLocation(p,n));
let vq,vd,bd;
async function initGL(){
 P=prog(VS,FS);Q=prog(DV,DF);
 uni(P,['R','T','F','C','V','sP','sR','sOn','B','bank','peb','pebn','wn'],U);uni(Q,['C','V','R','F'],W);
 vq=gl.createVertexArray();gl.bindVertexArray(vq);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 let l=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 vd=gl.createVertexArray();gl.bindVertexArray(vd);bd=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bd);
 l=gl.getAttribLocation(Q,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,20,0);
 l=gl.getAttribLocation(Q,'k');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,1,gl.FLOAT,false,20,16);
 const an=gl.getExtension('EXT_texture_filter_anisotropic');
 await Promise.all(['bank','peb','pebn','wn'].map(async(n,i)=>{const im=new Image;im.src=`./${n}.jpg?v=6`;await im.decode();
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  if(i==0)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  else if(an)gl.texParameteri(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);}));
}
let scale=Math.min(devicePixelRatio||1,1.75),slow=0;
let snap=null; // 撮影中だけ画面の大きさを差し替える
function size(){if(snap){cv.width=snap[0];cv.height=snap[1];return}const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}

/* ───────── 2. 音 ───────── */
let ac,master,wet,swN,noiseBuf;
function initAudio(){
 try{ac=new(window.AudioContext||webkitAudioContext)()}catch(e){return}
 ac.resume?.();const sr=ac.sampleRate;
 noiseBuf=ac.createBuffer(1,sr*4,sr);{const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 master=ac.createDynamicsCompressor();master.connect(ac.destination);
 const cb=ac.createBuffer(2,sr*1.6,sr);for(let c=0;c<2;c++){const d=cb.getChannelData(c);let y=0;for(let i=0;i<d.length;i++){y+=(Math.random()*2-1-y)*.35;d[i]=y*Math.pow(1-i/d.length,3.2)}}
 wet=ac.createConvolver();wet.buffer=cb;const wg=ac.createGain();wg.gain.value=.35;wet.connect(wg).connect(master);
 // 川の音
 for(const[f,q,g,r]of[[420,.5,.05,.13],[1500,.7,.016,.31],[190,.6,.05,.07]]){const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;s.playbackRate.value=.8+r;
  const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;const v=ac.createGain();v.gain.value=g;const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=r;og.gain.value=g*.4;o.connect(og).connect(v.gain);o.start();s.connect(b).connect(v).connect(master);s.start()}
 // 振った時の風
 {const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=500;b.Q.value=1.4;const v=ac.createGain();v.gain.value=0;s.connect(b).connect(v).connect(master);s.start();swN={b,v}}
}
function wind(w){if(!swN)return;const k=clamp((w-3)/18,0,1),t=ac.currentTime;swN.v.gain.setTargetAtTime(k*k*.55,t,.02);swN.b.frequency.setTargetAtTime(350+k*1300,t,.02)}
function burst(t,f,q,g,len,out,type='bandpass'){const s=ac.createBufferSource();s.buffer=noiseBuf;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const v=ac.createGain();
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.002);v.gain.exponentialRampToValueAtTime(.0004,t+len);s.connect(b).connect(v).connect(out);s.start(t,Math.random()*3);s.stop(t+len+.02)}
function bub(t,f0,f1,g,len,out){const o=ac.createOscillator(),v=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.004);v.gain.exponentialRampToValueAtTime(.0004,t+len);o.connect(v).connect(out);o.start(t);o.stop(t+len+.02)}
function bus(z){const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=clamp(9500-z*120,1800,9500);const g=ac.createGain();g.gain.value=1/(1+z*.035);l.connect(g);g.connect(master);g.connect(wet);setTimeout(()=>g.disconnect(),2600);return l}
function flick(k){if(ac)burst(ac.currentTime,3200,2.2,.5*k,.05,master)} // 鋭く返した時の、指先の音
let plipAt=0;
function plip(v,z,i){const now=performance.now();if(now-plipAt<24)return;plipAt=now; // 終盤の細かい連続は音を間引く
 navigator.vibrate?.(clamp(6+v,8,20));if(!ac)return;const o=bus(z),t=ac.currentTime,k=clamp(v/14,.18,1);
 burst(t,2300+v*190,.9,.75*k+.12,.05+.05*k,o);burst(t,520+v*30,1.1,.8*k,.09,o);
 bub(t,240+v*26+i*5,420+v*40+i*9,.26*k+.08,.055,o);
 for(let j=0;j<3;j++)bub(t+.03+Math.random()*.12*k,700+Math.random()*900,1100+Math.random()*1400,.05*k,.03,o)}
function plop(z,big){navigator.vibrate?.(30);if(!ac)return;const o=bus(z*.7),t=ac.currentTime;burst(t,700,.7,big?.9:.4,.22,o,'lowpass');bub(t+.05,150,430,big?.7:.42,.17,o);bub(t+.19,230,620,.22,.12,o);bub(t+.33,420,900,.1,.08,o)}

/* ───────── 3. 石の運動 ───────── */
const G=9.8;let mode='title',S=null,rip=[],drops=[],last=0,T=0,cam={x:0,y:1.12,z:-.55,p:-.16},upL=[.05,.42,.9],upS=[.05,.42,.9],backAt=0,fit={};
// 計測値 → 石の初期条件。乱数なし: 同じ振りなら必ず同じ結果。
// 速さと回転は「ほどよい振り」で頭打ち。そこから先は傾きと横振りの正確さだけで伸びる（満点で約270回）
const BEST_TILT=17;
function launch(m){
 const pv=clamp(m.v/2.5,0,1),spin=clamp(m.w/12,0,1),V=5+9.5*pv,
 q=clamp(Math.exp(-Math.pow((m.tilt-BEST_TILT)/14,2))*smooth(.35,1,m.flat),0,1),
 E0=2.3/((.06+.94*Math.pow(q,3.7))*(.35+.65*spin)),N0=Math.max(1,(V*V-3.6)/E0),
 // 理想の傾きの1度以内だけに効く伸びしろ。80回台までの採点には影響しない
 fine=1+1.25*Math.exp(-Math.pow(m.tilt-BEST_TILT,2))*smooth(.95,.998,m.flat),
 // スナップ: 力ではなく鋭さ。返しが鋭いほど最大35%増える
 kick=smooth(.2,.65,m.snap),bonus=fine*(1+.35*kick),N=N0*bonus,E=E0/bonus;
 S={m,V,E,N,spin,kick,q,x:0,y:.42,z:.6,vy:-.9-.9*(1-q),vx:hand*.12,yaw:0,n:0,wob:.04,ph:0,tilt:m.tilt*Math.PI/180,sunk:0,t:0,rest:0};
 mode='fly';rip=[];drops=[];showCount('');$('detail').textContent='';$('say').textContent='';$('hint').textContent='';$('post').hidden=true;
}
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function hit(){
 const ne=S.V*S.V-S.E,dead=S.n===0&&S.q<.12;
 rip.push({x:S.x,z:S.z,a:0,s:clamp(.3+S.V*.07,.35,1.2)});if(rip.length>14)rip.shift();
 splash(S.x,S.z,S.V,false);
 if(dead||ne<3.6){sink();return}
 S.n++;S.V=Math.sqrt(ne);S.wob=.04+.55*Math.pow(S.n/S.N,3)+.12*(1-S.spin);
 S.y=0;S.vy=S.V*.078*(S.N>89?(49.8+.015*(S.N-89))/S.N:clamp(45/S.N,.56,1));S.vx-=hand*.10/S.N;
 if(S.n===1||S.n===Math.max(2,Math.round(S.N*.12)))S.shotAt=S.t+.045;
 plip(S.V,S.z,S.n);showCount(S.n);
}
function sink(){S.sunk=1;S.sv=S.V*.35;S.vy=-.25;splash(S.x,S.z,S.n?4:9,true);rip.push({x:S.x,z:S.z,a:0,s:1.3});if(rip.length>14)rip.shift();plop(S.z,S.n<2);
 setTimeout(result,1100)}
let spAt=0;
function splash(x,z,v,big){if(!big&&T-spAt<.03)return;spAt=T;const n=big?70:Math.round(18+v*3.2);for(let i=0;i<n;i++){const a=(Math.random()-.5)*(big?6.28:2.4),u=(big?.3+Math.random()*1.1:(.25+Math.random()*.75)*v*.26);
 drops.push({x:x+Math.sin(a)*.03,y:.005,z:z+Math.cos(a)*.03,vx:Math.sin(a)*u,vz:Math.cos(a)*u,vy:(.35+Math.random()*1.25)*(big?1.5:.45+v*.062),r:.0025+Math.random()*Math.random()*.011,a:0,k:.85})}
 for(let i=0;i<5;i++)drops.push({x:x+(Math.random()-.5)*.1,y:.05,z:z+Math.random()*.2,vx:(Math.random()-.5)*.3,vz:v*.05,vy:.3+Math.random()*.4,r:.05+Math.random()*.08,a:0,k:-.16,life:.5})}
function step(dt){
 T+=dt;for(const r of rip)r.a+=dt;
 for(const d of drops){d.a+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.k>0)d.vy-=G*dt;else{d.vy*=.96}}
 drops=drops.filter(d=>d.k>0?d.y>0&&d.a<2:d.a<d.life);
 let tc={x:0,y:1.12,z:-.55,p:-.16};
 if((mode==='fly'||mode==='done')&&S){
  S.rest+=dt;S.t+=dt;S.yaw+=hand*(14+36*S.spin+34*S.kick)*dt;S.ph+=dt*17;
  while(S.rest>=.002&&!S.sunk){const h=.002;S.vy-=G*h;S.y+=S.vy*h;S.z+=S.V*h;S.x+=S.vx*h;S.rest-=h;if(S.y<=0){S.y=0;hit()}}
  if(S.sunk){S.z+=S.sv*dt;S.sv*=Math.exp(-3*dt);S.y+=S.vy*dt}
  tc={x:S.x*.9,y:.5,z:clamp(S.z-1.75,-.55,66),p:-.15};
  if(S.sunk)tc.y=.85;
 }
 const k=mode==='fly'?1-Math.exp(-dt*9):1-Math.exp(-dt*2.2);for(const i in cam)cam[i]+=(tc[i]-cam[i])*k;
 const ks=1-Math.exp(-dt*14);for(let i=0;i<3;i++)upS[i]+=(upL[i]-upS[i])*ks;
 if(mode==='done'&&performance.now()>backAt)ready();
}
// 行列（列優先・列=各軸）
function frame(){
 const cp=Math.cos(cam.p),sp=Math.sin(cam.p),F=[0,sp,cp],Up=[0,cp,-sp];
 const Vm=[1,0,0,...Up,...F];
 let on=1,p,L; // L: 石のローカル軸（世界座標）
 const hold=mode==='title'||mode==='ready';
 if(hold){const s=.27,b=Math.sin(T*1.3)*.0012,yy=mode==='title'?.012:-.036;p=[cam.x+Up[0]*yy,cam.y+F[1]*s+Up[1]*yy+b,cam.z+F[2]*s+Up[2]*yy];
  // 端末の「上」方向から最短回転
  const l=Math.hypot(...upS)||1,[x,y,z]=upS.map(v=>v/l),c=1/(1+Math.max(y,-.98));
  // R:世界→石  R*Y=(x,y,z)
  const R=[[1-x*x*c,x,-x*z*c],[-x,y,-z],[-x*z*c,z,1-z*z*c]];L=R;
 }else if(S&&!(S.sunk&&S.y<-.12)){p=[S.x,S.y+.009,S.z];
  const w=S.wob*.5,t=S.tilt*.8+Math.sin(S.ph)*w,r=Math.cos(S.ph)*w;let n=[Math.sin(r),Math.cos(t),-Math.sin(t)],l=Math.hypot(...n);n=n.map(v=>v/l);
  let a=[Math.cos(S.yaw),0,Math.sin(S.yaw)],d=a[0]*n[0]+a[2]*n[2];a=[a[0]-n[0]*d,-n[1]*d,a[2]-n[2]*d];l=Math.hypot(...a);a=a.map(v=>v/l);
  const b=[a[1]*n[2]-a[2]*n[1],a[2]*n[0]-a[0]*n[2],a[0]*n[1]-a[1]*n[0]];L=[a,n,b];
 }else{on=0;p=[0,-9,0];L=[[1,0,0],[0,1,0],[0,0,1]]}
 const f=snap||innerWidth<=innerHeight?.56:.5;
 size();gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.BLEND);gl.useProgram(P);gl.bindVertexArray(vq);
 gl.uniform2f(U.R,cv.width,cv.height);gl.uniform1f(U.T,T);gl.uniform1f(U.F,f);gl.uniform3f(U.C,cam.x,cam.y,cam.z);gl.uniformMatrix3fv(U.V,false,Vm);
 gl.uniform3fv(U.sP,p);gl.uniformMatrix3fv(U.sR,false,[0,1,2].flatMap(c=>[L[0][c],L[1][c],L[2][c]]));gl.uniform1f(U.sOn,on);
 const b=new Float32Array(56);rip.forEach((r,i)=>b.set([r.x,r.z,r.a,r.s],i*4));gl.uniform4fv(U.B,b);
 ['bank','peb','pebn','wn'].forEach((n,i)=>gl.uniform1i(U[n],i));gl.drawArrays(gl.TRIANGLES,0,3);
 if(drops.length){const a=new Float32Array(drops.length*5);drops.forEach((d,i)=>a.set([d.x,d.y,d.z,d.r*(d.k<0?1+d.a*2:1),d.k<0?d.k*(1-d.a/d.life):d.k],i*5));
  gl.useProgram(Q);gl.bindVertexArray(vd);gl.bindBuffer(gl.ARRAY_BUFFER,bd);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform3f(W.C,cam.x,cam.y,cam.z);gl.uniformMatrix3fv(W.V,false,Vm);gl.uniform2f(W.R,cv.width,cv.height);gl.uniform1f(W.F,f);gl.drawArrays(gl.POINTS,0,drops.length)}
}
const pic=document.createElement('canvas');pic.width=1080;pic.height=1350;
// 跳ねた直後を1枚撮る（最初の一跳ねで仮に撮り、勢いのある一跳ねで撮り直す）
function shoot(){const c={...cam};cam={x:S.x*.6+.12,y:.34,z:S.z-1.05,p:-.13};snap=[1080,1350];frame();pic.getContext('2d').drawImage(cv,0,0);snap=null;cam=c;frame()}
function loop(t){const dt=Math.min((t-last)/1000||0,.05);
 if(last&&t-last<200){slow=slow*.95+(t-last)*.05;if(slow>24&&scale>.8){scale*=.88;slow=16}}   // 重い端末では解像度を下げる
 last=t;step(dt);frame();if(S&&S.shotAt&&S.t>S.shotAt){S.shotAt=0;shoot()}requestAnimationFrame(loop)}

/* ───────── 4. 表示 ───────── */
const el=(t,s,...k)=>{const e=document.createElement(t);e.append(s,...k);return e};
function showCount(n){$('n').replaceChildren(...(n===''?[]:[String(n),el('small','回')]))}
function best(){$('best').textContent=store.best2?`最高 ${store.best2}回`:''}
// Xへの投稿。公開サイトで開いている時だけ、そのURLを添える
const TAG='バーチャ水切り';
let card=null,txt='',shared=0;
function share(n,z){$('post').hidden=true;card=null;if(n<1)return;const me=S;
 const site=/(^|\.)masato-lab\.(com|pages\.dev)$/.test(location.hostname)?location.origin+location.pathname:'';
 txt=`${n}回、${z.toFixed(1)}m。\nスマホを石にして投げた。\n#${TAG}`+(site?'\n'+site:'');
 const g=pic.getContext('2d'),F='"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",sans-serif';
 g.textBaseline='alphabetic';g.textAlign='left';g.fillStyle='#1b2220';g.font='200 330px '+F;g.fillText(n,52,330);const w=g.measureText(n).width;
 g.font='400 54px '+F;g.fillText('回',52+w+26,330);g.font='400 50px '+F;g.fillText(z.toFixed(1)+' m',66,412);
 g.fillStyle='#fff';g.shadowColor='#000a';g.shadowBlur=18;g.font='500 46px '+F;g.fillText('バーチャ水切り',60,1290);
 const m=S.m,D=new Date(),p2=x=>String(x).padStart(2,'0'),when=`${D.getFullYear()}.${p2(D.getMonth()+1)}.${p2(D.getDate())} ${p2(D.getHours())}:${p2(D.getMinutes())}:${p2(D.getSeconds())}`;
 g.font='400 32px '+F;[['回転',(m.w/6.283).toFixed(1)+' 回/秒'],['手の速さ',m.v.toFixed(1)+' m/秒'],['スナップ',Math.round(m.snap*100)+'%'],['傾き',m.tilt.toFixed(1)+'°'],['ぶれ',m.blur.toFixed(1)+'°']].forEach(([a,b],i)=>{g.font='400 28px '+F;g.fillText(a,62+i*200,1130);g.font='500 38px '+F;g.fillText(b,62+i*200,1182)});
 g.textAlign='right';g.font='400 30px '+F;g.fillText(when,1020,site?1240:1288);
 if(site){g.textAlign='right';g.font='400 32px '+F;g.fillText('masato-lab.com',1020,1288)}g.shadowBlur=0;
 // 画像ができてからボタンを出す。先に次の一投が始まっていたら捨てる
 pic.toBlob(b=>{if(!b||mode==='fly'&&S!==me)return;card=new File([b],`virtua-mizukiri-${n}.jpg`,{type:'image/jpeg'});$('post').hidden=false},'image/jpeg',.92)}
$('post').onclick=async()=>{
 mode='view';shared=performance.now();const d=card&&{files:[card],text:txt};
 if(d&&navigator.canShare?.(d)){try{await navigator.share(d);if(mode==='view')ready();return}catch(e){if(e.name==='AbortError'){if(mode==='view')ready();return}}}
 if(card){URL.revokeObjectURL($('shot').src);$('shot').src=URL.createObjectURL(card)}$('x').href='https://x.com/intent/post?'+new URLSearchParams({text:txt});$('view').hidden=false};
// 共有が終わったと知らせてこない端末でも、画面に戻れば次を投げられるようにする
const back=()=>{if(mode==='view'&&$('view').hidden&&!document.hidden&&performance.now()-shared>700)ready()};
addEventListener('focus',back);document.addEventListener('visibilitychange',back);cv.addEventListener('pointerdown',back);
$('close').onclick=()=>{$('view').hidden=true;ready()};
// 警告は危ない強さの時だけ。その時も、次に直す所は必ず添える
function advice(m){return(m.w>38||m.v>7.5?'振りが強すぎます。半分の力で同じだけ跳ねます。':'')+next(m)}
function next(m){
 if(m.tilt>42)return'石が立っています。画面をもっと上に向けて。';
 if(m.blur>45)return'縦に振れています。水面と平行に、横へ。';
 if(m.w<9)return'回転が足りません。手首を最後に返して。';
 if(m.v<2.2)return'もう少しだけ速く。';
 if(m.blur>15)return'横振りが少しぶれています。';
 if(m.tilt<BEST_TILT-3)return'あと少し傾けて。';
 if(m.tilt>BEST_TILT+3)return'あと少し平らに。';
 if(m.snap<.4)return'あとはスナップ。最後に手首を鋭く返して。';
 if(m.tilt<BEST_TILT-.7)return'ほぼ完璧。あとほんの少しだけ傾けて。';
 if(m.tilt>BEST_TILT+.7)return'ほぼ完璧。あとほんの少しだけ平らに。';
 if(m.blur>6)return'傾きは完璧。残りは横振りのぶれだけです。';
 return'完璧です。'}
function result(){const m=S.m;const say=advice(m),rec=S.n>(store.best2||0);if(S.n>(store.best2||0)){store.best2=S.n;save()}best();showCount(S.n);
 const o=[['回転',(m.w/6.283).toFixed(1)+' 回/秒'],['手の速さ',m.v.toFixed(1)+' m/秒'],['スナップ',Math.round(m.snap*100)+'%'],['傾き',m.tilt.toFixed(1)+'°'],['ぶれ',m.blur.toFixed(1)+'°'],['距離',S.z.toFixed(1)+' m']];
 $('detail').replaceChildren(...o.map(([a,b])=>el('div',a,el('b',b))));$('say').textContent=(rec?'自己最高。\n':'')+say;share(S.n,S.z);$('hint').textContent='';mode='done';backAt=performance.now()+3800}
function ready(){mode='ready';S=null;rip=[];sw=null;$('hint').textContent=sensor?'平たく握って、横に小さく振る':'石を上へ払う（センサーなしの代用）'}
function hands(){$('hr').setAttribute('aria-pressed',hand>0);$('hl').setAttribute('aria-pressed',hand<0);$('swap').textContent=hand>0?'右手':'左手'}
const setHand=h=>{hand=store.hand=h;save();hands()};
$('hr').onclick=()=>setHand(1);$('hl').onclick=()=>setHand(-1);$('swap').onclick=()=>setHand(-hand);

/* ───────── 5. センサー: 遠心力が最大の瞬間を捉える ───────── */
let sensor=false,sw=null,hist=[],per=16.7,clock=0,G2=null,lastW=null,err=[0,0],axis=0,prevT=0;
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a);
// vを軸wのまわりに正確に回す（1コマで大きく回っても誤差が出ない）
function turnBy(v,w,dt){const n=len(w),t=n*dt;if(n<1e-6)return v;const k=w.map(x=>x/n),c=Math.cos(t),s=Math.sin(t),q=cross(k,v),d=dot(k,v)*(1-c);return v.map((x,i)=>x*c+q[i]*s+k[i]*d)}
function motion(e){
 const r=e.rotationRate,g0=e.accelerationIncludingGravity;if(!r||r.alpha==null||!g0||g0.x==null)return;
 sensor=true;const sg=iOS?-1:1,k=Math.PI/180;
 const tot=[g0.x*sg,g0.y*sg,g0.z*sg];
 const now=e.timeStamp||performance.now(),dt=clamp((now-prevT)/1000,.001,.1);{const d=now-prevT;if(prevT&&d<120)per+=(d-per)*.03}clock+=per;prevT=now; // 届く時刻はゆらぐので、平均の間隔で数えた時計を使う
 // 重力の向き: 静かな時は加速度計に合わせ、振っている間はジャイロの回転だけで追う。
 // 端末まかせの重力は、鋭く振ると遠心力が混ざって「石が立っている」と誤ることがある。
 // ブラウザにより回転軸の並びが違うので、2通りを同時に追い、静かな時に合う方を選ぶ
 const c=[[r.alpha*k,r.beta*k,r.gamma*k],[r.beta*k,r.gamma*k,r.alpha*k]],off=Math.abs(len(tot)-9.81),turn=len(c[0]),calm=off<1.2&&turn<3;
 if(!G2){G2=[tot,tot];lastW=c}
 G2=G2.map((v,i)=>{let n=turnBy(v,c[i].map((x,j)=>(x+lastW[i][j])/2),-dt);const f=calm?.14:off<2&&turn<5?.02:0;
  if(calm)err[i]=err[i]*.985+n.reduce((e,x,j)=>e+(x-tot[j])**2,0);
  n=n.map((x,j)=>mix(x,tot[j],f));const m=9.81/(len(n)||1);return n.map(x=>x*m)});
 lastW=c;if(err[1-axis]<err[axis]*.5&&err[axis]>8)axis=1-axis;
 const w=c[axis],g=G2[axis],a=[0,1,2].map(i=>tot[i]-g[i]),u=g.map(v=>v/9.81);
 upL=[u[0],u[2],u[1]];
 const W=len(w),wu=dot(w,u)*hand,wv=Math.max(wu,w[2]*hand*Math.sign(u[2]||1)); // 水平の回転か、石の面に沿う回転の大きい方
 wind(mode==='ready'?W:0);
 hist.push([clock,wv]);while(hist.length>2&&clock-hist[0][0]>260)hist.shift();
 if(mode!=='ready')return;
 // 順方向（右手なら上から見て反時計回り）の回転だけを見る。振りかぶりは逆向きなので無視される
 const s={wv,wu,W,a:len(a),wz:w[2],u,t:now,c:clock};
 if(!sw){if(wv>5&&W>6)sw={pk:s,buf:[s]};return}
 sw.buf.push(s);if(wv>sw.pk.wv){sw.pk=s;sw.i=sw.buf.length-1}
 if(wv<sw.pk.wv*.86||now-sw.buf[0].t>900){const p=sw.pk,i=sw.i||0,nb=sw.buf.slice(Math.max(0,i-1),i+2),A=nb.reduce((q,b)=>q+b.a,0)/nb.length;sw=null;
  if(p.wv<6.5)return;
  const wind_=p.W;
  // ぶれ: 回転軸が「鉛直」と「石の面の垂線」の間にあれば0度。腕ごとの横振りも、手首の自然な返しも満点になる
  const deg=x=>Math.acos(clamp(x,-1,1))*57.2958,tilt=deg(Math.abs(p.u[2])),up=deg(p.wu/p.W),nor=deg(p.wz*hand*Math.sign(p.u[2]||1)/p.W),blur=Math.max(0,(up+nor-tilt)/2);
  // スナップ: 頂点の80ミリ秒前から、回転がどれだけ立ち上がったかの割合
  const t0=p.c-80;let b0=hist[0][1];for(let j=1;j<hist.length;j++)if(hist[j][0]>=t0){const[a,c]=[hist[j-1],hist[j]];b0=mix(a[1],c[1],clamp((t0-a[0])/((c[0]-a[0])||1),0,1));break}
  const snap=clamp(1-Math.max(0,b0)/p.wv,0,1);if(snap>.5)flick(snap);
  launch({snap,w:wind_,v:clamp(A/wind_,.2,9),tilt,blur,flat:clamp(Math.cos(blur/57.2958),0,1)});wind(0)}
}
/* センサーのない環境だけの代用操作 */
let tp=null;
cv.addEventListener('pointerdown',e=>{tp=[{x:e.clientX,y:e.clientY,t:e.timeStamp}];if(mode==='done')ready()});
cv.addEventListener('pointermove',e=>{if(tp)tp.push({x:e.clientX,y:e.clientY,t:e.timeStamp})});
addEventListener('pointercancel',()=>tp=null);
addEventListener('pointerup',e=>{if(!tp||sensor||mode!=='ready'){tp=null;return}const b=tp.at(-1),a=tp.find(p=>b.t-p.t<140)||tp[0],dt=Math.max(b.t-a.t,16)/1000,vy=(a.y-b.y)/innerHeight/dt,vx=(b.x-a.x)/innerWidth/dt;tp=null;
 if(vy>.5)launch({w:clamp(4+vy*4.5,5,20),v:clamp(vy*1.3,.5,6),tilt:clamp(17+Math.abs(vx)*9,3,50),blur:18,flat:.95,snap:.3})});

async function begin(){
 $('go').disabled=true;$('msg').textContent='';initAudio();
 try{
  if(window.DeviceMotionEvent?.requestPermission)await DeviceMotionEvent.requestPermission();
 }catch(e){}
 addEventListener('devicemotion',motion);
 try{navigator.wakeLock?.request('screen').catch(()=>{})}catch(e){}
 for(let i=0;i<12&&!sensor;i++)await new Promise(r=>setTimeout(r,100));
 $('start').hidden=true;$('hud').hidden=false;best();ready();
 if(!sensor)$('say').textContent='ここではモーションセンサーが使えません。スマホのブラウザで開くと、振って投げられます。';
}
$('go').onclick=begin;hands();
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
(async()=>{try{if(!ok)throw Error('no webgl2');await initGL();requestAnimationFrame(loop)}catch(e){console.error(e);$('msg').textContent='この端末では川を描けませんでした。';$('go').disabled=true}})();
}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
