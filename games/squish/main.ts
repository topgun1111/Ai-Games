import {CLIPS,type Clip} from './clip';
import {IS,MAKE,PAIR,plan,type Round,type Who,type Word} from './rules';
import {Sound} from './audio';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const test=new URLSearchParams(location.search).has('test'),speed=test?8:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const c=$<HTMLCanvasElement>('stage'),g=c.getContext('2d')!,sound=new Sound(),sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms/speed));
/* ---- sahne: saniyede 12 kare; her şey basamak basamak kımıldar ---- */
type Show={who:Who;word:Word;frame:number;dir:1|-1;go:number[]|null;end?:()=>void};
const show:Show={who:'boy',word:'weak',frame:0,dir:1,go:null};const now:Record<Who,Word>={boy:'weak',girl:'straight'};
let cover=false,shake=0,slide=0,past:{clip:Clip;frame:number}|null=null,W=0,H=0,D=1,dirty=true;
const side=(w:Who,x:Word)=>PAIR[w].indexOf(x) as 0|1,clip=()=>CLIPS[show.who];
/** Kare dizisini oynatır, bitince döner. */
const run=(list:number[])=>new Promise<void>(ok=>{show.go=list;show.end=ok;});
const range=(a:number,b:number,step=1)=>{const l:number[]=[];for(let i=a;a<b?i<=b:i>=b;i+=a<b?step:-step)l.push(i);return l;};
function rest(){const [a,b]=clip().idle[side(show.who,now[show.who])];show.frame=a;show.dir=1;void b;}
function tick(){
  const k=clip(),s=side(show.who,now[show.who]),[a,b]=k.idle[s];
  if(slide<1){slide=Math.min(1,slide+1/7*(test?7:1));if(slide===1)past=null;}
  if(shake)shake--;
  if(show.go){const n=show.go.shift();if(n===undefined){show.go=null;rest();show.end?.();}else{show.frame=n;for(const x of show.go.slice(0,5))k.want(x);}}
  else if(!calm){if(s===0){show.frame=show.frame>=b?a:show.frame+1;}else{if(show.frame>=b)show.dir=-1;if(show.frame<=a)show.dir=1;show.frame+=show.dir;}k.want(Math.min(b,show.frame+2));}
  k.want(show.frame);dirty=true;
}
/** Kareyi yerine çizer; çevresini aynı sahnenin 2.6 kat geniş, boş resmi doldurur: her ekran oranında duvar ve masa sürer. */
function fill(k:Clip,m:CanvasImageSource,sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,X:number){
  const s=w/sw,z=2.6*s,ox=x-sx*s,oy=y-sy*s;g.save();g.beginPath();g.rect(X,0,W,H);g.clip();
  if(k.plate.complete&&k.plate.naturalWidth)g.drawImage(k.plate,ox+480*s-480*z,oy+270*s-270*z,960*z,540*z);
  g.drawImage(soft(m,sx,sy,sw,sh),x,y,w,sh*s);g.restore();
}
/** Karenin kenarını yumuşatır: geniş resimle birleştiği yer görünmez. */
const pad=document.createElement('canvas'),pg=pad.getContext('2d')!;
function soft(m:CanvasImageSource,sx:number,sy:number,sw:number,sh:number){
  pad.width=sw;pad.height=sh;pg.drawImage(m,sx,sy,sw,sh,0,0,sw,sh);pg.globalCompositeOperation='destination-out';const e=26;
  for(const [x0,y0,x1,y1,a,b,c,d] of [[0,0,e,0,0,0,e,sh],[sw,0,sw-e,0,sw-e,0,e,sh],[0,0,0,e,0,0,sw,e],[0,sh,0,sh-e,0,sh-e,sw,e]]){const l=pg.createLinearGradient(x0,y0,x1,y1);l.addColorStop(0,'#000');l.addColorStop(1,'rgba(0,0,0,0)');pg.fillStyle=l;pg.fillRect(a,b,c,d);}
  pg.globalCompositeOperation='source-over';return pad;
}
const last=new Map<Clip,CanvasImageSource>();
function round(x:number,y:number,w:number,h:number,r:number){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function patch(x:number,y:number,w:number,h:number,q:string){g.fillStyle='#16264f';round(x,y,w,h,h*.14);g.fill();g.fillStyle='#ffd24a';g.font=`700 ${h*.8}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(q,x+w/2,y+h*.54);}
function scene(k:Clip,f:number,X:number){
  const im=k.get(f);if(im)last.set(k,im);const m=im??last.get(k);g.fillStyle=k.wall;g.fillRect(X,0,W,H);if(!m)return;const u=W/innerWidth;
  const menu=!$('title').hidden||!$('end').hidden,top=menu?0:$('top').offsetHeight*u,low=menu?(W>H||$('title').hidden?0:H*.24):$('cards').offsetHeight*u;
  if(W>H){const h=H-top-low-4*u,s=Math.min(W/930,h/(menu?540:502)),x=X+(W-960*s)/2,y=menu?H-540*s:top+(h-502*s)/2-18*s;
    fill(k,m,0,0,960,540,x,y,960*s,X);if(cover||menu)patch(x+66*s,y+258*s,386*s,180*s,menu?'':'?');}
  else{ // dikey: önce tabela, altında büyük karakter
    const bw=menu?0:Math.min(W*.58,H*.3),bh=bw*.5,y0=menu?H*.3:top+bh+14*u,s=Math.min(W/490,(H-low-y0)/505),h=505*s,x=X+(W-490*s)/2,y=Math.min(H-low-h,y0+Math.max(0,(H-low-y0-h)*.5));
    fill(k,m,465,30,490,505,x,y,490*s,X);
    if(bw){const bx=X+(W-bw)/2,by=top+8*u;g.save();round(bx,by,bw,bh,bh*.1);g.shadowColor='rgba(40,20,0,.45)';g.shadowBlur=14*u;g.shadowOffsetY=6*u;g.fillStyle='#16264f';g.fill();g.shadowColor='transparent';g.clip();g.drawImage(m,64,259,384,182,bx,by,bw,bh);g.restore();if(cover)patch(bx+bw*.05,by+bh*.06,bw*.9,bh*.88,'?');}}
}
function draw(){
  dirty=false;g.setTransform(1,0,0,1,0,0);const j=shake?[14,-12,8,-5][shake%4]*D:0,e=Math.round(slide*7)/7,q=e*e*(3-2*e);
  if(past&&slide<1){scene(past.clip,past.frame,-q*W);scene(clip(),show.frame,(1-q)*W);}else{scene(clip(),show.frame,j);if(j){g.fillStyle=clip().wall;g.fillRect(j>0?0:W+j,0,Math.abs(j),H);}}
}
function size(){D=Math.min(devicePixelRatio||1,2);W=c.width=Math.round(innerWidth*D);H=c.height=Math.round(innerHeight*D);dirty=true;}
let acc=0,before=0;
function loop(ms:number){requestAnimationFrame(loop);acc+=Math.min(200,ms-before);before=ms;const step=1000/12/speed;if(acc>=step){acc=Math.min(acc-step,step);tick();}if(dirty)draw();}
/* ---- oyun ---- */
let rounds:Round[]=[],at=0,missed=0,stars=0,id=0,busy=true,locked=false;
async function bring(who:Who){if(who===show.who)return;past={clip:clip(),frame:show.frame};show.who=who;show.go=null;rest();clip().want(show.frame);slide=0;sound.play('tap',.7);await sleep(650);}
function text(r:Round){
  const p=$('say'),w=document.createElement('i');
  if(r.kind==='listen')p.textContent='Listen!';
  else if(r.kind==='gap'){const a=document.createElement('span'),b=document.createElement('span');a.textContent=IS[r.from];b.append(r.who==='boy'?'Make him ':'Make her hair ',w,'!');p.replaceChildren(a,' ',b);}
  else if(r.kind==='look')p.textContent=r.hear.replace('Look! ','');
  else{const [a,b]=MAKE[r.to].split(r.to),m=document.createElement('em');m.textContent=r.to;p.replaceChildren(a,m,b);}
}
async function speak(t:string){const b=$('again');b.classList.add('on');await sound.say(t,1/speed);b.classList.remove('on');}
async function ask(){
  const me=id,r=rounds[at];if(!r){finish();return;}missed=0;busy=true;locked=false;$('cards').replaceChildren();cover=r.kind==='look';await bring(r.who);if(me!==id)return;
  text(r);const box=$('cards');box.className=r.kind==='look'?'wide':'';
  box.append(...r.options.map(o=>{const b=document.createElement('button');b.className='clay';b.textContent=o;b.dataset.word=o;b.onclick=()=>void tap(b,o);return b;}));dirty=true;busy=false;await speak(r.hear);
}
async function tap(b:HTMLButtonElement,o:string){
  if(busy||locked)return;const me=id,r=rounds[at],k=clip(),s=side(r.who,now[r.who]);sound.unlock();
  if(o!==r.answer){ // yanlış: hamur ezilir, eski hâline döner
    locked=true;missed++;b.classList.add('no');b.disabled=true;sound.play('oops');shake=calm?0:6;if(s===0&&r.kind!=='look')await run([...range(k.from,k.dent),...range(k.dent-1,k.from)]);else await sleep(600);
    if(me!==id)return;locked=false;await speak('Try again!');if(me===id&&!locked&&rounds[at]===r)await speak(r.hear);return;
  }
  locked=true;b.classList.add('yes');if(!missed)stars++;$('prog').children[at]?.classList.add(missed?'meh':'ok');
  for(const x of [...$('cards').children] as HTMLButtonElement[])if(x!==b)x.classList.add('no');
  if(r.kind==='look'){cover=false;sound.play('chime');}
  else{sound.stop();$('again').classList.remove('on');const l=side(r.who,r.to);now[r.who]=r.to;const n=r.who==='boy'?'go_strong':'go_curl';sound.play(l?n:n+'_back');await run(l?range(k.from,k.to):range(k.to,k.from));if(me!==id)return;sound.play('chime');}
  $('say').textContent=IS[r.to];await sleep(250);await speak(IS[r.to]);await sleep(500);if(me!==id)return;at++;void ask();
}
function start(){
  id++;sound.unlock();Object.assign(now,{boy:'weak',girl:'straight'});rounds=plan();at=stars=0;show.go=null;cover=false;if(show.who==='boy')rest();
  $('title').hidden=$('end').hidden=true;$('top').hidden=$('cards').hidden=false;$('prog').replaceChildren(...rounds.map(()=>document.createElement('i')));void ask();
}
function finish(){id++;$('cards').hidden=$('top').hidden=true;$('end').hidden=false;$('stars').textContent=`${stars} / ${rounds.length} ★`;sound.play('win');void sound.say('Well done!');dirty=true;}
$('play').onclick=$('more').onclick=start;$('again').onclick=()=>{if(!busy&&!locked){sound.unlock();void speak(rounds[at].hear);}};
addEventListener('keydown',e=>{const n='123'.indexOf(e.key);if(n>=0&&e.key)($('cards').children[n] as HTMLButtonElement|undefined)?.click();else if(e.key===' '&&document.activeElement===document.body)$('again').click();});
addEventListener('resize',size);size();rest();requestAnimationFrame(loop);
Promise.all([CLIPS.boy.load(),CLIPS.girl.load(),document.fonts?.load('700 20px Fredoka')]).then(()=>{CLIPS.girl.want(0);const b=$<HTMLButtonElement>('play');b.disabled=false;b.textContent='Play';},()=>{$('play').textContent='Please reload the page';});
if(test)(window as unknown as {squish:unknown}).squish={now,show,get round(){return rounds[at];},get free(){return!busy&&!locked;}};
