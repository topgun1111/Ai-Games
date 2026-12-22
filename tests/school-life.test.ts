import {describe,expect,it} from 'vitest';
import {LANES,PACES,answerStars,buildRide,hazard,hop,makePuzzle,medal,multiplier,newPlayer,pickMissions,puzzleView,quickStars,requeue,stepRide,type Card,type GameEvent,type Pace,type Player,type Ride,type RideType} from '../games/school-life/rules';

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
function play(type:RideType,pace:Pace,seed:number,fps:number,auto=true,setup?:(p:Player)=>void){
  const rng=seeded(seed),p=newPlayer(),events:GameEvent[]=[];
  p.v=PACES[pace].speed;setup?.(p);
  const r=buildRide(type,{speed:PACES[pace].speed,pace,lane:0,rng,boxes:seed%2===0});
  let n=0;
  for(;;){if(auto)drive(r,p);n++;if(stepRide(r,p,1/fps,e=>events.push(e),rng))break;if(n>5000)throw Error('ride never ends');}
  return {r,p,events,seconds:n/fps};
}

describe('School Life rides',()=>{
  it('every generated course can be driven without a crash, at every pace and frame rate',()=>{
    for(const pace of ['easy','fast','turbo'] as const)for(const type of ['mix','rush','jump'] as const)for(let s=1;s<=60;s++)for(const fps of [20,60]){
      const {r,seconds}=play(type,pace,s,fps);
      expect(r.hits,`${pace} ${type} seed ${s} ${fps}fps`).toBe(0);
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
    const rng=seeded(4),p=makePuzzle(card('Let’s talk','She’s in the garden.'),['Monday','fine'],rng)!;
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
    expect(makePuzzle(card('Let’s talk','Sure!'),[])).toBeNull();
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
