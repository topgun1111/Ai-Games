import {SoundEngine} from '../../engine/sound';
import loops from './sound/loops.json';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='tap'|'pop'|'off'|'lever'|'zap'|'steam'|'cough'|'boing'|'drop'|'giggle'|'right'|'win'|'whoosh';
const files=Object.entries(sfx).map(([p,u])=>[p.replace(/^.*\/|\.mp3$/g,''),u] as const),LOOP=loops as Record<string,number[]>;
const base=SoundEngine.prototype as unknown as {clip(text:string,voice:string,got?:ArrayBuffer):Promise<AudioBuffer|null>};
/** Canavarlar aynı kayıtla, ama kendi seslerinin yüksekliğiyle konuşur: küçükler ince, tombullar kalın. */
class Toon extends SoundEngine{
  pitch=1;
  async clip(text:string,voice:string,got?:ArrayBuffer){
    const a=await base.clip.call(this,text,voice,got),c=(this as unknown as {ctx?:AudioContext}).ctx;if(!a||!c||this.pitch===1)return a;
    try{const b=c.createBuffer(a.numberOfChannels,a.length,Math.min(96000,Math.max(8000,Math.round(a.sampleRate*this.pitch))));for(let i=0;i<a.numberOfChannels;i++)b.getChannelData(i).set(a.getChannelData(i));return b;}catch{return a;}
  }
}
/** Konuşmalar ortak ses motorundan (bank/voices), efektler ve ezgi bu oyunun kendi dosyalarından gelir. */
export class MonsterAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;onspeak:(on:boolean)=>void=()=>{};/** Kaydı bulunamayan cümleler (test için) */missing:string[]=[];
  private voice=new Toon({onspeak:(on:boolean)=>{this.talking=on;this.mix();this.onspeak(on);}});private ctx?:AudioContext;private fx!:GainNode;private beds:Record<string,GainNode>={};private clips=new Map<string,AudioBuffer>();private talking=false;private asked=0;private party=false;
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
  prepare(){return this.voice.prepare(['p-body','teams','w-stories','p-people']);}
  private mix(){if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden,loud=this.level===2;for(const [n,g] of Object.entries(this.beds)){const v=n==='lab'?(this.level?.2:0):loud&&(n==='party')===this.party?(this.talking?.055:this.party?.3:.17):0;g.gain.setTargetAtTime(on?v:0,now,.25);}}
  /** Gün sonunda şenlik ezgisi */
  scene(party:boolean){this.party=party;this.mix();}
  set(level:0|1|2){this.level=level;this.voice.mute(level===0);this.mix();}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();}
  cheer(){void this.voice.cheer();}
  stop(){this.asked++;this.voice.stop();}
  /** Cümleyi okur, bitince döner. Ses kapalıysa okuma süresi kadar bekler; araya başka cümle girerse hemen biter. */
  async say(text:string,pitch=1){
    const me=++this.asked,start=performance.now();this.voice.pitch=pitch;const got=await this.voice.say(text);if(got==='device'||(got==='none'&&this.voice.problem==='missing'))this.missing.push(text);if(me!==this.asked||got!=='none')return;
    const left=600+text.length*42-(performance.now()-start);if(left>0)await new Promise(r=>setTimeout(r,left));
  }
}
