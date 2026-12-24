import index from './voice/voice.json';
import loops from './sound/loops.json';
const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const packs=import.meta.glob('./voice/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='shot'|'smash'|'clang'|'miss'|'up'|'spin'|'star'|'silver'|'wrong'|'win'|'tap'|'cock'|'stop';
/** Döngüler: müzik, gündüz rüzgârı, gece böcekleri (scripts/art/cowboy/sounds.py yazar). */
type Bed='music'|'day'|'night';
const LOOP=loops as unknown as Record<Bed,[number,number]>;
const base=(p:string)=>p.replace(/^.*\/|\.mp3$/g,''),say=index as unknown as Record<string,[string,number,number]>;
const decode=(c:AudioContext,b:ArrayBuffer)=>new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});
export class CowboyAudio {
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;private ctx?:AudioContext;private fx!:GainNode;private talk!:GainNode;private beds={} as Record<Bed,GainNode>;private clips=new Map<string,AudioBuffer>();
  private current?:AudioBufferSourceNode;private done?:()=>void;private talking=false;private night=false;private asked=0;
  private raw=new Map<string,Promise<ArrayBuffer|undefined>>();private voices=new Map<string,Promise<AudioBuffer|undefined>>();
  unlock(){
    if(!this.ctx){
      const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!C)return;const c=this.ctx=new C(),out=c.createDynamicsCompressor();
      out.threshold.value=-9;out.knee.value=8;out.ratio.value=6;out.attack.value=.003;out.release.value=.18;out.connect(c.destination);
      this.fx=c.createGain();this.fx.gain.value=.85;this.fx.connect(out);this.talk=c.createGain();this.talk.gain.value=2.1;this.talk.connect(out);
      for(const n of ['music','day','night'] as const){const g=c.createGain();g.gain.value=0;g.connect(out);this.beds[n]=g;}
      void this.load();document.addEventListener('visibilitychange',()=>this.mix());
    }
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
  }
  private async load(){
    const c=this.ctx!;
    await Promise.all(Object.entries(sfx).map(async([p,u])=>{const k=base(p);try{
      const r=await fetch(u);if(!r.ok)return;const a=await decode(c,await r.arrayBuffer());this.clips.set(k,a);
      if(k in LOOP){const s=c.createBufferSource();s.buffer=a;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k as Bed];s.connect(this.beds[k as Bed]);s.start(0,s.loopStart);this.mix();}
    }catch{/* ses olmadan da oynanır */}}));
  }
  private mix(){
    if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden,set=(n:Bed,v:number)=>this.beds[n].gain.setTargetAtTime(on?v:0,now,.25);
    set('music',this.level===2?(this.talking?.07:.2):0);const a=this.level?(this.talking?.12:.3):0;set('day',this.night?0:a);set('night',this.night?a*.8:0);
  }
  set(level:0|1|2){this.level=level;if(!level)this.stop();this.mix();}
  setNight(on:boolean){if(on!==this.night){this.night=on;this.mix();}}
  play(n:Clip,volume=1,rate=1,pan=0){
    const b=this.clips.get(n),c=this.ctx;if(!b||!c||!this.level||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking&&n!=='shot'?.7:1);s.connect(g);
    if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=Math.max(-.7,Math.min(.7,pan));g.connect(p);p.connect(this.fx);}else g.connect(this.fx);s.start();
  }
  private fetchPack(n:string){let p=this.raw.get(n);if(!p){const u=Object.entries(packs).find(([k])=>base(k)===n)?.[1];p=u?fetch(u).then(r=>r.ok?r.arrayBuffer():undefined).catch(()=>{this.raw.delete(n);return undefined;}):Promise.resolve(undefined);this.raw.set(n,p);}return p;}
  /** Son kullanılan altı ses dosyası çözülmüş durur; ötekiler sıkıştırılmış bekler. */
  private voicePack(n:string){
    let p=this.voices.get(n);if(p){this.voices.delete(n);this.voices.set(n,p);return p;}const c=this.ctx!;
    p=this.fetchPack(n).then(b=>b?decode(c,b.slice(0)).catch(()=>undefined):undefined);this.voices.set(n,p);if(this.voices.size>6)this.voices.delete(this.voices.keys().next().value!);return p;
  }
  /** Sıradaki cümlelerin dosyasını önceden indirir. */
  prepare(texts:readonly string[]){for(const t of texts){const e=say[t];if(e)void this.fetchPack(e[0]);}}
  stop(){this.asked++;const s=this.current;this.current=undefined;try{s?.stop();}catch{/* bitmiş */}this.done?.();}
  /** Cümleyi okur, bitince döner. Ses yoksa okuma süresi kadar bekler. */
  async say(text:string):Promise<void>{
    this.stop();const e=say[text],wait=600+text.length*42;
    if(this.ctx&&this.ctx.state!=='running')await Promise.race([this.ctx.resume().catch(()=>{}),new Promise(r=>setTimeout(r,300))]);
    const ask=++this.asked,b=e&&this.ctx&&this.level?await Promise.race([this.voicePack(e[0]),new Promise<undefined>(r=>setTimeout(r,3500))]):undefined;if(ask!==this.asked)return;
    await new Promise<void>(ok=>{
      let over=false;const end=()=>{if(over)return;over=true;if(this.done===end){this.done=undefined;this.talking=false;this.mix();}ok();};this.done=end;
      if(!b||!this.ctx||!this.level||this.ctx.state!=='running'){setTimeout(end,wait);return;}
      this.talking=true;this.mix();const s=this.ctx.createBufferSource();s.buffer=b;s.connect(this.talk);s.onended=end;this.current=s;s.start(this.ctx.currentTime+.04,e[1],e[2]+.05);setTimeout(end,e[2]*1000+500);
    });
  }
}
