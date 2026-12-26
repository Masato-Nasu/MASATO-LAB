// Original recorded dub-jungle soundtrack made for this game; no third-party recordings.
// Web Audio is used for continuous, gapless buffer playback, mix and engine sound.
export class DubAudio {
 constructor(){this.enabled=true;this.running=false;this.trackOffset=0;this.songData=fetch(new URL('./coastal-massive.mp3',import.meta.url)).then(r=>{if(!r.ok)throw Error('Soundtrack unavailable');return r.arrayBuffer()}).catch(()=>null)}
 async start(){if(!this.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();this.master=c.createGain();this.master.gain.value=.86;this.master.connect(c.destination);this.music=c.createGain();this.music.gain.value=this.enabled?.86:0;this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=18000;this.filter.Q.value=.25;this.filter.connect(this.music).connect(this.master);
 this.engine=c.createOscillator();this.engine.type='triangle';this.engine.frequency.value=32;this.engFilter=c.createBiquadFilter();this.engFilter.type='lowpass';this.engFilter.frequency.value=190;this.engGain=c.createGain();this.engGain.gain.value=0;this.engine.connect(this.engFilter).connect(this.engGain).connect(this.master);this.engine.start();this.trackReady=this.songData.then(data=>data?c.decodeAudioData(data):null).catch(()=>null);}
 this.running=true;await this.ctx.resume();if(!this.source){const buffer=await this.trackReady;if(buffer&&this.running&&!this.source){const source=this.ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(this.filter);source.start();this.source=source}}}
 setEnabled(v){this.enabled=v;if(this.ctx)this.music.gain.setTargetAtTime(v?.86:0,this.ctx.currentTime,.07)}
 suspend(){this.running=false;if(this.ctx)this.ctx.suspend()}
 update(speed,accel,drift){if(!this.ctx)return;const t=this.ctx.currentTime;this.engine.frequency.setTargetAtTime(30+speed*1.75,t,.08);this.engFilter.frequency.setTargetAtTime(115+speed*6,t,.12);this.engGain.gain.setTargetAtTime(.007+speed*.00019+(accel?.008:0),t,.09);this.filter.frequency.setTargetAtTime(drift?12200:18000,t,.12)}
}
