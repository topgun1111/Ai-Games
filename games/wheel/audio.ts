import {SoundEngine} from '../../engine/sound';

const files=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='tick1'|'tick2'|'tick3'|'spin_start'|'win'|'big_win'|'bonus'|'bankrupt'|'lose_turn'|'confetti'|'tap'|'right'|'wrong'|'turn'|'coin';
/** 2: müzik ve efekt, 1: yalnız efekt ve ses, 0: sessiz */
export type Level=0|1|2;
const LOOP:[number,number]=[.5,33.10344827586207]; // scripts/art/wheel/sounds.py yazar

/** Efektler ve müzik. Kelimeleri ortak ses motoru (voice) okur; ikisi aynı ses çıkışını kullanır. */
export class WheelAudio{
  readonly voice=new SoundEngine({context:()=>this.create(),onspeak:on=>{this.talking=on;this.mix();}});
  level:Level=2;private quiet=false;
  private ctx?:AudioContext;private fx!:GainNode;private bed?:GainNode;private music?:AudioBuffer;
  private clips=new Map<string,AudioBuffer>();private talking=false;private loading?:Promise<void>;
  private create(){
    const ctx=this.ctx=new (window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext)();
    const limit=ctx.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=6;limit.connect(ctx.destination);
    this.fx=ctx.createGain();this.fx.gain.value=.9;this.fx.connect(limit);this.bed=ctx.createGain();this.bed.gain.value=0;this.bed.connect(limit);
    if(this.music)this.loop();
    this.loading??=this.load().catch(()=>{this.loading=undefined;});
    return ctx;
  }
  private async load(){
    await Promise.all(Object.entries(files).map(async([path,url])=>{
      const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);const b=await r.arrayBuffer();
      const buffer=await new Promise<AudioBuffer>((ok,no)=>{const p=this.ctx!.decodeAudioData(b,ok,no);p?.catch?.(no);}),name=path.replace(/^.*\/|\.mp3$/g,'');
      if(name==='music'){this.music=buffer;this.loop();}else this.clips.set(name,buffer);
    }));
  }
  private loop(){const s=this.ctx!.createBufferSource();s.buffer=this.music!;s.loop=true;s.loopStart=LOOP[0];s.loopEnd=LOOP[0]+LOOP[1];s.connect(this.bed!);s.start(0,LOOP[0]);this.mix();}
  private mix(){if(this.ctx&&this.bed)this.bed.gain.setTargetAtTime(this.level===2&&!document.hidden?(this.talking?.03:this.quiet?.07:.2):0,this.ctx.currentTime,.15);}
  unlock(){this.voice.unlock();}
  refresh(){this.mix();}
  /** Soru açıkken müzik kısılır. */
  hush(on:boolean){this.quiet=on;this.mix();}
  set(level:Level){this.level=level;this.voice.mute(level===0);this.mix();}
  play(name:Clip,volume=1,rate=1){
    const buffer=this.clips.get(name);if(!buffer||!this.level||this.ctx?.state!=='running')return;
    const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.55:1);s.connect(g).connect(this.fx);s.start();
  }
}
