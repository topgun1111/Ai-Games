import {SoundEngine} from '../../engine/sound';
import loops from './sound/loops.json';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='clank'|'unhook'|'roll'|'bump'|'boing'|'whistle'|'chuff'|'brake'|'hop'|'tap'|'right'|'win'|'pop'|'steam';
const files=Object.entries(sfx).map(([p,u])=>[p.replace(/^.*\/|\.mp3$/g,''),u] as const),LOOP=loops as Record<string,number[]>;
/** Konuşmanın içindeki yerler (ses motorunun düz JavaScript alanları) */
interface Inside{ctx?:AudioContext;index():Promise<unknown>;place(list:unknown,text:string,voice:string):[string,number,number]|undefined}
/** Konuşmalar ortak ses motorundan (bank/voices), efektler ve ezgi bu oyunun kendi dosyalarından gelir. */
export class TrainAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;/** Makinist konuşurken doğru */onspeak:(on:boolean)=>void=()=>{};/** Kaydı bulunmayan metinler (testler için) */readonly missing=new Set<string>();
  private voice=new SoundEngine({onspeak:(on:boolean)=>{this.talking=on;this.mix();this.onspeak(on);}});
  private ctx?:AudioContext;private fx!:GainNode;private beds:Record<string,GainNode>={};private clips=new Map<string,AudioBuffer>();private talking=false;private asked=0;private rolling=0;
  constructor(){if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>this.mix());}
  private get in(){return this.voice as unknown as Inside;}
  unlock(){
    this.voice.unlock();const c=this.in.ctx;if(!c||c===this.ctx)return;this.ctx=c;// Motor sesi yeniden kurarsa efektler de yeni çıkışa geçer.
    this.fx=c.createGain();this.fx.gain.value=.8;this.fx.connect(c.destination);this.beds={};
    for(const n of Object.keys(LOOP)){const g=c.createGain();g.gain.value=0;g.connect(c.destination);this.beds[n]=g;}
    void Promise.all(files.map(async([k,url])=>{try{
      const r=await fetch(url);if(!r.ok)return;const b=await r.arrayBuffer(),a=await new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});if(c!==this.ctx)return;this.clips.set(k,a);
      if(LOOP[k]){const s=c.createBufferSource();s.buffer=a;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k];s.connect(this.beds[k]);s.start(0,s.loopStart);this.mix();}
    }catch{/* ses olmadan da oynanır */}}));
  }
  prepare(packs:readonly string[]){return this.voice.prepare(['train','teams','w-travel',...packs]);}
  private mix(){
    if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden;
    for(const [n,v] of [['music',this.level===2?(this.talking?.05:.17):0],['wheels',this.level?this.rolling*(this.talking?.16:.4):0]] as const)this.beds[n]?.gain.setTargetAtTime(on?v:0,now,n==='wheels'?.12:.22);
  }
  /** Tekerlek sesi: 0 durur, 1 tam hız */
  roll(k:number){k=Math.round(Math.max(0,Math.min(1,k))*10)/10;if(k!==this.rolling){this.rolling=k;this.mix();}}
  set(level:0|1|2){this.level=level;this.voice.mute(level===0);this.mix();}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.55:1);s.connect(g).connect(this.fx);s.start();}
  cheer(){void this.voice.cheer();}
  stop(){this.asked++;this.voice.stop();}
  /** Cümleyi okur, bitince döner. Ses kapalıysa okuma süresi kadar bekler; araya başka cümle girerse hemen biter. */
  async say(text:string){
    const me=++this.asked,start=performance.now(),got=await this.voice.say(text);if(got==='device')this.missing.add(text);if(me!==this.asked||got!=='none')return;
    const left=500+text.length*55-(performance.now()-start);if(left>0)await new Promise(r=>setTimeout(r,left));
  }
  /** Kaydın süresi (sn). Dosyalar 48 kbit/s olduğu için boyundan bulunur; kayıt yoksa yazıdan tahmin edilir. */
  async length(text:string):Promise<number>{try{const l=await this.in.index(),p=l?this.in.place(l,text,'main'):undefined;if(p&&this.level)return p[2]/6000;}catch{/* tahmin yeter */}return .4+text.length*.055;}
}
