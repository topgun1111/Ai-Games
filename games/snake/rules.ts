import {meanings,shuffled,type BankWord} from '../../engine/bank';
import {pictureOf} from '../../engine/pictures';
import {alike} from '../wheel/alike';

/** Oyunun bütün kuralları: hareket, yeme, puan, sorular. Ekran ve ses bilmez; testi tests/snake.test.ts. */

/** Meyvelerin üstünde ne yazar: Türkçesi, resmi, İngilizcesi; listen: kelime yalnız duyulur. */
export type Mode='tr'|'pic'|'en'|'listen';
export type Rng=()=>number;
export const ARENA=24.4,FRUIT_R=1.95,FRUITS=8,BERRIES=74,WORMS=9;
const SPEED=8.4,DASH=1.65,/** En hızlı dönüş (radyan/sn), hedefe yaklaşınca yavaşlama ve dönüşe giriş yumuşaklığı. */ TURN=3.7,EASE=8,SMOOTH=18,STEP=.14,WRONG_FREEZE=2,MAGNET_TIME=7,MAGNET_R=7.5,GUIDE_AFTER=5;
const TAU=Math.PI*2;

export interface Spot {x:number;z:number}
export interface Fruit extends Spot {word:BankWord;kind:number;/** Yerden çıkma 0..1 */ grow:number;/** Yutulurken 0..1 */ gone:number;state:'grow'|'on'|'eaten'|'spat';vx:number;vz:number;id:number}
export interface Berry extends Spot {kind:number;size:number;grow:number;vx:number;vz:number;id:number}
export interface Worm extends Spot {a:number;turn:number;color:number;size:number;trail:Spot[];grow:number;vx:number;vz:number}
export interface Magnet extends Spot {wait:number;on:boolean}
export interface Rock {x:number;z:number;r:number}
/** Gövdenin izi: en yeni nokta başta. y: başka bir boğumun üstünden geçerken yükseklik. */
export interface Trail {x:number;z:number;y:number}
export type Event=
  |{kind:'right';fruit:Fruit;points:number;combo:number}|{kind:'wrong';fruit:Fruit;target:BankWord;points:number}
  |{kind:'berry';x:number;z:number;color:number}|{kind:'worm';x:number;z:number;color:number}
  |{kind:'magnet'}|{kind:'ask';word:BankWord}|{kind:'bump';x:number;z:number}|{kind:'over'};

export interface Input {/** Gidilecek yön (radyan, 0: +x, pi/2: +z) ya da null: düz git */ heading:number|null;dash:boolean}

const clean=(s:string)=>s.trim().toLocaleLowerCase('en');
const label=(w:BankWord)=>w.tr.replace(/\s*\([^)]*\)/g,'').trim()||w.tr;
/** Meyvenin etiketinde yazan metin. */
export const stickerText=(w:BankWord,mode:Mode)=>mode==='en'?w.en:label(w);
/** Bu kelimenin etiketi resim mi? Resmi olmayan kelime Türkçesiyle gelir. */
export const showsPicture=(w:BankWord,mode:Mode)=>(mode==='pic'||mode==='listen')&&!!pictureOf(w);
/** İki kelime aynı anda tahtada durabilir mi? Anlamı, yazılışı ya da resmi karışanlar duramaz. */
export function together(a:BankWord,b:BankWord):boolean{
  if(a.id===b.id)return false;
  const names=(w:BankWord)=>[w.en,...w.alt??[]].map(clean);
  if(names(a).some(n=>names(b).includes(n)))return false;
  const m=meanings(a);
  if(meanings(b).some(x=>m.includes(x)))return false;
  if(pictureOf(a)&&pictureOf(a)===pictureOf(b))return false;
  return !alike(a.en,b.en);
}
export const fits=(w:BankWord,mode:Mode)=>showsPicture(w,mode)||stickerText(w,mode).length<=26;

/** Sıradaki kelimeler: önce hiç sorulmamışlar; yanlış yapılan kelime birkaç soru sonra geri gelir. */
export class Deck {
  private queue:BankWord[]=[];
  readonly right=new Map<string,BankWord>();readonly missed=new Map<string,BankWord>();
  readonly pool:BankWord[];
  constructor(words:readonly BankWord[],mode:Mode,private random:Rng=Math.random){
    const seen=new Set<string>();
    this.pool=words.filter(w=>fits(w,mode)&&!seen.has(clean(w.en))&&!!seen.add(clean(w.en)));
    this.queue=shuffled(this.pool,random);
  }
  get playable(){return this.pool.length>=4;}
  /** Tahtadakilerle karışmayan yeni bir kelime. */
  draw(board:readonly BankWord[]):BankWord|undefined{
    for(let pass=0;pass<2;pass++){
      const i=this.queue.findIndex(w=>board.every(b=>together(w,b)));
      if(i>=0)return this.queue.splice(i,1)[0];
      const rest=shuffled(this.pool.filter(w=>!this.queue.includes(w)&&!board.includes(w)),this.random);
      this.queue.push(...rest);
    }
    return undefined;
  }
  again(w:BankWord){if(!this.queue.includes(w))this.queue.splice(Math.min(3,this.queue.length),0,w);}
}

export class Game {
  x=0;z=0;heading=Math.PI/2;speed=0;length=8;
  trail:Trail[]=[];
  fruits:Fruit[]=[];berries:Berry[]=[];worms:Worm[]=[];magnet:Magnet={x:0,z:0,wait:5,on:false};
  target!:BankWord;score=0;combo=0;best=0;correct=0;wrong=0;
  time:number;freeze=0;magnetLeft=0;energy=1;dashing=false;asked=0;/** Bu soru sorulalı geçen süre */ since=0;
  /** Kılavuz kelebek görünsün mü? */ guide=false;
  running=false;over=false;
  readonly size:number;
  private ids=1;private bumped=0;/** Şu anki dönüş hızı (radyan/sn) */ private spin=0;
  readonly events:Event[]=[];
  constructor(readonly deck:Deck,readonly rocks:readonly Rock[],seconds=60,readonly o:{guideAfter?:number;/** Küçük ekranda meyve ve hayvanlar büyür (1..1.6); alan aynı kalır. */ size?:number}={},private random:Rng=Math.random){
    this.time=seconds;this.size=o.size??1;
    this.lay();
    const board:BankWord[]=[];
    for(let i=0;i<FRUITS;i++){const w=deck.draw(board);if(!w)break;board.push(w);this.fruits.push(this.fruit(w,i%6));}
    for(let i=0;i<BERRIES;i++)this.berries.push(this.berry(1));
    for(let i=0;i<WORMS;i++)this.worms.push(this.worm(1));
    this.ask();
  }
  /** Başlangıçta gövde güneye doğru uzanır. */
  lay(){this.trail=Array.from({length:Math.ceil(46/STEP)},(_,i)=>({x:this.x-Math.cos(this.heading)*i*STEP+Math.sin(i*STEP*.55)*Math.min(1,i*STEP*.12)*.9*Math.sin(this.heading),z:this.z-Math.sin(this.heading)*i*STEP,y:0}));}
  get fruitR(){return FRUIT_R*this.size;}
  get radius(){return (.62+.26*Math.min(1,(this.length-8)/22))*(1+(this.size-1)*.6);}
  get step(){return STEP;}
  get answer(){return this.fruits.find(f=>f.word===this.target&&f.state!=='eaten');}
  get wrongLook(){return this.freeze>0;}

  private free(r:number,far:number,tries=60):Spot{
    let best:Spot={x:0,z:0},gap=-Infinity;
    for(let i=0;i<tries;i++){
      const q=Math.sqrt(this.random())*(ARENA-r-.4),a=this.random()*TAU,p={x:Math.cos(a)*q,z:Math.sin(a)*q};
      let d=Math.hypot(p.x-this.x,p.z-this.z)-far;
      for(const f of this.fruits)if(f.state!=='eaten')d=Math.min(d,Math.hypot(p.x-f.x,p.z-f.z)-(r>1?6.6*this.size:this.fruitR+r+.5));
      for(const k of this.rocks)d=Math.min(d,Math.hypot(p.x-k.x,p.z-k.z)-k.r-r-.4);
      if(r>1)for(let j=0;j<this.length/STEP&&j<this.trail.length;j+=8)d=Math.min(d,Math.hypot(p.x-this.trail[j].x,p.z-this.trail[j].z)-r-1);
      if(d>gap){gap=d;best=p;}
      if(d>=0)break;
    }
    return best;
  }
  private fruit(word:BankWord,kind:number):Fruit{return {...this.free(this.fruitR,8,160),word,kind,grow:0,gone:0,state:'grow',vx:0,vz:0,id:this.ids++};}
  private berry(grow=0):Berry{return {...this.free(.4,grow?1.5:5,14),kind:Math.floor(this.random()*4),size:(.34+this.random()*.12)*this.size,grow,vx:0,vz:0,id:this.ids++};}
  private worm(grow=0):Worm{const p=this.free(.5,5,20),a=this.random()*TAU;return {...p,a,turn:0,color:Math.floor(this.random()*6),size:(.30+this.random()*.08)*this.size,trail:Array.from({length:42},(_,i)=>({x:p.x-Math.cos(a)*i*.09,z:p.z-Math.sin(a)*i*.09})),grow,vx:0,vz:0};}

  private ask(){
    const on=this.fruits.filter(f=>f.state!=='eaten'&&f.state!=='spat');
    const fresh=on.filter(f=>!this.deck.right.has(f.word.id)),near=(f:Fruit)=>Math.hypot(f.x-this.x,f.z-this.z);
    const from=(fresh.length?fresh:on).filter(f=>near(f)>4);
    const pickFrom=from.length?from:on;
    const f=pickFrom[Math.floor(this.random()*pickFrom.length)];
    if(!f)return;
    this.target=f.word;this.asked++;this.since=0;this.guide=false;
    this.events.push({kind:'ask',word:f.word});
  }
  start(){this.running=true;}

  update(dt:number,input:Input){
    if(this.over)return;
    dt=Math.min(dt,.05);
    this.grow(dt);
    if(!this.running)return;
    this.time=Math.max(0,this.time-dt);this.since+=dt;this.bumped-=dt;
    if(this.since>(this.o.guideAfter??GUIDE_AFTER))this.guide=true;
    this.freeze=Math.max(0,this.freeze-dt);this.magnetLeft=Math.max(0,this.magnetLeft-dt);
    this.move(dt,input);
    this.critters(dt);
    this.eat();
    if(this.time<=0){this.over=true;this.running=false;this.events.push({kind:'over'});}
  }
  private grow(dt:number){
    for(const f of this.fruits){
      if(f.state==='grow'){f.grow=Math.min(1,f.grow+dt*1.7);if(f.grow===1)f.state='on';}
      else if(f.state==='eaten')f.gone=Math.min(1,f.gone+dt*3.4);
      else if(f.state==='spat'){f.gone=Math.min(1,f.gone+dt*1.15);f.x+=f.vx*dt;f.z+=f.vz*dt;const d=Math.hypot(f.x,f.z);if(d>ARENA-1.6){f.x*=(ARENA-1.6)/d;f.z*=(ARENA-1.6)/d;}}
      if(f.gone>=1){
        const w=this.deck.draw(this.fruits.filter(g=>g!==f).map(g=>g.word))??f.word;
        Object.assign(f,this.fruit(w,f.kind));
        if(!this.fruits.some(g=>g.word===this.target&&g.state!=='eaten'))this.ask();
      }
    }
    for(const b of this.berries)if(b.grow<1)b.grow=Math.min(1,b.grow+dt*2.2);
    for(const w of this.worms)if(w.grow<1)w.grow=Math.min(1,w.grow+dt*1.6);
  }
  private move(dt:number,input:Input){
    this.dashing=input.dash&&this.energy>0&&this.freeze<=0;
    this.energy=Math.max(0,Math.min(1,this.energy+(this.dashing?-dt/1.6:dt/4)));
    const want=this.freeze>0?0:SPEED*(this.dashing?DASH:1)*(1-.22*Math.min(1,Math.abs(this.spin)/TURN));
    this.speed+=(want-this.speed)*Math.min(1,dt*(want<this.speed?7:4));
    // Dönüş birden başlayıp birden bitmez; keskin dönüşte yılan biraz yavaşlar, böylece yanındaki meyvenin çevresinde dolanıp durmaz.
    let to=0;
    if(input.heading!==null&&this.freeze<=0){const d=Math.atan2(Math.sin(input.heading-this.heading),Math.cos(input.heading-this.heading));to=Math.max(-TURN,Math.min(TURN,d*EASE));}
    this.spin=this.freeze>0?0:this.spin+(to-this.spin)*Math.min(1,dt*SMOOTH);this.heading+=this.spin*dt;
    let left=this.speed*dt;
    while(left>0){
      const s=Math.min(left,.1);left-=s;
      this.x+=Math.cos(this.heading)*s;this.z+=Math.sin(this.heading)*s;
      // Duvar ve kaya: çarpınca durmaz, kenarından kayar.
      const r=this.radius,d=Math.hypot(this.x,this.z);
      if(d>ARENA-r)this.slide(-this.x/d,-this.z/d,d-(ARENA-r));
      for(const k of this.rocks){const dx=this.x-k.x,dz=this.z-k.z,q=Math.hypot(dx,dz)||1;if(q<k.r+r)this.slide(dx/q,dz/q,k.r+r-q);}
    }
    const p=this.trail[0],d=Math.hypot(this.x-p.x,this.z-p.z);
    for(let i=1;i*STEP<=d;i++){const t=i*STEP/d;this.trail.unshift({x:p.x+(this.x-p.x)*t,z:p.z+(this.z-p.z)*t,y:this.trail[0].y});this.trail.pop();}
  }
  /** nx, nz: engelden dışarı yön; deep: ne kadar içine girdi. */
  private slide(nx:number,nz:number,deep:number){
    this.x+=nx*deep;this.z+=nz*deep;
    const hx=Math.cos(this.heading),hz=Math.sin(this.heading),into=hx*nx+hz*nz;
    if(into<0){
      if(into<-.55&&this.bumped<=0){this.bumped=1.2;this.events.push({kind:'bump',x:this.x-nx*this.radius,z:this.z-nz*this.radius});}
      let tx=hx-nx*into,tz=hz-nz*into;if(Math.hypot(tx,tz)<.05){tx=-nz;tz=nx;}
      const l=Math.hypot(tx,tz);this.heading=Math.atan2(tz/l+nz*.12,tx/l+nx*.12);
    }
  }
  private critters(dt:number){
    const m=this.magnet;
    if(!m.on){m.wait-=dt;if(m.wait<=0){Object.assign(m,this.free(.8,6),{on:true});}}
    else if(Math.hypot(m.x-this.x,m.z-this.z)<this.radius+1.1){m.on=false;m.wait=13;this.magnetLeft=MAGNET_TIME;this.events.push({kind:'magnet'});}
    const pull=(b:{x:number;z:number;vx:number;vz:number})=>{
      const dx=this.x-b.x,dz=this.z-b.z,d=Math.hypot(dx,dz)||1;
      if(this.magnetLeft>0&&d<MAGNET_R){const f=34*(1.25-d/MAGNET_R);b.vx+=dx/d*f*dt;b.vz+=dz/d*f*dt;}
      b.vx*=1-Math.min(1,dt*3);b.vz*=1-Math.min(1,dt*3);b.x+=b.vx*dt;b.z+=b.vz*dt;
    };
    for(const b of this.berries)pull(b);
    for(const w of this.worms){
      pull(w);
      w.turn+=(this.random()-.5)*dt*22;w.turn*=1-dt*1.4;
      const dx=w.x-this.x,dz=w.z-this.z,near=Math.hypot(dx,dz);
      let go=1.15;
      if(near<4.5){go=2.5;const away=Math.atan2(dz,dx),q=Math.atan2(Math.sin(away-w.a),Math.cos(away-w.a));w.turn+=q*dt*9;} // yılandan kaçar
      if(Math.hypot(w.x,w.z)>ARENA-1.6){const home=Math.atan2(-w.z,-w.x);w.turn+=Math.atan2(Math.sin(home-w.a),Math.cos(home-w.a))*dt*14;}
      for(const k of [...this.rocks,...this.fruits.map(f=>({x:f.x,z:f.z,r:this.fruitR}))]){const ax=w.x-k.x,az=w.z-k.z,q=Math.hypot(ax,az)||1;if(q<k.r+w.size){w.x=k.x+ax/q*(k.r+w.size);w.z=k.z+az/q*(k.r+w.size);w.a=Math.atan2(az,ax)+.9;}}
      w.a+=w.turn*dt;w.x+=Math.cos(w.a)*go*dt;w.z+=Math.sin(w.a)*go*dt;
      const p=w.trail[0],d=Math.hypot(w.x-p.x,w.z-p.z),n=Math.min(12,Math.floor(d/.09));
      for(let i=1;i<=n;i++){w.trail.unshift({x:p.x+(w.x-p.x)*i/n,z:p.z+(w.z-p.z)*i/n});w.trail.pop();}
    }
  }
  private eat(){
    if(this.freeze>0)return;
    const r=this.radius,mx=this.x+Math.cos(this.heading)*r*1.1,mz=this.z+Math.sin(this.heading)*r*1.1;
    for(const b of this.berries)if(b.grow>=.6&&Math.hypot(b.x-mx,b.z-mz)<r*1.15+b.size){
      this.score+=10;this.length=Math.min(44,this.length+.05);this.events.push({kind:'berry',x:b.x,z:b.z,color:b.kind});Object.assign(b,this.berry());
    }
    for(const w of this.worms)if(w.grow>=1&&Math.hypot(w.x-mx,w.z-mz)<r*1.15+w.size){
      this.score+=20;this.length=Math.min(44,this.length+.15);this.events.push({kind:'worm',x:w.x,z:w.z,color:w.color});Object.assign(w,this.worm());
    }
    for(const f of this.fruits){
      if(f.state!=='on'||Math.hypot(f.x-mx,f.z-mz)>this.fruitR*.86+r*.4)continue;
      if(f.word===this.target)this.right(f);else this.miss(f);
      break;
    }
  }
  private right(f:Fruit){
    this.combo++;this.best=Math.max(this.best,this.combo);this.correct++;
    const points=100*Math.min(5,this.combo);
    this.score+=points;this.length=Math.min(44,this.length+1.7);
    f.state='eaten';f.gone=0;
    if(!this.deck.missed.has(f.word.id))this.deck.right.set(f.word.id,f.word);
    this.events.push({kind:'right',fruit:{...f},points,combo:this.combo});
    this.ask();
  }
  private miss(f:Fruit){
    this.combo=0;this.wrong++;this.freeze=WRONG_FREEZE;
    const lost=Math.min(50,this.score);this.score-=lost;
    this.deck.missed.set(this.target.id,this.target);this.deck.right.delete(this.target.id);
    f.state='spat';f.gone=0;f.vx=Math.cos(this.heading)*5;f.vz=Math.sin(this.heading)*5;
    this.guide=true;this.since=99;
    this.events.push({kind:'wrong',fruit:{...f},target:this.target,points:lost});
  }
  drain():Event[]{return this.events.splice(0);}
}

/** Bitişteki yıldızlar: dakikada doğru sayısına göre. */
export const stars=(correct:number,wrong:number,seconds:number)=>{const q=(correct-wrong*.5)/(seconds/60);return q>=9?3:q>=5?2:q>=2?1:0;};
