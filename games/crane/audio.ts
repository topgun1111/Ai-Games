import {SoundEngine} from '../../engine/sound';
import loops from './sound/loops.json';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='clank'|'thud'|'tap'|'pop'|'step'|'right'|'wrong'|'win'|'horn'|'toot'|'truck'|'boing';
const files=Object.entries(sfx).map(([p,u])=>[p.replace(/^.*\/|\.mp3$/g,''),u] as const),LOOP=loops as Record<string,number[]>;
/** Konuşmalar ortak ses motorundan (bank/voices); efektler, liman sesi, vinç motoru ve ezgi scripts/art/crane/sounds.py üretimidir. */
export class CraneAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */level:0|1|2=2;/** Usta konuşurken doğru */onspeak:(on:boolean)=>void=()=>{};/** Kaydı bulunamayan cümleler (testler boş olduğunu dener) */missing:string[]=[];
  private voice=new SoundEngine({onspeak:(on:boolean)=>{this.talking=on;this.mix();this.onspeak(on);}});private ctx?:AudioContext;private fx!:GainNode;private beds:Record<string,GainNode>={};private motor?:AudioBufferSourceNode;private clips=new Map<string,AudioBuffer>();private talking=false;private asked=0;private pull=0;
  unlock(){
    this.voice.unlock();const c=(this.voice as unknown as {ctx?:AudioContext}).ctx;if(!c||c===this.ctx)return;this.ctx=c;this.fx=c.createGain();this.fx.gain.value=.8;this.fx.connect(c.destination);this.beds={};
    for(const n of Object.keys(LOOP)){const g=c.createGain();g.gain.value=0;g.connect(c.destination);this.beds[n]=g;}
    void Promise.all(files.map(async([k,url])=>{try{
      const r=await fetch(url);if(!r.ok)return;const b=await r.arrayBuffer(),a=await new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});if(c!==this.ctx)return;this.clips.set(k,a);
      if(LOOP[k]){const s=c.createBufferSource();s.buffer=a;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k];s.connect(this.beds[k]);s.start(0,s.loopStart);if(k==='winch')this.motor=s;this.mix();}
    }catch{/* ses olmadan da oynanır */}}));
  }
  constructor(){if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>this.mix());}
  prepare(){return this.voice.prepare(['p-colours','p-describing','p-travel','w-travel','w-describing','teams']);}
  private mix(){if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden,q=this.talking;for(const [n,v] of [['music',this.level===2?(q?.05:.17):0],['harbour',this.level?(q?.07:.17):0],['winch',this.level?this.pull*(q?.1:.2):0]] as const)this.beds[n]?.gain.setTargetAtTime(on?v:0,now,n==='winch'?.06:.22);}
  /** Vincin motoru: 0 durur, 1 hızlı */
  winch(k:number){k=k<.06?0:Math.min(1,k);if(Math.abs(k-this.pull)<.04&&(k>0)===(this.pull>0))return;this.pull=k;if(this.motor&&this.ctx)this.motor.playbackRate.setTargetAtTime(.8+k*.5,this.ctx.currentTime,.08);this.mix();}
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
