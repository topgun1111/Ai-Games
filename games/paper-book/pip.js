// Kahramanın hareketleri. Sahneler yalnız bunları kullanır.
import {PI,Vector3,abs,cut,grp,io,line,max,scene,sin,to,tw,wait,page,circ,tick,bake} from './paper.js';
import {critter,HATS} from './cast.js';
import {sfx} from './sound.js';
export const K=1.15;
export let pip,hat,bubble;
export function makePip(){pip=critter(scene);pip.visible=false;pip.scale.setScalar(K);hat=grp(pip.h,0,.2,-.02);HATS.captain(hat);bake(hat);hat.visible=false;
  bubble=grp(pip,0,1.45,0);for(const[r,h]of[[.98,.9]])cut(bubble,circ(r,44),'#e9fbff',{hole:circ(h,44),e:0,z:.3,t:.02,lit:1});cut(bubble,circ(.16,14,0,0,.1),'#ffffff',{x:-.5,y:.52,z:.31,r:.8,e:0,t:.02,lit:1});bubble.visible=false}
const over=v=>v.y>.3;
export async function hop(x,z,y=0,wood){const a=pip.position.clone(),d=Math.hypot(x-a.x,z-a.z,y-a.y),n=max(1,Math.round(d/1.3)),b=new Vector3(x,y,z);pip.h.rotation.z=-Math.sign(x-a.x)*.08;
  for(let i=1;i<=n;i++){const f=pip.position.clone(),g=a.clone().lerp(b,i/n);sfx.hop(wood??over(g));await tw(225,t=>{pip.position.lerpVectors(f,g,t);pip.position.y+=sin(t*PI)*.45;pip.rotation.z=sin(t*PI)*.1*(i%2?1:-1)},line)}pip.h.rotation.z=pip.rotation.z=0}
export async function jump(n=2,h=.7){const y=pip.position.y;for(let i=0;i<n;i++){sfx.hop();await tw(300,t=>{pip.position.y=y+sin(t*PI)*h},line)}}
/** Tek büyük atlayış ya da savrulma; turn: havada kaç tur döner. */
export async function leap(x,z,y=0,h=2.4,ms=700,turn=0){const a=pip.position.clone();await tw(ms,t=>{pip.position.set(a.x+(x-a.x)*t,a.y+(y-a.y)*t+sin(t*PI)*h,a.z+(z-a.z)*t);pip.rotation.z=turn*t*2*PI},line);pip.rotation.z=0}
export function oh(){pip.mood('oh');sfx.oh()}
export const yay=()=>pip.mood('yay');
export const shake=(o,n=5,a=.12,ms=500)=>{const r=o.rotation.z;return tw(ms,t=>{o.rotation.z=r+sin(t*PI*2*n)*a*(1-t)},line)};
/** Bir eşyayı yay çizerek götürür. */
export const fly=(o,p,h=1.5,ms=600,turn=0)=>{const a=o.position.clone(),r=o.rotation.z;return tw(ms,t=>{o.position.set(a.x+(p[0]-a.x)*t,a.y+(p[1]-a.y)*t+sin(t*PI)*h,a.z+(p[2]-a.z)*t);o.rotation.z=r+turn*t*2*PI},line)};
/** Pip teknede: tekne nereye giderse o da gider. base: teknenin dalgasız yeri. */
export function ride(b,o={}){b.base=b.position.clone();b.tilt=0;b.crew=o.crew!==false;tick(t=>{b.position.set(b.base.x,b.base.y+sin(t*1.7+b.base.x)*.07,b.base.z);b.rotation.z=b.tilt+sin(t*1.3+b.base.x)*.035;if(b.crew){pip.position.set(b.position.x-.25-sin(b.rotation.z)*.5,b.position.y+.42,b.position.z+.12);pip.rotation.z=b.rotation.z}})}
export const sail=(b,x,z,ms=1500)=>{sfx.play('wave',.6);return to(b.base,{x,z},ms,io)};
export {wait,abs,page};
