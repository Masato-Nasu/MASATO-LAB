export function mountOffer(stage, {lang, sound, onComplete}) {
  const photo = document.createElement('div');
  photo.className = 'offering';
  const coin = document.createElement('button');
  coin.type = 'button'; coin.className = 'coin';
  const caption = document.createElement('p');
  caption.className = 'offer-caption';
  photo.append(coin); stage.append(photo, caption);
  let drag, busy = false, ringing, timeout, ctx;
  function unlock() {
    if (!sound()) return;
    try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(()=>{}); } catch {}
  }
  function ring(force) {
    if (!sound() || ctx?.state !== 'running') return;
    const start = ctx.currentTime;
    for (const [delay, strength] of [[0,1],[.057,.45],[.113,.21]]) {
      for (const [freq, level, decay] of [[1180,.065,.16],[2980,.032,.1],[5060,.016,.07],[260,.055,.05]]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain(), t = start + delay;
        osc.frequency.value = freq * (.98 + .04*Math.random()); 
        gain.gain.setValueAtTime(.0001,t); gain.gain.exponentialRampToValueAtTime(level*strength*force,t+.002);
        gain.gain.exponentialRampToValueAtTime(.0001,t+decay);
        osc.connect(gain).connect(ctx.destination); osc.start(t); osc.stop(t+decay+.01);
      }
    }
  }
  function setLanguage(l) {
    coin.setAttribute('aria-label',l === 'ja'?'五十円玉を納める':'Offer the fifty-yen coin');
    caption.textContent=l === 'ja'?'仮想の五十円玉です。実際のお支払いは発生しません。':'A virtual fifty-yen coin. No payment is taken.';
  }
  setLanguage(lang);
  function deposit(force=1) {
    if (busy) return; busy = true; unlock();
    const bounds = photo.getBoundingClientRect();
    const destX = bounds.width * -.007, destY = bounds.height * -.532;
    const at = (x,y,scale,tilt) => 'translate(-50%,-50%) translate('+x+'px,'+y+'px) rotateX('+tilt+'deg) scale('+scale+')';
    const current = getComputedStyle(coin).transform;
    coin.animate([{transform:current,opacity:1},{transform:at(destX,destY-8,.76,72),opacity:1,offset:.67},{transform:at(destX,destY,.62,85),opacity:0}],{duration:440,easing:'ease-in',fill:'forwards'});
    ringing = setTimeout(()=>{ring(force);navigator.vibrate?.(12)},338);
    timeout = setTimeout(onComplete,720);
  }
  coin.onpointerdown=e=>{
    if(busy || drag) return; unlock(); coin.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now()};
  };
  coin.onpointermove=e=>{
    if(drag?.id!==e.pointerId) return;
    coin.style.transform='translate(-50%,-50%) translate('+(e.clientX-drag.x)+'px,'+(e.clientY-drag.y)+'px) rotateX(24deg)';
  };
  coin.onpointerup=e=>{
    if(drag?.id!==e.pointerId) return;
    const r=photo.getBoundingClientRect(), dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    const speed=Math.hypot(dx,dy)/Math.max(1,performance.now()-drag.time);
    drag=null;
    if(Math.hypot(dx,dy)<5 || (Math.abs(r.width*.5+dx-r.width*.493)<r.width*.11 && Math.abs(r.height*.81+dy-r.height*.278)<r.height*.065))deposit(Math.max(.5, Math.min(1.35,.65+speed)));
    else coin.style.transform='';
  };
  coin.onpointercancel=()=>{drag=null;coin.style.transform=''};
  coin.onclick=e=>{if(e.detail===0)deposit()};
  const cleanup=()=>{clearTimeout(ringing);clearTimeout(timeout);ctx?.close().catch(()=>{});};
  cleanup.setLanguage=setLanguage;
  return cleanup;
}
