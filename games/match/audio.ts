import {SoundEngine} from '../../engine/sound';
import data from './sound/sounds.json';
import sfxUrl from './sound/sfx.mp3?url';
import musicUrl from './sound/music.mp3?url';
import seaUrl from './sound/sea.mp3?url';

export type Clip=keyof typeof data.clips;
type Loop=keyof typeof data.loops;
/** 2: müzik ve efekt, 1: yalnız efekt ve ses, 0: sessiz */
export type Level=0|1|2;

/** Efektler, müzik ve deniz sesi. Kelimeleri ortak ses motoru (voice) okur; ikisi aynı ses çıkışını kullanır. */
export class GameAudio{
  readonly voice=new SoundEngine({context:()=>this.create(),onspeak:on=>{this.talking=on;this.mix();}});
  level:Level=2;
  private ctx?:AudioContext;private fx!:GainNode;private beds!:Record<Loop,GainNode>;
  private clips=new Map<Clip,{buffer:AudioBuffer;from:number}>();
  private loops=new Map<Loop,AudioBuffer>();
  private talking=false;private loading?:Promise<void>;

  private create(){
    const ctx=this.ctx=new (window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext)();
    const limit=ctx.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=6;limit.connect(ctx.destination);
    const bus=(v:number)=>{const g=ctx.createGain();g.gain.value=v;g.connect(limit);return g;};
    this.fx=bus(.9);this.beds={music:bus(0),sea:bus(0)};
    this.loading??=this.load().catch(()=>{this.loading=undefined;});
    for(const k of this.loops.keys())this.bed(k);
    return ctx;
  }
  private async load(){
    const get=async(u:string)=>{const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer();};
    const decode=(b:ArrayBuffer)=>new Promise<AudioBuffer>((ok,no)=>{const p=this.ctx!.decodeAudioData(b,ok,no);p?.catch?.(no);});
    const all=await get(sfxUrl);
    await Promise.all(Object.entries(data.clips).map(async([name,[at,size]])=>{
      const buffer=await decode(all.slice(at,at+size)),d=buffer.getChannelData(0);
      let i=0;while(i<d.length&&Math.abs(d[i])<.004)i++; // mp3 başındaki boşluk dokunuşu geciktirmesin
      this.clips.set(name as Clip,{buffer,from:Math.max(0,i/buffer.sampleRate-.002)});
    }));
    for(const [k,u] of [['sea',seaUrl],['music',musicUrl]] as const){this.loops.set(k,await decode(await get(u)));this.bed(k);}
  }
  private bed(k:Loop){
    const s=this.ctx!.createBufferSource(),[from,length]=data.loops[k];
    s.buffer=this.loops.get(k)!;s.loop=true;s.loopStart=from;s.loopEnd=from+length;
    s.connect(this.beds[k]);s.start(0,from);this.mix();
  }
  private mix(){
    if(!this.ctx||!this.beds)return;
    const t=this.ctx.currentTime,on=this.level===2&&!document.hidden;
    this.beds.music.gain.setTargetAtTime(on?(this.talking?.07:.24):0,t,.12);
    this.beds.sea.gain.setTargetAtTime(on?(this.talking?.12:.3):0,t,.2);
  }
  unlock(){this.voice.unlock();}
  refresh(){this.mix();}
  set(level:Level){this.level=level;this.voice.mute(level===0);this.mix();}
  play(name:Clip,volume=1,rate=1){
    const c=this.clips.get(name);
    if(!c||!this.level||this.ctx?.state!=='running')return;
    const s=this.ctx.createBufferSource(),g=this.ctx.createGain();
    s.buffer=c.buffer;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);
    s.connect(g).connect(this.fx);s.start(0,c.from);
  }
  say(text:string){return this.voice.say(text);}
}
