// Original 45.7 s dub-jungle soundtrack; seamless-buffer loop and a controlled race-end fade.
export class DubAudio {
 constructor(track='coastal-massive.mp3'){this.enabled=true;this.running=false;this.songData=fetch(new URL('./'+track,import.meta.url)).then(r=>{if(!r.ok)throw Error('Soundtrack unavailable');return r.arrayBuffer()}).catch(()=>fetch(new URL('./coastal-massive.mp3',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null))}
 seamless(c,b){
  if(!b)return null;
  // The track is cut close to 32 bars. A short equal-power overlap avoids a hard click without dropping a beat.
  const overlap=Math.max(8,Math.round(b.sampleRate*.055)),len=b.length-overlap;
  if(len<overlap)return b;
  const out=c.createBuffer(b.numberOfChannels,len,b.sampleRate);
  for(let ch=0;ch<b.numberOfChannels;ch++){const a=b.getChannelData(ch),v=out.getChannelData(ch);v.set(a.subarray(overlap));for(let i=0;i<overlap;i++){let p=i/(overlap-1);v[len-overlap+i]=a[b.length-overlap+i]*Math.cos(p*Math.PI/2)+a[i]*Math.sin(p*Math.PI/2)}}
  return out;
 }
 async start(restart=false){if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();this.master=c.createGain();this.master.gain.value=.86;this.master.connect(c.destination);this.music=c.createGain();this.music.gain.value=this.enabled?.86:0;this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=18000;this.filter.Q.value=.25;this.filter.connect(this.music).connect(this.master);
 this.engine=c.createOscillator();this.engine.type='triangle';this.engine.frequency.value=32;this.engFilter=c.createBiquadFilter();this.engFilter.type='lowpass';this.engFilter.frequency.value=190;this.engGain=c.createGain();this.engGain.gain.value=0;this.engine.connect(this.engFilter).connect(this.engGain).connect(this.master);this.engine.start();this.trackReady=this.songData.then(data=>data?c.decodeAudioData(data):null).then(b=>this.seamless(c,b)).catch(()=>null);}
 this.running=true;this.fading=false;await this.ctx.resume();let t=this.ctx.currentTime;this.master.gain.cancelScheduledValues(t);this.master.gain.setTargetAtTime(.86,t,.08);if(restart&&this.source){try{this.source.stop()}catch{}this.source.disconnect();this.source=null}
 if(!this.source){const buffer=await this.trackReady;if(buffer&&this.running&&!this.source){const source=this.ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(this.filter);source.start();this.source=source}}}
 signal(go=false){if(!this.ctx||this.ctx.state!=='running')return;const c=this.ctx,t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(go?1046:523,t);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.22,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+(go?.36:.14));o.connect(g).connect(this.master);o.start(t);o.stop(t+(go?.4:.17));}
 setEnabled(v){this.enabled=v;if(this.ctx)this.music.gain.setTargetAtTime(v?.86:0,this.ctx.currentTime,.07)}
 finish(seconds=3.3){if(!this.ctx)return;this.fading=true;const t=this.ctx.currentTime,g=this.master.gain;g.cancelScheduledValues(t);g.setValueAtTime(Math.max(.001,g.value),t);g.linearRampToValueAtTime(0,t+seconds)}
 suspend(){this.running=false;if(this.ctx)this.ctx.suspend()}
 update(speed,accel,drift){if(!this.ctx)return;const t=this.ctx.currentTime;this.engine.frequency.setTargetAtTime(30+speed*1.75,t,.08);this.engFilter.frequency.setTargetAtTime(115+speed*6,t,.12);this.engGain.gain.setTargetAtTime(.007+speed*.00019+(accel?.008:0),t,.09);this.filter.frequency.setTargetAtTime(drift?12200:18000,t,.12)}
}
