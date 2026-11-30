import {kan, glyph} from './data.js';

const words = {
  ja: {
    find: 'の引き出しを探してください', number: n => '第' + kan(n) + '番',
    wrong: '番号をもう一度お確かめください', open: '取っ手を手前に引いてください',
    take: '中の籤を取り出してください', return: '棚に戻る', out: '縮小', in: '拡大',
    choose: n => kan(n) + '番の引き出し', wall: '百籤の引き出し', pull: '取っ手を引く', slip: '籤を取り出す'
  },
  en: {
    find: ' · Open the matching drawer', number: n => 'No. ' + n + ' · ' + kan(n),
    wrong: 'Look for the number on your stick', open: 'Pull the wooden handle toward you',
    take: 'Lift the folded fortune from the drawer', return: 'Back to cabinet', out: 'Zoom out', in: 'Zoom in',
    choose: n => 'Drawer ' + n, wall: 'Cabinet of one hundred fortunes', pull: 'Pull the handle', slip: 'Take the fortune'
  }
};

function ink(n) {
  const chars = [...kan(n)];
  return '<svg aria-hidden="true" viewBox="0 0 32 88"><g fill="currentColor">' +
    chars.map((ch, i) => glyph(ch, 1, 2 + i * 27, 30)).join('') + '</g></svg>';
}

function faceStyle(el, n) {
  const i = n - 1;
  el.style.backgroundPosition = ((i % 10) * 100 / 9) + '% ' + (Math.floor(i / 10) * 100 / 9) + '%';
}

function makeFoley(enabled) {
  let ac;
  function play(kind, force = 0.55) {
    if (enabled?.() === false) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!ac) ac = new Audio();
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const scrape = kind === 'slide', paper = kind === 'paper';
      const length = scrape ? 0.12 + Math.random() * 0.09 : paper ? 0.14 : 0.065;
      const count = Math.ceil(ac.sampleRate * length);
      const buf = ac.createBuffer(1, count, ac.sampleRate), data = buf.getChannelData(0);
      let noise = 0, cycle = 0;
      for (let i = 0; i < count; i++) {
        noise = .67 * noise + .33 * (Math.random() * 2 - 1);
        cycle += .013 + force * .025 + Math.random() * .011;
        data[i] = noise * (.42 + .58 * Math.pow(Math.sin(cycle), 4));
      }
      const node = ac.createBufferSource(), filter = ac.createBiquadFilter(), amp = ac.createGain();
      node.buffer = buf;
      filter.type = paper ? 'highpass' : 'bandpass';
      filter.frequency.value = paper ? 1250 : (scrape ? 530 : 340) + force * 500 + Math.random() * 120;
      filter.Q.value = paper ? .6 : .9;
      node.connect(filter).connect(amp).connect(ac.destination);
      const t = ac.currentTime;
      amp.gain.setValueAtTime(.0001, t);
      amp.gain.exponentialRampToValueAtTime((paper ? .58 : .85) * (.3 + force), t + .007);
      amp.gain.exponentialRampToValueAtTime(.0001, t + length);
      node.start(); node.onended = () => {node.disconnect();filter.disconnect();amp.disconnect();};
    } catch { /* Silent operation on devices without Web Audio. */ }
  }
  return {play, close: () => { if (ac && ac.state !== 'closed') ac.close().catch(() => {}); }};
}

export function mountDrawers(container, options) {
  const number = Number(options.number);
  let lang = options.lang === 'en' ? 'en' : 'ja', mode = 'find', progress = 0;
  let wrongTimer = 0, finishTimer = 0, lock = false, raf = 0, lastFoley = 0;
  const getSound = () => typeof options.sound === 'function' ? options.sound() : options.sound !== false;
  const audio = makeFoley(getSound), abort = new AbortController();
  const on = (node, event, fn, cfg = {}) => node.addEventListener(event, fn, {...cfg, signal: abort.signal});
  const root = document.createElement('section');
  root.className = 'om-drawers';
  root.innerHTML = `<div class="od-toolbar"><span class="od-status" aria-live="polite"></span>
    <span class="od-tools"><button type="button" class="od-minus">−</button><button type="button" class="od-plus">＋</button></span>
    <button type="button" class="od-back" hidden></button></div>
    <div class="od-scroll"><div class="od-wall"></div></div>
    <div class="od-detail" hidden><div class="od-cavity"><div class="od-tray">
      <button type="button" class="od-slip" disabled><i></i></button>
      <button type="button" class="od-pull"></button>
    </div></div></div>`;
  container.replaceChildren(root);
  const q = s => root.querySelector(s), status = q('.od-status'), tools = q('.od-tools');
  const minus = q('.od-minus'), plus = q('.od-plus'), back = q('.od-back');
  const scroll = q('.od-scroll'), wall = q('.od-wall'), detail = q('.od-detail');
  const slip = q('.od-slip'), pull = q('.od-pull');
  const buttons = [];
  let zoom = window.matchMedia('(max-width: 600px)').matches ? 1.65 : 1;
  const updateZoom = () => {
    wall.style.width = (zoom * 100) + '%';
    minus.disabled = zoom <= 1.01;
    plus.disabled = zoom >= 2.99;
  };
  function updateLanguage() {
    const w = words[lang];
    status.textContent = mode === 'find' ? w.number(number) + w.find : mode === 'wrong' ? w.wrong : mode === 'take' ? w.take : w.open;
    minus.setAttribute('aria-label', w.out); plus.setAttribute('aria-label', w.in);
    back.textContent = w.return; pull.setAttribute('aria-label', w.pull); slip.setAttribute('aria-label', w.slip);
    scroll.setAttribute('aria-label', w.wall);
    buttons.forEach((b,i) => b.setAttribute('aria-label', w.choose(i+1)));
  }
  function returnToShelf() {
    if (lock) return;
    mode = 'find'; detail.hidden = true; back.hidden = true; tools.hidden = false; scroll.hidden = false;
    updateLanguage(); buttons[number-1]?.focus({preventScroll:true});
  }
  function applyProgress(next) {
    progress = Math.max(0,Math.min(1,next));
    detail.style.setProperty('--opening',progress);
    if (progress >= 1) {
      mode = 'take'; slip.disabled = false;
      pull.disabled = true; updateLanguage(); slip.focus({preventScroll:true});
    }
  }
  function settleOpen() {
    if (progress >= 1) return;
    const start = performance.now(), from = progress;
    audio.play('slide', .55);
    const frame = now => {
      const t = Math.min(1,(now-start)/330);
      applyProgress(from + (1-from)*(1-Math.pow(1-t,3)));
      if (t<1) raf = requestAnimationFrame(frame);
      else audio.play('tap',.4);
    };
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function selectDrawer(n, button) {
    clearTimeout(wrongTimer);
    if (n !== number) {
      audio.play('tap',.24); mode = 'wrong'; updateLanguage(); button.animate?.(
        [{transform:'translateX(0)'},{transform:'translateX(-2px)'},{transform:'translateX(2px)'},{transform:'none'}],
        {duration:170});
      wrongTimer = setTimeout(() => {mode='find'; updateLanguage();},1100);
      return;
    }
    mode = 'open'; progress=0;
    detail.style.setProperty('--opening',0);
    scroll.hidden=true;tools.hidden=true;detail.hidden=false;back.hidden=false;
    pull.disabled=false;slip.disabled=true;faceStyle(pull,n);pull.dataset.number=n;pull.innerHTML=ink(n);
    updateLanguage();pull.focus({preventScroll:true});
  }
  for (let n=1;n<=100;n++) {
    const b=document.createElement('button'); b.type='button'; b.className='od-face';
    b.dataset.number=n; faceStyle(b,n);b.innerHTML=ink(n);
    wall.append(b); buttons.push(b); on(b,'click',() => selectDrawer(n,b));
  }
  function zoomTo(value, x = scroll.clientWidth/2, y = scroll.clientHeight/2) {
    const newZoom = Math.max(1,Math.min(3,value));
    const ratio = newZoom/zoom, left=(scroll.scrollLeft+x)*ratio-x,top=(scroll.scrollTop+y)*ratio-y;
    zoom=newZoom;updateZoom(); scroll.scrollTo(left,top);
  }
  on(minus,'click',() => zoomTo(zoom-.4)); on(plus,'click',() => zoomTo(zoom+.4));
  let pinch = null;
  const span = t => Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  on(scroll,'touchstart',e => {
    if(e.touches.length===2){e.preventDefault(); pinch={span:span(e.touches),zoom};}
  },{passive:false});
  on(scroll,'touchmove',e => {
    if(!pinch||e.touches.length!==2)return;
    e.preventDefault();const box=scroll.getBoundingClientRect(),t=e.touches;
    zoomTo(pinch.zoom*span(t)/Math.max(1,pinch.span),(t[0].clientX+t[1].clientX)/2-box.left,(t[0].clientY+t[1].clientY)/2-box.top);
  },{passive:false});
  on(scroll,'touchend',()=>{pinch=null});on(scroll,'touchcancel',()=>{pinch=null});
  let pointer = null, dragged = false;
  on(pull,'pointerdown',e => {
    if(lock||pull.disabled||pointer)return;
    e.preventDefault();cancelAnimationFrame(raf);pull.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,y:e.clientY,p:progress,last:e.clientY,time:e.timeStamp};dragged=false;
    audio.play('tap',.38);
  });
  on(pull,'pointermove',e=>{
    if(!pointer||e.pointerId!==pointer.id)return;
    const dy=e.clientY-pointer.y;if(Math.abs(dy)>5)dragged=true;
    const velocity=Math.abs(e.clientY-pointer.last)/Math.max(1,e.timeStamp-pointer.time);
    pointer.last=e.clientY;pointer.time=e.timeStamp;
    applyProgress(Math.min(.999,pointer.p+dy/Math.max(65,detail.clientHeight*.28)));
    if(velocity>.03&&e.timeStamp-lastFoley>80){audio.play('slide',Math.min(.9,velocity));lastFoley=e.timeStamp;}
  });
  on(pull,'pointerup',e=>{
    if(!pointer||e.pointerId!==pointer.id)return;
    pointer=null;
    if(dragged&&progress>=.65)settleOpen();
    else if(!dragged)settleOpen();
  });
  on(pull,'pointercancel',()=>{pointer=null;});
  on(pull,'click',e=>{if(!e.detail)settleOpen();});
  function take(e){
    if(lock||mode!=='take')return;
    lock=true;detail.classList.add('od-lift');audio.play('paper',.55);
    finishTimer=setTimeout(()=>options.onComplete?.(),410);
  }
  on(slip,'click',take);
  let paperDown = null;
  on(slip,'pointerdown',e=>{paperDown=e.clientY;slip.setPointerCapture(e.pointerId);});
  on(slip,'pointermove',e=>{if(paperDown!==null&&paperDown-e.clientY>18){paperDown=null;take();}});
  on(slip,'pointerup',()=>{paperDown=null;});on(slip,'pointercancel',()=>{paperDown=null;});
  on(back,'click',()=>{cancelAnimationFrame(raf);audio.play('slide',.4);returnToShelf();});
  updateZoom();updateLanguage();
  const cleanup = () => {
    clearTimeout(wrongTimer);clearTimeout(finishTimer);cancelAnimationFrame(raf);
    abort.abort();audio.close();root.remove();
  };
  cleanup.setLanguage = value => {lang=value==='en'?'en':'ja';updateLanguage();};
  return cleanup;
}
