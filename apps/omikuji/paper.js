import {data, verseTranslations, glyph, kan} from './data.js';
import {smallType} from './paper-art/small-type.js';
import {washi} from './paper-art/washi.js';

const width = 600, height = 820;
const limits = (value, min, max) => Math.max(min, Math.min(max, value));
const safe = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const rankEn = {'大吉':'Great blessing','吉':'Blessing','半吉':'Half blessing','小吉':'Small blessing','末小吉':'Future small blessing','末吉':'Future blessing','凶':'Misfortune'};

function smallGlyph(c,x,y,size) {
  if ('。、，．'.includes(c)) {
    x += size*.58;
    y -= size*.58;
  }
  const d=smallType[c];
  if (d) return `<path transform="translate(${x} ${y+size*.88}) scale(${size/1000} ${-size/1000})" d="${d}"/>`;
  return glyph(c,x,y,size) || `<text x="${x}" y="${y+size*.87}" font-size="${size}" font-family="serif">${safe(c)}</text>`;
}
function column(text,x,y,size,step,maxRows=100,colStep=0) {
  return [...text].map((c,i)=>smallGlyph(c,x-Math.floor(i/maxRows)*colStep,y+(i%maxRows)*step,size)).join('');
}

export function paperSVG(number) {
  const [rank,poem,summary]=data[number-1];
  const verses=poem.trim().split(/\s+/);
  const translations=verseTranslations[number-1][0];
  const heading='第'+kan(number)+rank;
  const headline=[...heading].map((c,i)=>glyph(c,300+(heading.length/2-i-1)*57,26,57)).join('');
  const body=verses.map((line,i)=>{
    const x=456-i*123;
    const ink=[...line].map((c,j)=>glyph(c,x,114+j*82,74)).join('');
    const note=column(translations[i],x+80,132,12.2,15.6,23,14);
    return ink+note;
  }).join('');
  const summaryChars=[...summary].length;
  const rows=8, cols=Math.ceil(summaryChars/rows);
  const span=Math.min(70,355/Math.max(1,cols-1));
  const summaryType=column(summary,365+Math.min(95,(cols-1)*12),569,22,25,rows,span);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="600" height="820" viewBox="0 0 600 820" role="img" aria-labelledby="title desc"><title id="title">${safe(heading)}</title><desc id="desc">${safe(poem+'。'+summary)}</desc>
  <defs><pattern id="fibre" patternUnits="userSpaceOnUse" width="320" height="448"><image width="320" height="448" xlink:href="${washi}"/></pattern>
  <linearGradient id="crease" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#6c5945" stop-opacity="0"/><stop offset=".57" stop-color="#72604a" stop-opacity=".10"/><stop offset=".68" stop-color="#fbf9f0" stop-opacity=".9"/><stop offset="1" stop-color="#faf7ee" stop-opacity="0"/></linearGradient></defs>
  <rect width="600" height="820" fill="#efecdf"/><rect width="600" height="820" fill="url(#fibre)"/>
  <g fill="none" stroke="#302f29" stroke-linejoin="round"><path stroke-width="3.2" d="M57 88L57.2 18.6 543.3 19.2 543 88M24 88.6L576.6 88.1 576 790.3 24.4 790.7Z"/><path stroke-width="1.5" d="M24 534.4L576 534.8M81.8 88.5L82.3 534.5M204.6 88.6L204.9 534.5M328.3 88.6L328 534.5M451.7 88.6L451.3 534.5"/></g>
  <g fill="#272821">${headline}${body}${column('觀音百籤',39,201,27,36)}${column('解曰',515,567,26,33)}${summaryType}</g>
  <g><rect y="196" width="600" height="15" fill="url(#crease)"/><rect y="401" width="600" height="15" fill="url(#crease)"/><rect y="606" width="600" height="15" fill="url(#crease)"/></g></svg>`;
}

function paperSound(context,strength) {
  if (!context || context.state!=='running') return;
  const n=Math.ceil(context.sampleRate*(.16+strength*.13)), buffer=context.createBuffer(1,n,context.sampleRate);
  const wave=buffer.getChannelData(0);
  let burst=0,prev=0;
  for(let i=0;i<n;i++){
    if(Math.random()<.0025+.002*strength) burst=.36+Math.random()*.6;
    burst*=.985;
    const rand=Math.random()*2-1;
    wave[i]=(rand-prev*.56)*(.06+burst)*Math.pow(Math.sin(Math.PI*i/n),.6);
    prev=rand;
  }
  const source=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain();
  source.buffer=buffer; f.type='bandpass'; f.frequency.value=1800+strength*1300+Math.random()*450; f.Q.value=.56;
  g.gain.value=.10+.24*strength;
  source.connect(f).connect(g).connect(context.destination);source.start();
  source.onended=()=>{source.disconnect();f.disconnect();g.disconnect();};
}
function download(blob,filename) {
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url; link.download=filename; document.body.append(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function jpegFrom(url) {
  const img=new Image(); img.src=url; await img.decode();
  const canvas=document.createElement('canvas'); canvas.width=width*2; canvas.height=height*2;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#efece2';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('jpeg')), 'image/jpeg',.94));
}

export function mountPaper(container,options) {
  const {number,onTie,onRestart}=options;
  let lang=options.lang || 'ja';
  const t=(ja,en)=>lang==='en'?en:ja;
  const svgBlob=new Blob([paperSVG(number)],{type:'image/svg+xml;charset=utf-8'});
  const paperUrl=URL.createObjectURL(svgBlob);
  const filename='OMIKUJI-'+String(number).padStart(3,'0');
  let fold=0,progress=0,pointer=null,frame=0,rendered=false,destroyed=false,context=null,lastNoise=0;
  let translationLang=lang==='en'?'en':null,keepOpen=false,jpeg=null,preparing=false;
  container.innerHTML='<section class="om-paper"><div class="om-paper-desk"><div class="om-paper-shadow"></div><button class="om-paper-touch" type="button"><span class="om-paper-rig"></span></button></div><div class="om-paper-foot"></div></section>';
  const root=container.firstElementChild,desk=root.querySelector('.om-paper-desk'),rig=root.querySelector('.om-paper-rig'),touch=root.querySelector('.om-paper-touch'),foot=root.querySelector('.om-paper-foot');
  const panels=[];
  for(let j=0;j<4;j++){
    const panel=document.createElement('span');panel.className='om-paper-leaf';
    panel.innerHTML='<span class="om-paper-front"></span><span class="om-paper-back"></span>';
    panel.firstElementChild.style.backgroundImage='url('+paperUrl+')';
    panel.firstElementChild.style.backgroundPosition='center '+(j*100/3)+'%';
    panel.lastElementChild.style.backgroundImage='url('+washi+')';
    rig.append(panel);panels.push(panel);
  }
  function noise(s){
    if(typeof options.sound==='function'?!options.sound():options.sound===false) return;
    try {
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio) return;
      context ||= new Audio();
      if(context.state==='suspended')context.resume().then(()=>{if(!destroyed)paperSound(context,s)}).catch(()=>{});
      else paperSound(context,s);
    }catch{}
  }
  function paint(){
    const unit=rig.clientWidth*height/width/4;
    if(!unit)return;
    let y=0,z=0,theta=0,min=0,max=0;
    const poses=[];
    for(let j=0;j<4;j++){
      if(j){const q=limits(progress-(j-1),0,1);theta+=(j%2?1:-1)*176.8*(1-q);}
      const radians=theta*Math.PI/180;poses.push([y,z,theta]);
      y+=unit*Math.cos(radians);z+=unit*Math.sin(radians);
      min=Math.min(min,y);max=Math.max(max,y);
    }
    poses.forEach(([y,z,a],j)=>{
      panels[j].style.transform=`translate3d(0,${y-(min+max)/2}px,${z+j*.28}px) rotateX(${a}deg)`;
      panels[j].style.setProperty('--light',(.84+.16*Math.abs(Math.cos(a*Math.PI/180))).toFixed(3));
    });
    rig.style.setProperty('--tilt',(1-progress/3)*-7+'deg');root.style.setProperty('--extent',String((max-min)/(unit*4)));
  }
  const observer=new ResizeObserver(paint);observer.observe(desk);
  function redrawFooter() {
    foot.replaceChildren();
    const btn=(parent,label,callback,pressed,klass='')=>{
      const b=document.createElement('button');b.type='button';b.className=klass;b.textContent=label;
      if(pressed!==undefined)b.setAttribute('aria-expanded',String(pressed));
      b.onclick=callback;parent.append(b);return b;
    };
    touch.setAttribute('aria-label',t('紙の折り目を一段ひらく','Unfold one crease'));
    if(!rendered){
      const hint=document.createElement('div');hint.className='om-fold-hint';
      hint.innerHTML='<span aria-hidden="true">'+[0,1,2].map(i=>'<i class="'+(fold>i?'done':'')+'"></i>').join('')+'</span>';
      hint.append(t('紙の端を下へなぞる','Draw the edge of the paper down'));
      foot.append(hint);return;
    }
    const bar=document.createElement('div');bar.className='om-doc-bar';foot.append(bar);
    btn(bar,t('現代語訳','Read in Japanese'),()=>{translationLang=translationLang==='ja'?null:'ja';redrawFooter()},translationLang==='ja');
    btn(bar,t('英訳','English meaning'),()=>{translationLang=translationLang==='en'?null:'en';redrawFooter()},translationLang==='en');
    if(translationLang) {
      const [r,p,j,e]=data[number-1],ja=translationLang==='ja',view=document.createElement('section');
      view.className='om-read';view.lang=translationLang;
      const sentences=verseTranslations[number-1][ja?0:1];
      view.innerHTML='<h3>'+safe(ja?'第'+kan(number)+'番　'+r:'Your fortune · No. '+number+' · '+rankEn[r])+'</h3><p>'+safe(ja?j:e)+'</p><dl>'+p.split(/\s+/).map((verse,i)=>'<dt>'+safe(verse)+'</dt><dd>'+safe(sentences[i])+(ja&&!/[。！？]$/.test(sentences[i])?'。':'')+'</dd>').join('')+'</dl><small>'+ (ja?'古典漢詩をもとにした独自の意訳です。':'An independent interpretation of the classical verses.')+'</small>';
      foot.append(view);
    }
    const actions=document.createElement('div');actions.className='om-doc-actions';foot.append(actions);
    btn(actions,t('持ち帰る','Keep this fortune'),()=>{keepOpen=!keepOpen;redrawFooter()},keepOpen,'om-primary');
    btn(actions,t('結び所へ','Tie the fortune'),()=>onTie());
    btn(actions,t('もう一度引く','Draw again'),()=>onRestart());
    if(keepOpen) {
      const formats=document.createElement('div');formats.className='om-doc-formats';foot.append(formats);
      btn(formats,'SVG',()=>download(svgBlob,filename+'.svg'));
      const jpg=btn(formats,'JPEG',()=>download(jpeg,filename+'.jpg'));jpg.disabled=!jpeg;
      if(navigator.share){
        const share=btn(formats,t('共有','Share'),async()=>{
          const file=new File([jpeg],filename+'.jpg',{type:'image/jpeg'});
          if(!navigator.canShare?.({files:[file]})) {download(jpeg,filename+'.jpg');notice(t('共有用のJPEGを保存しました。','A JPEG is ready to share from your downloads.'));return;}
          try{await navigator.share({title:'OMIKUJI',files:[file]});}catch(err){if(err.name!=='AbortError')notice(t('JPEGを保存して共有できます。','Save the JPEG to share it.'));}
        });share.disabled=!jpeg;
      }
      if(!jpeg&&!preparing)btn(formats,t('画像を再作成','Prepare image'),prepare);
    }
  }
  function notice(text){const el=document.createElement('p');el.className='om-fold-hint';el.setAttribute('role','status');el.textContent=text;foot.append(el);}
  function prepare(){if(preparing||jpeg||destroyed)return;preparing=true;jpegFrom(paperUrl).then(b=>jpeg=b).catch(()=>{}).finally(()=>{preparing=false;if(!destroyed&&keepOpen)redrawFooter()});}
  function settle(){
    if(fold===3){
      rendered=true;touch.hidden=true;root.classList.add('is-read');
      const full=document.createElement('img');full.className='om-whole-paper';full.src=paperUrl;full.alt='第'+kan(number)+'番　'+data[number-1].slice(0,3).join('　');
      desk.append(full);prepare();
    }
    redrawFooter();
  }
  function animate(target){
    if(frame||rendered)return;
    const start=performance.now(),from=progress;
    const duration=matchMedia('(prefers-reduced-motion:reduce)').matches?0:Math.max(120,430*Math.abs(target-from));
    function step(now){
      const p=duration?limits((now-start)/duration,0,1):1;
      progress=from+(target-from)*(1-(1-p)**3);paint();
      if(p<1){frame=requestAnimationFrame(step);}else{frame=0;fold=target;settle();}
    }
    frame=requestAnimationFrame(step);
  }
  touch.onpointerdown=e=>{if(frame||rendered||pointer||e.button!==0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,last:performance.now()};touch.setPointerCapture(e.pointerId);noise(.19);};
  touch.onpointermove=e=>{
    if(pointer?.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    pointer.moved=Math.max(pointer.moved,Math.hypot(dx,dy));
    const delta=limits((Math.max(0,dy)+Math.abs(dx)*.22)/(rig.clientWidth*.32),0,.99);
    const now=performance.now();if(Math.abs(progress-fold-delta)>.025&&now-lastNoise>90){noise(limits(.2+delta,.2,.85));lastNoise=now;}
    progress=fold+delta;paint();
  };
  touch.onpointerup=e=>{
    if(pointer?.id!==e.pointerId)return;const tap=pointer.moved<8;pointer=null;
    const target=tap||progress-fold>.25?fold+1:fold;noise(target>fold?.7:.28);animate(target);
  };
  touch.onpointercancel=()=>{pointer=null;animate(fold)};
  touch.onclick=e=>{if(e.detail===0&&!pointer&&!frame&&!rendered){noise(.7);animate(fold+1);}};
  paint();redrawFooter();
  const cleanup=()=>{destroyed=true;cancelAnimationFrame(frame);observer.disconnect();context?.close().catch(()=>{});root.remove();URL.revokeObjectURL(paperUrl);};
  cleanup.setLanguage=next=>{lang=next;translationLang=next==='en'?'en':null;redrawFooter()};
  return cleanup;
}
