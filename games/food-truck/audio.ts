import {SoundEngine} from '../../engine/sound';
import loops from './sound/loops.json';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='pop'|'soft'|'crisp'|'wet'|'off'|'bun'|'bell'|'bite'|'yum'|'coin'|'step'|'boing'|'tap'|'slide'|'pour'|'right'|'win'|'glow';
const files=Object.entries(sfx).map(([p,u])=>[p.replace(/^.*\/|\.mp3$/g,''),u] as const),LOOP=loops as unknown as Record<string,[number,number]>;
/** Konuşmalar ortak ses motorundan (bank/voices); efektler, ezgi ve park sesleri bu oyunun kendi dosyalarından gelir. */
export class TruckAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;onspeak:(on:boolean)=>void=()=>{};/** Son söylenen metin cihaz sesiyle okunduysa burada durur (testler bakar) */device:string[]=[];/** 0 gündüz, 1 akşam */evening=0;
  private voice=new SoundEngine({onspeak:(on:boolean)=>{this.talking=on;this.mix();this.onspeak(on);}});private ctx?:AudioContext;private fx!:GainNode;private beds:Record<string,GainNode>={};private clips=new Map<string,AudioBuffer>();private talking=false;private asked=0;
  unlock(){this.voice.unlock();this.attach();}
  /** Efektleri motorun ses çıkışına bağlar. Motor sesi yeniden kurarsa (yavaş açılan telefon) yeni çıkışa geçer. */
  private attach(){
    const c=(this.voice as unknown as {ctx?:AudioContext}).ctx;if(!c||c===this.ctx)return;this.ctx=c;
    this.fx=c.createGain();this.fx.gain.value=.8;this.fx.connect(c.destination);this.beds={};
    for(const n of Object.keys(LOOP)){const g=c.createGain();g.gain.value=0;g.connect(c.destination);this.beds[n]=g;}
    const load=async([k,url]:readonly [string,string])=>{try{
      const r=await fetch(url);if(!r.ok)return;const b=await r.arrayBuffer();if(c!==this.ctx)return;const a=await new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});if(c!==this.ctx)return;this.clips.set(k,a);
      if(LOOP[k]){const s=c.createBufferSource();s.buffer=a;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k];s.connect(this.beds[k]);s.start(0,s.loopStart);this.mix();}
    }catch{/* ses olmadan da oynanır */}};
    // Ezgi ve park sesleri kısa efektleri ve ilk sözü bekletmesin.
    void Promise.race([Promise.all(files.filter(f=>!LOOP[f[0]]).map(load)),new Promise(r=>setTimeout(r,3000))]).then(()=>{if(c===this.ctx)for(const f of files)if(LOOP[f[0]])void load(f);});
  }
  constructor(){if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>this.mix());}
  prepare(packs:readonly string[]){return this.voice.prepare([...packs]);}
  mix(){if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden,q=this.talking?.38:1,e=this.evening,v:Record<string,number>={music:this.level===2?.17*q:0,park:this.level?.2*(1-e)*q:0,night:this.level?.16*e*q:0};for(const n in this.beds)this.beds[n].gain.setTargetAtTime(on?v[n]??0:0,now,.22);}
  set(level:0|1|2){this.level=level;this.voice.mute(level===0);this.mix();}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();}
  cheer(){void this.voice.cheer();}
  stop(){this.asked++;this.voice.stop();}
  /** Cümleyi okur, bitince döner. Ses kapalıysa okuma süresi kadar bekler; araya başka cümle girerse hemen biter. Ses 2,5 saniyede başlamazsa beklemez: oyun sesi beklemez, söz hazır olunca duyulur. */
  async say(text:string){
    const me=++this.asked,start=performance.now(),read=600+text.length*42,gone=()=>performance.now()-start;let over=false;
    const said=this.voice.say(text).then(got=>{if(got==='device')this.device.push(text);return got;},()=>'none' as const);
    const got=await Promise.race([said,(async()=>{while(!over&&me===this.asked&&(this.talking||gone()<Math.max(2500,read)))await new Promise(r=>setTimeout(r,80));return 'late' as const;})()]);over=true;
    this.attach();if(me!==this.asked||got!=='none')return;const left=read-gone();if(left>0)await new Promise(r=>setTimeout(r,left));
  }
}
