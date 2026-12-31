import {ITEMS,WARM,nameOf,plan,pronoun,wearing,type Item,type Round,type Who} from './rules';
import {Stage,newKid,type Art,type Bit,type Kid,type Mouth} from './stage';
import {WeatherAudio} from './audio';
import {homeUrl} from '../../engine/world';
import art from './img/art.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>,files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),fast=test?.1:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,audio=new WeatherAudio(),ART=art as unknown as Art;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*fast)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/* ---- ayarlar: yalnız bu cihazda; öğrenci bilgisi yok ---- */
const store={sound:2 as 0|1|2,low:false};
try{Object.assign(store,JSON.parse(localStorage.getItem('crazy-weather')||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem('crazy-weather',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
let screen:Screen='title',run=0,busy=true,rounds:Round[]=[],at=0,misses=0,stars=0,answered:(()=>void)|null=null,repeat:()=>void=()=>{},talker:Kid|null=null,party=false,ask='';
const stage=new Stage($<HTMLCanvasElement>('stage'),files,ART);stage.low=store.low;
const kids:Record<Who,Kid>={can:newKid('can',-1.55),elif:newKid('elif',1.55)},both=[kids.can,kids.elif],moods:Record<Who,Mouth>={can:'smile',elif:'smile'};
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k),back=(k:number)=>1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2);
function tween(ms:number,f:(k:number)=>void,ease:(k:number)=>number=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*fast,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const PAPER=['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0','#FF8A3C'],LEAF=['#F0A02E','#E8743A','#D9502F','#F2C341'];
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>{if(stage.bits.length<260)stage.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,age:0,life:1,color:'#fff',...b});};
function burst(x:number,y:number,n:number,k=1){if(calm)return;const u=stage.foot.u;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1,3.4)*u*k;bit({kind:i%3?'star':'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*1.4*k,g:u*6,r:rnd(.06,.16)*u*k,rot:a,vr:rnd(-7,7),life:rnd(.5,1.1),color:PAPER[i%6]});}bit({kind:'ring',x,y,r:u*.2,grow:u*2.6,life:.4});}
function shards(k:Kid){if(calm)return;const u=stage.foot.u;for(let i=0;i<34;i++){const p=stage.toScreen(k,rnd(-1.5,1.5),rnd(-5,-.2)),s=p.x-stage.foot.x-k.x*u;bit({kind:'shard',x:p.x,y:p.y,vx:s*rnd(1,2.6)+rnd(-.5,.5)*u,vy:rnd(-4,-.5)*u,g:u*13,r:rnd(.1,.3)*u,rot:rnd(0,6),vr:rnd(-9,9),life:rnd(.7,1.2),color:i%3?'#bfe4ff':'#eaf7ff'});}}
/* ---- yerleşim ---- */
let W=0,H=0;
function layout(){
  W=innerWidth;H=innerHeight;const tall=W<H;let d=Math.min(devicePixelRatio||1,stage.low?1:2);d=Math.min(d,Math.sqrt((stage.low?1.15e6:3.4e6)/(W*H)));if(stage.c.width!==Math.round(W*d)||stage.c.height!==Math.round(H*d)||stage.dpr!==d)stage.size(W,H,d);
  const k=tall?clamp(W/400,.8,2.6):clamp(Math.min(W/1080,H/620),.55,4);document.documentElement.style.setProperty('--k',String(k));const em=17*k,want=tall?'tall':'wide';stage.room=want;if(!stage.has('snow-'+want))void stage.load(['autumn-'+want,'snow-'+want]).catch(()=>{});
  const r=ART.rooms[want],s=Math.max(W/r.w,H/r.h),title=screen==='title',end=screen==='end',rack=$('rack').style,hud=em*4.4;let foot:number,u:number,x:number;
  if(tall){foot=title?H-$('menu').offsetHeight-em*2.2:end?H*.40:H*.575;const top=title?$('logo').offsetHeight+em*1.5:hud;u=Math.min((foot-top)/5.5,W/6.5);x=W/2;}
  else{foot=H*.885;u=Math.min((foot-hud)/5.45,W*.077);x=title?u*3.3+em:end?W/2:Math.max(u*3.05+em*.3,W*.265);}
  const oy=clamp(foot-r.feet[1]*s,H-r.h*s,0),ox=clamp(x-r.feet[0]*s,W-r.w*s,0);stage.view={s,ox,oy};stage.foot={x,y:foot,u};
  if(tall){rack.left=em*.4+'px';rack.right=em*.4+'px';rack.top=foot+em*1.3+'px';rack.bottom=em*3+'px';}else{rack.left=x+u*3.05+em*.3+'px';rack.right=em*.9+'px';rack.top=hud+em*.2+'px';rack.bottom=em*3+'px';}
  // Askı iki raflıdır; ürünün boyu kalan yere göre
  const rw=$('rack').clientWidth,rh=$('rack').clientHeight;if(rw)$('rack').style.setProperty('--item',Math.floor(Math.min(rw/2-em*.6,rh/2-em*.9))+'px');
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0,leafAt=0;
function frame(ms:number){
  requestAnimationFrame(frame);const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);const gust=stage.front>.5?.45+.3*Math.sin(t*.7)+.2*Math.sin(t*1.9):.25+.12*Math.sin(t*.9);stage.wind+=(gust*(party?.35:1)-stage.wind)*Math.min(1,dt*2);
  for(const k of both){
    const talk=talker===k&&audio.talking,base:Mouth=k.ice?'cold':moods[k.who];k.mouth=talk?(['talk',base==='cold'?'cold':'smile','oh','talk'] as const)[Math.floor(t*8)%4]:base;
    k.blink-=dt;if(k.blink<-.13)k.blink=rnd(1.6,4.6);k.shake=Math.max(0,k.shake-dt*1.8);if(!k.ice)k.cheer=party?.85:Math.max(0,k.cheer-dt*.55);
    const arm=k.ice?52:k.cheer>.1?20+Math.min(1,k.cheer*1.6)*112:k.cold>.3?9:16+Math.sin(t*1.7+k.x)*2;k.arm+=(arm-k.arm)*Math.min(1,dt*10);
    const hop=k.cheer>.45&&!calm&&!k.ice?Math.abs(Math.sin(t*7+k.x))*.36:0;k.lift+=(hop-k.lift)*Math.min(1,dt*16);
    if(!calm&&!k.ice&&!lock.has(k)){k.squash+=((Math.sin(t*2.2+k.x)*.007+(hop?(.18-hop)*.12:0))-k.squash)*Math.min(1,dt*9);k.lean+=(Math.sin(t*1.2+k.x)*.012-k.lean)*Math.min(1,dt*6);}
    const p=stage.toScreen(k,0,-3.2),fresh=ms-look.at<3500,lx=fresh?(look.x-p.x)/(stage.foot.u*3):Math.sin(t*.6+k.x)*.6,ly=fresh?(look.y-p.y)/(stage.foot.u*3):Math.sin(t*.9)*.3,m=Math.max(1,Math.hypot(lx,ly));if(!k.ice){k.look[0]+=(lx/m-k.look[0])*Math.min(1,dt*9);k.look[1]+=(ly/m-k.look[1])*Math.min(1,dt*9);}
    if(stage.front>=1&&!calm&&!k.ice&&Math.random()<dt*.9){const q=stage.toScreen(k,0,-2.65),u=stage.foot.u;bit({kind:'puff',x:q.x,y:q.y,vx:(.5+stage.wind)*u,vy:-.25*u,r:.1*u,grow:.32*u,life:1.5});}
  }
  if(stage.front<1&&!calm&&(leafAt-=dt)<0){leafAt=screen==='title'?.45:.09;const u=stage.foot.u;bit({kind:'leaf',x:-20,y:rnd(0,H*.7),vx:rnd(1.6,3)*u*(screen==='title'?.7:2),vy:rnd(.2,.8)*u,g:rnd(-.2,.3)*u,r:rnd(.1,.17)*u,rot:rnd(0,6),vr:rnd(-4,4),life:7,color:LEAF[Math.floor(rnd(0,4))]});}
  if(party&&!calm&&Math.random()<dt*20)bit({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-20,20),vy:rnd(60,140),g:60,r:rnd(4,8),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:PAPER[Math.floor(rnd(0,6))]});
  stage.draw(both,t);
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;keep();layout();}}
}
let look={x:0,y:0,at:-9e9};const lock=new Set<Kid>();
/* ---- söz ---- */
const small=(s:string)=>{const m=document.createElement('small');m.lang='tr';m.textContent=s;return m;};
function show(text:string,hot='',tr=''){const l=$('say'),i=hot?text.toLowerCase().indexOf(hot):-1;if(i<0)l.replaceChildren(text);else{const e=document.createElement('em');e.textContent=text.slice(i,i+hot.length);l.replaceChildren(text.slice(0,i),e,text.slice(i+hot.length));}if(tr)l.append(small(tr));}
async function speak(text:string,by:Kid|null=null){talker=by;$('again').classList.add('on');await audio.say(text,by?1.13:1);if(!audio.talking)$('again').classList.remove('on');}
/* ---- askı ---- */
const CELL=(n:string)=>{const i=ART.items[n];return`background-image:url("${files.items}");background-size:400% ${ART.rows*100}%;background-position:${i%4/3*100}% ${ART.rows>1?Math.floor(i/4)/(ART.rows-1)*100:0}%`;};
const cellOf=(i:Item,w:Who)=>i.warm?`${i.en}_${w}`:i.en;
const pic=(i:Item,w:Who,cls='pic')=>{const e=document.createElement('span');e.className=cls;e.style.cssText=CELL(cellOf(i,w));return e;};
let drag:{el:HTMLElement;id:number;x:number;y:number;moved:boolean}|null=null;
const mid=(e:Element)=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width};};
function hang(r:Round){
  const row=$('row');row.replaceChildren(...r.shown.map((item,i)=>{
    const e=document.createElement('button'),nest=document.createElement('span');nest.className='nest';e.className='item';e.dataset.item=item.en;e.setAttribute('aria-label',item.en);e.style.animationDelay=`${-i*.7}s`;nest.style.animationDelay=i*70+'ms';e.append(pic(item,r.who));nest.append(e);
    e.addEventListener('pointerdown',v=>{if(v.button||busy||drag)return;audio.unlock();drag={el:e,id:v.pointerId,x:v.clientX,y:v.clientY,moved:false};try{e.setPointerCapture(v.pointerId);}catch{/* eski tarayıcı */}});
    e.addEventListener('pointermove',v=>{if(!drag||drag.el!==e||drag.id!==v.pointerId)return;const dx=v.clientX-drag.x,dy=v.clientY-drag.y;look={x:v.clientX,y:v.clientY,at:performance.now()};if(!drag.moved&&Math.hypot(dx,dy)<14)return;drag.moved=true;e.classList.add('held');e.style.transform=`translate(${dx}px,${dy}px) scale(1.08)`;});
    const end=(v:PointerEvent,ok:boolean)=>{if(!drag||drag.el!==e||drag.id!==v.pointerId)return;const d=drag;drag=null;const u=stage.foot.u,k=kids[r.who],near=Math.abs(v.clientX-stage.foot.x-k.x*u)<u*2.1&&v.clientY<stage.foot.y+u*.6;if(!busy&&ok&&(!d.moved||near)){void choose(r,item,e);return;}e.classList.remove('held');e.style.transform='';};
    e.addEventListener('pointerup',v=>end(v,true));e.addEventListener('pointercancel',v=>end(v,false));e.addEventListener('click',v=>{if(v.detail===0&&!busy){audio.unlock();void choose(r,item,e);}});return nest;}));
}
const spotY=(i:Item)=>({hat:-4.1,scarf:-2.1,gloves:-1.1,sunglasses:-3.2,sandals:-.3,shorts:-1} as Record<string,number>)[i.en]??-1.6;
async function fly(e:HTMLElement,k:Kid,i:Item){const m=mid(e),p=stage.toScreen(k,0,spotY(i)),z=stage.foot.u*3/m.w,b=e.style.transform;audio.play('whoosh',.9);e.classList.add('held');const s=b.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\)/),sx=s?+s[1]:0,sy=s?+s[2]:0;await tween(360,q=>{e.style.transform=`translate(${sx+(p.x-m.x)*q}px,${sy+(p.y-m.y)*q-Math.sin(q*Math.PI)*H*.07}px) scale(${1.08+(z-1.08)*q})`;});}
const wait=()=>new Promise<void>(ok=>{answered=ok;});
async function choose(r:Round,item:Item,e:HTMLElement){
  if(busy)return;const id=run,k=kids[r.who];busy=true;audio.stop();document.querySelectorAll('.item').forEach(x=>x.classList.remove('hint'));await fly(e,k,item);if(id!==run)return;
  if(item===r.item){
    e.style.visibility='hidden';k.on.add(item.en);k.fresh=item.en;k.pop=0;void tween(520,q=>{k.pop=q;},q=>q);const p=stage.toScreen(k,0,spotY(item));audio.play('pop');audio.play('right',.7);burst(p.x,p.y,22);if(!misses)stars++;k.cold=Math.max(0,1-k.on.size/WARM.length);k.cheer=1.1;moods[r.who]='laugh';show(nameOf(item),item.en,'= '+item.tr);$('row').classList.add('gone');await Promise.all([speak(nameOf(item)),sleep(1350)]);if(id!==run)return;const f=answered;answered=null;f?.();return;
  }
  misses++;
  if(item.warm){ // Havaya uygun ama istenen değil
    audio.play('boing',.7);k.shake=1;moods[r.who]='sad';show(nameOf(item),item.en,'= '+item.tr);const home=tween(300,()=>{});e.classList.remove('held');e.style.transform='';await Promise.all([home,speak(nameOf(item)),sleep(1000)]);
  }else await freeze(r,item,e,k,id);
  if(id!==run)return;moods[r.who]=k.cold>.45?'cold':'smile';if(misses>1)document.querySelector(`.item[data-item="${r.item.en}"]`)?.classList.add('hint');busy=false;repeat();
}
/** Karda yazlık giyen çocuk önce titrer, sonra buz tutar. Buz çatlar, yazlık askıya döner. */
async function freeze(r:Round,item:Item,e:HTMLElement,k:Kid,id:number){
  const was=k.cold,P=pronoun(r.who),line=`Oh no! ${P[0].toUpperCase()+P.slice(1)} is cold!`;e.style.visibility='hidden';k.trial=item.en;k.fresh='';k.cold=1;moods[r.who]='cold';audio.play('pop',.7);const m=stage.toScreen(k,0,-2);for(let i=0;i<10;i++)bit({kind:'puff',x:m.x+rnd(-1,1)*stage.foot.u,y:m.y+rnd(-1.5,1.5)*stage.foot.u,vx:rnd(-2,2)*stage.foot.u,vy:rnd(-1,1)*stage.foot.u,r:.3*stage.foot.u,grow:stage.foot.u,life:.6});
  show(nameOf(item),item.en,'= '+item.tr);const o=both.find(x=>x!==k)!,om=moods[o.who];moods[o.who]='oh';stage.wind=1.4;audio.play('teeth',.9);await Promise.all([speak(nameOf(item)),sleep(1100)]);if(id!==run)return;
  audio.play('freeze',.9);lock.add(k);await tween(420,q=>{k.ice=q;},back);k.ice=1;show(line);await Promise.all([speak(line),sleep(1300)]);if(id!==run)return;k.shake=1;audio.play('crack',.6,1.3);await sleep(420);if(id!==run)return;
  audio.play('crack');shards(k);k.ice=0;k.trial='';k.cold=was;lock.delete(k);k.squash=-.06;moods[o.who]=om;e.classList.remove('held');e.style.transform='';e.style.visibility='';await sleep(450);
}
/* ---- soru: mutlu mu, üzgün mü ---- */
async function feel(who:Who,yes:'happy'|'sad',id:number){
  const P=pronoun(who),q=`Is ${P} happy or sad?`,k=kids[who],full=`${P[0].toUpperCase()+P.slice(1)}'s ${yes}.`;misses=0;ask=yes;$('rack').classList.add('asking');$('row').classList.remove('gone');
  $('row').replaceChildren(...(Math.random()<.5?['happy','sad']:['sad','happy']).map(f=>{const b=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('b');b.className='face';b.dataset.face=f;c.width=c.height=360;s.textContent=f;stage.portrait(c,k,f==='happy'?'laugh':'sad');b.append(c,s);
    b.onclick=()=>{if(busy)return;audio.unlock();if(f===yes){busy=true;b.classList.add('yes');const m=mid(b);burst(m.x,m.y,16);audio.play('right',.7);const g=answered;answered=null;g?.();}else{audio.play('boing',.7);b.classList.remove('no');void b.offsetWidth;b.classList.add('no');void speak('Try again!').then(()=>{if(!busy&&id===run)repeat();});}};return b;}));
  repeat=()=>{show(q);void speak(q);};busy=false;repeat();await wait();if(id!==run)return;show(full,yes);await Promise.all([speak(full),sleep(900)]);$('row').replaceChildren();$('rack').classList.remove('asking');ask='';
}
/* ---- oyun ---- */
function hud(){$('prog').querySelector('i')!.style.width=at/Math.max(1,rounds.length)*100+'%';$('prog').querySelector('b')!.textContent=`${at} / ${rounds.length}`;}
function undress(){for(const k of both){Object.assign(k,{trial:'',cold:0,ice:0,cheer:0,shake:0,fresh:'',pop:1});k.on.clear();moods[k.who]='smile';}lock.clear();}
async function crow(){audio.play('crow');for(let i=0;i<3;i++){await tween(170,q=>{stage.cock.hop=Math.sin(q*Math.PI);stage.cock.lean=Math.sin(q*Math.PI*2)*.12;});}stage.cock.hop=stage.cock.lean=0;}
async function start(){
  const id=++run;audio.unlock();audio.stop();drag=null;screen='play';busy=true;party=false;answered=null;at=misses=stars=0;stage.bits=[];stage.front=stage.snowing=stage.cock.spin=stage.flash=0;undress();rounds=plan();if(test&&query.has('rounds'))rounds=rounds.slice(0,+query.get('rounds')!);
  for(const s of ['title','end'])$(s).hidden=true;for(const s of ['top','bottom'])$(s).hidden=false;$('rack').hidden=true;$('rack').classList.remove('asking');$('row').replaceChildren();hud();layout();
  // Horoz bozulur, sonbahar kışa döner.
  show("It's windy!",'windy');audio.storm=.5;audio.mix();const top=stage.art.rooms[stage.room].cock;look={x:top[0]*stage.view.s+stage.view.ox,y:top[1]*stage.view.s+stage.view.oy,at:performance.now()+2500};for(const k of both)moods[k.who]='oh';
  await Promise.all([speak("It's windy!"),sleep(900)]);if(id!==run)return;await crow();if(id!==run)return;audio.storm=1;audio.mix();stage.wind=1.8;void tween(3400,q=>{stage.cock.spin=q*Math.PI*14;},q=>1-Math.pow(1-q,2.4));
  await tween(2400,q=>{stage.front=q;stage.snowing=q;});if(id!==run)return;stage.front=1;for(const k of both)moods[k.who]='cold';void tween(500,q=>{for(const k of both)k.cold=q;});audio.play('teeth');show("It's snowing! It's cold!",'snowing');await Promise.all([speak("It's snowing! It's cold!"),sleep(1500)]);if(id!==run)return;
  $('rack').hidden=false;layout();await feel('can','sad',id);if(id!==run)return;
  for(at=0;at<rounds.length;at++){
    const r=rounds[at],k=kids[r.who],o=both.find(x=>x!==k)!;misses=0;k.cheer=0;hud();const hot=r.clue?'hands':r.item.en;$('row').classList.remove('gone');hang(r);moods[r.who]=k.cold>.45?'cold':'smile';if(o.on.size)moods[o.who]='smile';
    void tween(300,q=>{k.squash=-.05*Math.sin(q*Math.PI);});repeat=()=>{show(r.say,hot);void speak(r.say,r.clue?k:null);};busy=false;repeat();await wait();if(id!==run)return;busy=true;
    if(k.on.size===WARM.length){at++;hud();at--;$('row').replaceChildren();k.cold=0;k.cheer=1.4;show('You look great!');await Promise.all([speak('You look great!'),sleep(1200)]);if(id!==run)return;}
  }
  hud();if(rounds.at(-1)?.who==='elif'){await feel('elif','happy',id);if(id!==run)return;}void finish(id);
}
/* ---- fotoğraf ---- */
async function finish(id:number){
  busy=true;$('rack').hidden=$('top').hidden=$('bottom').hidden=true;audio.storm=.35;audio.mix();for(const k of both){moods[k.who]='laugh';k.cheer=.5;k.look=[0,0];}look.at=-9e9;screen='end';layout();stage.bits=[];await sleep(350);if(id!==run)return;
  // Resim, ekrandaki sahnenin çocukların çevresindeki parçasıdır.
  for(const k of both)k.blink=3;stage.draw(both,1);const c=$<HTMLCanvasElement>('photo'),g=c.getContext('2d')!,D=stage.dpr,u=stage.foot.u,w=u*6.6,h=w*.86,y0=Math.max(0,stage.foot.y+u*.35-h);c.width=900;c.height=Math.round(900*h/w);g.imageSmoothingQuality='high';g.drawImage(stage.c,Math.max(0,(stage.foot.x-w/2)*D),y0*D,w*D,h*D,0,0,c.width,c.height);
  audio.play('photo');stage.flash=1.2;void tween(700,q=>{stage.flash=1.2*(1-q);});$('end').hidden=false;$('stars').textContent=`${stars} / ${rounds.length} ★`;
  $('worn').replaceChildren(...WARM.map(i=>{const b=document.createElement('button');b.dataset.word=i.en;b.append(pic(i,i.id.charCodeAt(7)%2?'can':'elif'),Object.assign(document.createElement('span'),{textContent:i.en}));b.onclick=()=>{audio.unlock();void speak(nameOf(i));};return b;}));
  party=true;audio.play('win');await sleep(500);await speak('Well done!');if(id!==run)return;for(const w of ['can','elif'] as const){$('caption').textContent=wearing(w);await speak(wearing(w));if(id!==run)return;await sleep(250);}
}
$('photo').onclick=v=>{const r=$('photo').getBoundingClientRect(),w:Who=v.clientX<r.left+r.width/2?'can':'elif',id=run;audio.unlock();$('caption').textContent=wearing(w);void speak(`What is ${pronoun(w)} wearing?`).then(()=>{if(id===run&&!audio.talking&&screen==='end')void speak(wearing(w));});};
function title(){run++;answered=null;drag=null;audio.stop();audio.storm=0;audio.mix();screen='title';busy=true;party=false;stage.front=stage.snowing=stage.flash=0;stage.bits=[];undress();$('title').hidden=false;$('rack').hidden=$('top').hidden=$('bottom').hidden=$('end').hidden=true;layout();for(const k of both)k.cheer=1;}
/* ---- düğmeler ---- */
$('play').onclick=$('more').onclick=()=>void start();$('home').onclick=$('exit').onclick=title;$('again').onclick=()=>{if(screen==='play'&&!busy){audio.unlock();repeat();}};
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;audio.unlock();audio.set(store.sound);keep();$('sound').dataset.level=String(store.sound);};$('sound').dataset.level=String(store.sound);
($('site') as HTMLAnchorElement).href=homeUrl(location.search||'?grade=3&unit=3');
$('stage').addEventListener('pointerdown',v=>{look={x:v.clientX,y:v.clientY,at:performance.now()};if(screen!=='title')return;audio.unlock();for(const k of both)if(Math.abs(v.clientX-stage.foot.x-k.x*stage.foot.u)<stage.foot.u*1.4&&v.clientY>stage.foot.y-stage.foot.u*5){k.cheer=1.1;audio.play('pop');}const r=stage.art.rooms[stage.room];if(Math.hypot(v.clientX-r.cock[0]*stage.view.s-stage.view.ox,v.clientY-r.cock[1]*stage.view.s-stage.view.oy)<stage.foot.u*1.2)void crow();});
addEventListener('resize',()=>{layout();});addEventListener('contextmenu',e=>e.preventDefault());audio.set(store.sound);
/* ---- açılış ---- */
void(async()=>{
  $<HTMLImageElement>('logo').src=files.logo;requestAnimationFrame(frame);layout();const v=innerWidth<innerHeight?'tall':'wide';
  const go=async()=>{await stage.load(['can','elif','all','autumn-'+v,'snow-'+v,'items'],k=>{$('bar').style.width=k*100+'%';});await Promise.all(['400 20px Titan','700 20px Andika'].map(f=>document.fonts?.load?.(f).catch(()=>{})));};
  try{await go();}catch{$('loadnote').textContent='Resimler inmedi. Yeniden deneniyor…';await new Promise(r=>setTimeout(r,1500));try{await go();}catch{$('loadnote').textContent='Bağlantı yok. Sayfayı yenileyin.';return;}}
  await $<HTMLImageElement>('logo').decode?.().catch(()=>{});$('loading').hidden=true;title();
})();
if(test)Object.assign(window,{weather:{get state(){return{screen,busy,at,total:rounds.length,want:rounds[at]?.item.en,who:rounds[at]?.who,ask,misses,stars,front:stage.front,worn:{can:[...kids.can.on],elif:[...kids.elif.on]},ice:[kids.can.ice,kids.elif.ice]};},items:ITEMS.map(i=>i.en)}});
