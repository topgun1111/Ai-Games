import {SoundEngine} from '../../engine/sound';
import loops from '../champions/sound/loops.json';
import musicUrl from '../champions/sound/music.mp3?url';
import cheerUrl from '../champions/sound/cheer.mp3?url';
import type {Kind} from './rules';
/** Kelimeleri ortak ses motoru okur; kırmızı soldan, mavi sağdan duyulur, ikisi aynı anda konuşabilir. Efektlerin hepsi tarayıcıda üretilir: her balon türü kendi sesiyle patlar. */
export class BattleAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */level:0|1|2=2;readonly voice:[SoundEngine,SoundEngine];pan=1;private ctx?:AudioContext;private out!:AudioNode;private sides:StereoPannerNode[]=[];private bed!:GainNode;private tune?:AudioBufferSourceNode;private hiss!:AudioBuffer;private crowd?:AudioBuffer;private fast=false;private talking=0;
  constructor(){const make=(i:0|1)=>new SoundEngine({context:()=>this.open(),output:()=>this.sides[i]??this.out,onspeak:on=>{this.talking=Math.max(0,this.talking+(on?1:-1));this.mix();}});this.voice=[make(0),make(1)];document.addEventListener('visibilitychange',()=>this.mix());}
  private open():AudioContext{
    if(this.ctx&&this.ctx.state!=='closed')return this.ctx;
    const c=this.ctx=new (window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext)(),z=c.createDynamicsCompressor();z.threshold.value=-9;z.ratio.value=8;z.attack.value=.003;z.release.value=.15;z.connect(c.destination);this.out=z;
    this.sides=typeof c.createStereoPanner==='function'?[-1,1].map(p=>{const n=c.createStereoPanner();n.pan.value=p*.65*this.pan;n.connect(z);return n;}):[];this.bed=c.createGain();this.bed.gain.value=0;this.bed.connect(z);
    this.hiss=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=this.hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const get=async(u:string)=>{const b=await (await fetch(u)).arrayBuffer();return new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});};
    void get(cheerUrl).then(b=>{this.crowd=b;}).catch(()=>{});void get(musicUrl).then(b=>{const s=this.tune=c.createBufferSource();s.buffer=b;s.loop=true;[s.loopStart,s.loopEnd]=(loops as unknown as {music:[number,number]}).music;s.playbackRate.value=this.fast?1.14:1;s.connect(this.bed);s.start(0,s.loopStart);this.mix();}).catch(()=>{});
    return c;
  }
  unlock(){try{const c=this.open();if(c.state!=='running')void c.resume().catch(()=>{});}catch{/* ses isteğe bağlı */}}
  mix(){if(this.ctx&&this.bed)this.bed.gain.setTargetAtTime(this.level===2&&!document.hidden?(this.talking?.07:.17):0,this.ctx.currentTime,.15);}
  set(l:0|1|2){this.level=l;for(const v of this.voice)v.mute(!l);this.mix();}
  /** Son saniyelerde ezgi hızlanır */
  hurry(on:boolean){this.fast=on;if(this.tune&&this.ctx)this.tune.playbackRate.setTargetAtTime(on?1.14:1,this.ctx.currentTime,.3);}
  private get on(){return !!this.level&&this.ctx?.state==='running';}
  private node(side:number){return this.sides[side]??this.out;}
  private note(side:number,type:OscillatorType,from:number,to:number,at:number,len:number,vol:number){const c=this.ctx!,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(this.node(side));o.start(t);o.stop(t+len+.02);}
  private noise(side:number,type:BiquadFilterType,hz:number,to:number,at:number,len:number,vol:number,q=1){const c=this.ctx!,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+at;s.buffer=this.hiss;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(this.node(side));s.start(t,Math.random()*.5,len+.02);}
  pop(side:number,k:Kind){if(!this.on)return;
    if(k==='rubber'){this.noise(side,'highpass',900,300,0,.09,.9);this.note(side,'sine',420,70,0,.12,.7);}
    else if(k==='paper'){for(let i=0;i<4;i++)this.noise(side,'bandpass',2600+i*700,1500,i*.045,.06,.55,1.4);this.noise(side,'highpass',3000,5000,.18,.3,.12);}
    else if(k==='clay'){this.noise(side,'lowpass',900,120,0,.22,.9,3);this.note(side,'sine',180,60,0,.2,.6);this.note(side,'sine',300,520,.1,.07,.25);}
    else if(k==='ink'){this.note(side,'triangle',240,1300,0,.11,.5);this.noise(side,'highpass',1200,700,.1,.09,.8);this.note(side,'sine',900,200,.1,.16,.5);}
    else if(k==='pixel')[523,784,1047,1568].forEach((f,i)=>this.note(side,'square',f,f,i*.055,.07,.16));
    else{[784,988,1175,1568,1976].forEach((f,i)=>this.note(side,'sine',f,f,i*.07,.45,.28));this.noise(side,'highpass',6000,9000,0,.6,.14);}
  }
  /** Havası kaçan balon */
  fart(side:number){if(!this.on)return;const c=this.ctx!,o=c.createOscillator(),l=c.createOscillator(),d=c.createGain(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(230,t);o.frequency.linearRampToValueAtTime(120,t+.5);o.frequency.linearRampToValueAtTime(260,t+1);l.frequency.value=31;d.gain.value=90;l.connect(d).connect(o.frequency);f.type='bandpass';f.frequency.value=650;f.Q.value=1.2;g.gain.setValueAtTime(.55,t);g.gain.setValueAtTime(.5,t+.75);g.gain.linearRampToValueAtTime(.001,t+1.05);o.connect(f).connect(g).connect(this.node(side));o.start(t);l.start(t);o.stop(t+1.1);l.stop(t+1.1);}
  tap(side:number){if(this.on)this.note(side,'sine',520,880,0,.08,.35);}
  shoot(side:number){if(this.on)this.noise(side,'bandpass',900,3800,0,.13,.6,2);}
  wind(side:number){if(!this.on)return;this.noise(side,'bandpass',300,1100,0,1,.8,2.5);this.noise(side,'bandpass',1000,350,.8,1,.7,2.5);}
  beep(high:boolean){if(this.on)for(const s of [0,1])this.note(s,'triangle',high?880:440,high?880:440,0,high?.5:.16,.3);}
  gold(){if(this.on)[1047,1319,1568,2093].forEach((f,i)=>{for(const s of [0,1])this.note(s,'sine',f,f,i*.09,.4,.2);});}
  tick(){if(this.on)for(const s of [0,1])this.note(s,'square',1200,1100,0,.03,.07);}
  bell(){if(this.on)for(const s of [0,1])for(const f of [660,1320,1980])this.note(s,'sine',f,f,0,1.1,.18);}
  cheer(){if(!this.on||!this.crowd)return;const c=this.ctx!,s=c.createBufferSource(),g=c.createGain();s.buffer=this.crowd;g.gain.value=.8;s.connect(g).connect(this.out);s.start();[523,659,784,1047,784,1047].forEach((f,i)=>{for(const q of [0,1])this.note(q,'triangle',f,f,i*.13,.35,.22);});}
}
