const sfx=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const packs=import.meta.glob('./voice/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
import index from './voice/voice.json';
export type Clip='tick1'|'tick2'|'tick3'|'ding'|'chime'|'right'|'wrong'|'win'|'wind'|'tap'|'pop';
const LOOP:Record<string,[number,number]>={music:[.5,42.03846],day:[.5,12.5],night:[.5,12.5]}; // scripts/art/clock/sounds.py yazar
const base=(p:string)=>p.replace(/^.*\/|\.mp3$/g,'');
const say=index as unknown as Record<string,[string,number,number]>;
export class ClockAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */
  level:0|1|2=2;private ctx?:AudioContext;private fx!:GainNode;private talk!:GainNode;private beds:Record<string,GainNode>={};private clips=new Map<string,AudioBuffer>();private current?:AudioBufferSourceNode;private done?:()=>void;private talking=false;private night=0;private asked=0;
  unlock(){
    if(!this.ctx){
      const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!C)return;const c=this.ctx=new C(),out=c.createDynamicsCompressor();
      out.threshold.value=-9;out.knee.value=8;out.ratio.value=6;out.attack.value=.003;out.release.value=.18;out.connect(c.destination);
      this.fx=c.createGain();this.fx.gain.value=.8;this.fx.connect(out);this.talk=c.createGain();this.talk.gain.value=2.1;this.talk.connect(out);
      for(const n of ['music','day','night']){const g=c.createGain();g.gain.value=0;g.connect(out);this.beds[n]=g;}
      void this.load();
      document.addEventListener('visibilitychange',()=>this.mix());
    }
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
  }
  private async load(){
    const c=this.ctx!,get=async(k:string,url:string)=>{try{const r=await fetch(url);if(!r.ok)return;const b=await r.arrayBuffer(),a=await new Promise<AudioBuffer>((ok,no)=>{const p=c.decodeAudioData(b,ok,no);p?.catch?.(no);});this.clips.set(k,a);
      if(LOOP[k]){const s=c.createBufferSource();s.buffer=a;s.loop=true;[s.loopStart,s.loopEnd]=LOOP[k];s.connect(this.beds[k]);s.start(0,s.loopStart);this.mix();}}catch{/* ses olmadan da oynanır */}};
    await Promise.all(Object.entries(sfx).map(([p,u])=>get(base(p),u)));
  }
  private raw=new Map<string,Promise<ArrayBuffer|undefined>>();private voices=new Map<string,Promise<AudioBuffer|undefined>>();
  private fetchPack(n:string){let p=this.raw.get(n);if(!p){const u=Object.entries(packs).find(([k])=>base(k)===n)?.[1];p=u?fetch(u).then(r=>r.ok?r.arrayBuffer():undefined).catch(()=>{this.raw.delete(n);return undefined;}):Promise.resolve(undefined);this.raw.set(n,p);}return p;}
  /** Son kullanılan altı ses dosyası çözülmüş durur; ötekiler sıkıştırılmış bekler. */
  private voicePack(n:string){let p=this.voices.get(n);if(p){this.voices.delete(n);this.voices.set(n,p);return p;}const c=this.ctx!;p=this.fetchPack(n).then(b=>b?new Promise<AudioBuffer|undefined>(ok=>{const q=c.decodeAudioData(b.slice(0),ok,()=>ok(undefined));q?.catch?.(()=>{});}):undefined);this.voices.set(n,p);if(this.voices.size>6)this.voices.delete(this.voices.keys().next().value!);return p;}
  /** Sıradaki cümlelerin dosyasını önceden indirir. */
  prepare(texts:string[]){for(const t of texts){const e=say[t];if(e)void this.fetchPack(e[0]);}}
  private mix(){
    if(!this.ctx)return;const now=this.ctx.currentTime,on=!document.hidden,set=(n:string,v:number)=>this.beds[n].gain.setTargetAtTime(on?v:0,now,.25);
    set('music',this.level===2?(this.talking?.07:.2):0);const a=this.level>0?(this.talking?.12:.3):0;set('day',a*(1-this.night));set('night',a*.7*this.night);
  }
  set(level:0|1|2){this.level=level;if(level===0)this.stop();this.mix();}
  /** 0 gündüz, 1 gece */
  setNight(n:number){if(Math.abs(n-this.night)>.04){this.night=n;this.mix();}}
  play(n:Clip,volume=1,rate=1){const b=this.clips.get(n);if(!b||!this.ctx||!this.level||this.ctx.state!=='running')return;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume*(this.talking?.6:1);s.connect(g).connect(this.fx);s.start();}
  stop(){this.asked++;const s=this.current;this.current=undefined;try{s?.stop();}catch{/* bitmiş */}this.done?.();}
  /** Cümleyi okur, bitince döner. Ses yoksa okuma süresi kadar bekler. */
  async say(text:string){
    this.stop();const e=say[text],wait=700+text.length*45;
    if(this.ctx&&this.ctx.state!=='running')await Promise.race([this.ctx.resume().catch(()=>{}),new Promise(r=>setTimeout(r,300))]);
    const ask=++this.asked,b=e&&this.ctx&&this.level?await Promise.race([this.voicePack(e[0]),new Promise<undefined>(r=>setTimeout(r,3500))]):undefined;if(ask!==this.asked)return;
    await new Promise<void>(ok=>{
      let over=false;const end=()=>{if(over)return;over=true;if(this.done===end){this.done=undefined;this.talking=false;this.mix();}ok();};this.done=end;
      if(!b||!this.ctx||!this.level||this.ctx.state!=='running'){setTimeout(end,wait);return;}
      this.talking=true;this.mix();const s=this.ctx.createBufferSource();s.buffer=b;s.connect(this.talk);s.onended=end;this.current=s;s.start(this.ctx.currentTime+.04,e[1],e[2]+.05);setTimeout(end,e[2]*1000+500);
    });
  }
}
