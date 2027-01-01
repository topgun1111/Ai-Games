// Sesler: fx.mp3 kısa efektler (fx.json yerlerini söyler), air/*.mp3 ortam döngüleri, voice/<sayfa>.mp3 okunan cümleler (voice.json).
import {random} from './paper.js';
import fxFile from './sound/fx.mp3?url';
import fxMap from './sound/fx.json';
import voiceMap from './voice/voice.json';
const AIR=import.meta.glob('./sound/air/*.mp3',{query:'?url',import:'default',eager:true}),VOICE=import.meta.glob('./voice/*.mp3',{query:'?url',import:'default',eager:true});
let ac,bus,fxBus,airBus,fx=null,muted=false,voice=null,asked=0;const air={},files={};
const gain=(v,to)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g};
const load=url=>files[url]??=fetch(url).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(String(r.status)))).then(b=>ac.decodeAudioData(b)).catch(()=>{delete files[url];return null});
/** Tarayıcı sesi ancak ilk dokunuşta açar. */
export function unlock(){if(ac)return void ac.resume();const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();bus=gain(muted?0:1,ac.destination);fxBus=gain(.75,bus);airBus=gain(1,bus);load(fxFile).then(b=>{fx=b})}
export function mute(on){muted=on;if(bus)bus.gain.value=on?0:1}
export const isMuted=()=>muted;
addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
export const log=[];
export const sfx={
  play(n,v=.6,o={}){const m=fxMap[n];if(!m){console.warn('ses yok: '+n);return}log.push(n);if(!ac||!fx)return;const s=ac.createBufferSource(),t=ac.currentTime+(o.at??0);s.buffer=fx;s.playbackRate.value=o.rate??(.95+random()*.1);s.connect(gain(v,fxBus));s.start(t,m[0],m[1])},
  tone(a,b,d,v=.25,at=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type='triangle';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(fxBus);o.start(t);o.stop(t+d+.05)},
  pop(i=0){this.tone(260+i*35,520+i*50,.11,.16)},paper(){this.play('paper',.7)},turn(){this.play('turn',.9)},
  hop(wood){this.play(wood?'plank'+(random()*2|0):'step',wood?.9:.8);if(!wood)this.tone(300,440,.09,.07)},
  yes(){[523,659,784,1047].forEach((f,i)=>this.tone(f,f,.35,.2,i*.1));this.play('hee',.5,{at:.35,rate:1})},oh(){this.play('eek',.7)},
  quack(v=.5){this.play('duck'+(random()*4|0),v,{rate:.9+random()*.25})}
};
let wanted={};
/** Ortam sesi: yenisi gelince eskisi yumuşakça kısılır. */
export async function ambience(want){wanted=want;if(!ac)return;for(const n in air)if(!(n in want)){const a=air[n];delete air[n];a.g.gain.setTargetAtTime(0,ac.currentTime,.5);a.s.stop(ac.currentTime+3)}
  for(const n in want){if(air[n]){air[n].g.gain.setTargetAtTime(want[n],ac.currentTime,.5);continue}const b=await load(AIR[`./sound/air/${n}.mp3`]);if(!b||air[n]||wanted!==want)continue;const s=ac.createBufferSource(),g=gain(0,airBus);s.buffer=b;s.loop=true;s.connect(g);s.start();air[n]={s,g};g.gain.setTargetAtTime(want[n],ac.currentTime,.8)}}
export function hush(){asked++;if(voice){try{voice.stop()}catch{}voice=null}if(ac)airBus.gain.setTargetAtTime(1,ac.currentTime,.3)}
export const prepare=pack=>{if(ac)void load(VOICE[`./voice/${pack}.mp3`])};
/** Kaydı okur: say('apple','2'). Ortam sesi o sırada kısılır. */
export async function say(pack,id){hush();const me=asked,m=voiceMap[pack]?.[id];log.push(`say ${pack}-${id}`);if(!m||!ac)return;const b=await load(VOICE[`./voice/${pack}.mp3`]);if(!b||me!==asked)return;const s=ac.createBufferSource();s.buffer=b;s.connect(gain(1,bus));airBus.gain.setTargetAtTime(.3,ac.currentTime,.1);s.onended=()=>{if(voice===s)hush()};voice=s;s.start(0,m[0],m[1])}
