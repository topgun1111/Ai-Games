import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {BOSS_MAX,CHAPTERS,DAYS,bossDeck,chapterStars,dayOrder,isOpen,newRace,raceAnswer,type Theme,LANES,PACES,answerStars,buildRide,hazard,hop,makePuzzle,medal,multiplier,newPlayer,pickMissions,puzzleView,quickStars,requeue,stepRide,type Card,type GameEvent,type Pace,type Player,type Ride,type RideType} from '../games/school-life/rules';
import {ROUND,answerKind,bankCourse,chunk,sentenceCard} from '../games/school-life/course';
import type {BankSentence,BankUnit,BankWord} from '../engine/bank';

const seeded=(n:number)=>()=>{n=(n+0x6d2b79f5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const card=(topic:string,say:string,more:Partial<Card>={}):Card=>({topic,say,q:say,voice:say,answer:'a',wrong:['b','c'],choices:['a','b','c'],...more});

// A simple driver: follow the stars, avoid the next hazard, hop over full rows of cones.
function drive(r:Ride,p:Player){
  const ahead=r.items.filter(i=>!i.hit&&i.z>.5).sort((a,b)=>a.z-b.z);
  const row=ahead.find(i=>hazard(i.kind)||i.kind==='ramp');
  if(row){
    const same=ahead.filter(i=>Math.abs(i.z-row.z)<.5&&(hazard(i.kind)||i.kind==='ramp'));
    const blocked=same.filter(i=>hazard(i.kind)).map(i=>i.lane);
    if(blocked.length===3){if(row.z<r.base*.33)hop(p,r.base);}
    else if(row.z<r.base*.5&&blocked.includes(p.target/3+1)){
      const free=[0,1,2].filter(l=>!blocked.includes(l)).sort((a,b)=>Math.abs(LANES[a]-p.x)-Math.abs(LANES[b]-p.x));
      p.target=LANES[free[0]];return;
    }
  }
  const star=ahead.find(i=>i.kind==='star'||i.kind==='gem');
  if(star&&!(row&&row.z<star.z-r.base*.12))p.target=LANES[star.lane!];
}
function play(type:RideType,pace:Pace,seed:number,fps:number,auto=true,setup?:(p:Player)=>void,theme:Theme='street'){
  const rng=seeded(seed),p=newPlayer(),events:GameEvent[]=[];
  p.v=PACES[pace].speed;setup?.(p);
  const r=buildRide(type,{speed:PACES[pace].speed,pace,lane:0,rng,theme,boxes:seed%2===0});
  let n=0;
  for(;;){if(auto)drive(r,p);n++;if(stepRide(r,p,1/fps,e=>events.push(e),rng))break;if(n>5000)throw Error('ride never ends');}
  return {r,p,events,seconds:n/fps};
}

describe('School Life rides',()=>{
  it('every generated course can be driven without a crash, at every pace and frame rate',()=>{
    for(const {theme} of CHAPTERS)for(const pace of ['easy','fast','turbo'] as const)for(const type of ['mix','rush','jump'] as const)for(let s=1;s<=30;s++)for(const fps of [20,60]){
      const {r,seconds}=play(type,pace,s,fps,true,undefined,theme);
      expect(r.hits,`${theme} ${pace} ${type} seed ${s} ${fps}fps`).toBe(0);
      expect(seconds).toBeGreaterThan(2.5);expect(seconds).toBeLessThan(11);
    }
  });
  it('stars are reachable, and perfect drives are possible',()=>{
    let perfect=0,share=0;
    for(let s=1;s<=60;s++){const {r}=play('mix','fast',s,60);share+=r.got/r.stars/60;if(r.got===r.stars)perfect++;}
    expect(share).toBeGreaterThan(.8);expect(perfect).toBeGreaterThan(5);
  });
  it('obstacles are not skipped at low frame rates',()=>{
    for(const fps of [10,60]){
      const p=newPlayer();p.v=27;
      const r:Ride={type:'mix',items:[{kind:'wall',x:0,y:0,z:20,hit:false,lane:1}],length:40,travelled:0,base:27,stars:0,got:0,hits:0};
      while(!stepRide(r,p,1/fps,()=>{}));
      expect(r.hits).toBe(1);
    }
  });
  it('shield absorbs one hit and turbo smashes through',()=>{
    let saved=0,smashed=0;
    for(let s=1;s<20;s++){
      saved+=play('mix','fast',s,60,false,p=>{p.shield=true;}).events.filter(e=>e.type==='saved').length;
      const t=play('mix','fast',s,60,false,p=>{p.turbo=true;});
      expect(t.r.hits).toBe(0);smashed+=t.events.filter(e=>e.type==='smash').length;
    }
    expect(saved).toBeGreaterThan(5);expect(smashed).toBeGreaterThan(5);
  });
  it('magnet pulls stars from other lanes',()=>{
    const a=play('rush','fast',3,60,false).r.got,b=play('rush','fast',3,60,false,p=>{p.magnet=20;}).r;
    expect(b.got).toBe(b.stars);expect(b.got).toBeGreaterThan(a);
  });
});

describe('School Life word puzzles',()=>{
  it('builds spelling gaps with exactly one right letter',()=>{
    for(let s=1;s<80;s++){
      const p=makePuzzle(card('Places','library'),[],seeded(s))!;
      expect(p.gaps).toHaveLength(3);
      p.options.forEach((o,i)=>{expect(o[0]).toBe('library'[p.gaps[i]]);expect(new Set(o).size).toBe(3);});
      expect(puzzleView(p).filter(x=>x===null)).toHaveLength(3);
    }
  });
  it('builds sentence gaps and records the answers in order',()=>{
    const rng=seeded(4),p=makePuzzle(card('Let’s talk','She’s in the garden.',{kind:'sentence'}),['Monday','fine'],rng)!;
    expect(p.mode).toBe('words');expect(p.options.every(o=>o.length===3&&!/[.!?]/.test(o.join('')))).toBe(true);
    const r=buildRide('puzzle',{speed:20,pace:'fast',lane:0,rng,puzzle:p}),pl=newPlayer(),seen:boolean[]=[];
    pl.v=20;
    for(;;){
      const next=r.items.find(i=>i.kind==='tile'&&!i.hit&&i.ok);if(next)pl.target=LANES[next.lane!];
      if(stepRide(r,pl,1/60,e=>{if(e.type==='tile')seen.push(e.ok);},rng))break;
    }
    expect(seen).toEqual([true,true,true]);expect(puzzleView(p).join(' ')).toBe('She’s in the garden.');
  });
  it('skips texts that do not make a fair puzzle',()=>{
    expect(makePuzzle(card('Celebrations','Republic Day'),[])).toBeNull();
    expect(makePuzzle(card('Let’s talk','Sure!',{kind:'sentence'}),[])).toBeNull();
    expect(makePuzzle(card('Numbers','I'),[])).toBeNull();
  });
});

describe('School Life scoring',()=>{
  it('rewards speed and streaks without punishing slow readers',()=>{
    expect(quickStars(1,20)).toBe(3);expect(quickStars(60,20)).toBe(1);
    expect([0,3,6,10].map(multiplier)).toEqual([1,2,3,4]);
    expect(answerStars(3,0,6)).toBe(9);expect(answerStars(3,1,6)).toBe(1);
    expect([medal(46,46),medal(35,46),medal(3,46)]).toEqual(['gold','silver','bronze']);
  });
  it('brings a missed word back once, a few cards later',()=>{
    const deck=['a','b','c','d','e','f'].map(x=>card('Places',x));
    requeue(deck,0);expect(deck).toHaveLength(7);expect(deck[4]).toMatchObject({say:'a',again:true});
    requeue(deck,4);expect(deck).toHaveLength(7);
    requeue(deck,6);expect(deck.at(-1)).toMatchObject({say:'f',again:true});
  });
  it('offers three different missions',()=>expect(new Set(pickMissions(46).map(m=>m.stat)).size).toBe(3));
});

describe('School Life chapters',()=>{
  it('uses the same seven days as the lesson',()=>{
    const text=readFileSync('games/school-life/lesson.js','utf8');expect([...text.match(/const days=.*/)![0].matchAll(/'([A-Za-z]+)\|/g)].map(m=>m[1])).toEqual(DAYS);
  });
  it('opens chapters one by one, or all at once for the teacher',()=>{
    expect(CHAPTERS.map((_,i)=>isOpen(i,[2],false))).toEqual([true,true,false,false,false]);
    expect(CHAPTERS.every((_,i)=>isOpen(i,[],true))).toBe(true);
    expect([chapterStars(8,8),chapterStars(6,8),chapterStars(1,8)]).toEqual([3,2,1]);
  });
  it('asks missed words first in the boss race and never requeues them',()=>{
    const cards=['a','b','c','d','e','f','g'].map(x=>card('Days',x)),d=bossDeck(cards,[cards[3],cards[5]],seeded(2));
    expect(d).toHaveLength(BOSS_MAX);expect(new Set(d.slice(0,2).map(c=>c.say))).toEqual(new Set(['d','f']));
    expect(new Set(d.slice(0,7).map(c=>c.say)).size).toBe(7);expect(d.every(c=>c.boss)).toBe(true);
    requeue(d,0);expect(d).toHaveLength(BOSS_MAX);
  });
  it('builds day-order puzzles with one correct next day',()=>{
    for(let s=0;s<60;s++){const p=dayOrder(seeded(s));p.options.forEach((o,i)=>{expect(o[0]).toBe(p.parts[i+1]);expect(DAYS.indexOf(o[0])).toBe(DAYS.indexOf(p.parts[i])+1);expect(new Set(o).size).toBe(3);});}
  });
  it('races two teams fairly',()=>{
    const r=newRace(5);
    expect(raceAnswer(r,0,true,0)).toBe(1);expect(raceAnswer(r,0,true,1)).toBe(1);expect(raceAnswer(r,0,true,2)).toBe(2);
    raceAnswer(r,1,false,2);expect(raceAnswer(r,1,true,3)).toBe(0);expect(raceAnswer(r,1,true,4.1)).toBe(1);
    expect(raceAnswer(r,0,true,5)).toBe(1);expect(r.winner).toBe(0);expect(raceAnswer(r,1,true,6)).toBe(0);
  });
});

const grade=(g:number)=>(JSON.parse(readFileSync(`bank/seed/grade-${g}.json`,'utf8')).units as BankUnit[]).map(u=>({...u,grade:g}));
const bank=[1,2,3,4,5].flatMap(grade);
describe('School Life reads the word bank',()=>{
  it('keeps the five original chapters for School Life',()=>{
    const c=bankCourse([bank.find(u=>u.grade===2&&u.unit===1)!],seeded(1));
    expect(c.chapters.map(x=>[x.theme,x.topic])).toEqual([['street','People at school'],['school','Places at school'],['sky','Days of the week'],['festival','National and religious days'],['forest','Let’s talk']]);
    expect(c.week).toBe(true);expect(c.chapters[2].name).toBe('Sky Week');
  });
  it('makes playable chapters from every unit and every whole grade',()=>{
    for(const units of [...bank.map(u=>[u]),...[1,2,3,4,5].map(grade)])for(const seed of [1,2]){
      const c=bankCourse(units,seeded(seed)),where=units.map(u=>`g${u.grade}u${u.unit}`).join();
      expect(c.chapters.length,where).toBeGreaterThanOrEqual(3-Number(units[0].words.length<11));
      expect(c.chapters.at(-1)!.theme,where).toBe('forest');
      const all=c.cards(0);expect(all.length,where).toBe(c.size(0));
      for(const ch of c.chapters){
        const cards=c.cards(ch.route);
        expect(cards.length,where).toBe(ch.size);expect(ch.size).toBeLessThanOrEqual(ROUND);expect(ch.size).toBeGreaterThanOrEqual(3);
        for(const k of [...cards,...all]){
          expect(new Set(k.choices).size,k.q).toBe(3);expect(k.choices).toContain(k.answer);expect(k.q&&k.say).toBeTruthy();
        }
      }
    }
  });
  it('never offers two right answers',()=>{
    const flat=(s:string)=>s.toLocaleLowerCase('tr').replace(/’/g,"'").replace(/[.!]+$/,'');
    for(const u of bank)for(let seed=0;seed<6;seed++){
      const right=new Map<string,Set<string>>(),add=(a:string,b:string)=>right.set(flat(a),(right.get(flat(a))??new Set()).add(flat(b)));
      for(const x of [...u.words,...u.sentences]){add(x.en,x.tr);add(x.tr,x.en);}
      for(const s of u.sentences)if(s.reply)add(s.en,s.reply);
      const c=bankCourse([u],seeded(seed));
      for(const ch of c.chapters)for(const k of c.cards(ch.route,99))for(const w of k.wrong)expect(right.get(flat(k.q))?.has(flat(w))??false,`g${u.grade}u${u.unit} ${k.q} / ${w}`).toBe(false);
    }
  });
  it('matches a question with its reply only when the kind of answer is clear',()=>{
    const s=(en:string,reply?:string,tr=en):BankSentence=>({id:en,en,tr,type:'question',group:'',reply,approved:true});
    expect([s("What's your name?",'My name is Elif.'),s('Where is she?',"She's in the library."),s('Where are you from?',"I'm from Türkiye."),s('Where are the goats?','No idea.'),s('Can I sit here?','Sure!')].map(answerKind)).toEqual(['name','where','','','']);
    const pool=[s('Where is she?',"She's in the library."),s('Where is he?',"He's in the garden."),s('How are you?',"I'm fine, thanks!"),s('How many books?','Three books.')];
    for(let i=0;i<20;i++){const k=sentenceCard(pool[0],pool,'',false,seeded(i))!;expect(k.reply).toBe(true);expect([...k.wrong].sort()).toEqual(['I’m fine, thanks!','Three books.']);}
  });
  it('joins small word groups, splits a single big one, and copes with very few words',()=>{
    const w=(n:number,group:string):BankWord[]=>Array.from({length:n},(_,i)=>({id:group+i,en:group+i,tr:'t'+group+i,type:'noun',group,approved:true}));
    expect(chunk([...w(1,'a'),...w(6,'b'),...w(5,'c'),...w(5,'d'),...w(2,'e')]).map(p=>[p.topic,p.words.length])).toEqual([['a • b',7],['c',5],['d • e',7]]);
    expect(chunk(w(40,'n')).map(p=>p.topic)).toEqual(['n 1','n 2','n 3','n 4']);
    const unit=(words:BankWord[]):BankUnit=>({grade:3,unit:1,name:'',nameTr:'',topics:[],grammar:[],words,sentences:[]});
    expect(bankCourse([unit(w(4,'a'))]).chapters).toHaveLength(1);
    expect(bankCourse([unit(w(2,'a'))]).chapters).toHaveLength(0);
    expect(bankCourse([]).cards(0)).toEqual([]);
  });
  it('brings new words first when a chapter has more words than one round',()=>{
    const c=bankCourse([bank.find(u=>u.grade===2&&u.unit===2)!],seeded(3)),numbers=c.chapters.find(x=>x.topic==='Numbers')!;
    expect(numbers.of).toBe(20);
    expect(new Set([...c.cards(numbers.route),...c.cards(numbers.route)].map(k=>k.say)).size).toBe(20);
  });
});
