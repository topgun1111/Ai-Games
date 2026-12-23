const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Perspective projection of a raised stone maze. The far rows are painted first.
const xOf=i=>i%11-5, zOf=i=>Math.floor(i/11)-5;
const focal=26, tilt=.79, rise=Math.sqrt(1-tilt*tilt);
function project(x,z,h=0){
  const k=focal/(focal-rise*z-tilt*h);
  return [x*k,(tilt*z-rise*h)*k,k];
}
let unit,ox,oy,ctx;
export function pick(canvas,e){
  const rect=canvas.getBoundingClientRect();
  const y=(e.clientY-rect.top-oy)/unit;
  const z=y*focal/(tilt*focal+y*rise);
  const x=(e.clientX-rect.left-ox)/unit*(1-rise*z/focal);
  return Math.abs(x)<5.5&&Math.abs(z)<5.5?Math.round(x)+5+11*(Math.round(z)+5):-1;
}
function poly(color,...pts){
  ctx.fillStyle=color;ctx.beginPath();
  for(const [x,y] of pts)ctx.lineTo(x,y);
  ctx.closePath();ctx.fill();
}
function oval(x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
}
function wall(x,z){
  const corners=h=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>project(x+a*.498,z+b*.498,h));
  const [a,b,c,d]=corners(-.09),[A,B,C,D]=corners(.53);
  poly('#293a7d',a,A,D,d);poly('#35468a',b,B,C,c);
  poly('#24316d',d,D,C,c);
  poly('#a3bdff',A,B,C,D);
  poly('#576dc1',A,B,C,D.map((v,i)=>i===1?v-.055:v));
  poly((x+z)%2?'#7289df':'#8096e6',...corners(.54).map(([u,v])=>[u*.99+x*.01,v+.025]));
  if((x*z)%5===0){
    const [u,v,k]=project(x,z,.55);
    poly('#bbdbff',[u-.12*k,v],[u,v-.09*k],[u+.12*k,v],[u,v+.09*k]);
  }
}
function gem(t){
  const w=.27+.06*Math.cos(t/270);
  oval(0,0,.42,.18,'#27e8fa44');
  ctx.translate(0,-.42+.055*Math.sin(t/240));
  const a=[0,-.42],b=[w,-.06],c=[0,.32],d=[-w,-.06],m=[-.065,.025];
  poly('#bfffff',a,d,m);poly('#35fbff',a,m,b);poly('#0095da',d,c,m);poly('#0adaef',m,c,b);
  oval(-.08,-.14,.045,.07,'white');
}
function creature(a,index,t,shield){
  const f=Math.min(1,(t-a.time)/(index?260:160));
  const x=xOf(a.from)*(1-f)+xOf(a.cell)*f,z=zOf(a.from)*(1-f)+zOf(a.cell)*f;
  const [u,v,k]=project(x,z);
  ctx.save();ctx.translate(u,v);ctx.scale(k,k);
  oval(0,.05,.41,.19,'#05082399');
  if(shield)oval(0,-.29,.51,.54,'#58ffef55');
  const bob=reduced?0:Math.sin(t/140+index);
  const [light,dark]=[['#fff588','#ed8416'],['#ff97bd','#ce1758'],['#d2a5ff','#8530ec']][index];
  for(const s of [-1,1]) oval(.2*s,-.02+.052*s*bob,.14,.105,dark);
  ctx.translate(0,-.36+.035*bob);
  if(index)for(const s of [-1,1])poly('#ffdf95',[s*.15,-.25],[s*.41,-.49],[s*.34,-.11]);
  const g=ctx.createRadialGradient(-.16,-.21,.03,0,0,.45);
  g.addColorStop(0,light);g.addColorStop(1,dark);
  oval(0,0,.405,.38,g);
  if(!index)oval(0,.03,.345,.23,'#132247');
  for(const s of [-1,1]){
    oval(s*.145,.015,.115,.14,index?'white':'#78ffff');
    if(index)oval(s*.12,.035,.052,.077,'#201333');
    else oval(s*.15,-.027,.05,.04,'white');
  }
  if(index)poly('white',[-.1,.19],[.1,.19],[0,.29]);
  ctx.restore();
}
export function draw(canvas,map,hero,beasts,gems,route,t,shield){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=Math.min(1.6,devicePixelRatio,1500/Math.max(w,h));
  const width=Math.round(w*ratio),height=Math.round(h*ratio);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  ctx=canvas.getContext('2d');
  unit=Math.min(w/13.2,h/9.7);ox=w/2;oy=h/2-.42*unit;
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  ctx.translate(ox,oy);ctx.scale(unit,unit);
  for(let i=0;i<80;i++)oval(Math.sin(i*56)*12,Math.cos(i*72)*8,.022,.022,'#c4dfff80');
  for(let i=0;i<121;i++){
    const x=xOf(i),z=zOf(i);
    poly(i%2?'#192750':'#20345d',project(x-.51,z-.51),project(x+.51,z-.51),project(x+.51,z+.51),project(x-.51,z+.51));
  }
  for(const i of route){const [u,v]=project(xOf(i),zOf(i));oval(u,v,.072,.055,'#ffe891');}
  for(let row=0;row<11;row++){
    for(let i=row*11;i<row*11+11;i++){
      const x=xOf(i),z=zOf(i);
      if(map[i]==='#')wall(x,z);
      if(gems.has(i)){
        const [u,v,k]=project(x,z);
        ctx.save();ctx.translate(u,v);ctx.scale(k,k);gem(reduced?0:t+i*90);ctx.restore();
      }
      if(i===60){
        oval(0,0,.49,.36,gems.size?'#778fc7':'#43ffac');
        oval(0,0,.39,.27,'#142340');
        if(!gems.size){
          ctx.fillStyle='#58ffaf';ctx.font='bold .36px sans-serif';ctx.textAlign='center';ctx.fillText('EXIT',0,.13);
        }
      }
    }
    [hero,...beasts].forEach((a,i)=>{if(zOf(a.cell)+5===row)creature(a,i,t,!i&&shield);});
  }
}
