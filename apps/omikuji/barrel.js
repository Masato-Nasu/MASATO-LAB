import { kan, glyph } from './data.js';

const photo = new URL('./barrel-art/tube.webp', import.meta.url).href;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function bambooAudio(enabled) {
  let context;
  let output;
  let texture;
  function unlock() {
    if (!enabled()) return;
    const Constructor = window.AudioContext || window.webkitAudioContext;
    if (!Constructor) return;
    if (!context) {
      try {
        context = new Constructor();
        output = context.createGain();
        output.gain.value = .42;
        output.connect(context.destination);
        texture = context.createBuffer(1, Math.ceil(context.sampleRate * .5), context.sampleRate);
        const data = texture.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      } catch { return; }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }
  function impact(time, force, body) {
    // A short contact impulse feeds the hollow resonances of the slat and the case.
    const pitch = (body ? 370 : 980) * (.79 + Math.random() * .43);
    const duration = body ? .082 : .036;
    for (const [ratio, amplitude] of [[1,.34],[1.72,.17],[2.81,.055]]) {
      const osc = context.createOscillator();
      const env = context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch * ratio, time);
      osc.frequency.exponentialRampToValueAtTime(pitch * ratio * .88, time + duration);
      env.gain.setValueAtTime(.0001,time);
      env.gain.exponentialRampToValueAtTime(Math.max(.0002,amplitude * force), time + .001);
      env.gain.exponentialRampToValueAtTime(.0001, time + duration);
      osc.connect(env).connect(output);
      osc.start(time); osc.stop(time + duration + .002);
    }
  }
  function scrape(force) {
    if (!enabled() || context?.state !== 'running') return;
    const time = context.currentTime;
    const noise = context.createBufferSource();
    noise.buffer = texture;
    noise.loop = true;
    noise.playbackRate.value = .7 + force * .4;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(1700,time);
    filter.frequency.exponentialRampToValueAtTime(580,time + .34);
    const env = context.createGain(); env.gain.setValueAtTime(.0001,time);
    env.gain.exponentialRampToValueAtTime(.105 * force,time + .045);
    env.gain.exponentialRampToValueAtTime(.0001,time + .37);
    noise.connect(filter).connect(env).connect(output);
    noise.start(); noise.stop(time + .4);
  }
  function rattle(force) {
    if (!enabled() || context?.state !== 'running') return;
    const time = context.currentTime;
    impact(time, force, true);
    let delay = .008;
    const count = 2 + Math.round(force * 3);
    for (let i = 0; i < count; i++) {
      delay += (.006 + Math.random() * .016) / (.7 + force * .5);
      impact(time + delay, force * (.78 - i * .09), false);
    }
  }
  return {unlock, rattle, scrape, close: () => context?.close().catch(() => {})};
}

export function mountBarrel(container, options) {
  let { lang = 'ja', number, onComplete, onPhase } = options;
  const requestSound = () => typeof options.soundEnabled === 'function' ? options.soundEnabled() : options.soundEnabled !== false;
  const sound = bambooAudio(requestSound);
  const vibrations = ms => { if (navigator.vibrate && requestSound()) navigator.vibrate(ms); };
  const controller = new AbortController();
  const listen = (node, type, handler, extra = {}) => node.addEventListener(type, handler, {signal: controller.signal, ...extra});
  const root = document.createElement('div');
  root.className = 'lot-barrel';
  const chars = [...kan(number)];
  root.innerHTML = '<div class="barrel-field"><div class="barrel-rig"><img class="barrel-photo" alt="" draggable="false"><div class="barrel-hole"></div><div class="barrel-lot"><svg></svg></div></div></div><div class="barrel-foot"><p class="barrel-instruction" aria-live="polite"></p><div class="barrel-controls"><button type="button" class="barrel-action"></button><button type="button" class="barrel-motion"></button></div></div>';
  const field = root.querySelector('.barrel-field');
  const rig = root.querySelector('.barrel-rig');
  const stick = root.querySelector('.barrel-lot');
  const label = stick.firstElementChild;
  label.setAttribute('viewBox', '0 0 100 ' + (chars.length * 102));
  label.innerHTML = chars.map((c, i) => glyph(c, 1, i * 102, 98)).join('');
  root.querySelector('img').src = photo;
  const copy = root.querySelector('.barrel-instruction');
  const action = root.querySelector('.barrel-action');
  const motion = root.querySelector('.barrel-motion');
  container.replaceChildren(root);

  let phase = 'shake';
  let motionState = 'off';
  let energy = 0;
  let x = 0, y = 0, vx = 0, vy = 0;
  let twist = 0, spin = 0, target = 0;
  let reveal = 0, revealSpeed = 0, pull = 0;
  let pointer = null;
  let frame = 0, previous = 0, lastStrike = -1000;
  let cleaned = false, emerging = false, ending = false;
  let polarity = 1, uprightGravity = 0;
  let tiltStart = 0, hadBaseline = false;
  let rafPause = false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tr = (ja,en) => /^en/i.test(lang) ? en : ja;
  const canSense = window.isSecureContext && ('DeviceMotionEvent' in window || 'DeviceOrientationEvent' in window);
  function words() {
    let instruction, caption;
    const lotName = tr(kan(number) + '番', 'Lot ' + number + ' · ' + kan(number));
    if (phase === 'shake') {
      instruction = motionState === 'on' ? tr('端末か筒を軽く振ってください。','Gently shake your phone or the cylinder.') : tr('指で筒を左右に振ってください。', 'Drag the wooden box from side to side, or tap Shake several times.');
      if (motionState === 'denied') instruction = tr('指で筒を振ってください。','Use your finger to shake the cylinder.');
      caption = tr('筒を振る','Shake');
    } else if (phase === 'invert') {
      instruction = motionState === 'on' ? tr('端末をゆっくり逆さにしてください。','Slowly turn your phone upside down.') : tr('筒を下へ払って逆さにしてください。','Swipe down to turn the cylinder over.');
      caption = tr('逆さにする','Turn over');
    } else if (phase === 'drawing') {
      instruction = tr('竹の籤が落ちてきます。','A bamboo lot is sliding out.');
      caption = '';
    } else {
      instruction = tr(lotName + '。竹の籤を下に引いてください。', lotName + '. Pull the bamboo lot down.');
      caption = tr('籤を受け取る','Take the stick');
    }
    copy.textContent = instruction;
    action.textContent = caption;
    action.hidden = !caption;
    motion.textContent = tr('端末で振る','Use motion');
    motion.hidden = motionState !== 'off' || !canSense || phase !== 'shake';
    root.dataset.phase = phase;
  }
  function phaseTo(value) {
    phase = value; words();
    if (value === 'invert' || value === 'drawing') onPhase?.(value === 'drawing' ? 'draw' : value);
  }
  function startFrame() {
    if (!frame && !cleaned) { previous = performance.now(); frame = requestAnimationFrame(animate); }
  }
  function animate(now) {
    frame = 0;
    const dt = clamp((now - previous) / 1000,.003,.028);
    previous = now;
    vx += (-x * 120 - vx * 13) * dt;
    vy += (-y * 120 - vy * 13) * dt;
    x += vx * dt; y += vy * dt;
    spin += ((target - twist) * 62 - spin * 13.8) * dt;
    twist += spin * dt;
    const inverted = Math.min(1, Math.abs(twist) / 170);
    const rise = Math.min(56, field.clientHeight * .13) * inverted;
    rig.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + (y - rise).toFixed(2) + 'px,0) rotate(' + twist.toFixed(2) + 'deg)';
    if (phase === 'drawing' && inverted > .82) {
      if (!emerging) { emerging = true; sound.scrape(.85); }
      revealSpeed += (1.6 - .72 * revealSpeed) * dt;
      reveal = Math.min(1, reveal + revealSpeed * dt);
      if (reveal === 1) { phaseTo('take'); sound.rattle(.25); vibrations(14); }
    }
    if (ending) pull = Math.min(1,pull + dt * 2.5);
    stick.style.height = (reveal * 36 + pull * 26).toFixed(2) + '%';
    if (ending && pull >= 1) {
      if (!rafPause) { rafPause = true; onComplete?.(number); }
      return;
    }
    const moving = Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) + Math.abs(spin) + Math.abs(target - twist);
    if (moving > .07 || phase === 'drawing' || ending) frame = requestAnimationFrame(animate);
  }
  function strike(dx,dy,strength) {
    if (phase !== 'shake' || cleaned) return;
    const now = performance.now();
    strength = clamp(strength,.25,1.4);
    const amp = reduced ? .28 : 1;
    vx = clamp(vx + clamp(dx,-18,18) * strength * 20 * amp,-480,480);
    vy = clamp(vy + clamp(dy,-18,18) * strength * 13 * amp,-330,330);
    spin = clamp(spin + dx * strength * 12 * amp,-310,310);
    if (now - lastStrike >= 92) {
      lastStrike = now; energy += strength; sound.rattle(strength); vibrations(8);
      if (energy >= 4) phaseTo('invert');
    }
    startFrame();
  }
  function invert() {
    if (phase !== 'invert') return;
    target = 173; phaseTo('drawing'); startFrame();
  }
  function take() {
    if (phase !== 'take' || ending) return;
    ending = true; action.disabled = true; sound.scrape(.55); vibrations(16); startFrame();
  }
  listen(action,'click',() => {
    sound.unlock();
    if (phase === 'shake') { polarity *= -1; strike(polarity * 13,-4,1.08); }
    else if (phase === 'invert') invert();
    else if (phase === 'take') take();
  });
  listen(field,'pointerdown',e => {
    if (pointer || ending) return;
    sound.unlock(); field.setPointerCapture(e.pointerId);
    pointer = {id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,time:e.timeStamp,phase};
  });
  listen(field,'pointermove',e => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    const elapsed = Math.max(8,e.timeStamp - pointer.time);
    if (phase === 'shake' && Math.hypot(dx,dy) > 2) strike(dx,dy,Math.hypot(dx,dy) / elapsed * 1.3);
    if (pointer.phase === 'invert' && phase === 'invert' && (e.clientY - pointer.startY > 54 || Math.abs(e.clientX - pointer.startX) > 75)) invert();
    if (pointer.phase === 'take' && phase === 'take') {
      pull = clamp((e.clientY - pointer.startY) / 135,0,.81); startFrame();
      if (pull >= .52) take();
    }
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.time = e.timeStamp;
  });
  function release(e) {
    if (pointer?.id !== e.pointerId) return;
    if (phase === 'take' && !ending) { pull = 0; startFrame(); }
    pointer = null;
  }
  listen(field,'pointerup',release); listen(field,'pointercancel',release);
  function checkTilt(inverted) {
    if (phase !== 'invert' || !inverted) { tiltStart = 0; return; }
    const now = performance.now();
    if (!tiltStart) tiltStart = now;
    if (now - tiltStart > 230) invert();
  }
  let lastRaw = null;
  function deviceMove(e) {
    const g = e.accelerationIncludingGravity;
    const a = e.acceleration;
    if (g && Number.isFinite(g.y)) {
      if (!uprightGravity && Math.abs(g.y) > 4 && phase === 'shake') uprightGravity = Math.sign(g.y);
      if (uprightGravity && phase === 'invert') checkTilt(g.y * uprightGravity < -5.5);
    }
    let ax,ay,az;
    if (a && Number.isFinite(a.x)) { ax=a.x; ay=a.y; az=a.z; }
    else if (g && Number.isFinite(g.x)) {
      if (lastRaw) { ax=g.x-lastRaw.x; ay=g.y-lastRaw.y; az=g.z-lastRaw.z; }
      lastRaw = {x:g.x,y:g.y,z:g.z};
    }
    if (Number.isFinite(ax) && Math.hypot(ax,ay,az) > 4.4) strike(ax,ay || az,Math.hypot(ax,ay,az) / 11);
  }
  function orientation(e) {
    if (e.beta == null || e.gamma == null) return;
    const beta = Math.abs(e.beta);
    if (!hadBaseline && phase === 'shake' && beta < 120) hadBaseline = true;
    if (hadBaseline && !uprightGravity) checkTilt(beta > 138 || e.beta < -52);
  }
  listen(motion,'click',async () => {
    sound.unlock(); motion.disabled = true;
    const types = [window.DeviceMotionEvent,window.DeviceOrientationEvent];
    const result = await Promise.allSettled(types.map(type =>
      type?.requestPermission ? type.requestPermission() : Promise.resolve(type ? 'granted' : 'unavailable')));
    if (cleaned) return;
    const allowed = result.map(answer => answer.status === 'fulfilled' && answer.value === 'granted');
    if (allowed[0]) listen(window,'devicemotion',deviceMove);
    if (allowed[1]) listen(window,'deviceorientation',orientation);
    motionState = allowed.some(Boolean) ? 'on' : 'denied';
    words();
  });
  words();
  function cleanup() {
    cleaned = true; controller.abort(); cancelAnimationFrame(frame); sound.close(); root.remove();
  }
  cleanup.setLanguage = next => {lang = next; words();};
  return cleanup;
}

window.mountBarrel = mountBarrel;
