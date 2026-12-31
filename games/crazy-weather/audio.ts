import index from './voice/voice.json';
import loops from './sound/loops.json';
import voiceUrl from './voice/main.mp3?url';
import index2 from './voice/grade2.json';
import voiceUrl2 from './voice/grade2.mp3?url';
const sfx={...import.meta.glob('../achoo/sound/{tap,pop,whoosh,boing,right,win,giggle}.mp3',{eager:true,query:'?url',import:'default'}),...import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'})} as Record<string,string>;
export type Clip='tap'|'pop'|'whoosh'|'boing'|'right'|'win'|'crow'|'freeze'|'crack'|'teeth'|'photo'|'giggle'|'thunder'|'splash'|'steam'|'tick';
type Index=Record<string,[number,number]>;/** Her sınıfın kendi konuşma dosyası: yalnız seçilen iner */
const PACK={2:{say:index2 as unknown as Index,url:voiceUrl2},3:{say:index as unknown as Index,url:voiceUrl}},LOOP=loops as unknown as Record<'music'|'wind'|'rain',[number,number]>;
const decode=(c:AudioContext,b:ArrayBuffer)=>new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});
/** Oyunun kendi kayıtları (scripts/voices/crazy_weather.py), rüzgârı ve ezgisi. Ses hiç açılmasa da oyun durmaz. */
export class WeatherAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;talking=false;/** Rüzgârın gücü 0..1 */storm=0;/** Yağmurun gücü 0..1 */wet=0;private ctx?:AudioContext;private fx!:GainNode;private talk!:GainNode;private bed!:GainNode;private air!:GainNode;private drip!:GainNode;private clips=new Map<string,AudioBuffer>();/** Seçili sınıf */private grade:2|3=3;private voices:Partial<Record<2|3,AudioBuffer>>={};
  private ready:Partial<Record<2|3,Promise<unknown>>>={};/** Konuşma dosyası büyüktür (1-2 MB): ilk dokunuştan önce iner */private early:Partial<Record<2|3,Promise<ArrayBuffer|undefined>>>={};private current?:AudioBufferSourceNode;private done?:()=>void;private asked=0;
  use(grade:2|3){this.grade=grade;if(this.ctx)this.fetchVoice();}
  warm(){return this.early[this.grade]??=fetch(PACK[this.grade].url).then(r=>r.ok?r.arrayBuffer():undefined).catch(()=>undefined);}
  private fetchVoice(){const c=this.ctx!,g=this.grade;this.ready[g]??=this.warm().then(async b=>{if(!b){const r=await fetch(PACK[g].url);if(!r.ok)throw Error('HTTP '+r.status);b=await r.arrayBuffer();}this.voices[g]=await decode(c,b);}).catch(()=>{});}
  unlock(){
    if(!this.ctx){
      const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!C)return;const c=this.ctx=new C(),out=c.createDynamicsCompressor();
      out.threshold.value=-10;out.knee.value=8;out.ratio.value=6;out.attack.value=.003;out.release.value=.18;out.connect(c.destination);const bus=(v:number)=>{const g=c.createGain();g.gain.value=v;g.connect(out);return g;};
      this.fx=bus(.8);this.talk=bus(2.2);this.bed=bus(0);this.air=bus(0);this.drip=bus(0);const get=async(u:string)=>{const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);return decode(c,await r.arrayBuffer());};
      this.fetchVoice();
      for(const [p,u] of Object.entries(sfx)){const k=p.replace(/^.*\/|\.mp3$/g,'');void get(u).then(b=>{this.clips.set(k,b);if(k==='music'||k==='wind'||k==='rain'){const s=c.createBufferSource();s.buffer=b;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k];s.connect(k==='music'?this.bed:k==='wind'?this.air:this.drip);s.start(0,s.loopStart);this.mix();}}).catch(()=>{});}
      document.addEventListener('visibilitychange',()=>this.mix());
    }
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
  }
  mix(){if(!this.ctx)return;const on=!document.hidden,t=this.ctx.currentTime;this.bed.gain.setTargetAtTime(this.level===2&&on?(this.talking?.05:.15):0,t,.2);this.air.gain.setTargetAtTime(this.level&&on?this.storm*(this.talking?.12:.3):0,t,.35);this.drip.gain.setTargetAtTime(this.level&&on?this.wet*(this.talking?.1:.26):0,t,.35);}
  set(level:0|1|2){this.level=level;if(!level)this.stop();this.mix();}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();}
  stop(){this.asked++;const s=this.current;this.current=undefined;try{s?.stop();}catch{/* bitmiş */}this.done?.();}
  /** Cümleyi okur, bitince döner. Ses kapalıysa okuma süresi kadar bekler; araya başka cümle girerse hemen biter. */
  async say(text:string,pitch=1):Promise<void>{
    this.stop();const g=this.grade,e=PACK[g].say[text],me=this.asked,wait=500+text.length*42;
    if(this.ctx&&this.level)await Promise.race([Promise.all([this.ctx.state==='running'?0:this.ctx.resume().catch(()=>{}),this.ready[g]]),new Promise(r=>setTimeout(r,3000))]);
    if(me!==this.asked)return;const b=this.voices[g];
    await new Promise<void>(ok=>{
      let over=false;const end=()=>{if(over)return;over=true;if(this.done===end){this.done=undefined;this.talking=false;this.mix();}ok();};this.done=end;this.talking=true;this.mix();
      if(!b||!e||!this.ctx||!this.level||this.ctx.state!=='running'){setTimeout(end,wait);return;}
      const s=this.ctx.createBufferSource();s.buffer=b;s.playbackRate.value=pitch;s.connect(this.talk);s.onended=end;this.current=s;s.start(this.ctx.currentTime+.03,Math.max(0,e[0]-.02),e[1]+.06);setTimeout(end,(e[1]/pitch)*1000+450);
    });
  }
}
