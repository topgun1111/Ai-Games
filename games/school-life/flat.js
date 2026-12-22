// WebGL olmayan cihazlar için sade 2D görünüm. Kurallar ve nesneler 3D ile aynıdır.
const icon={star:'⭐',gem:'💎',cone:'🚧',puddle:'💧',wall:'⛔',ball:'⚽',ramp:'🔼',pad:'⏩',box:'🎁',gap:'☁️'}
const skins={street:['#627496','🏫'],school:['#d9b98a','🚪'],sky:['#8f86ee','🌈'],festival:['#34396b','🏮'],forest:['#d3a267','🌲']}
const lane=['#2f8cff','#ffb81c','#ff5b93']
export function flat(old){
 const canvas=old.cloneNode();old.replaceWith(canvas)
 const c=canvas.getContext('2d'),bits=[]
 let skin=skins.street
 return {resize(){canvas.width=innerWidth;canvas.height=innerHeight},bump(){},land(){},setLook(){},setTheme(id){skin=skins[id]},
 firework(n=1){for(let q=0;q<n;q++)for(let i=0;i<8;i++)bits.push({x:(q%2?-3:3),y:6,z:12,vx:Math.cos(i*.8)*5,vy:Math.sin(i*.8)*5,life:.9})},
 burst(x,y,z,n){for(let i=0;i<Math.min(n,8);i++)bits.push({x,y,z,vx:Math.random()*8-4,vy:3+Math.random()*4,life:.6})},
 draw({items,x,y=0,gates:g,distance,step,boss,duel,guest,aboard=[]}){
  const w=canvas.width,h=canvas.height,top=h*.42
  // Basit perspektif: z büyüdükçe ufka yaklaşır.
  const at=(X,Y,z)=>{const k=9/(z+9),s=Math.min(w*.105,h*.12)*k;return [w/2+X*s,top+(h*.68-top)*k-Y*s,s]}
  c.clearRect(0,0,w,h)
  c.fillStyle=skin[0];c.beginPath()
  for(const [X,z] of [[-4.8,75],[4.8,75],[4.8,-5],[-4.8,-5]]){const p=at(X,0,z);c.lineTo(p[0],p[1])}
  c.fill();c.fillStyle='#fff1bf'
  for(let z=72-distance%9;z>-4;z-=9)for(const X of [-1.5,1.5]){const p=at(X,0,z);c.fillRect(p[0],p[1],p[2]*.1,p[2]*.5)}
  c.textAlign='center';c.textBaseline='alphabetic'
  const text=(s,X,Y,z,size)=>{const p=at(X,Y,z);c.fillStyle='#102e5d';c.font='bold '+Math.max(8,p[2]*size)+'px sans-serif';c.fillText(s,p[0],p[1])}
  text(skin[1],0,0,60,16)
  if(g)for(let i=0;i<3;i++)if(!g.open[i]){
   const p=at(i*3-3,2.6,g.z);c.fillStyle=lane[i];c.fillRect(p[0]-1.3*p[2],p[1],2.6*p[2],2.6*p[2])
   text(g.shut[i]?'✖':String(i+1),i*3-3,.6,g.z,1.7)
  }
  for(const a of [...items].sort((p,q)=>q.z-p.z)){
   if(a.hit||a.z>72||a.z<-4||boss?.drop&&a.z>boss.z&&a.kind!=='star'&&a.kind!=='gem')continue
   if(a.kind==='tile'){
    const p=at(a.x,2,a.z);c.fillStyle=lane[a.lane];c.fillRect(p[0]-1.3*p[2],p[1],2.6*p[2],1.8*p[2])
    c.fillStyle='#fff';c.fillRect(p[0]-1.15*p[2],p[1]+.15*p[2],2.3*p[2],1.5*p[2])
    text(a.text,a.x,.65,a.z,a.text.length<3?1.3:Math.min(1,3.4/a.text.length))
   }else text(icon[a.kind],a.x,a.y,a.z,1.3)
  }
  if(boss&&boss.z>-4)text('🦝',boss.x,0,boss.z,2.2)
  if(guest)text(['🐰','🐻','🦉'][guest.kind],guest.x,guest.y,guest.z,2*guest.size)
  if(duel)text('🐱',duel.x,0,duel.z,2.2)
  text('🦊',x,y,duel?duel.z0:0,2.2)
  aboard.forEach((k,i)=>text(['🐰','🐻','🦉'][k],x+i-1,y+1.6,0,.7))
  for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.life-=step;b.x+=b.vx*step;b.y+=b.vy*step;b.vy-=12*step;if(b.life<0)bits.splice(i,1);else text('✦',b.x,b.y,b.z,.6)}
 }}
}
