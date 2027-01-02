import index from './voice/voice.json';import voiceUrl from './voice/main.mp3?url';
const files={...import.meta.glob('../achoo/sound/{tap,boing,win}.mp3',{eager:true,query:'?url',import:'default'}),...import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'})} as Record<string,string>;
const at=(index as unknown as {main:Record<string,[number,number]>}).main;
/** Oyunun sesi. Ses açılmasa da oyun durmaz: cümlenin okunma süresi kadar beklenir. */
export class Sound{
  private c?:AudioContext;private fx!:GainNode;private talk!:GainNode;private clips=new Map<string,AudioBuffer>();private voice?:AudioBuffer;private ready?:Promise<unknown>;private cur?:AudioBufferSourceNode;private n=0;
  unlock(){
    if(!this.c){const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!C)return;const c=this.c=new C(),out=c.createDynamicsCompressor();out.connect(c.destination);const bus=(v:number)=>{const g=c.createGain();g.gain.value=v;g.connect(out);return g;};this.fx=bus(.75);this.talk=bus(2.1);
      const get=async(u:string)=>c.decodeAudioData(u.startsWith('data:')?Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),x=>x.charCodeAt(0)).buffer:await(await fetch(u)).arrayBuffer());
      this.ready=get(voiceUrl).then(b=>{this.voice=b;}).catch(()=>{});for(const [p,u] of Object.entries(files)){const k=p.replace(/^.*\/|\.mp3$/g,'');void get(u).then(b=>{this.clips.set(k,b);if(k.startsWith('go_')){const r=c.createBuffer(1,b.length,b.sampleRate);r.copyToChannel(b.getChannelData(0).slice().reverse(),0);this.clips.set(k+'_back',r);}}).catch(()=>{});}}
    if(this.c.state!=='running')void this.c.resume().catch(()=>{});
  }
  play(k:string,rate=1,volume=1){const b=this.clips.get(k),c=this.c;if(!b||!c||c.state!=='running')return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=volume;s.connect(g).connect(this.fx);s.start();}
  stop(){this.n++;try{this.cur?.stop();}catch{/* bitmiş */}this.cur=undefined;}
  async say(t:string,fast=1){
    this.stop();const me=this.n;if(this.c)await Promise.race([this.ready,new Promise(r=>setTimeout(r,2500))]);if(me!==this.n)return;const e=at[t],c=this.c,b=this.voice;
    await new Promise<void>(ok=>{if(!e||!b||!c||c.state!=='running'){setTimeout(ok,(500+t.length*45)*fast);return;}const s=c.createBufferSource();s.buffer=b;s.connect(this.talk);s.onended=()=>ok();this.cur=s;s.start(c.currentTime+.03,Math.max(0,e[0]-.02),e[1]+.06);setTimeout(ok,e[1]*1000+400);});
  }
}
