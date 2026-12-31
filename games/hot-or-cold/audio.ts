import index from './voice/voice.json';
import loops from './sound/loops.json';
import theirLoops from '../crazy-weather/sound/loops.json';
import voiceUrl from './voice/main.mp3?url';
/* İflas sesi çark oyunundan, müzik, rüzgâr ve buz sesleri Crazy Weather'dan, kısa efektler Body Detective'den gelir; kopyaları yoktur. */
const sfx={...import.meta.glob('../achoo/sound/{tap,pop,whoosh,boing,right,win}.mp3',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../crazy-weather/sound/{music,wind,teeth,freeze,crack}.mp3',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../wheel/sound/bankrupt.mp3',{eager:true,query:'?url',import:'default'}),...import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'})} as Record<string,string>;
export type Clip='tap'|'pop'|'whoosh'|'boing'|'right'|'win'|'teeth'|'freeze'|'crack'|'bankrupt'|'thunder'|'splash';
type Loop='music'|'wind'|'rain'|'birds';
const say=index as unknown as Record<string,[number,number]>,LOOP={...theirLoops,...loops} as unknown as Record<Loop,[number,number]>,MAX:Record<Loop,number>={music:.13,wind:.3,rain:.32,birds:.16};
const decode=(c:AudioContext,b:ArrayBuffer)=>new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});
/** Oyunun sesi. Ses hiç açılmasa da oyun durmaz. */
export class SwitchAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;talking=false;/** Havanın sesi, 0..1 */air:Partial<Record<Loop,number>>={};private ctx?:AudioContext;private fx!:GainNode;private talk!:GainNode;private beds=new Map<Loop,GainNode>();private clips=new Map<string,AudioBuffer>();private voice?:AudioBuffer;
  private ready?:Promise<unknown>;private current?:AudioBufferSourceNode;private done?:()=>void;private asked=0;
  unlock(){
    if(!this.ctx){
      const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!C)return;const c=this.ctx=new C(),out=c.createDynamicsCompressor();
      out.threshold.value=-10;out.knee.value=8;out.ratio.value=6;out.attack.value=.003;out.release.value=.18;out.connect(c.destination);const bus=(v:number)=>{const g=c.createGain();g.gain.value=v;g.connect(out);return g;};
      this.fx=bus(.8);this.talk=bus(2.2);const get=async(u:string)=>{if(u.startsWith('data:'))return decode(c,Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),x=>x.charCodeAt(0)).buffer);/* tek sayfalık deneme */const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);return decode(c,await r.arrayBuffer());};
      this.ready=get(voiceUrl).then(b=>{this.voice=b;}).catch(()=>{});
      for(const [p,u] of Object.entries(sfx)){const k=p.replace(/^.*\/|\.mp3$/g,'');void get(u).then(b=>{this.clips.set(k,b);if(k in LOOP){const s=c.createBufferSource(),g=bus(0),l=LOOP[k as Loop];s.buffer=b;s.loop=true;[s.loopStart,s.loopEnd]=l;s.connect(g);this.beds.set(k as Loop,g);s.start(0,l[0]);this.mix();}}).catch(()=>{});}
      document.addEventListener('visibilitychange',()=>this.mix());
    }
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
  }
  mix(){if(!this.ctx)return;const on=!document.hidden&&this.level>0,t=this.ctx.currentTime,quiet=this.talking?.4:1;for(const [k,g] of this.beds)g.gain.setTargetAtTime(on?MAX[k]*quiet*(k==='music'?(this.level===2?1:0):this.air[k]??0):0,t,k==='music'?.2:.3);}
  set(level:0|1|2){this.level=level;if(!level)this.stop();this.mix();}
  /** Dönen işlev sesi yumuşakça kısar (uzun efektin üstüne konuşma gelecekse). */
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return()=>{};const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();return()=>{g.gain.setTargetAtTime(volume*.12,c.currentTime,.12);};}
  stop(){this.asked++;const s=this.current;this.current=undefined;try{s?.stop();}catch{/* bitmiş */}this.done?.();}
  /** Cümleyi okur, bitince döner. Ses kapalıysa okuma süresi kadar bekler; araya başka cümle girerse hemen biter. */
  async say(text:string):Promise<void>{
    this.stop();const e=say[text],me=this.asked,wait=500+text.length*42;
    if(this.ctx&&this.level)await Promise.race([Promise.all([this.ctx.state==='running'?0:this.ctx.resume().catch(()=>{}),this.ready]),new Promise(r=>setTimeout(r,3000))]);
    if(me!==this.asked)return;const b=this.voice;
    await new Promise<void>(ok=>{
      let over=false;const end=()=>{if(over)return;over=true;if(this.done===end){this.done=undefined;this.talking=false;this.mix();}ok();};this.done=end;this.talking=true;this.mix();
      if(!b||!e||!this.ctx||!this.level||this.ctx.state!=='running'){setTimeout(end,wait);return;}
      const s=this.ctx.createBufferSource();s.buffer=b;s.connect(this.talk);s.onended=end;this.current=s;s.start(this.ctx.currentTime+.03,Math.max(0,e[0]-.02),e[1]+.06);setTimeout(end,e[1]*1000+450);
    });
  }
}
