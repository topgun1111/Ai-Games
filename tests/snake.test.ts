import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {ARENA,Deck,FRUITS,FRUIT_R,Game,fits,showsPicture,stars,stickerText,together,type Mode} from '../games/snake/rules';
import {Aim,NEAR,STICK_DEAD} from '../games/snake/steering';
import type {BankWord} from '../engine/bank';

const word=(id:string,en:string,tr:string,emoji?:string):BankWord=>({id,en,tr,type:'noun',group:'x',approved:true,...emoji?{emoji}:{}});
const WORDS=[word('1','cat','kedi','🐱'),word('2','dog','köpek','🐶'),word('3','apple','elma','🍎'),word('4','grape','üzüm','🍇'),word('5','car','araba','🚗'),word('6','book','kitap','📕'),word('7','sun','güneş','☀️'),word('8','bee','arı','🐝'),word('9','rain','yağmur','🌧️'),word('10','key','anahtar','🔑'),word('11','milk','süt','🥛'),word('12','ball','top','⚽')];
const rng=(seed:number)=>()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const ROCKS=[{x:-10,z:6,r:1.8},{x:12,z:9,r:1.6}];
const make=(seed=5,words=WORDS,mode:Mode='tr',seconds=60)=>{const r=rng(seed),g=new Game(new Deck(words,mode,r),ROCKS,seconds,{},r);for(let i=0;i<120;i++)g.update(1/60,{heading:null,dash:false});g.drain();g.start();return g;};
/** Yılanı bir meyvenin hemen önüne koyar ve ona doğru sürer. */
const eat=(g:Game,right:boolean)=>{
  const f=g.fruits.find(f=>f.state==='on'&&(f.word===g.target)===right)!,a=Math.atan2(-f.z,-f.x);
  g.x=f.x+Math.cos(a)*(FRUIT_R+2.4);g.z=f.z+Math.sin(a)*(FRUIT_R+2.4);g.heading=a+Math.PI;g.lay();
  const all=[];for(let i=0;i<60;i++){g.update(1/60,{heading:g.heading,dash:false});all.push(...g.drain());if(all.some(e=>e.kind==='right'||e.kind==='wrong'))break;}
  return {f,events:all};
};

describe('Word Snake kuralları',()=>{
  it('tahtada hedef kelime hep vardır ve kelimeler birbirine karışmaz',()=>{
    for(let s=1;s<25;s++){
      const g=make(s);expect(g.fruits).toHaveLength(FRUITS);expect(g.answer).toBeTruthy();
      for(const a of g.fruits)for(const b of g.fruits)if(a!==b){expect(together(a.word,b.word)).toBe(true);expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeGreaterThan(FRUIT_R*2);}
      for(const f of g.fruits)expect(Math.hypot(f.x,f.z)+FRUIT_R).toBeLessThanOrEqual(ARENA);
    }
  });
  it('küçük ekrandaki büyük meyveler de alana sığar, birbirine ve kayalara değmez',()=>{
    for(let s=1;s<40;s++){
      const r=rng(s),g=new Game(new Deck(WORDS,'tr',r),ROCKS,60,{size:1.5},r);
      expect(g.fruitR).toBeCloseTo(FRUIT_R*1.5);
      for(const a of g.fruits){expect(Math.hypot(a.x,a.z)+g.fruitR).toBeLessThanOrEqual(ARENA);for(const b of g.fruits)if(a!==b)expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeGreaterThan(g.fruitR*2);for(const k of ROCKS)expect(Math.hypot(a.x-k.x,a.z-k.z)).toBeGreaterThan(g.fruitR+k.r-.01);}
    }
  });
  it('doğru meyve puan, kombo ve uzunluk kazandırır; yeni soru gelir',()=>{
    const g=make();g.score=0;const long=g.length;
    const a=eat(g,true);expect(a.events.find(e=>e.kind==='right')).toMatchObject({points:100,combo:1});expect(a.events.some(e=>e.kind==='ask')).toBe(true);
    expect(g.length).toBeGreaterThan(long+1);expect(g.target).not.toBe(a.f.word);
    for(let i=0;i<60;i++)g.update(1/60,{heading:null,dash:false});g.drain();
    expect(eat(g,true).events.find(e=>e.kind==='right')).toMatchObject({points:200,combo:2});expect(g.correct).toBe(2);
  });
  it('yanlış meyve 50 puan götürür, 2 saniye durdurur ve hedef değişmez',()=>{
    const g=make(9);g.score=500;g.combo=3;const t=g.target,berries=()=>g.score;
    const {events}=eat(g,false);expect(events.find(e=>e.kind==='wrong')).toMatchObject({points:50});
    expect(g.combo).toBe(0);expect(g.target).toBe(t);expect(g.freeze).toBeGreaterThan(1.8);expect(g.guide).toBe(true);expect([...g.deck.missed.keys()]).toContain(t.id);
    for(let i=0;i<60;i++)g.update(1/60,{heading:1,dash:true});const x=g.x,s=berries();
    for(let i=0;i<30;i++)g.update(1/60,{heading:1,dash:true});expect(Math.abs(g.x-x)).toBeLessThan(.05);expect(berries()).toBe(s);
  });
  it('puan sıfırın altına inmez',()=>{const g=make(3);g.score=0;g.berries=[];g.worms=[];eat(g,false);expect(g.score).toBe(0);});
  it('yılan duvardan ve kayalardan geçemez, takılıp kalmaz',()=>{
    for(let s=1;s<5;s++){
      const g=make(s,WORDS,'tr',120),r=rng(s*7);let still=0,h=0;
      for(let i=0;i<2400;i++){
        if(i%40===0)h=r()*6.28;const x=g.x,z=g.z;g.update(1/60,{heading:h,dash:i%200<60});
        expect(Math.hypot(g.x,g.z)).toBeLessThanOrEqual(ARENA+.01);for(const k of ROCKS)expect(Math.hypot(g.x-k.x,g.z-k.z)).toBeGreaterThan(k.r);
        if(g.freeze<=0&&Math.hypot(g.x-x,g.z-z)<.004)still++;else still=0;expect(still).toBeLessThan(45);
      }
    }
  });
  it('el titremesi yılanı sallamaz, bilerek dönüş gecikmez',()=>{
    for(const kind of ['point','stick'] as const){
      const g=make(3),aim=new Aim(),r=rng(9),far=kind==='point'?3:25,shake=kind==='point'?1.8:14;let nx=0,nz=0,sum=0;
      g.fruits=[];g.heading=0;
      for(let i=0;i<600;i++){g.x=g.z=0;if(i%8===0){nx=(r()-.5)*shake;nz=(r()-.5)*shake;}const was=g.heading;g.update(1/60,{heading:aim[kind](far+nx,nz,1/60),dash:false});sum+=Math.abs(g.heading-was);}
      expect(sum/10,kind).toBeLessThan(.7); // radyan/sn; süzülmeden önce 1,5'ten çoktu
      g.x=g.z=0;for(let i=0;i<36;i++)g.update(1/60,{heading:aim[kind](0,far*2,1/60),dash:false});
      expect(Math.abs(g.heading-Math.PI/2),kind).toBeLessThan(.15);
    }
  });
  it('başın dibindeki imleç ve az itilen çubuk yönü değiştirmez',()=>{
    const a=new Aim();expect(a.point(NEAR*.9,0,1/60)).toBeNull();a.point(5,0,1/60);expect(a.point(0,NEAR*.9,1/60)).toBe(0);expect(a.stick(0,STICK_DEAD*.9,1/60)).toBe(0);
  });
  it('süre bitince oyun biter',()=>{const g=make(2,WORDS,'tr',1);for(let i=0;i<80;i++)g.update(1/60,{heading:null,dash:false});expect(g.over).toBe(true);expect(g.drain().filter(e=>e.kind==='over')).toHaveLength(1);});
  it('mıknatıs böğürtlenleri çeker',()=>{
    const g=make(4);g.magnetLeft=7;g.berries=[{x:g.x+5,z:g.z,kind:0,size:.4,grow:1,vx:0,vz:0,id:1}];g.worms=[];g.freeze=2;
    for(let i=0;i<30;i++)g.update(1/60,{heading:null,dash:false});expect(g.berries[0].x-g.x).toBeLessThan(4.6);
  });
  it('dört kelimelik ünitede de oynanır, daha azında oynanmaz',()=>{
    expect(new Deck(WORDS.slice(0,3),'tr').playable).toBe(false);
    const g=make(6,[WORDS[0],WORDS[4],WORDS[5],WORDS[10]]);expect(g.fruits).toHaveLength(4);for(let i=0;i<6;i++){eat(g,true);for(let k=0;k<70;k++)g.update(1/60,{heading:null,dash:false});g.drain();expect(g.answer).toBeTruthy();}
  });
  it('eş anlamlı ve aynı yazılan kelimeler yan yana gelmez',()=>{
    expect(together(word('a','uncle','amca, dayı'),word('b','aunt','teyze, hala'))).toBe(false);
    expect(together(word('a','big','büyük'),word('b','large','büyük'))).toBe(false);
    expect(together(word('a','Cat','kedi'),word('b','cat','pisi'))).toBe(false);
    expect(together(word('a','car','araba'),word('b','milk','süt'))).toBe(true);
  });
  it('etiket kipe göre yazar; resmi olmayan kelime Türkçesiyle gelir',()=>{
    const w=word('a','door','kapı (oda)');
    expect(stickerText(w,'tr')).toBe('kapı');expect(stickerText(w,'en')).toBe('door');expect(showsPicture(w,'pic')).toBe(false);expect(showsPicture(WORDS[0],'listen')).toBe(true);
    expect(fits(word('b','x','çok uzun bir açıklama metni burada'),'tr')).toBe(false);
  });
  it('yıldızlar dakikadaki doğruya göredir',()=>{expect(stars(9,0,60)).toBe(3);expect(stars(9,0,120)).toBe(1);expect(stars(5,0,60)).toBe(2);expect(stars(0,3,60)).toBe(0);});
  it('bütün üniteler en az 4 uygun kelime verir',()=>{
    for(const grade of [1,2,3,4,5]){
      const {units}=JSON.parse(readFileSync(`bank/seed/grade-${grade}.json`,'utf8')) as {units:{unit:number;words:BankWord[]}[]};
      for(const u of units)for(const mode of ['tr','pic','en','listen'] as const)expect(new Deck(u.words,mode).pool.length,`${grade}-${u.unit} ${mode}`).toBeGreaterThanOrEqual(4);
    }
  });
  it('görseller, sesler ve önizleme yerindedir',()=>{
    for(const f of ['models.bin','ground.webp','ground_n.webp','ground_s.webp','ground_ns.webp','mask.webp','leaf.webp','fruits.webp','gunduz_env.bin','aksam_env.bin','gece_env.bin','sky_gunduz.webp','sky_aksam.webp','sky_gece.webp',...['emerald','coral','ocean','sunset','royal','candy'].flatMap(k=>[k+'_body.webp',k+'_head.webp'])])expect(existsSync('games/snake/art/'+f),f).toBe(true);
    for(const f of ['music','jungle','crunch','right','wrong','berry1','berry2','berry3','worm','magnet','dash','bump','tick','count','go','win','tap'])expect(existsSync(`games/snake/sound/${f}.mp3`),f).toBe(true);
    expect(existsSync('games/snake/preview.webp')).toBe(true);
  });
});
