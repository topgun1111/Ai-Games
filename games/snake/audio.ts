import {SoundEngine} from '../../engine/sound';

const files=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='berry1'|'berry2'|'berry3'|'worm'|'crunch'|'right'|'wrong'|'magnet'|'dash'|'bump'|'tick'|'count'|'go'|'win'|'tap'|'pop';
/** 2: müzik ve efekt, 1: yalnız efekt ve ses, 0: sessiz */
export type Level=0|1|2;
/** Döngülerin başı ve uzunluğu (sn); scripts/art/snake/sounds.py yazar. */
import loops from './sound/loops.json';

/** Efektler, müzik ve orman sesi. Kelimeleri ortak ses motoru (voice) okur; ikisi aynı ses çıkışını kullanır. */
export class SnakeAudio{
  readonly voice=new SoundEngine({context:()=>this.create(),onspeak:on=>{this.talking=on;this.mix();},output:()=>this.out});
  level:Level=2;private inPlay=false;
  private ctx?:AudioContext;private fx!:GainNode;private out!:AudioNode;private beds:Partial<Record<'music'|'jungle',GainNode>>={};
  private clips=new Map<string,AudioBuffer>();private talking=false;private loading?:Promise<void>;
  private create(){
    const ctx=this.ctx=new (window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext)();
    // Ses ve efektler üst üste gelince çatlamasın diye tepe yumuşatılır.
    const master=ctx.createGain(),soft=ctx.createWaveShaper(),n=4097;this.out=master;master.gain.value=.5;
    soft.curve=Float32Array.from({length:n},(_,i)=>{const x=(i/(n-1)*2-1)*2,a=Math.abs(x);return a<.8?x:Math.sign(x)*(.8+.19*Math.tanh((a-.8)/.19));});
    master.connect(soft).connect(ctx.destination);
    const limit=ctx.createDynamicsCompressor(),set=(p:AudioParam,v:number)=>{p.value=v;};
    set(limit.threshold,-6);set(limit.knee,5);set(limit.ratio,12);set(limit.attack,.002);set(limit.release,.14);limit.connect(master);
    this.fx=ctx.createGain();this.fx.gain.value=1;this.fx.connect(limit);
    for(const k of ['music','jungle'] as const){const g=ctx.createGain();g.gain.value=0;g.connect(limit);this.beds[k]=g;}
    this.loading??=this.load().catch(()=>{this.loading=undefined;});
    return ctx;
  }
  private async load(){
    await Promise.all(Object.entries(files).map(async([path,url])=>{
      const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);const b=await r.arrayBuffer();
      const buffer=await new Promise<AudioBuffer>((ok,no)=>{const p=this.ctx!.decodeAudioData(b,ok,no);p?.catch?.(no);}),name=path.replace(/^.*\/|\.mp3$/g,'');
      if(name==='music'||name==='jungle'){const s=this.ctx!.createBufferSource(),[from,len]=(loops as unknown as Record<string,[number,number]>)[name];s.buffer=buffer;s.loop=true;s.loopStart=from;s.loopEnd=from+len;s.connect(this.beds[name]!);s.start(0,from);this.mix();}
      else this.clips.set(name,buffer);
    }));
  }
  private mix(){
    if(!this.ctx)return;const on=this.level===2&&!document.hidden,t=this.ctx.currentTime;
    this.beds.music?.gain.setTargetAtTime(on?(this.talking?.16:this.inPlay?.46:.34):0,t,.12);
    this.beds.jungle?.gain.setTargetAtTime(on?(this.talking?.2:.5):0,t,.2);
  }
  unlock(){this.voice.unlock();}
  refresh(){this.mix();}
  play_(on:boolean){this.inPlay=on;this.mix();}
  set(level:Level){this.level=level;this.voice.mute(level===0);this.mix();}
  play(name:Clip,volume=1,rate=1){
    const buffer=this.clips.get(name);if(!buffer||!this.level||this.ctx?.state!=='running')return;
    const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();
  }
}
