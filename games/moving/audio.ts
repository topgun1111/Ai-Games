import {SoundEngine} from '../../engine/sound';
import loops from './sound/loops.json';
import day from '../clock/sound/day.mp3?url';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='lift'|'drop'|'boing'|'tap'|'step'|'right'|'wrong'|'win';
const files=Object.entries({...sfx,day}).map(([p,u])=>[p.replace(/^.*\/|\.mp3$/g,''),u] as const),LOOP:Record<string,number[]>={music:loops.music,day:[.5,12.5]};
/** Konuşmalar ortak ses motorundan (bank/voices), efektler ve ezgi bu oyunun kendi dosyalarından gelir. */
export class MovingAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;/** Ev sahibi konuşurken doğru */onspeak:(on:boolean)=>void=()=>{};
  private voice=new SoundEngine({onspeak:(on:boolean)=>{this.talking=on;this.mix();this.onspeak(on);}});private ctx?:AudioContext;private fx!:GainNode;private beds:Record<string,GainNode>={};private clips=new Map<string,AudioBuffer>();private talking=false;private asked=0;
  unlock(){
    this.voice.unlock();const c=(this.voice as unknown as {ctx?:AudioContext}).ctx;if(!c||c===this.ctx)return;this.ctx=c;// Motor sesi yeniden kurarsa efektler de yeni çıkışa geçer.
    this.fx=c.createGain();this.fx.gain.value=.8;this.fx.connect(c.destination);this.beds={};
    for(const n of Object.keys(LOOP)){const g=c.createGain();g.gain.value=0;g.connect(c.destination);this.beds[n]=g;}
    void Promise.all(files.map(async([k,url])=>{try{
      const r=await fetch(url);if(!r.ok)return;const b=await r.arrayBuffer(),a=await new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});if(c!==this.ctx)return;this.clips.set(k,a);
      if(LOOP[k]){const s=c.createBufferSource();s.buffer=a;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k];s.connect(this.beds[k]);s.start(0,s.loopStart);this.mix();}
    }catch{/* ses olmadan da oynanır */}}));
  }
  constructor(){if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>this.mix());}
  prepare(){return this.voice.prepare(['p-home','teams','w-home']);}
  private mix(){if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden;for(const [n,v] of [['music',this.level===2?(this.talking?.05:.16):0],['day',this.level?(this.talking?.1:.24):0]] as const)this.beds[n].gain.setTargetAtTime(on?v:0,now,.22);}
  set(level:0|1|2){this.level=level;this.voice.mute(level===0);this.mix();}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();}
  cheer(){void this.voice.cheer();}
  stop(){this.asked++;this.voice.stop();}
  /** Cümleyi okur, bitince döner. Ses kapalıysa okuma süresi kadar bekler; araya başka cümle girerse hemen biter. */
  async say(text:string){
    const me=++this.asked,start=performance.now(),got=await this.voice.say(text);if(me!==this.asked||got!=='none')return;
    const left=600+text.length*42-(performance.now()-start);if(left>0)await new Promise(r=>setTimeout(r,left));
  }
}
