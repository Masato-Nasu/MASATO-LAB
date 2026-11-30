import { paperSVG } from './paper.js';

const rackUrl = new URL('./art/rack.webp', import.meta.url).href;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const instructions = {
  ja: [
    '紙を横になぞって、細く折り寄せます。',
    '上へ持ち上げ、結び紐に掛けます。',
    '右の端を左へ通し、輪をつくります。',
    '端を右へ引いて、結び目を締めます。',
    'おみくじを結びました。'
  ],
  en: [
    'Stroke the paper sideways to fold it into a strip.',
    'Lift the strip onto the cord.',
    'Draw the right end leftward through the loop.',
    'Pull the end to the right to tighten the knot.',
    'Your fortune is tied.'
  ]
};

// Coordinates are in units of the shorter edge. The last two coordinates
// give each fold its depth and twist around the centre of the ribbon.
const poses = [
  [
    [-.34,.26,.08,.05],[-.27,.25,.08,.03],[-.20,.24,.08,.00],[-.13,.23,.08,-.04],
    [-.06,.22,.08,-.05],[.01,.21,.08,-.04],[.08,.20,.08,.02],[.15,.19,.08,.04],
    [.22,.18,.08,.02],[.29,.17,.08,.01],[.36,.16,.08,.05]
  ],
  [
    [-.34,.24,.08,.20],[-.27,.23,.08,.15],[-.20,.22,.08,.08],[-.13,.21,.08,.12],
    [-.06,.205,.08,.18],[.01,.20,.08,.20],[.08,.19,.08,.23],[.15,.18,.08,.25],
    [.22,.167,.08,.15],[.29,.15,.08,.12],[.36,.13,.08,.12]
  ],
  [
    [-.19,.25,-.08,1.75],[-.16,.18,-.07,1.5],[-.12,.105,-.05,1.15],[-.087,.044,-.04,.6],
    [-.058,-.006,-.03,.3],[-.032,-.032,.01,.28],[.004,-.037,.02,.20],[.06,-.021,.03,.22],
    [.12,.011,.04,.34],[.182,.057,.07,.53],[.24,.117,.08,.62]
  ],
  [
    [-.186,.24,-.07,2.78],[-.14,.158,-.06,2.55],[-.098,.07,-.04,2.32],[-.059,-.002,-.02,1.1],
    [-.008,-.052,.02,.24],[.08,-.025,.03,.26],[.118,.041,.06,.67],[.084,.1,.08,1.0],
    [.018,.088,.10,2.22],[-.026,.043,.06,2.73],[-.082,-.040,-.05,3.05]
  ],
  [
    [-.124,.208,-.035,2.73],[-.086,.137,-.045,2.59],[-.048,.069,-.025,2.51],[-.031,.016,-.018,1.1],
    [-.006,-.023,.014,.22],[.030,-.011,.033,.62],[.041,.029,.042,.81],[.005,.051,.062,1.85],
    [-.025,.025,.071,2.61],[.051,-.014,.075,2.91],[.150,-.072,.085,3.06]
  ]
];

function catmull(a, b, c, d, t) {
  const t2 = t * t;
  return .5 * (2*b + (-a+c)*t + (2*a-5*b+4*c-d)*t2 + (-a+3*b-3*c+d)*t2*t);
}

function sample(points, t) {
  const last = points.length - 1;
  const f = clamp(t, 0, 1) * last;
  const i = Math.min(last - 1, Math.floor(f));
  return points[i].map((b, k) => catmull(points[Math.max(i-1,0)][k], b,
    points[i+1][k], points[Math.min(i+2,last)][k], f-i));
}

function makeSound(enabled) {
  let ac;
  let noise;
  let last = 0;
  function touch() {
    if (!enabled()) return;
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      if (noise) return;
      noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * .26), ac.sampleRate);
      const samples = noise.getChannelData(0);
      let prior = 0;
      for (let i = 0; i < samples.length; ++i) {
        const white = Math.random() * 2 - 1;
        prior = .32 * prior + .68 * white;
        samples[i] = prior;
      }
    } catch { /* Some browser privacy settings also disable Web Audio. */ }
  }
  function rustle(speed, tight = false) {
    if (!enabled() || !ac || !noise || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (!tight && now-last < .065 + (1-speed)*.052) return;
    last = now;
    const src = ac.createBufferSource(), band = ac.createBiquadFilter(), gain = ac.createGain();
    src.buffer = noise;
    src.playbackRate.value = .74 + speed*.32 + Math.random()*.15;
    band.type = 'bandpass';
    band.Q.value = tight ? 1.9 : .85;
    const pitch = (tight ? 1550 : 920) + speed*920 + Math.random()*540;
    band.frequency.setValueAtTime(pitch, now);
    band.frequency.exponentialRampToValueAtTime(pitch*.63, now+.12);
    const duration = .06 + speed*.07 + (tight ? .05 : 0);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.043 + speed*.075, now+.009);
    gain.gain.exponentialRampToValueAtTime(.0001, now+duration);
    src.connect(band).connect(gain).connect(ac.destination);
    src.onended = () => { src.disconnect(); band.disconnect(); gain.disconnect(); };
    src.start(now); src.stop(now+duration+.004);
  }
  return { touch, rustle, close: () => { if (ac) ac.close().catch(() => {}); } };
}

// Draw a projected triangle cut from the paper. The slightly expanded clip
// hides antialias seams between adjacent triangles during motion.
function mapTriangle(ctx, texture, a, b, c) {
  const [x0,y0,u0,v0] = a, [x1,y1,u1,v1] = b, [x2,y2,u2,v2] = c;
  const s1=u1-u0, t1=v1-v0, s2=u2-u0, t2=v2-v0;
  const den = s1*t2-s2*t1;
  if (Math.abs(den) < .0001) return;
  const ox1=x1-x0, ox2=x2-x0, oy1=y1-y0, oy2=y2-y0;
  const A=(ox1*t2-ox2*t1)/den, C=(s1*ox2-s2*ox1)/den;
  const B=(oy1*t2-oy2*t1)/den, D=(s1*oy2-s2*oy1)/den;
  const cx=(x0+x1+x2)/3, cy=(y0+y1+y2)/3;
  ctx.save();
  ctx.beginPath();
  [a,b,c].forEach(([x,y], i) => {
    const dx=x-cx, dy=y-cy, r=Math.hypot(dx,dy) || 1;
    const px=x+.22*dx/r, py=y+.22*dy/r;
    if (i) ctx.lineTo(px,py); else ctx.moveTo(px,py);
  });
  ctx.closePath(); ctx.clip();
  ctx.transform(A,B,C,D,x0-A*u0-C*v0,y0-B*u0-D*v0);
  ctx.drawImage(texture,0,0);
  ctx.restore();
}

function drawRibbon(ctx, texture, width, height, progress, motion) {
  const size=Math.min(width,height), cx=width*.50, cy=height*.50;
  const index=Math.min(Math.floor(progress),3), p=ease(progress-index);
  const points=poses[index].map((row,i)=>row.map((v,j)=>mix(v,poses[index+1][i][j],p)));
  const count=34, fold=ease(Math.min(progress,1)), sections=[];
  const halfWidth=mix(.197,.027,fold)*size;
  const twist = Math.max(0,progress-1)/3;
  const paperSpan = mix(1,.18,fold);
  const phase = Math.min(progress,1)*Math.PI;
  for (let i=0;i<=count;i++) {
    const t=i/count;
    const center=sample(points,t), prev=sample(points,t-.002), next=sample(points,t+.002);
    const dx=next[0]-prev[0],dy=next[1]-prev[1],length=Math.hypot(dx,dy)||1;
    const nx=-dy/length, ny=dx/length, angle=center[3];
    const wobble=Math.sin(t*Math.PI*2+.3)*motion*.004*size;
    const x=cx+center[0]*size, y=cy+center[1]*size+wobble;
    const bend=1.6*Math.sin(phase)*Math.sin(Math.PI*t);
    const cross=[-1,-.5,0,.5,1].map((u,k)=>{
      const accordion = (k%2 ? -1 : 1)*Math.sin(phase)*.20*halfWidth;
      const radius = halfWidth*u*Math.max(.15,Math.abs(Math.cos(angle)));
      const X=x+nx*radius, Y=y+ny*radius+accordion+bend;
      const printRow = (1-t)*texture.height;
      const printColumn = texture.width*(.5+.5*(Math.cos(angle)>=0?u:-u)*paperSpan);
      return [X,Y,printColumn,printRow];
    });
    sections.push({cross,z:center[2],angle,t});
  }
  const strips=[];
  for(let i=0;i<count;i++) {
    const a=sections[i], b=sections[i+1];
    for(let k=0;k<4;k++) {
      const quad=[a.cross[k],b.cross[k],b.cross[k+1],a.cross[k+1]];
      strips.push({quad,z:(a.z+b.z)/2,angle:(a.angle+b.angle)/2,k,t:a.t});
    }
  }
  strips.sort((a,b)=>a.z-b.z);

  ctx.save(); ctx.beginPath();
  for(const {quad} of strips) {
    quad.forEach(([x,y],i)=>i?ctx.lineTo(x+size*.008,y+size*.014):ctx.moveTo(x+size*.008,y+size*.014));
    ctx.closePath();
  }
  ctx.fillStyle='rgba(39,26,14,.10)'; ctx.shadowColor='rgba(43,35,20,.22)';
  ctx.shadowBlur=size*.013; ctx.fill(); ctx.restore();
  for(const {quad,z,angle,k,t} of strips) {
    ctx.save();
    if (z<-.008 && progress>1) {
      // The cord passes in front of the far side of the hanging strip.
      ctx.beginPath(); ctx.rect(0,0,width,height);
      ctx.rect(0,cy-size*.010,width,size*.020);
      ctx.clip('evenodd');
    }
    mapTriangle(ctx,texture,quad[0],quad[1],quad[2]);
    mapTriangle(ctx,texture,quad[0],quad[2],quad[3]);
    const shade=.025+.22*Math.sin(angle)**2+.035*(1-Math.cos(angle))+
      (k%2 ? .12*Math.sin(phase)+.07*fold : 0)+twist*.05*Math.sin(t*Math.PI*3)**2;
    ctx.beginPath(); quad.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath();
    ctx.fillStyle='rgba(61,48,31,'+shade+')'; ctx.fill();
    ctx.restore();
  }
}

export function mountTie(container, options) {
  let lang=options.lang === 'en' ? 'en' : 'ja';
  const article=document.createElement('section');
  article.className='tie-ritual';
  article.innerHTML='<figure><img class="tie-background" alt=""><canvas class="tie-hands" tabindex="0" role="button"></canvas></figure><p class="tie-message" aria-live="polite"></p><button class="tie-repeat" hidden></button>';
  container.replaceChildren(article);
  const photo=article.querySelector('img'), canvas=article.querySelector('canvas');
  const message=article.querySelector('p'), repeat=article.querySelector('button');
  const ctx=canvas.getContext('2d'), texture=document.createElement('canvas');
  texture.width=300;texture.height=460;
  const tc=texture.getContext('2d');
  tc.fillStyle='#e7e2d4';tc.fillRect(0,0,texture.width,texture.height);
  let active=true, step=0, amount=0, target=0, motion=0, raf=0, pointer=null;
  let width=0,height=0, lastTime=0, dpr=1;

  const audio=makeSound(()=>typeof options.getSound==='function' ? options.getSound() :
    typeof options.sound==='function' ? options.sound() : options.sound !== false);
  function labels(){
    const text=instructions[lang][step];
    message.textContent=text;
    canvas.setAttribute('aria-label',text+(lang==='en' ? ' Press Enter or Space to perform the gesture.' : ' Enterキーでも操作できます。'));
    repeat.textContent=lang==='en'?'Draw again':'もう一度引く';
    repeat.hidden=step!==4;
    canvas.tabIndex=step===4?-1:0;
    canvas.classList.toggle('tie-finished',step===4);
    canvas.setAttribute('aria-disabled',String(step===4));
  }
  function render(now){
    raf=0;
    if (!active || !width || !height) return;
    const dt=Math.min(64,now-(lastTime||now-16));
    lastTime=now;
    amount += (target-amount)*(1-Math.exp(-dt/60));
    if (Math.abs(target-amount)<.001) amount=target;
    motion *= Math.exp(-dt/92);
    if (Math.abs(motion)<.01) motion=0;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    drawRibbon(ctx,texture,width,height,amount,motion);
    if (target!==amount||motion) raf=requestAnimationFrame(render);
  }
  function redraw(){if(active&&!raf) raf=requestAnimationFrame(render);}
  function resize(){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height) return;
    width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio||1,1.75);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);redraw();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  photo.onload=resize;photo.src=rackUrl;
  const sheet=new Image();
  const svgUrl=URL.createObjectURL(new Blob([paperSVG(options.number)],{type:'image/svg+xml;charset=utf-8'}));
  sheet.onload=()=>{
    if(!active) return;
    tc.drawImage(sheet,0,0,texture.width,texture.height);redraw();
  };
  sheet.src=svgUrl;

  function advance(){
    if(step>=4) return;
    const before=step;
    target=++step;
    if(before===3){audio.rustle(.9,true);navigator.vibrate?.(12);}
    labels();redraw();
  }
  function down(e){
    if(step===4||pointer||e.button!==0) return;
    e.preventDefault(); audio.touch(); audio.rustle(.15);
    canvas.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,start:target,step};
  }
  function move(e){
    if(!pointer||e.pointerId!==pointer.id||pointer.step!==step) return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    const distance=[Math.abs(dx),-dy,-dx,dx][step];
    const range=Math.min(width,height)*[.33,.22,.28,.24][step];
    const fraction=clamp(distance/range,-.28,1);
    const next=clamp(pointer.start+fraction,step,step+1);
    const dt=Math.max(e.timeStamp-pointer.time,16);
    const speed=clamp(Math.abs(next-target)*range/dt,0,1);
    pointer.time=e.timeStamp;
    if (Math.abs(next-target)>.002){motion=speed;audio.rustle(speed);}
    target=next;
    if(target>=step+.995){advance();}
    redraw();
  }
  function up(e){
    if(!pointer||e.pointerId!==pointer.id) return;
    pointer=null;
    if(canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    redraw();
  }
  function key(e){
    if(step===4||e.repeat||!['Enter',' '].includes(e.key)) return;
    e.preventDefault();audio.touch();audio.rustle(.6);advance();
    if(step===4) repeat.focus();
  }
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('lostpointercapture',up);
  canvas.addEventListener('keydown',key);
  repeat.onclick=()=>options.onRestart?.();
  labels();resize();
  function cleanup(){
    active=false;cancelAnimationFrame(raf);observer.disconnect();
    URL.revokeObjectURL(svgUrl);sheet.onload=null;photo.onload=null;audio.close();
    article.remove();
  }
  cleanup.setLanguage=value=>{lang=value==='en'?'en':'ja';labels();};
  return cleanup;
}
