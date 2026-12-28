import index from './voice/voice.json';
import halls from './voice/halls.json';
import loops from './sound/loops.json';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='tap'|'click'|'step'|'alive'|'freeze'|'wrong'|'win';
const voices=import.meta.glob('./voice/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
/** Cümle -> hangi dosyada, nerede. voice ve more hep açıktır; hall2-4 yalnız o salonda. */
const say:Record<string,{pack:string;at:[number,number]}>={};
for(const [pack,l] of Object.entries({voice:index,...halls} as unknown as Record<string,Record<string,[number,number]>>))for(const [k,at] of Object.entries(l))say[k]={pack,at};
const LOOP=loops as unknown as {music:[number,number]};
const decode=(c:AudioContext,b:ArrayBuffer)=>new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});
/** Tek dosyalık denemede sesler data: adresidir; fetch orada yasak olabilir. */
async function bytes(u:string):Promise<ArrayBuffer>{
  if(u.startsWith('data:')){const s=atob(u.slice(u.indexOf(',')+1)),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer;}
  const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer();
}
/** Anlatıcının sesi (scripts/voices/echo.py), efektler ve ezgi. Ses hiç açılmasa da oyun durmaz. */
export class MuseumAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;talking=false;private ctx?:AudioContext;private fx!:GainNode;private talk!:GainNode;private far!:BiquadFilterNode;private bed!:GainNode;private clips=new Map<string,AudioBuffer>();private voice=new Map<string,AudioBuffer>();private packs=new Map<string,Promise<unknown>>();private hall='voice';private current?:AudioBufferSourceNode;private done?:()=>void;private asked=0;
  unlock(){
    if(!this.ctx){
      const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!C)return;const c=this.ctx=new C(),out=c.createDynamicsCompressor();
      out.threshold.value=-10;out.knee.value=8;out.ratio.value=6;out.attack.value=.003;out.release.value=.18;out.connect(c.destination);const bus=(v:number)=>{const g=c.createGain();g.gain.value=v;g.connect(out);return g;};
      this.fx=bus(.7);this.talk=bus(2.3);this.bed=bus(0);this.far=c.createBiquadFilter();this.far.type='lowpass';this.far.frequency.value=2600;this.far.connect(bus(.62));
      for(const p of new Set(['voice','more',this.hall]))void this.pack(p);
      for(const [p,u] of Object.entries(sfx)){const k=p.replace(/^.*\/|\.mp3$/g,'');void bytes(u).then(b=>decode(c,b)).then(b=>{this.clips.set(k,b);if(k==='music'){const s=c.createBufferSource();s.buffer=b;s.loop=true;[s.loopStart,s.loopEnd]=LOOP.music;s.connect(this.bed);s.start(0,s.loopStart);this.mix();}}).catch(()=>{});}
      document.addEventListener('visibilitychange',()=>this.mix());
    }
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
  }
  private pack(n:string):Promise<unknown>{
    const c=this.ctx,u=voices[`./voice/${n}.mp3`];if(!c||!u)return Promise.resolve();let p=this.packs.get(n);
    if(!p){p=bytes(u).then(b=>decode(c,b)).then(b=>{if(this.packs.has(n))this.voice.set(n,b);}).catch(()=>{this.packs.delete(n);});this.packs.set(n,p);}return p;
  }
  /** Salonun cümlelerini hazırlar; önceki salonunkiler bellekten çıkar. */
  enter(id:number){this.hall=id>1?'hall'+id:'voice';for(const n of [...this.packs.keys()])if(/^hall/.test(n)&&n!==this.hall){this.packs.delete(n);this.voice.delete(n);}void this.pack(this.hall);}
  private mix(){if(this.ctx)this.bed.gain.setTargetAtTime(this.level===2&&!document.hidden?(this.talking?.035:.15):0,this.ctx.currentTime,.15);}
  set(level:0|1|2){this.level=level;if(!level)this.stop();this.mix();}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.4:1);s.connect(g).connect(this.fx);s.start();}
  stop(){this.asked++;const s=this.current;this.current=undefined;try{s?.stop();}catch{/* bitmiş */}this.done?.();}
  /** Kaydı okur, bitince döner. echo: aynı ses uzaktan bir kez daha gelir. Araya başka söz girerse hemen biter. */
  async say(key:string,echo=false):Promise<void>{
    this.stop();const f=say[key],e=f?.at,me=this.asked;
    if(f&&this.ctx&&this.level)await Promise.race([Promise.all([this.ctx.state==='running'?0:this.ctx.resume().catch(()=>{}),this.pack(f.pack)]),new Promise(r=>setTimeout(r,4000))]);
    if(me!==this.asked||!e)return;const b=this.voice.get(f.pack),c=this.ctx;
    await new Promise<void>(ok=>{
      let over=false;const end=()=>{if(over)return;over=true;if(this.done===end){this.done=undefined;this.talking=false;this.mix();}ok();};this.done=end;this.talking=true;this.mix();
      if(!b||!c||!this.level||c.state!=='running'){setTimeout(end,500+e[1]*1000);return;}
      const s=c.createBufferSource();s.buffer=b;s.connect(this.talk);s.onended=end;this.current=s;s.start(c.currentTime+.03,Math.max(0,e[0]-.02),e[1]+.06);setTimeout(end,e[1]*1000+450);
    });
    if(!echo||me!==this.asked||!b||!c||!this.level||c.state!=='running')return;
    await new Promise(r=>setTimeout(r,260));if(me!==this.asked)return;const s=c.createBufferSource();s.buffer=b;s.connect(this.far);this.current=s;s.start(c.currentTime+.01,Math.max(0,e[0]-.02),e[1]+.06);await new Promise(r=>setTimeout(r,e[1]*1000+120));
  }
}
