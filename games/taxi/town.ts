import type {PoolLine} from '../../engine/world-bank';

/**
 * Şehrin kuralları: ekran ve ses bilmez. 4×4 kavşak; her kavşakta tek bir tanınan yer vardır, bu yüzden "at the bank"
 * tek bir kavşağı gösterir. Yönler: 0 kuzey, 1 doğu, 2 güney, 3 batı. Köşeler: 0 kuzeydoğu, sonra saat yönünde.
 */
export const N=4;
export const PLACES=['bank','bakery','cinema','park','school','hospital','supermarket','museum','post-office','pharmacy','zoo','restaurant','library','hotel','train-station','castle'] as const;
export type Go='left'|'straight'|'right';
export interface Node {x:number;y:number}
export interface Lot {place:string;node:Node;corner:number}
export interface Town {lots:Lot[]}
export const DIRS:readonly Node[]=[{x:0,y:1},{x:1,y:0},{x:0,y:-1},{x:-1,y:0}];
export const turn=(heading:number,go:Go)=>(heading+(go==='left'?3:go==='right'?1:0))%4;
export const inside=(n:Node)=>n.x>=0&&n.y>=0&&n.x<N&&n.y<N;
export const step=(n:Node,h:number,k=1):Node=>({x:n.x+DIRS[h].x*k,y:n.y+DIRS[h].y*k});
export const same=(a:Node,b:Node)=>a.x===b.x&&a.y===b.y;
export const lotAt=(t:Town,n:Node)=>t.lots.find(l=>same(l.node,n))!;
/** Köşenin kavşaktan çıkan hangi iki yola baktığı: 0 (KD) kuzey ve doğu yolu. */
export const sides=(corner:number):[number,number]=>[corner===0||corner===3?0:2,corner<2?1:3];

/** Yolda durulabilecek yer: heading yönünde giden taksi, node'dan çıkan (after) ya da node'a varan yolda place'in önünde. */
export interface Stop {place:string;node:Node;/** true: kavşaktan çıkınca, false: kavşağa varmadan */after:boolean}
/** a kavşağından heading yönünde sonraki kavşağa giderken sırayla önünden geçilen yerler. */
export function stopsOn(t:Town,a:Node,heading:number):Stop[]{
  const b=step(a,heading),out:Stop[]=[];
  if(inside(a)&&sides(lotAt(t,a).corner).includes(heading))out.push({place:lotAt(t,a).place,node:a,after:true});
  if(inside(b)&&sides(lotAt(t,b).corner).includes((heading+2)%4))out.push({place:lotAt(t,b).place,node:b,after:false});
  return out;
}

export interface Order {line:PoolLine;/** Bu cümle kaçıncı karardan önce söylenir */at:number}
/** go: sıradaki kavşakta seçilecek yön; stop: yolun bu yerinde durulacak. */
export type Move={kind:'go';node:Node;go:Go;/** Cümlede adı geçen kavşak mı */named:boolean}|{kind:'stop';stop:Stop};
export interface Ride {/** Taksi bu kavşaktan heading yönünde, yolun ortasından başlar */from:Node;heading:number;moves:Move[];orders:Order[];place:string}

const mixed=<T>(l:readonly T[],r:()=>number)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const build=(random:()=>number):Town=>{const p=mixed(PLACES,random);return {lots:p.map((place,i)=>({place,node:{x:i%N,y:Math.floor(i/N)},corner:Math.floor(random()*4)}))};};
const all:Node[]=Array.from({length:N*N},(_,i)=>({x:i%N,y:Math.floor(i/N)}));
const goes:readonly Go[]=['left','straight','right'];

export interface Lines {turn:PoolLine[];stop:PoolLine[];route:PoolLine[];/** Turn left. / Go straight. / Turn right. / Stop here, please. */plain:Record<Go|'stop',PoolLine>}

/** 1. seviye: her kavşakta kısa bir komut. */
function plainRide(t:Town,l:Lines,r:()=>number,turns:number):Ride|undefined{
  for(let tries=0;tries<60;tries++){
    const from=mixed(all,r)[0],heading=Math.floor(r()*4);let node=step(from,heading),h=heading;if(!inside(node))continue;
    const moves:Move[]=[],orders:Order[]=[];
    for(let k=0;k<turns;k++){
      const go=mixed(goes,r).find(g=>inside(step(node,turn(h,g)))&&(g!=='straight'||moves.every(m=>m.kind!=='go'||m.go!=='straight')));if(!go)break;
      orders.push({line:l.plain[go],at:moves.length});moves.push({kind:'go',node,go,named:true});h=turn(h,go);if(k<turns-1)node=step(node,h);
    }
    if(moves.length<turns)continue;const s=mixed(stopsOn(t,node,h),r)[0];if(!s)continue;
    orders.push({line:l.plain.stop,at:moves.length});moves.push({kind:'stop',stop:s});return {from,heading,moves,orders,place:s.place};
  }
}
/** 2. seviye: "Turn right at the bakery." Adı geçmeyen kavşaklardan düz geçilir. */
function namedRide(t:Town,l:Lines,r:()=>number,turns:number):Ride|undefined{
  const byKey=new Map(l.turn.map(x=>[x.fill.join(),x]));
  for(let tries=0;tries<200;tries++){
    const from=mixed(all,r)[0],heading=Math.floor(r()*4);let node=step(from,heading),h=heading,ok=inside(node);const moves:Move[]=[],orders:Order[]=[];
    for(let k=0;k<turns&&ok;k++){
      const first=moves.length,options:{skip:number;go:Go;line:PoolLine}[]=[];
      for(let skip=0,n=node;skip<3&&inside(n);skip++,n=step(n,h))for(const go of ['left','right'] as const){const line=byKey.get(go+','+lotAt(t,n).place);if(line&&inside(step(n,turn(h,go))))options.push({skip,go,line});}
      // Tuzaklı olan (önce başka bir kavşaktan geçilen) yeğlenir.
      const o=mixed(options,r).sort((a,b)=>Math.min(1,b.skip)-Math.min(1,a.skip))[0];if(!o){ok=false;break;}
      for(let i=0;i<o.skip;i++){moves.push({kind:'go',node,go:'straight',named:false});node=step(node,h);}
      orders.push({line:o.line,at:first});moves.push({kind:'go',node,go:o.go,named:true});h=turn(h,o.go);if(k<turns-1)node=step(node,h);
    }
    if(!ok)continue;const end=finish(t,node,h,p=>l.stop.filter(x=>x.fill[1]===p),r);if(!end)continue;
    orders.push({line:end.line,at:moves.length});moves.push(...end.moves);return {from,heading,moves,orders,place:end.place};
  }
}
/** node kavşağından h yönünde çıkınca, en çok bir kavşak düz geçerek varılan ve cümlesi olan bir yer. */
function finish(t:Town,node:Node,h:number,find:(place:string)=>PoolLine[],r:()=>number){
  const out:{moves:Move[];line:PoolLine;place:string}[]=[],pass:Move[]=[];
  for(let k=0,n=node;k<2&&inside(step(n,h));k++){
    for(const s of stopsOn(t,n,h))for(const line of find(s.place))out.push({moves:[...pass,{kind:'stop',stop:s}],line,place:s.place});
    n=step(n,h);pass.push({kind:'go',node:n,go:'straight',named:false});
  }
  return mixed(out,r)[0];
}
/** 3. seviye: bütün tarif tek cümlede. */
function routeRide(t:Town,l:Lines,r:()=>number,used:ReadonlySet<string>):Ride|undefined{
  for(const line of mixed(l.route,r)){
    if(used.has(line.id))continue;const [side,at,,place]=line.fill,x=t.lots.find(q=>q.place===at);if(!x||!t.lots.some(q=>q.place===place))continue;
    for(const h of mixed([0,1,2,3],r)){
      const back=(h+2)%4;let k=1;while(k<3&&inside(step(x.node,back,k+1)))k++;if(!inside(step(x.node,back,k)))continue;
      const after=turn(h,side as Go),end=finish(t,x.node,after,p=>p===place?[line]:[],r);if(!end||!inside(step(x.node,after)))continue;
      const from=step(x.node,back,k),moves:Move[]=[];for(let i=1;i<k;i++)moves.push({kind:'go',node:step(from,h,i),go:'straight',named:false});
      moves.push({kind:'go',node:x.node,go:side as Go,named:true},...end.moves);return {from,heading:h,moves,orders:[{line,at:0}],place};
    }
  }
}
/** Bir oyunluk şehir ve yolculuklar. Cümleler havuzda kayıtlı olanlardır; şehir onlara uyana kadar yeniden kurulur. */
export function plan(level:1|2|3,count:number,l:Lines,random:()=>number=Math.random):{town:Town;rides:Ride[]}{
  let best:{town:Town;rides:Ride[]}={town:build(random),rides:[]};
  for(let tries=0;tries<400&&best.rides.length<count;tries++){
    const town=build(random),rides:Ride[]=[],used=new Set<string>(),places=new Set<string>();
    for(let i=0;i<count*4&&rides.length<count;i++){
      const ride=level===1?plainRide(town,l,random,rides.length<2?1:2):level===2?namedRide(town,l,random,rides.length<2?1:2):routeRide(town,l,random,used);
      if(!ride)break;if(level<3&&places.has(ride.place)&&i<count*3)continue;
      if(level===3)used.add(ride.orders[0].line.id);places.add(ride.place);rides.push(ride);
    }
    if(rides.length>best.rides.length)best={town,rides};
  }
  return best;
}
/** Havuzdan bu oyunun cümleleri. */
export function linesFrom(all:readonly PoolLine[]):Lines{
  const known=(p:string)=>(PLACES as readonly string[]).includes(p),of=(id:string)=>all.filter(l=>l.pattern===id),say=(en:string)=>{const l=all.find(x=>x.en===en);if(!l)throw Error('Havuzda yok: '+en);return l;};
  return {turn:of('p-turn').filter(l=>known(l.fill[1])),stop:of('p-stop').filter(l=>known(l.fill[1])),route:of('p-route').filter(l=>known(l.fill[1])&&known(l.fill[3])),
    plain:{left:say('Turn left.'),right:say('Turn right.'),straight:say('Go straight.'),stop:say('Stop here, please.')}};
}
/** Her yerin baktığı yol: taksiyle yaklaşanın yüzünü göreceği yön (0 kuzey…). */
export function facing(t:Town,rides:readonly Ride[]):number[]{
  const votes=t.lots.map(l=>{const [a,b]=sides(l.corner);return new Map([[(a+2)%4,.2],[(b+2)%4,.1]]);}),vote=(i:number,h:number,w:number)=>{const m=votes[i];if(m.has(h))m.set(h,m.get(h)!+w);};
  for(const r of rides){let h=r.heading;for(const m of r.moves){
    if(m.kind==='go'){const i=t.lots.findIndex(l=>l.node.x===m.node.x&&l.node.y===m.node.y),far=sides(t.lots[i].corner).includes(h);
      if(m.named){if(far)vote(i,(h+2)%4,2);else{vote(i,(h+1)%4,2);vote(i,(h+3)%4,2);}}h=turn(h,m.go);
    }else{const i=t.lots.findIndex(l=>l.place===m.stop.place);vote(i,(h+1)%4,3);vote(i,(h+3)%4,3);}
  }}
  return votes.map(m=>[...m].sort((a,b)=>b[1]-a[1])[0][0]);
}
