import {SoundEngine} from '../../engine/sound';
import loops from './sound/loops.json';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='bye'|'pop'|'boing'|'tap'|'step'|'right'|'wrong'|'win'|'paper'|'glass'|'stamp'|'reveal';
const files=Object.entries(sfx).map(([p,u])=>[p.replace(/^.*\/|\.mp3$/g,''),u] as const),LOOP:Record<string,number[]>={music:loops.music,party:loops.party};
/** Konuşmalar ortak ses motorundan (bank/voices), efektler ve ezgiler bu oyunun kendi dosyalarından gelir. */
export class DetectiveAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;/** Son olayda dans müziği */party=false;/** Cihaz sesine düşen (kaydı olmayan) sözler; boş kalmalı */missing:string[]=[];onspeak:(on:boolean)=>void=()=>{};
  private voice=new SoundEngine({onspeak:(on:boolean)=>{this.talking=on;this.mix();this.onspeak(on);}});private ctx?:AudioContext;private fx!:GainNode;private beds:Record<string,GainNode>={};private clips=new Map<string,AudioBuffer>();private talking=false;private asked=0;
  constructor(){if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>this.mix());}
  unlock(){
    this.voice.unlock();const c=(this.voice as unknown as {ctx?:AudioContext}).ctx;if(!c||c===this.ctx)return;this.ctx=c;// Motor ses çıkışını yenilerse bağlantılar yeniden kurulur.
    this.fx=c.createGain();this.fx.gain.value=.8;this.fx.connect(c.destination);this.beds={};for(const n of Object.keys(LOOP)){const g=c.createGain();g.gain.value=0;g.connect(c.destination);this.beds[n]=g;}
    void Promise.all(files.map(async([k,url])=>{try{
      const r=await fetch(url);if(!r.ok)return;const b=await r.arrayBuffer(),a=await new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});if(c!==this.ctx)return;this.clips.set(k,a);
      if(LOOP[k]){const s=c.createBufferSource();s.buffer=a;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k];s.connect(this.beds[k]);s.start(0,s.loopStart);this.mix();}
    }catch{/* ses olmadan da oynanır */}}));
  }
  prepare(){return this.voice.prepare(['p-body','p-clothes','w-food','w-jobs','teams','feedback']);}
  mix(){if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden&&this.level===2,v=this.talking?.05:.17;for(const n of Object.keys(LOOP))this.beds[n].gain.setTargetAtTime(on&&(n==='party')===this.party?v:0,now,.25);}
  set(level:0|1|2){this.level=level;this.voice.mute(level===0);this.mix();}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();}
  cheer(){void this.voice.cheer();}
  stop(){this.asked++;this.voice.stop();}
  /** Cümleyi okur, bitince döner. Ses kapalıysa okuma süresi kadar bekler; araya başka cümle girerse hemen biter. */
  async say(text:string){
    const me=++this.asked,start=performance.now(),got=await this.voice.say(text);if(got==='device')this.missing.push(text);if(me!==this.asked||got!=='none')return;
    const left=600+text.length*42-(performance.now()-start);if(left>0)await new Promise(r=>setTimeout(r,left));
  }
}
